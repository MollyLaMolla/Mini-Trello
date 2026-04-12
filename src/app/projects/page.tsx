import Link from "next/link";

import { googleAuthEnabled } from "@/auth";
import { createProject } from "@/app/actions/project-actions";
import { AppTopBar } from "@/app/components/app-top-bar";
import { getAppShellData } from "@/lib/app-shell";

function formatProjectDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

export default async function ProjectsDashboardPage() {
  const { session, currentUser, projects, pendingInvites, latestProject } = await getAppShellData();
  const ownedProjects = currentUser ? projects.filter((project) => project.ownerId === currentUser.id) : [];
  const sharedProjects = currentUser ? projects.filter((project) => project.ownerId !== currentUser.id) : [];

  return (
    <main className="min-h-screen bg-stone-950 px-4 py-4 text-stone-50 sm:px-6 lg:pr-4 lg:py-4">
      <AppTopBar currentPath="/projects" session={session} latestProject={latestProject} pendingInvites={pendingInvites} currentUserName={currentUser?.name} />

      <div className="w-full lg:pl-76">
        <div className="min-h-[calc(100vh-2rem)] overflow-hidden rounded-[34px] border border-zinc-800/80 bg-zinc-950/88 shadow-[0_40px_140px_-72px_rgba(251,191,36,0.26)] backdrop-blur">
          <div className="min-h-[calc(100vh-2rem)] overflow-y-auto">
          <section className="grid gap-4 border-b border-zinc-800/70 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:px-6 lg:py-6">
            <article className="rounded-[30px] border border-zinc-800/80 bg-[radial-gradient(circle_at_top_left,rgba(251,191,36,0.15),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(245,158,11,0.08),transparent_30%),linear-gradient(180deg,rgba(24,24,27,0.94),rgba(9,9,11,0.96))] p-6 lg:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-8 items-center rounded-full border border-amber-300/35 bg-amber-300/10 px-3 text-[9px] uppercase tracking-[0.22em] text-amber-100">
                  Projects
                </span>
              </div>

              <h2 className="mt-5 max-w-4xl text-4xl font-semibold tracking-[-0.04em] text-stone-100 sm:text-5xl lg:text-6xl">
                All your boards, one dashboard.
              </h2>

              <p className="mt-5 max-w-2xl text-base leading-7 text-stone-300 lg:text-lg">
                Open recent work, split owned from shared boards, and create a new board fast.
              </p>

              <div className="mt-7 grid gap-3 sm:grid-cols-3">
                <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/68 px-4 py-4">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Total boards</p>
                  <p className="mt-2 text-2xl font-semibold text-stone-100">{projects.length}</p>
                </div>
                <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/68 px-4 py-4">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Owned</p>
                  <p className="mt-2 text-2xl font-semibold text-stone-100">{ownedProjects.length}</p>
                </div>
                <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/68 px-4 py-4">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Shared</p>
                  <p className="mt-2 text-2xl font-semibold text-stone-100">{sharedProjects.length}</p>
                </div>
              </div>
            </article>

            <aside className="grid gap-4">
              <article className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/62 p-5 shadow-[0_24px_80px_-50px_rgba(0,0,0,0.95)]">
                <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Session</p>
                {session?.user ? (
                  <div className="mt-4 space-y-3">
                    <p className="text-lg font-semibold text-stone-100">{session.user.name ?? "Unknown user"}</p>
                    <p className="text-sm text-stone-400">{session.user.email ?? "No email returned"}</p>
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/76 px-4 py-3">
                      <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Latest activity</p>
                      <p className="mt-2 text-sm text-stone-100">
                        {latestProject ? `${latestProject.name} updated ${formatProjectDate(latestProject.updatedAt)}` : "No boards created yet"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    <p className="text-lg font-semibold text-stone-100">No active session</p>
                    <p className="text-sm leading-6 text-stone-400">Sign in to see boards and create new ones.</p>
                    {!googleAuthEnabled ? (
                      <p className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
                        Add AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET to enable the Google login flow.
                      </p>
                    ) : null}
                  </div>
                )}
              </article>

              <article className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/56 p-5">
                <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Create board</p>
                <h3 className="mt-2 text-2xl font-semibold text-stone-100">Create a board</h3>
                <p className="mt-3 text-sm leading-6 text-stone-400">Name it and jump in.</p>

                {currentUser ? (
                  <form action={createProject} className="mt-6 space-y-4">
                    <label className="block space-y-2">
                      <span className="text-[10px] uppercase tracking-[0.16em] text-stone-400">Board name</span>
                      <input
                        name="name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={60}
                        placeholder="Weekly planning"
                        className="h-12 w-full rounded-3xl border border-zinc-700 bg-zinc-950/82 px-4 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                      />
                    </label>

                    <button
                      type="submit"
                      className="inline-flex h-11 items-center rounded-full border border-amber-300 bg-amber-300 px-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-950 transition hover:bg-amber-200 hover:border-amber-200"
                    >
                      Create board
                    </button>
                  </form>
                ) : (
                  <div className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-950/72 px-4 py-4">
                    <p className="text-sm leading-6 text-stone-400">Sign in to create a board.</p>
                  </div>
                )}
              </article>
            </aside>
          </section>

          <section className="grid gap-4 border-b border-zinc-800/70 px-4 py-4 lg:grid-cols-2 lg:px-6 lg:py-6">
            <article className="rounded-[30px] border border-zinc-800/80 bg-zinc-900/52 p-5 lg:p-6">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.24em] text-stone-500">Owned boards</p>
                  <h3 className="mt-2 text-2xl font-semibold text-stone-100">Boards you control directly</h3>
                </div>
              </div>

              {currentUser ? (
                ownedProjects.length > 0 ? (
                  <div className="mt-6 space-y-3">
                    {ownedProjects.map((project) => (
                      <Link
                        key={project.id}
                        href={`/projects/${project.slug}`}
                        className="group flex items-center justify-between gap-4 rounded-[26px] border border-zinc-800/80 bg-zinc-950/70 p-4 transition hover:border-zinc-600 hover:-translate-y-0.5"
                      >
                        <div className="min-w-0">
                          <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">{project.slug}</p>
                          <h4 className="mt-2 truncate text-lg font-semibold text-stone-100">{project.name}</h4>
                          <p className="mt-2 text-sm text-stone-400">Updated {formatProjectDate(project.updatedAt)}</p>
                        </div>
                        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-200 transition group-hover:text-amber-100">
                          Open
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-[26px] border border-dashed border-zinc-700 bg-zinc-950/42 px-5 py-8">
                    <p className="text-base font-medium text-stone-100">No owned boards yet</p>
                    <p className="mt-2 text-sm leading-6 text-stone-400">Create one to get started.</p>
                  </div>
                )
              ) : (
                <div className="mt-6 rounded-[26px] border border-dashed border-zinc-700 bg-zinc-950/42 px-5 py-8">
                  <p className="text-base font-medium text-stone-100">Sign in to load your boards</p>
                  <p className="mt-2 text-sm leading-6 text-stone-400">Your boards appear here after sign-in.</p>
                </div>
              )}
            </article>

            <article className="rounded-[30px] border border-zinc-800/80 bg-zinc-900/52 p-5 lg:p-6">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.24em] text-stone-500">Shared boards</p>
                  <h3 className="mt-2 text-2xl font-semibold text-stone-100">Boards shared with you</h3>
                </div>
              </div>

              {currentUser ? (
                sharedProjects.length > 0 ? (
                  <div className="mt-6 space-y-3">
                    {sharedProjects.map((project) => (
                      <Link
                        key={project.id}
                        href={`/projects/${project.slug}`}
                        className="group flex items-center justify-between gap-4 rounded-[26px] border border-zinc-800/80 bg-zinc-950/70 p-4 transition hover:border-zinc-600 hover:-translate-y-0.5"
                      >
                        <div className="min-w-0">
                          <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">{project.slug}</p>
                          <h4 className="mt-2 truncate text-lg font-semibold text-stone-100">{project.name}</h4>
                          <p className="mt-2 text-sm text-stone-400">Updated {formatProjectDate(project.updatedAt)}</p>
                        </div>
                        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-200 transition group-hover:text-sky-100">
                          Open
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-[26px] border border-dashed border-zinc-700 bg-zinc-950/42 px-5 py-8">
                    <p className="text-base font-medium text-stone-100">No shared boards right now</p>
                    <p className="mt-2 text-sm leading-6 text-stone-400">Shared boards will appear here.</p>
                  </div>
                )
              ) : (
                <div className="mt-6 rounded-[26px] border border-dashed border-zinc-700 bg-zinc-950/42 px-5 py-8">
                  <p className="text-base font-medium text-stone-100">Sign in to see shared boards</p>
                  <p className="mt-2 text-sm leading-6 text-stone-400">Shared boards appear here after sign-in.</p>
                </div>
              )}
            </article>
          </section>

        </div>
      </div>
      </div>
    </main>
  );
}