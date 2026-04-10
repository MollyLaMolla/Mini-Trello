"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/current-user";
import { getIntermediateOrder, ORDER_STEP } from "@/lib/ordering";
import { getOwnedProject, touchProject } from "@/lib/projects";
import { normalizeTaskLabel } from "@/lib/task-metadata";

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
    },
    orderBy: { order: "desc" },
    select: { order: true },
  });

  await db.task.create({
    data: {
      title,
      description: description || null,
      label,
      dueDate,
      assigneeId: requestedAssigneeId && requestedAssigneeId === currentUser.id ? currentUser.id : null,
      order: (lastTask?.order ?? 0) + ORDER_STEP,
      projectId: project.id,
      columnId,
    },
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
    },
  });

  if (!task) {
    return;
  }

  await db.task.update({
    where: { id: task.id },
    data: {
      title,
      description: description || null,
      label,
      dueDate,
      assigneeId: requestedAssigneeId && requestedAssigneeId === currentUser.id ? currentUser.id : null,
    },
  });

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

  const { project } = await requireOwnedProjectContext(projectSlug);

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

  await db.checklistItem.create({
    data: {
      title,
      order: (lastChecklistItem?.order ?? 0) + ORDER_STEP,
      taskId: task.id,
    },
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

  const { project } = await requireOwnedProjectContext(projectSlug);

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

  await touchProject(project.id);
  revalidateProject(project.slug);
}

export async function deleteChecklistItem(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const checklistItemId = getString(formData, "checklistItemId");

  if (!projectSlug || !checklistItemId) {
    return;
  }

  const { project } = await requireOwnedProjectContext(projectSlug);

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
    select: { id: true },
  });

  if (!checklistItem) {
    return;
  }

  await db.checklistItem.delete({
    where: { id: checklistItem.id },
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

  await db.taskComment.create({
    data: {
      content,
      taskId: task.id,
      authorId: currentUser.id,
    },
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

  const { project } = await requireOwnedProjectContext(projectSlug);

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
    select: { id: true },
  });

  if (!comment) {
    return;
  }

  await db.taskComment.delete({
    where: { id: comment.id },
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

  const project = await requireOwnedProject(projectSlug);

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

export async function moveTask(formData: FormData) {
  const projectSlug = getString(formData, "projectSlug");
  const taskId = getString(formData, "taskId");
  const direction = getString(formData, "direction");

  if (!projectSlug || !taskId || (direction !== "up" && direction !== "down")) {
    return;
  }

  const project = await requireOwnedProject(projectSlug);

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
    },
  });

  if (!task) {
    return;
  }

  const siblings = await db.task.findMany({
    where: {
      projectId: project.id,
      columnId: task.columnId,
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

  const project = await requireOwnedProject(projectSlug);

  if (!project) {
    return;
  }

  const columns = await db.column.findMany({
    where: { projectId: project.id },
    orderBy: { order: "asc" },
    select: {
      id: true,
      order: true,
    },
  });

  const task = await db.task.findFirst({
    where: {
      id: taskId,
      projectId: project.id,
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

  const project = await requireOwnedProject(projectSlug);

  if (!project) {
    return;
  }

  const [task, targetColumn] = await Promise.all([
    db.task.findFirst({
      where: {
        id: taskId,
        projectId: project.id,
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

    await touchProject(project.id);
    revalidateProject(project.slug);
    return;
  }

  const targetTasks = await db.task.findMany({
    where: {
      projectId: project.id,
      columnId: targetColumn.id,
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

  await touchProject(project.id);
  revalidateProject(project.slug);
}
