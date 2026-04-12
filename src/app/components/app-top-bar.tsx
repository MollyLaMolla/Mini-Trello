import Link from "next/link";
import type { Session } from "next-auth";

import { googleAuthEnabled, signIn, signOut } from "@/auth";
import { acceptProjectInvite, declineProjectInvite } from "@/app/actions/project-invite-actions";
import type { AppShellInvite } from "@/lib/app-shell";

type AppTopBarProps = {
  currentPath: "/" | "/projects" | "/settings" | "/profile";
  session: Session | null;
  latestProject: {
    slug: string;
    name: string;
  } | null;
  pendingInvites: AppShellInvite[];
  currentUserName?: string | null;
};

type IconProps = {
  className?: string;
};

function IconBase({ className, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function HomeIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M4 11.5L12 5l8 6.5" />
      <path d="M6.5 10.5V19h11v-8.5" />
    </IconBase>
  );
}

function BoardIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <path d="M9 5v14" />
      <path d="M15 9v6" />
    </IconBase>
  );
}

function SettingsIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19 12a7 7 0 0 0-.09-1.1l2.02-1.57-2-3.46-2.42.72a7.42 7.42 0 0 0-1.9-1.1L14.3 3h-4.6l-.32 2.49a7.42 7.42 0 0 0-1.9 1.1l-2.42-.72-2 3.46 2.02 1.57A7 7 0 0 0 5 12c0 .37.03.74.09 1.1l-2.02 1.57 2 3.46 2.42-.72c.58.46 1.22.83 1.9 1.1L9.7 21h4.6l.32-2.49a7.42 7.42 0 0 0 1.9-1.1l2.42.72 2-3.46-2.02-1.57c.06-.36.09-.73.09-1.1Z" />
    </IconBase>
  );
}

function ProfileIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="12" cy="9.5" r="3" />
      <path d="M6.5 19c1.3-2.8 3.2-4.2 5.5-4.2s4.2 1.4 5.5 4.2" />
      <circle cx="12" cy="12" r="8" />
    </IconBase>
  );
}

function BellIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M8 17h8" />
      <path d="M10 20h4" />
      <path d="M6 17V11a6 6 0 1 1 12 0v6" />
    </IconBase>
  );
}

function ArrowUpRightIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M8 16L16 8" />
      <path d="M10 8h6v6" />
    </IconBase>
  );
}

const NAV_ITEMS: Array<{ href: AppTopBarProps["currentPath"]; label: string; icon: (props: IconProps) => React.ReactNode }> = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/projects", label: "Projects", icon: BoardIcon },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
  { href: "/profile", label: "Profile", icon: ProfileIcon },
];

export function AppTopBar({ currentPath, session, latestProject, pendingInvites, currentUserName }: AppTopBarProps) {
  const pendingInvitesCount = pendingInvites.length;
  const primaryInvite = pendingInvites[0] ?? null;

  return (
    <aside className="w-full shrink-0 border-b border-zinc-800/70 bg-zinc-950/94 lg:fixed lg:bottom-4 lg:left-4 lg:top-4 lg:z-30 lg:w-72 lg:overflow-hidden lg:rounded-[30px] lg:border lg:border-zinc-800/80 lg:bg-zinc-950/96 lg:shadow-[0_30px_100px_-58px_rgba(0,0,0,0.96)]">
      <div className="flex h-full flex-col">
        <div className="border-b border-zinc-800/70 px-4 py-4 lg:px-5 lg:py-5">
          <p className="text-[9px] uppercase tracking-[0.3em] text-amber-300">Mini Trello</p>
          <h1 className="mt-2 text-base font-semibold text-stone-100">Workspace navigation</h1>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 lg:px-5">
          <section>
            <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Navigate</p>
            <nav className="mt-3 space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const isActive = item.href === currentPath;
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex h-11 items-center justify-between rounded-2xl border px-3.5 text-[10px] uppercase tracking-[0.16em] transition ${
                      isActive
                        ? "border-amber-300/55 bg-amber-300/10 text-amber-100 shadow-[0_0_0_1px_rgba(251,191,36,0.08)]"
                        : "border-zinc-800 bg-zinc-900/72 text-stone-300 hover:border-zinc-600 hover:text-stone-100"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border ${isActive ? "border-amber-300/30 bg-amber-300/10" : "border-zinc-700 bg-zinc-900/86"}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span>{item.label}</span>
                    </span>
                    <span className="inline-flex items-center gap-2">
                      {item.href === "/settings" && pendingInvitesCount > 0 ? (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-amber-300 px-1.5 text-[8px] font-semibold tracking-normal text-stone-950">
                          {pendingInvitesCount}
                        </span>
                      ) : null}
                      <ArrowUpRightIcon className={`h-3.5 w-3.5 ${isActive ? "text-amber-200" : "text-stone-500"}`} />
                    </span>
                  </Link>
                );
              })}
            </nav>
          </section>

          <section className="mt-5">
            <details className="group rounded-2xl border border-zinc-800 bg-zinc-900/58" open>
              <summary className="flex list-none items-center justify-between gap-3 px-3.5 py-3 text-[9px] uppercase tracking-[0.22em] text-stone-500">
                <span>Quick access</span>
                <ArrowUpRightIcon className="h-3.5 w-3.5 transition group-open:rotate-45" />
              </summary>
              <div className="border-t border-zinc-800 px-3.5 py-3">
                {latestProject ? (
                  <Link
                    href={`/projects/${latestProject.slug}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/76 px-3.5 py-3 transition hover:border-zinc-600"
                  >
                    <div className="min-w-0">
                      <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Latest board</p>
                      <p className="mt-1 truncate text-sm font-medium text-stone-100">{latestProject.name}</p>
                    </div>
                    <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0 text-stone-500" />
                  </Link>
                ) : (
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/76 px-3.5 py-3 text-sm leading-6 text-stone-400">
                    No recent board yet.
                  </div>
                )}
              </div>
            </details>
          </section>

          <section className="mt-5">
            <details className="group rounded-2xl border border-zinc-800 bg-zinc-900/58" open={pendingInvitesCount > 0}>
              <summary className="flex list-none items-center justify-between gap-3 px-3.5 py-3 text-[9px] uppercase tracking-[0.22em] text-stone-500">
                <span>Notifications</span>
                <span className="inline-flex items-center gap-2">
                  {pendingInvitesCount > 0 ? (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-amber-300 px-1.5 text-[8px] font-semibold tracking-normal text-stone-950">
                      {pendingInvitesCount}
                    </span>
                  ) : null}
                  <ArrowUpRightIcon className="h-3.5 w-3.5 transition group-open:rotate-45" />
                </span>
              </summary>
              <div className="border-t border-zinc-800 px-3.5 py-3">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex h-7 w-7 items-center justify-center rounded-xl border ${primaryInvite ? "border-amber-300/30 bg-amber-300/10 text-amber-100" : "border-zinc-700 bg-zinc-900/86 text-stone-400"}`}>
                    <BellIcon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-stone-100">{pendingInvitesCount > 0 ? `${pendingInvitesCount} pending invite${pendingInvitesCount === 1 ? "" : "s"}` : "No pending invites"}</p>
                    <p className="text-xs text-stone-500">{primaryInvite ? primaryInvite.project.name : "Nothing needs action right now."}</p>
                  </div>
                </div>

                {primaryInvite ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <form action={acceptProjectInvite}>
                      <input type="hidden" name="inviteId" value={primaryInvite.id} />
                      <button
                        type="submit"
                        className="inline-flex h-8 items-center rounded-full border border-emerald-400/35 bg-emerald-400/10 px-3 text-[9px] font-semibold uppercase tracking-[0.16em] text-emerald-100 transition hover:border-emerald-300/55 hover:bg-emerald-400/16"
                      >
                        Accept
                      </button>
                    </form>
                    <form action={declineProjectInvite}>
                      <input type="hidden" name="inviteId" value={primaryInvite.id} />
                      <button
                        type="submit"
                        className="inline-flex h-8 items-center rounded-full border border-zinc-700 bg-zinc-900/80 px-3 text-[9px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
                      >
                        Decline
                      </button>
                    </form>
                    <Link
                      href="/settings#invite-inbox"
                      className="inline-flex h-8 items-center rounded-full border border-zinc-700 bg-zinc-900/80 px-3 text-[9px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
                    >
                      Inbox
                    </Link>
                  </div>
                ) : null}
              </div>
            </details>
          </section>
        </div>

        <div className="border-t border-zinc-800/70 px-4 py-4 lg:px-5">
          {session?.user ? (
            <>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/76 px-3.5 py-3">
                <p className="truncate text-sm font-medium text-stone-100">{currentUserName ?? session.user.name ?? "Unknown user"}</p>
                <p className="mt-0.5 truncate text-xs text-stone-500">{session.user.email ?? "No email returned"}</p>
              </div>
              <form
                action={async () => {
                  "use server";

                  await signOut({ redirectTo: "/" });
                }}
                className="mt-3"
              >
                <button
                  type="submit"
                  className="inline-flex h-10 w-full items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/72 px-4 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : googleAuthEnabled ? (
            <form
              action={async () => {
                "use server";

                await signIn("google", { redirectTo: currentPath });
              }}
            >
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center rounded-full border border-amber-300 bg-amber-300 px-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-950 transition hover:bg-amber-200 hover:border-amber-200"
              >
                Sign in with Google
              </button>
            </form>
          ) : (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/76 px-4 py-4 text-sm leading-6 text-stone-400">
              Add Google auth env vars to enable the login flow from the sidebar.
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
