"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/current-user";
import { ORDER_STEP } from "@/lib/ordering";
import { defaultColumns, slugifyProjectName } from "@/lib/projects";

export async function createProject(formData: FormData) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return;
  }

  const rawName = formData.get("name");
  const projectName = typeof rawName === "string" ? rawName.trim() : "";

  if (!projectName) {
    return;
  }

  const baseSlug = slugifyProjectName(projectName) || `project-${Date.now()}`;
  let slug = baseSlug;
  let suffix = 1;

  while (await db.project.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  const project = await db.project.create({
    data: {
      name: projectName,
      slug,
      ownerId: currentUser.id,
      memberships: {
        create: {
          userId: currentUser.id,
          role: "owner",
        },
      },
    },
    select: {
      id: true,
    },
  });

  await db.column.createMany({
    data: defaultColumns.map((name, index) => ({
      name,
      order: (index + 1) * ORDER_STEP,
      projectId: project.id,
    })),
  });

  revalidatePath("/");
  revalidatePath("/projects");
}
