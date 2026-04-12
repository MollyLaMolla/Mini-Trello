"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/current-user";
import { touchProject } from "@/lib/projects";

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function revalidateInviteSurfaces(projectSlug: string) {
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/settings");
  revalidatePath(`/projects/${projectSlug}`);
}

async function requireInviteRecipientContext(inviteId: string) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/");
  }

  const invite = await db.projectInvite.findFirst({
    where: {
      id: inviteId,
      email: currentUser.email.toLowerCase(),
      status: "pending",
    },
    select: {
      id: true,
      projectId: true,
      project: {
        select: {
          slug: true,
        },
      },
    },
  });

  return { currentUser, invite };
}

export async function acceptProjectInvite(formData: FormData) {
  const inviteId = getString(formData, "inviteId");

  if (!inviteId) {
    return;
  }

  const { currentUser, invite } = await requireInviteRecipientContext(inviteId);

  if (!invite) {
    return;
  }

  const membership = await db.projectMembership.findFirst({
    where: {
      projectId: invite.projectId,
      userId: currentUser.id,
    },
    select: {
      id: true,
    },
  });

  if (!membership) {
    await db.projectMembership.create({
      data: {
        projectId: invite.projectId,
        userId: currentUser.id,
        role: "member",
      },
    });
  }

  await db.projectInvite.update({
    where: { id: invite.id },
    data: {
      status: "accepted",
      respondedAt: new Date(),
    },
  });

  await touchProject(invite.projectId);
  revalidateInviteSurfaces(invite.project.slug);
}

export async function declineProjectInvite(formData: FormData) {
  const inviteId = getString(formData, "inviteId");

  if (!inviteId) {
    return;
  }

  const { invite } = await requireInviteRecipientContext(inviteId);

  if (!invite) {
    return;
  }

  await db.projectInvite.update({
    where: { id: invite.id },
    data: {
      status: "declined",
      respondedAt: new Date(),
    },
  });

  await touchProject(invite.projectId);
  revalidateInviteSurfaces(invite.project.slug);
}
