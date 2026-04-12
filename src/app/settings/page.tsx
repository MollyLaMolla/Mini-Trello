import Link from "next/link";

import { googleAuthEnabled } from "@/auth";
import { acceptProjectInvite, declineProjectInvite } from "@/app/actions/project-invite-actions";
import { AppTopBar } from "@/app/components/app-top-bar";
import { getAppShellData } from "@/lib/app-shell";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

export default async function SettingsPage() {
  const { session, currentUser, projects, pendingInvites, latestProject, ownedProjectsCount } = await getAppShellData();

  return (
    <main className="min-h-screen bg-stone-950 px-4 py-4 text-stone-50 sm:px-6 lg:pr-4 lg:py-4">
      <AppTopBar currentPath="/settings" session={session} latestProject={latestProject} pendingInvites={pendingInvites} currentUserName={currentUser?.name} />

      <div className="w-full lg:pl-76">
        <div className="min-h-[calc(100vh-2rem)] overflow-hidden rounded-[34px] border border-zinc-800/80 bg-zinc-950/88 shadow-[0_40px_140px_-72px_rgba(251,191,36,0.26)] backdrop-blur">
          <div className="min-h-[calc(100vh-2rem)] overflow-y-auto">
          <section className="grid gap-4 border-b border-zinc-800/70 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:px-6 lg:py-6">
            <article className="rounded-[30px] border border-zinc-800/80 bg-[radial-gradient(circle_at_top_left,rgba(251,191,36,0.15),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(245,158,11,0.08),transparent_30%),linear-gradient(180deg,rgba(24,24,27,0.94),rgba(9,9,11,0.96))] p-6 lg:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-8 items-center rounded-full border border-amber-300/35 bg-amber-300/10 px-3 text-[9px] uppercase tracking-[0.22em] text-amber-100">
                  Settings
                </span>
              </div>

              <h2 className="mt-5 max-w-4xl text-4xl font-semibold tracking-[-0.04em] text-stone-100 sm:text-5xl lg:text-6xl">
                Account access and invites in one place.
              </h2>

              <p className="mt-5 max-w-2xl text-base leading-7 text-stone-300 lg:text-lg">
                Review invites, confirm access and keep account details close.
              </p>

              <div className="mt-7 grid gap-3 sm:grid-cols-3">
                <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/68 px-4 py-4">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Pending invites</p>
                  <p className="mt-2 text-2xl font-semibold text-stone-100">{pendingInvites.length}</p>
                </div>
                <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/68 px-4 py-4">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Accessible boards</p>
                  <p className="mt-2 text-2xl font-semibold text-stone-100">{projects.length}</p>
                </div>
                <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/68 px-4 py-4">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Owned boards</p>
                  <p className="mt-2 text-2xl font-semibold text-stone-100">{ownedProjectsCount}</p>
                </div>
              </div>
            </article>

            <aside className="grid gap-4">
              <article className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/62 p-5 shadow-[0_24px_80px_-50px_rgba(0,0,0,0.95)]">
                <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Profile</p>
                {session?.user ? (
                  <div className="mt-4 space-y-3">
                    <p className="text-lg font-semibold text-stone-100">{session.user.name ?? "Unknown user"}</p>
                    <p className="text-sm text-stone-400">{session.user.email ?? "No email returned"}</p>
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/76 px-4 py-3">
                      <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Domain user</p>
                      <p className="mt-2 text-sm text-stone-100">{currentUser ? "Connected" : "Missing from app database"}</p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    <p className="text-lg font-semibold text-stone-100">No active session</p>
                    <p className="text-sm leading-6 text-stone-400">Sign in to review invites and board access.</p>
                    {!googleAuthEnabled ? (
                      <p className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
                        Add AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET to enable the Google login flow.
                      </p>
                    ) : null}
                  </div>
                )}
              </article>

              <article className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/56 p-5">
                <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Current access</p>
                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 px-4 py-3">
                    <p className="text-sm font-medium text-stone-100">Accepted boards</p>
                    <p className="mt-1 text-sm leading-6 text-stone-400">Owned and accepted boards appear in Projects.</p>
                  </div>
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 px-4 py-3">
                    <p className="text-sm font-medium text-stone-100">Pending invites</p>
                    <p className="mt-1 text-sm leading-6 text-stone-400">Accept to join the board right away.</p>
                  </div>
                </div>
              </article>
            </aside>
          </section>

          <section id="invite-inbox" className="grid gap-4 border-b border-zinc-800/70 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:px-6 lg:py-6">
            <article className="rounded-[30px] border border-zinc-800/80 bg-zinc-900/52 p-5 lg:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.24em] text-stone-500">Invite inbox</p>
                  <h3 className="mt-2 text-2xl font-semibold text-stone-100">Pending invites</h3>
                </div>
                {currentUser ? <p className="text-sm text-stone-400">Matched to your signed-in email.</p> : null}
              </div>

              {currentUser ? (
                pendingInvites.length > 0 ? (
                  <div className="mt-6 space-y-3">
                    {pendingInvites.map((invite) => (
                      <article key={invite.id} className="rounded-[26px] border border-zinc-800/80 bg-zinc-950/72 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex h-7 items-center rounded-full border border-zinc-700 bg-zinc-900/80 px-3 text-[9px] uppercase tracking-[0.18em] text-stone-300">
                                {invite.project.slug}
                              </span>
                              <span className="inline-flex h-7 items-center rounded-full border border-zinc-700 bg-zinc-900/80 px-3 text-[9px] uppercase tracking-[0.18em] text-stone-500">
                                Invited {formatDate(invite.createdAt as Date)}
                              </span>
                            </div>
                            <h4 className="mt-4 text-lg font-semibold text-stone-100">{invite.project.name}</h4>
                            <p className="mt-2 text-sm leading-6 text-stone-400">From {invite.inviter.name ?? invite.inviter.email}. Owner: {invite.project.owner.name ?? invite.project.owner.email}.</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <form action={acceptProjectInvite}>
                              <input type="hidden" name="inviteId" value={invite.id} />
                              <button
                                type="submit"
                                className="inline-flex h-10 items-center rounded-full border border-emerald-400/35 bg-emerald-400/10 px-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-100 transition hover:border-emerald-300/55 hover:bg-emerald-400/16"
                              >
                                Accept
                              </button>
                            </form>
                            <form action={declineProjectInvite}>
                              <input type="hidden" name="inviteId" value={invite.id} />
                              <button
                                type="submit"
                                className="inline-flex h-10 items-center rounded-full border border-zinc-700 bg-zinc-900/80 px-4 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
                              >
                                Decline
                              </button>
                            </form>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-[26px] border border-dashed border-zinc-700 bg-zinc-950/42 px-5 py-8">
                    <p className="text-base font-medium text-stone-100">No pending invites</p>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-stone-400">New invites will appear here.</p>
                  </div>
                )
              ) : (
                <div className="mt-6 rounded-[26px] border border-dashed border-zinc-700 bg-zinc-950/42 px-5 py-8">
                  <p className="text-base font-medium text-stone-100">Sign in to review invites</p>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-stone-400">Sign in with the email that received the invite.</p>
                </div>
              )}
            </article>

            <aside className="rounded-[30px] border border-zinc-800/80 bg-zinc-900/60 p-5 lg:p-6">
              <p className="text-[9px] uppercase tracking-[0.24em] text-stone-500">Recent</p>
              <h3 className="mt-2 text-2xl font-semibold text-stone-100">Boards</h3>
              <div className="mt-4 space-y-3">
                {projects.length > 0 ? (
                  projects.slice(0, 4).map((project) => (
                    <Link
                      key={project.id}
                      href={`/projects/${project.slug}`}
                      className="block rounded-3xl border border-zinc-800 bg-zinc-950/72 px-4 py-4 transition hover:border-zinc-600"
                    >
                      <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">{project.slug}</p>
                      <p className="mt-2 text-base font-semibold text-stone-100">{project.name}</p>
                      <p className="mt-1 text-sm text-stone-400">Updated {formatDate(project.updatedAt)}</p>
                    </Link>
                  ))
                ) : (
                  <div className="rounded-3xl border border-zinc-800 bg-zinc-950/72 px-4 py-4">
                    <p className="text-sm leading-6 text-stone-400">Your recent boards will appear here.</p>
                  </div>
                )}
              </div>
            </aside>
          </section>
        </div>
      </div>
      </div>
    </main>
  );
}
