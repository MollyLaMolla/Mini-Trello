import { notFound, redirect } from "next/navigation";

import { WorkspaceShell } from "./components/workspace-shell";
import { getCurrentUser } from "@/lib/current-user";
import { getOwnedProjectBoard } from "@/lib/projects";

type ProjectPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function ProjectPage({ params }: ProjectPageProps) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/");
  }

  const { slug } = await params;
  const project = await getOwnedProjectBoard(slug, currentUser.id);

  if (!project) {
    notFound();
  }

  const totalTasks = project.columns.reduce((count, column) => count + column.tasks.length, 0);
  const boardMembers = [
    { ...project.owner, role: "owner" as const },
    ...project.memberships
      .filter((membership) => membership.user.id !== project.owner.id)
      .map((membership) => ({
        ...membership.user,
        role: membership.role,
      })),
  ];

  return (
    <WorkspaceShell
      projectSlug={project.slug}
      projectName={project.name}
      totalTasks={totalTasks}
      columns={project.columns}
      members={boardMembers}
      pendingInvites={project.invites}
      savedViews={project.savedViews}
      projectActivity={project.activityEntries}
      archivedTasks={project.tasks.map((task) => ({
        id: task.id,
        title: task.title,
        description: task.description,
        label: task.label,
        dueDate: task.dueDate,
        archivedAt: task.archivedAt as Date,
        assignee: task.assignee,
        checklistItemsCount: task.checklistItems.length,
        checklistCompletedCount: task.checklistItems.filter((item) => item.completed).length,
        commentsCount: task.comments.length,
        column: task.column,
      }))}
      currentUser={currentUser}
    />
  );
}
