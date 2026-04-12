import { getSessionSafely } from "@/lib/auth-session";
import { getCurrentUser } from "@/lib/current-user";
import { getAccessibleProjects, getPendingProjectInvites } from "@/lib/projects";

export type AppShellProject = {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
};

export type AppShellInvite = {
  id: string;
  email: string;
  createdAt: Date;
  project: {
    id: string;
    name: string;
    slug: string;
    owner: {
      id: string;
      name: string | null;
      email: string;
      image: string | null;
    };
  };
  inviter: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
  };
};

export async function getAppShellData() {
  const session = await getSessionSafely();
  const currentUser = await getCurrentUser(session);
  const projects: AppShellProject[] = currentUser ? await getAccessibleProjects(currentUser.id) : [];
  const pendingInvites: AppShellInvite[] = currentUser ? await getPendingProjectInvites(currentUser.email) : [];
  const latestProject = projects[0] ?? null;
  const ownedProjectsCount = currentUser ? projects.filter((project) => project.ownerId === currentUser.id).length : 0;
  const sharedProjectsCount = currentUser ? projects.length - ownedProjectsCount : 0;

  return {
    session,
    currentUser,
    projects,
    pendingInvites,
    latestProject,
    ownedProjectsCount,
    sharedProjectsCount,
  };
}
