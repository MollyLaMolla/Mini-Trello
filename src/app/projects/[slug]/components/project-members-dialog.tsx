"use client";

import { useEffect, useRef, useState } from "react";

import { cancelProjectInvite, inviteProjectMember, removeProjectMember } from "../actions";
import { LoaderIcon, PlusIcon, TrashIcon, UserCircleIcon } from "./icons";
import { LocalizedDateText } from "./localized-date-text";
import { markLocalRealtimeMutation } from "./local-realtime-mutation";
import { SubmitButton } from "./submit-button";
import { showToast } from "./toast-events";
import type { BoardMember, BoardProjectInvite } from "./types";

type ProjectMembersDialogProps = {
  open: boolean;
  onClose: () => void;
  projectSlug: string;
  members: BoardMember[];
  pendingInvites: BoardProjectInvite[];
  currentUserId: string;
};

export function ProjectMembersDialog({ open, onClose, projectSlug, members, pendingInvites, currentUserId }: ProjectMembersDialogProps) {
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingMemberId, setPendingMemberId] = useState<string | null>(null);
  const [pendingInviteId, setPendingInviteId] = useState<string | null>(null);
  const canManageMembers = members.some((member) => member.id === currentUserId && member.role === "owner");

  useEffect(() => {
    if (!open) {
      return;
    }

    const documentElement = document.documentElement;
    const previousBodyOverflow = document.body.style.overflow;
    const previousDocumentOverflow = documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    documentElement.style.overflow = "hidden";

    const animationFrameId = window.requestAnimationFrame(() => {
      emailInputRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      documentElement.style.overflow = previousDocumentOverflow;
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  async function handleInviteMember(formData: FormData) {
    try {
      await inviteProjectMember(formData);
      showToast({ title: "Invite sent", description: "The collaborator can accept it from the settings page.", variant: "success" });
    } catch {
      showToast({ title: "Invite not sent", description: "Something went wrong while creating the invite.", variant: "error" });
    }
  }

  async function handleRemoveMember(memberUserId: string) {
    const formData = new FormData();
    formData.set("projectSlug", projectSlug);
    formData.set("memberUserId", memberUserId);

    try {
      markLocalRealtimeMutation();
      setPendingMemberId(memberUserId);
      await removeProjectMember(formData);
      showToast({ title: "Member removed", description: "The member no longer has access to this board.", variant: "success" });
    } catch {
      showToast({ title: "Member not removed", description: "Something went wrong while removing the member.", variant: "error" });
    } finally {
      setPendingMemberId(null);
    }
  }

  async function handleCancelInvite(inviteId: string) {
    const formData = new FormData();
    formData.set("projectSlug", projectSlug);
    formData.set("inviteId", inviteId);

    try {
      markLocalRealtimeMutation();
      setPendingInviteId(inviteId);
      await cancelProjectInvite(formData);
      showToast({ title: "Invite canceled", description: "The pending invite was withdrawn.", variant: "success" });
    } catch {
      showToast({ title: "Invite not canceled", description: "Something went wrong while canceling the invite.", variant: "error" });
    } finally {
      setPendingInviteId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-zinc-950/78 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex h-full items-center justify-center p-4 pointer-events-none">
        <div className="pointer-events-auto box-border flex h-full max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] border border-zinc-700 bg-zinc-900/96 shadow-[0_36px_110px_-58px_rgba(0,0,0,1)]">
          <div className="shrink-0 border-b border-zinc-700/80 px-4 pb-4 pt-4 lg:px-5 lg:pb-4 lg:pt-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-[9px] uppercase tracking-[0.24em] text-stone-500">Project members</p>
                <p className="mt-2 text-sm text-stone-400">Add collaborators by email and assign cards to real project members.</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 shrink-0 items-center rounded-full border border-zinc-700 bg-zinc-800/75 px-3 text-[9px] font-medium uppercase tracking-[0.18em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
              >
                Close
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4 lg:px-5 lg:pb-5">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
              <div className="space-y-4">
                <section className="rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4">
                  <div className="flex items-center gap-2">
                    <UserCircleIcon className="h-4 w-4 text-amber-300" />
                    <p className="text-sm font-semibold text-stone-100">Board team</p>
                  </div>

                  <div className="mt-3 space-y-2">
                    {members.map((member) => (
                      <div key={member.id} className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-700 bg-zinc-900/70 px-3 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-stone-100">{member.name ?? member.email}</p>
                          <p className="truncate text-xs text-stone-500">{member.email}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full border border-zinc-600 bg-zinc-800/70 px-2 py-1 text-[9px] uppercase tracking-[0.18em] text-stone-300">
                            {member.role === "owner" ? "Owner" : "Member"}
                          </span>
                          {canManageMembers && member.role !== "owner" ? (
                            <button
                              type="button"
                              disabled={pendingMemberId === member.id}
                              onClick={() => void handleRemoveMember(member.id)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 text-stone-500 transition hover:border-red-500/35 hover:text-red-200"
                            >
                              {pendingMemberId === member.id ? <LoaderIcon className="h-3.5 w-3.5 animate-spin" /> : <TrashIcon className="h-3.5 w-3.5" />}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {canManageMembers ? (
                  <section className="rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4">
                    <div className="flex items-center gap-2">
                      <PlusIcon className="h-4 w-4 text-sky-300" />
                      <p className="text-sm font-semibold text-stone-100">Pending invites</p>
                    </div>

                    {pendingInvites.length > 0 ? (
                      <div className="mt-3 space-y-2">
                        {pendingInvites.map((invite) => (
                          <div key={invite.id} className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-700 bg-zinc-900/70 px-3 py-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-stone-100">{invite.email}</p>
                              <p className="truncate text-xs text-stone-500">
                                Invited <LocalizedDateText value={invite.createdAt} options={{ dateStyle: "medium" }} />
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={pendingInviteId === invite.id}
                              onClick={() => void handleCancelInvite(invite.id)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 text-stone-500 transition hover:border-red-500/35 hover:text-red-200"
                            >
                              {pendingInviteId === invite.id ? <LoaderIcon className="h-3.5 w-3.5 animate-spin" /> : <TrashIcon className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm leading-6 text-stone-400">No pending invites. New invitations will appear here until they are accepted or canceled.</p>
                    )}
                  </section>
                ) : null}

                {canManageMembers ? (
                  <form action={handleInviteMember} className="rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4 space-y-4">
                    <input type="hidden" name="projectSlug" value={projectSlug} />
                    <div>
                      <p className="text-sm font-semibold text-stone-100">Invite collaborator</p>
                      <p className="mt-1 text-sm text-stone-400">Send an email-based invite. Existing users can accept it from their settings page.</p>
                    </div>
                    <label className="block space-y-2">
                      <span className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Email</span>
                      <input
                        ref={emailInputRef}
                        name="email"
                        type="email"
                        required
                        placeholder="teammate@example.com"
                        className="w-full rounded-2xl border border-zinc-700 bg-zinc-900/92 px-4 py-3 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                      />
                    </label>
                    <SubmitButton
                      idleLabel="Send invite"
                      pendingLabel="Sending..."
                      className="h-10 rounded-full bg-zinc-100 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-950 transition hover:bg-white disabled:opacity-70"
                    >
                      <PlusIcon className="h-4 w-4" />
                    </SubmitButton>
                  </form>
                ) : null}
              </div>

              <aside className="space-y-3">
                <div className="rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4 text-sm text-stone-400">
                  <p className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Access</p>
                  <p className="mt-3 leading-6">
                    Members can open the board, update cards and be selected as assignees. Only the owner can send invites, cancel pending invites or remove collaborators.
                  </p>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
