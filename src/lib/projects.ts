import { db } from "@/lib/db";

export const defaultColumns = ["To do", "In progress", "Done"] as const;

const activeTaskFilter = {
  OR: [{ archivedAt: null }, { archivedAt: { isSet: false as const } }],
};

export function slugifyProjectName(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export async function touchProject(projectId: string) {
  await db.project.update({
    where: { id: projectId },
    data: { updatedAt: new Date() },
  });
}

export async function getOwnedProject(slug: string, ownerId: string) {
  return db.project.findFirst({
    where: {
      slug,
      OR: [{ ownerId }, { memberships: { some: { userId: ownerId } } }],
    },
    select: {
      id: true,
      slug: true,
      ownerId: true,
    },
  });
}

export async function getAccessibleProjects(userId: string) {
  return db.project.findMany({
    where: {
      OR: [{ ownerId: userId }, { memberships: { some: { userId } } }],
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      ownerId: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getPendingProjectInvites(email: string) {
  return db.projectInvite.findMany({
    where: {
      email: email.trim().toLowerCase(),
      status: "pending",
    },
    orderBy: [{ createdAt: "desc" }],
    select: {
      id: true,
      email: true,
      createdAt: true,
      project: {
        select: {
          id: true,
          name: true,
          slug: true,
          owner: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      },
      inviter: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
    },
  });
}

export async function getOwnedProjectBoard(slug: string, ownerId: string) {
  return db.project.findFirst({
    where: {
      slug,
      OR: [{ ownerId }, { memberships: { some: { userId: ownerId } } }],
    },
    select: {
      id: true,
      name: true,
      slug: true,
      ownerId: true,
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
      createdAt: true,
      updatedAt: true,
      memberships: {
        orderBy: [{ role: "asc" }, { createdAt: "asc" }],
        select: {
          role: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      },
      invites: {
        where: {
          status: "pending",
        },
        orderBy: [{ createdAt: "desc" }],
        select: {
          id: true,
          email: true,
          createdAt: true,
        },
      },
      savedViews: {
        where: { userId: ownerId },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          name: true,
          searchQuery: true,
          labelFilter: true,
          assigneeFilter: true,
          dueDateFilter: true,
        },
      },
      activityEntries: {
        where: {
          task: {
            is: {
              ...activeTaskFilter,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 18,
        select: {
          id: true,
          actorName: true,
          type: true,
          message: true,
          createdAt: true,
          task: {
            select: {
              id: true,
              title: true,
              column: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      },
      columns: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          name: true,
          order: true,
          tasks: {
            where: activeTaskFilter,
            orderBy: { order: "asc" },
            select: {
              id: true,
              title: true,
              description: true,
              label: true,
              dueDate: true,
              assigneeId: true,
              assignee: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  image: true,
                },
              },
              checklistItems: {
                orderBy: { order: "asc" },
                select: {
                  id: true,
                  title: true,
                  completed: true,
                  order: true,
                },
              },
              comments: {
                orderBy: { createdAt: "asc" },
                select: {
                  id: true,
                  content: true,
                  createdAt: true,
                  author: {
                    select: {
                      id: true,
                      name: true,
                      email: true,
                      image: true,
                    },
                  },
                },
              },
              activityEntries: {
                orderBy: { createdAt: "desc" },
                take: 12,
                select: {
                  id: true,
                  actorName: true,
                  type: true,
                  message: true,
                  createdAt: true,
                },
              },
              order: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      },
      tasks: {
        where: {
          archivedAt: {
            not: null,
          },
        },
        orderBy: [{ archivedAt: "desc" }, { updatedAt: "desc" }],
        select: {
          id: true,
          title: true,
          description: true,
          label: true,
          dueDate: true,
          archivedAt: true,
          assignee: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
          checklistItems: {
            select: {
              id: true,
              completed: true,
            },
          },
          comments: {
            select: {
              id: true,
            },
          },
          column: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });
}
