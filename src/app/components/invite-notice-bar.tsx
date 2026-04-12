import Link from "next/link";

import { acceptProjectInvite, declineProjectInvite } from "@/app/actions/project-invite-actions";
import type { AppShellInvite } from "@/lib/app-shell";

type InviteNoticeBarProps = {
  pendingInvites: AppShellInvite[];
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

export function InviteNoticeBar({ pendingInvites }: InviteNoticeBarProps) {
  if (pendingInvites.length === 0) {
    return null;
  }

  const [primaryInvite, ...otherInvites] = pendingInvites;

  return (
    <section className="border-b border-amber-300/18 bg-[linear-gradient(180deg,rgba(251,191,36,0.08),rgba(251,191,36,0.03))] px-4 py-3 lg:px-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-7 items-center rounded-full border border-amber-300/35 bg-amber-300/10 px-3 text-[9px] uppercase tracking-[0.22em] text-amber-100">
              Notifications
            </span>
            <span className="inline-flex h-7 items-center rounded-full border border-zinc-700 bg-zinc-900/72 px-3 text-[9px] uppercase tracking-[0.18em] text-stone-300">
              {pendingInvites.length} invite{pendingInvites.length === 1 ? "" : "s"} waiting
            </span>
          </div>
          <p className="mt-3 text-sm font-medium text-stone-100">
            You were invited to {primaryInvite.project.name} by {primaryInvite.inviter.name ?? primaryInvite.inviter.email}.
          </p>
          <p className="mt-1 text-sm leading-6 text-stone-400">
            Invited {formatDate(primaryInvite.createdAt)}. Accept here or open the full inbox in Settings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form action={acceptProjectInvite}>
            <input type="hidden" name="inviteId" value={primaryInvite.id} />
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-full border border-emerald-400/35 bg-emerald-400/10 px-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-100 transition hover:border-emerald-300/55 hover:bg-emerald-400/16"
            >
              Accept invite
            </button>
          </form>
          <form action={declineProjectInvite}>
            <input type="hidden" name="inviteId" value={primaryInvite.id} />
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-full border border-zinc-700 bg-zinc-900/80 px-4 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
            >
              Decline
            </button>
          </form>
          <Link
            href="/settings#invite-inbox"
            className="inline-flex h-10 items-center rounded-full border border-zinc-700 bg-zinc-900/80 px-4 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
          >
            Open inbox
          </Link>
        </div>
      </div>

      {otherInvites.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-stone-400">
          {otherInvites.slice(0, 3).map((invite) => (
            <span key={invite.id} className="inline-flex h-8 items-center rounded-full border border-zinc-700 bg-zinc-900/72 px-3">
              {invite.project.name}
            </span>
          ))}
          {otherInvites.length > 3 ? <span>+{otherInvites.length - 3} more</span> : null}
        </div>
      ) : null}
    </section>
  );
}
