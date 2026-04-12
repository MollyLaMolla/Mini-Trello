"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/current-user";
import { getIntermediateOrder, ORDER_STEP } from "@/lib/ordering";
import { getOwnedProject, touchProject } from "@/lib/projects";
import { emitProjectRealtimeEvent } from "@/lib/realtime-events";
import { normalizeTaskLabel } from "@/lib/task-metadata";


type SavedViewAssigneeFilter = "all" | "me" | "unassigned";
type SavedViewDueDateFilter = "all" | "overdue" | "upcoming" | "no-date";
const PROJECT_ACTIVITY_RETENTION_LIMIT = 18;
const ACTIVE_TASK_FILTER = {
  OR: [{ archivedAt: null }, { archivedAt: { isSet: false as const } }],
};

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getOptionalString(formData: FormData, key: string) {
  const value = getString(formData, key);
  return value || "";
}

function getOptionalDate(formData: FormData, key: string) {
  const value = getString(formData, key);

  if (!value) {
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getActivityActorName(currentUser: { name: string | null; email: string }) {
  return currentUser.name?.trim() || currentUser.email;
}

function formatDueDateForActivity(value: Date | null) {
  if (!value) {
    return "no due date";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

function isSameDate(left: Date | null, right: Date | null) {
  if (!left && !right) {
    return true;
  }

  if (!left || !right) {
    return false;
  }

  return left.getTime() === right.getTime();
}

function normalizeSavedViewAssigneeFilter(value: string): SavedViewAssigneeFilter {
  return value === "me" || value === "unassigned" ? value : "all";
}

function normalizeSavedViewDueDateFilter(value: string): SavedViewDueDateFilter {
  return value === "overdue" || value === "upcoming" || value === "no-date" ? value : "all";
}

async function requireProjectOwnerContext(projectSlug: string) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/");
  }

  const project = await getOwnedProject(projectSlug, currentUser.id);

  if (!project || project.ownerId !== currentUser.id) {
    redirect("/");
  }

  return { currentUser, project };
}

async function resolveProjectAssigneeId(project: { id: string; ownerId: string }, requestedAssigneeId: string) {
  if (!requestedAssigneeId) {
    return null;
  }

  if (requestedAssigneeId === project.ownerId) {
    return requestedAssigneeId;
  }

  const membership = await db.projectMembership.findFirst({
    where: {
      projectId: project.id,
      userId: requestedAssigneeId,
    },
    select: {
      userId: true,
    },
  });

  return membership?.userId ?? null;
}

async function recordTaskActivity(input: {
  projectId: string;
  taskId: string;
  actorId?: string | null;
  actorName: string;
  type: string;
  message: string;
}) {
  await db.taskActivity.create({
    data: {
      projectId: input.projectId,
      taskId: input.taskId,
      actorId: input.actorId ?? null,
      actorName: input.actorName,
      type: input.type,
      message: input.message,
    },
  });

  await pruneProjectActivity(input.projectId);
}

async function pruneProjectActivity(projectId: string) {
  const retainedActivities = await db.taskActivity.findMany({
    where: { projectId },
    orderBy: [{ createdAt: "desc" }],
    take: PROJECT_ACTIVITY_RETENTION_LIMIT,
    select: {
      id: true,
    },
  });

  const retainedIds = retainedActivities.map((activity) => activity.id);

  await db.taskActivity.deleteMany({
    where:
      retainedIds.length > 0
        ? {
            projectId,
            id: {
              notIn: retainedIds,
            },
          }
        : {
            projectId,
          },
  });
}

async function requireOwnedProject(projectSlug: string) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/");
  }

  return getOwnedProject(projectSlug, currentUser.id);
}

async function requireOwnedProjectContext(projectSlug: string) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/");
  }

  const project = await getOwnedProject(projectSlug, currentUser.id);

  return { currentUser, project };
}

function revalidateProject(projectSlug: string) {
  revalidatePath(`/projects/${projectSlug}`);
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/settings");
  void emitProjectRealtimeEvent({
    projectSlug,
    type: "board.updated",
    triggeredAt: new Date().toISOString(),
  });
}

export async function inviteProjectMember(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const email = getString(formData, "email").toLowerCase();

  if (!projectSlug || !email) {
    return;
  }

  const { currentUser, project } = await requireProjectOwnerContext(projectSlug);
  const owner = await db.user.findUnique({
    where: { id: project.ownerId },
    select: {
      email: true,
    },
  });

  if (!owner || owner.email.toLowerCase() === email) {
    return;
  }

  const user = await db.user.findUnique({
    where: { email },
    select: {
      id: true,
    },
  });

  if (user) {
    const membership = await db.projectMembership.findFirst({
      where: {
        projectId: project.id,
        userId: user.id,
      },
      select: {
        id: true,
      },
    });

    if (membership) {
      return;
    }
  }

  const pendingInvite = await db.projectInvite.findFirst({
    where: {
      projectId: project.id,
      email,
      status: "pending",
    },
    select: {
      id: true,
    },
  });

  if (pendingInvite) {
    return;
  }

  await db.projectInvite.create({
    data: {
      projectId: project.id,
      inviterId: currentUser.id,
      email,
      status: "pending",
    },
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function cancelProjectInvite(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const inviteId = getString(formData, "inviteId");

  if (!projectSlug || !inviteId) {
    return;
  }

  const { project } = await requireProjectOwnerContext(projectSlug);

  await db.projectInvite.updateMany({
    where: {
      id: inviteId,
      projectId: project.id,
      status: "pending",
    },
    data: {
      status: "canceled",
      respondedAt: new Date(),
    },
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function removeProjectMember(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const memberUserId = getString(formData, "memberUserId");

  if (!projectSlug || !memberUserId) {
    return;
  }

  const { project } = await requireProjectOwnerContext(projectSlug);

  if (memberUserId === project.ownerId) {
    return;
  }

  await db.projectMembership.deleteMany({
    where: {
      projectId: project.id,
      userId: memberUserId,
    },
  });

  await db.task.updateMany({
    where: {
      projectId: project.id,
      assigneeId: memberUserId,
    },
    data: {
      assigneeId: null,
    },
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function saveSavedView(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const name = getString(formData, "name");
  const searchQuery = getOptionalString(formData, "searchQuery");
  const labelFilter = getString(formData, "labelFilter");
  const assigneeFilter = normalizeSavedViewAssigneeFilter(getString(formData, "assigneeFilter"));
  const dueDateFilter = normalizeSavedViewDueDateFilter(getString(formData, "dueDateFilter"));

  if (!projectSlug || !name) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const existingView = await db.savedView.findFirst({
    where: {
      projectId: project.id,
      userId: currentUser.id,
      name,
    },
    select: {
      id: true,
    },
  });

  const data = {
    searchQuery: searchQuery || null,
    labelFilter: labelFilter === "all" ? null : labelFilter,
    assigneeFilter: assigneeFilter === "all" ? null : assigneeFilter,
    dueDateFilter: dueDateFilter === "all" ? null : dueDateFilter,
  };

  if (existingView) {
    await db.savedView.update({
      where: { id: existingView.id },
      data,
    });
  } else {
    await db.savedView.create({
      data: {
        projectId: project.id,
        userId: currentUser.id,
        name,
        ...data,
      },
    });
  }

  revalidateProject(project.slug);
}

export async function deleteSavedView(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const savedViewId = getString(formData, "savedViewId");

  if (!projectSlug || !savedViewId) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  await db.savedView.deleteMany({
    where: {
      id: savedViewId,
      projectId: project.id,
      userId: currentUser.id,
    },
  });

  revalidateProject(project.slug);
}

export async function renameSavedView(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const savedViewId = getString(formData, "savedViewId");
  const name = getString(formData, "name");

  if (!projectSlug || !savedViewId || !name) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const conflictingView = await db.savedView.findFirst({
    where: {
      projectId: project.id,
      userId: currentUser.id,
      name,
      NOT: {
        id: savedViewId,
      },
    },
    select: {
      id: true,
    },
  });

  if (conflictingView) {
    throw new Error("A saved view with this name already exists.");
  }

  await db.savedView.updateMany({
    where: {
      id: savedViewId,
      projectId: project.id,
      userId: currentUser.id,
    },
    data: {
      name,
    },
  });

  revalidateProject(project.slug);
}

type MoveTaskByDnDInput = {
  projectSlug: string;
  taskId: string;
  targetColumnId: string;
  previousTaskId: string | null;
  nextTaskId: string | null;
};

type MoveColumnByDnDInput = {
  projectSlug: string;
  columnId: string;
  previousColumnId: string | null;
  nextColumnId: string | null;
};

export async function createColumn(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const name = getString(formData, "name");

  if (!projectSlug || !name) {
    return;
  }

  const project = await requireOwnedProject(projectSlug);

  if (!project) {
    return;
  }

  const lastColumn = await db.column.findFirst({
    where: { projectId: project.id },
    orderBy: { order: "desc" },
    select: { order: true },
  });

  await db.column.create({
    data: {
      name,
      order: (lastColumn?.order ?? 0) + ORDER_STEP,
      projectId: project.id,
    },
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function moveColumnByDnD(input: MoveColumnByDnDInput) {
  const { projectSlug, columnId, previousColumnId, nextColumnId } = input;

  if (!projectSlug || !columnId) {
    return;
  }

  const project = await requireOwnedProject(projectSlug);

  if (!project) {
    return;
  }

  const column = await db.column.findFirst({
    where: {
      id: columnId,
      projectId: project.id,
    },
    select: {
      id: true,
      order: true,
    },
  });

  if (!column) {
    return;
  }

  const [previousColumn, nextColumn] = await Promise.all([
    previousColumnId
      ? db.column.findFirst({
          where: {
            id: previousColumnId,
            projectId: project.id,
          },
          select: {
            id: true,
            order: true,
          },
        })
      : null,
    nextColumnId
      ? db.column.findFirst({
          where: {
            id: nextColumnId,
            projectId: project.id,
          },
          select: {
            id: true,
            order: true,
          },
        })
      : null,
  ]);

  const nextOrder = getIntermediateOrder(previousColumn?.order, nextColumn?.order);

  if (nextOrder === null) {
    const currentColumns = await db.column.findMany({
      where: { projectId: project.id },
      orderBy: { order: "asc" },
      select: {
        id: true,
      },
    });

    const reorderedColumns = currentColumns.filter((currentColumn) => currentColumn.id !== column.id);
    const insertionIndex = (() => {
      if (previousColumn) {
        return reorderedColumns.findIndex((currentColumn) => currentColumn.id === previousColumn.id) + 1;
      }

      if (nextColumn) {
        return reorderedColumns.findIndex((currentColumn) => currentColumn.id === nextColumn.id);
      }

      return reorderedColumns.length;
    })();

    reorderedColumns.splice(insertionIndex, 0, { id: column.id });

    await Promise.all(
      reorderedColumns.map((currentColumn, index) =>
        db.column.update({
          where: { id: currentColumn.id },
          data: { order: (index + 1) * ORDER_STEP },
        }),
      ),
    );
  } else {
    await db.column.update({
      where: { id: column.id },
      data: { order: nextOrder },
    });
  }

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function updateColumn(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const columnId = getString(formData, "columnId");
  const name = getString(formData, "name");

  if (!projectSlug || !columnId || !name) {
    return;
  }

  const project = await requireOwnedProject(projectSlug);

  if (!project) {
    return;
  }

  const column = await db.column.findFirst({
    where: {
      id: columnId,
      projectId: project.id,
    },
    select: {
      id: true,
    },
  });

  if (!column) {
    return;
  }

  await db.column.update({
    where: { id: column.id },
    data: { name },
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function deleteColumn(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const columnId = getString(formData, "columnId");

  if (!projectSlug || !columnId) {
    return;
  }

  const project = await requireOwnedProject(projectSlug);

  if (!project) {
    return;
  }

  const column = await db.column.findFirst({
    where: {
      id: columnId,
      projectId: project.id,
    },
    select: {
      id: true,
    },
  });

  if (!column) {
    return;
  }

  await db.column.delete({
    where: { id: column.id },
  });

  const remainingColumns = await db.column.findMany({
    where: { projectId: project.id },
    orderBy: { order: "asc" },
    select: {
      id: true,
    },
  });

  await Promise.all(
    remainingColumns.map((remainingColumn, index) =>
      db.column.update({
        where: { id: remainingColumn.id },
        data: { order: (index + 1) * ORDER_STEP },
      }),
    ),
  );

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function createTask(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const columnId = getString(formData, "columnId");
  const title = getString(formData, "title");
  const description = getString(formData, "description");
  const label = normalizeTaskLabel(getOptionalString(formData, "label"));
  const dueDate = getOptionalDate(formData, "dueDate");
  const requestedAssigneeId = getOptionalString(formData, "assigneeId");

  if (!projectSlug || !columnId || !title) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const column = await db.column.findFirst({
    where: {
      id: columnId,
      projectId: project.id,
    },
    select: {
      id: true,
    },
  });

  if (!column) {
    return;
  }

  const lastTask = await db.task.findFirst({
    where: {
      projectId: project.id,
      columnId,
      ...ACTIVE_TASK_FILTER,
    },
    orderBy: { order: "desc" },
    select: { order: true },
  });

  const assigneeId = await resolveProjectAssigneeId(project, requestedAssigneeId);

  const createdTask = await db.task.create({
    data: {
      title,
      description: description || null,
      label,
      dueDate,
      archivedAt: null,
      assigneeId,
      order: (lastTask?.order ?? 0) + ORDER_STEP,
      projectId: project.id,
      columnId,
    },
    select: {
      id: true,
      assignee: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  await recordTaskActivity({
    projectId: project.id,
    taskId: createdTask.id,
    actorId: currentUser.id,
    actorName: getActivityActorName(currentUser),
    type: "task.created",
    message: createdTask.assignee
      ? `created this card and assigned it to ${createdTask.assignee.name ?? createdTask.assignee.email}.`
      : "created this card.",
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function updateTask(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const taskId = getString(formData, "taskId");
  const title = getString(formData, "title");
  const description = getString(formData, "description");
  const label = normalizeTaskLabel(getOptionalString(formData, "label"));
  const dueDate = getOptionalDate(formData, "dueDate");
  const requestedAssigneeId = getOptionalString(formData, "assigneeId");

  if (!projectSlug || !taskId || !title) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const task = await db.task.findFirst({
    where: {
      id: taskId,
      projectId: project.id,
    },
    select: {
      id: true,
      title: true,
      description: true,
      label: true,
      dueDate: true,
      assigneeId: true,
      assignee: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  if (!task) {
    return;
  }

  const nextAssigneeId = await resolveProjectAssigneeId(project, requestedAssigneeId);
  const updatedTask = await db.task.update({
    where: { id: task.id },
    data: {
      title,
      description: description || null,
      label,
      dueDate,
      assigneeId: nextAssigneeId,
    },
    select: {
      id: true,
      title: true,
      label: true,
      dueDate: true,
      assigneeId: true,
      assignee: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  const activityEntries: Array<{ type: string; message: string }> = [];

  if (task.title !== updatedTask.title) {
    activityEntries.push({
      type: "task.renamed",
      message: `renamed the card from "${task.title}" to "${updatedTask.title}".`,
    });
  }

  if ((task.description ?? "") !== (description || "")) {
    activityEntries.push({
      type: "task.description",
      message: description ? "updated the description." : "cleared the description.",
    });
  }

  if ((task.label ?? null) !== (updatedTask.label ?? null)) {
    activityEntries.push({
      type: "task.label",
      message: updatedTask.label ? `set the label to ${updatedTask.label}.` : "cleared the label.",
    });
  }

  if (!isSameDate(task.dueDate, updatedTask.dueDate)) {
    activityEntries.push({
      type: "task.due-date",
      message: updatedTask.dueDate
        ? `set the due date to ${formatDueDateForActivity(updatedTask.dueDate)}.`
        : "cleared the due date.",
    });
  }

  if ((task.assigneeId ?? null) !== (updatedTask.assigneeId ?? null)) {
    activityEntries.push({
      type: "task.assignee",
      message: updatedTask.assignee
        ? `assigned this card to ${updatedTask.assignee.name ?? updatedTask.assignee.email}.`
        : "removed the assignee.",
    });
  }

  await Promise.all(
    activityEntries.map((entry) =>
      recordTaskActivity({
        projectId: project.id,
        taskId: updatedTask.id,
        actorId: currentUser.id,
        actorName: getActivityActorName(currentUser),
        type: entry.type,
        message: entry.message,
      }),
    ),
  );

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function createChecklistItem(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const taskId = getString(formData, "taskId");
  const title = getString(formData, "title");

  if (!projectSlug || !taskId || !title) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const task = await db.task.findFirst({
    where: {
      id: taskId,
      projectId: project.id,
    },
    select: { id: true },
  });

  if (!task) {
    return;
  }

  const lastChecklistItem = await db.checklistItem.findFirst({
    where: { taskId: task.id },
    orderBy: { order: "desc" },
    select: { order: true },
  });

  const checklistItem = await db.checklistItem.create({
    data: {
      title,
      order: (lastChecklistItem?.order ?? 0) + ORDER_STEP,
      taskId: task.id,
    },
    select: {
      id: true,
      title: true,
    },
  });

  await recordTaskActivity({
    projectId: project.id,
    taskId: task.id,
    actorId: currentUser.id,
    actorName: getActivityActorName(currentUser),
    type: "checklist.created",
    message: `added checklist item "${checklistItem.title}".`,
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function toggleChecklistItem(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const checklistItemId = getString(formData, "checklistItemId");

  if (!projectSlug || !checklistItemId) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const checklistItem = await db.checklistItem.findFirst({
    where: {
      id: checklistItemId,
      task: {
        projectId: project.id,
      },
    },
    select: {
      id: true,
      completed: true,
      title: true,
      taskId: true,
    },
  });

  if (!checklistItem) {
    return;
  }

  await db.checklistItem.update({
    where: { id: checklistItem.id },
    data: {
      completed: !checklistItem.completed,
    },
  });

  await recordTaskActivity({
    projectId: project.id,
    taskId: checklistItem.taskId,
    actorId: currentUser.id,
    actorName: getActivityActorName(currentUser),
    type: "checklist.toggled",
    message: !checklistItem.completed
      ? `completed checklist item "${checklistItem.title}".`
      : `reopened checklist item "${checklistItem.title}".`,
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function deleteChecklistItem(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const checklistItemId = getString(formData, "checklistItemId");

  if (!projectSlug || !checklistItemId) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const checklistItem = await db.checklistItem.findFirst({
    where: {
      id: checklistItemId,
      task: {
        projectId: project.id,
      },
    },
    select: { id: true, taskId: true, title: true },
  });

  if (!checklistItem) {
    return;
  }

  await db.checklistItem.delete({
    where: { id: checklistItem.id },
  });

  await recordTaskActivity({
    projectId: project.id,
    taskId: checklistItem.taskId,
    actorId: currentUser.id,
    actorName: getActivityActorName(currentUser),
    type: "checklist.deleted",
    message: `removed checklist item "${checklistItem.title}".`,
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function createTaskComment(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const taskId = getString(formData, "taskId");
  const content = getString(formData, "content");

  if (!projectSlug || !taskId || !content) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const task = await db.task.findFirst({
    where: {
      id: taskId,
      projectId: project.id,
    },
    select: { id: true },
  });

  if (!task) {
    return;
  }

  const comment = await db.taskComment.create({
    data: {
      content,
      taskId: task.id,
      authorId: currentUser.id,
    },
    select: {
      id: true,
      taskId: true,
    },
  });

  await recordTaskActivity({
    projectId: project.id,
    taskId: comment.taskId,
    actorId: currentUser.id,
    actorName: getActivityActorName(currentUser),
    type: "comment.created",
    message: "added a comment.",
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function deleteTaskComment(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const commentId = getString(formData, "commentId");

  if (!projectSlug || !commentId) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const comment = await db.taskComment.findFirst({
    where: {
      id: commentId,
      task: {
        projectId: project.id,
      },
    },
    select: { id: true, taskId: true },
  });

  if (!comment) {
    return;
  }

  await db.taskComment.delete({
    where: { id: comment.id },
  });

  await recordTaskActivity({
    projectId: project.id,
    taskId: comment.taskId,
    actorId: currentUser.id,
    actorName: getActivityActorName(currentUser),
    type: "comment.deleted",
    message: "removed a comment.",
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function deleteTask(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const taskId = getString(formData, "taskId");

  if (!projectSlug || !taskId) {
    return;
  }

  const { project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const task = await db.task.findFirst({
    where: {
      id: taskId,
      projectId: project.id,
    },
    select: {
      id: true,
      columnId: true,
      order: true,
      column: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!task) {
    return;
  }

  await db.task.delete({
    where: { id: task.id },
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function archiveTask(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const taskId = getString(formData, "taskId");

  if (!projectSlug || !taskId) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const task = await db.task.findFirst({
    where: {
      id: taskId,
      projectId: project.id,
      ...ACTIVE_TASK_FILTER,
    },
    select: {
      id: true,
      title: true,
    },
  });

  if (!task) {
    return;
  }

  await db.task.update({
    where: { id: task.id },
    data: {
      archivedAt: new Date(),
    },
  });

  await recordTaskActivity({
    projectId: project.id,
    taskId: task.id,
    actorId: currentUser.id,
    actorName: getActivityActorName(currentUser),
    type: "task.archived",
    message: `archived the card \"${task.title}\".`,
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function restoreArchivedTask(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const taskId = getString(formData, "taskId");

  if (!projectSlug || !taskId) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const task = await db.task.findFirst({
    where: {
      id: taskId,
      projectId: project.id,
      archivedAt: {
        not: null,
      },
    },
    select: {
      id: true,
      title: true,
    },
  });

  if (!task) {
    return;
  }

  await db.task.update({
    where: { id: task.id },
    data: {
      archivedAt: null,
    },
  });

  await recordTaskActivity({
    projectId: project.id,
    taskId: task.id,
    actorId: currentUser.id,
    actorName: getActivityActorName(currentUser),
    type: "task.restored",
    message: `restored the card \"${task.title}\" from archive.`,
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function moveTask(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const taskId = getString(formData, "taskId");
  const direction = getString(formData, "direction");

  if (!projectSlug || !taskId || (direction !== "up" && direction !== "down")) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const task = await db.task.findFirst({
    where: {
      id: taskId,
      projectId: project.id,
      ...ACTIVE_TASK_FILTER,
    },
    select: {
      id: true,
      columnId: true,
      order: true,
      column: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!task) {
    return;
  }

  const siblings = await db.task.findMany({
    where: {
      projectId: project.id,
      columnId: task.columnId,
      ...ACTIVE_TASK_FILTER,
    },
    orderBy: { order: "asc" },
    select: {
      id: true,
      order: true,
    },
  });

  const currentIndex = siblings.findIndex((sibling) => sibling.id === task.id);

  if (currentIndex === -1) {
    return;
  }

  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;

  if (targetIndex < 0 || targetIndex >= siblings.length) {
    return;
  }

  const reordered = siblings.filter((sibling) => sibling.id !== task.id);
  reordered.splice(targetIndex, 0, task);

  const previousOrder = reordered[targetIndex - 1]?.order;
  const nextOrder = reordered[targetIndex + 1]?.order;
  const intermediateOrder = getIntermediateOrder(previousOrder, nextOrder);

  if (intermediateOrder === null) {
    await Promise.all(
      reordered.map((sibling, index) =>
        db.task.update({
          where: { id: sibling.id },
          data: { order: (index + 1) * ORDER_STEP },
        }),
      ),
    );
  } else {
    await db.task.update({
      where: { id: task.id },
      data: { order: intermediateOrder },
    });
  }

  await recordTaskActivity({
    projectId: project.id,
    taskId: task.id,
    actorId: currentUser.id,
    actorName: getActivityActorName(currentUser),
    type: "task.reordered",
    message: `reordered this card in ${task.column.name}.`,
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function moveTaskAcrossColumns(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const taskId = getString(formData, "taskId");
  const direction = getString(formData, "direction");

  if (!projectSlug || !taskId || (direction !== "left" && direction !== "right")) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const columns = await db.column.findMany({
    where: { projectId: project.id },
    orderBy: { order: "asc" },
    select: {
      id: true,
      name: true,
      order: true,
    },
  });

  const task = await db.task.findFirst({
    where: {
      id: taskId,
      projectId: project.id,
      ...ACTIVE_TASK_FILTER,
    },
    select: {
      id: true,
      columnId: true,
    },
  });

  if (!task) {
    return;
  }

  const currentColumnIndex = columns.findIndex((column) => column.id === task.columnId);

  if (currentColumnIndex === -1) {
    return;
  }

  const targetColumnIndex = direction === "left" ? currentColumnIndex - 1 : currentColumnIndex + 1;

  if (targetColumnIndex < 0 || targetColumnIndex >= columns.length) {
    return;
  }

  const targetColumn = columns[targetColumnIndex];
  const lastTaskInTargetColumn = await db.task.findFirst({
    where: {
      projectId: project.id,
      columnId: targetColumn.id,
      ...ACTIVE_TASK_FILTER,
    },
    orderBy: { order: "desc" },
    select: { order: true },
  });

  await db.task.update({
    where: { id: task.id },
    data: {
      columnId: targetColumn.id,
      order: (lastTaskInTargetColumn?.order ?? 0) + ORDER_STEP,
    },
  });

  await recordTaskActivity({
    projectId: project.id,
    taskId: task.id,
    actorId: currentUser.id,
    actorName: getActivityActorName(currentUser),
    type: "task.moved-column",
    message: `moved this card to ${targetColumn.name}.`,
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function moveTaskByDnD(input: MoveTaskByDnDInput) {
  const projectSlug = input.projectSlug.trim();
  const taskId = input.taskId.trim();
  const targetColumnId = input.targetColumnId.trim();
  const previousTaskId = input.previousTaskId?.trim() || null;
  const nextTaskId = input.nextTaskId?.trim() || null;

  if (!projectSlug || !taskId || !targetColumnId) {
    return;
  }

  const { currentUser, project } = await requireOwnedProjectContext(projectSlug);

  if (!project) {
    return;
  }

  const [task, targetColumn] = await Promise.all([
    db.task.findFirst({
      where: {
        id: taskId,
        projectId: project.id,
        ...ACTIVE_TASK_FILTER,
      },
      select: {
        id: true,
        columnId: true,
        order: true,
      },
    }),
    db.column.findFirst({
      where: {
        id: targetColumnId,
        projectId: project.id,
      },
      select: {
        id: true,
      },
    }),
  ]);

  if (!task || !targetColumn) {
    return;
  }

  const neighborIds = [previousTaskId, nextTaskId].filter(Boolean) as string[];
  const neighbors = neighborIds.length
    ? await db.task.findMany({
        where: {
          id: { in: neighborIds },
          projectId: project.id,
          columnId: targetColumn.id,
          ...ACTIVE_TASK_FILTER,
        },
        select: {
          id: true,
          order: true,
        },
      })
    : [];

  const previousOrder = neighbors.find((neighbor) => neighbor.id === previousTaskId)?.order;
  const nextOrder = neighbors.find((neighbor) => neighbor.id === nextTaskId)?.order;
  const intermediateOrder = getIntermediateOrder(previousOrder, nextOrder);

  if (intermediateOrder !== null) {
    await db.task.update({
      where: { id: task.id },
      data: {
        columnId: targetColumn.id,
        order: intermediateOrder,
      },
    });

    await recordTaskActivity({
      projectId: project.id,
      taskId: task.id,
      actorId: currentUser.id,
      actorName: getActivityActorName(currentUser),
      type: task.columnId === targetColumn.id ? "task.reordered" : "task.moved-column",
      message: task.columnId === targetColumn.id ? "reordered this card." : "moved this card to another lane.",
    });

    await touchProject(project.id);
    revalidateProject(project.slug);
    return;
  }

  const targetTasks = await db.task.findMany({
    where: {
      projectId: project.id,
      columnId: targetColumn.id,
      ...ACTIVE_TASK_FILTER,
      NOT: {
        id: task.id,
      },
    },
    orderBy: {
      order: "asc",
    },
    select: {
      id: true,
    },
  });

  let insertionIndex = targetTasks.length;

  if (nextTaskId) {
    const nextIndex = targetTasks.findIndex((targetTask) => targetTask.id === nextTaskId);

    if (nextIndex !== -1) {
      insertionIndex = nextIndex;
    }
  } else if (previousTaskId) {
    const previousIndex = targetTasks.findIndex((targetTask) => targetTask.id === previousTaskId);

    if (previousIndex !== -1) {
      insertionIndex = previousIndex + 1;
    }
  }

  const reordered = [...targetTasks];
  reordered.splice(insertionIndex, 0, { id: task.id });

  await Promise.all(
    reordered.map((targetTask, index) =>
      db.task.update({
        where: { id: targetTask.id },
        data: {
          columnId: targetColumn.id,
          order: (index + 1) * ORDER_STEP,
        },
      }),
    ),
  );

  await recordTaskActivity({
    projectId: project.id,
    taskId: task.id,
    actorId: currentUser.id,
    actorName: getActivityActorName(currentUser),
    type: task.columnId === targetColumn.id ? "task.reordered" : "task.moved-column",
    message: task.columnId === targetColumn.id ? "reordered this card." : "moved this card to another lane.",
  });

  await touchProject(project.id);
  revalidateProject(project.slug);
}
