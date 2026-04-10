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

  return (
    <WorkspaceShell
      projectSlug={project.slug}
      projectName={project.name}
      totalTasks={totalTasks}
      columns={project.columns}
      currentUser={currentUser}
    />
  );
}
