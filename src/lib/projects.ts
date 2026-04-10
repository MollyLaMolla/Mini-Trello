import { db } from "@/lib/db";

export const defaultColumns = ["To do", "In progress", "Done"] as const;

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
    where: { slug, ownerId },
    select: {
      id: true,
      slug: true,
    },
  });
}

export async function getOwnedProjectBoard(slug: string, ownerId: string) {
  return db.project.findFirst({
    where: { slug, ownerId },
    select: {
      id: true,
      name: true,
      slug: true,
      createdAt: true,
      updatedAt: true,
      columns: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          name: true,
          order: true,
          tasks: {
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
              order: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      },
    },
  });
}
