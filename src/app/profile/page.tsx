import Link from "next/link";

import { AppTopBar } from "@/app/components/app-top-bar";
import { getAppShellData } from "@/lib/app-shell";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

export default async function ProfilePage() {
  const { session, currentUser, latestProject, pendingInvites, projects, ownedProjectsCount, sharedProjectsCount } = await getAppShellData();

  return (
    <main className="min-h-screen bg-stone-950 px-4 py-4 text-stone-50 sm:px-6 lg:pr-4 lg:py-4">
      <AppTopBar
        currentPath="/profile"
        session={session}
        latestProject={latestProject}
        pendingInvites={pendingInvites}
        currentUserName={currentUser?.name}
      />

      <div className="w-full lg:pl-76">
        <div className="min-h-[calc(100vh-2rem)] overflow-hidden rounded-[34px] border border-zinc-800/80 bg-zinc-950/88 shadow-[0_40px_140px_-72px_rgba(251,191,36,0.26)] backdrop-blur">
          <div className="min-h-[calc(100vh-2rem)] overflow-y-auto">
          <section className="grid gap-4 border-b border-zinc-800/70 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:px-6 lg:py-6">
            <article className="rounded-[30px] border border-zinc-800/80 bg-[radial-gradient(circle_at_top_left,rgba(251,191,36,0.15),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(245,158,11,0.08),transparent_30%),linear-gradient(180deg,rgba(24,24,27,0.94),rgba(9,9,11,0.96))] p-6 lg:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-8 items-center rounded-full border border-amber-300/35 bg-amber-300/10 px-3 text-[9px] uppercase tracking-[0.22em] text-amber-100">
                  Profile
                </span>
              </div>

              <h2 className="mt-5 max-w-4xl text-4xl font-semibold tracking-[-0.04em] text-stone-100 sm:text-5xl lg:text-6xl">
                Your account, boards and recent work.
              </h2>

              <p className="mt-5 max-w-2xl text-base leading-7 text-stone-300 lg:text-lg">
                See who you are, what you can access and where to jump back in.
              </p>

              <div className="mt-7 grid gap-3 sm:grid-cols-3">
                <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/68 px-4 py-4">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Accessible boards</p>
                  <p className="mt-2 text-2xl font-semibold text-stone-100">{projects.length}</p>
                </div>
                <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/68 px-4 py-4">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Owned</p>
                  <p className="mt-2 text-2xl font-semibold text-stone-100">{ownedProjectsCount}</p>
                </div>
                <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/68 px-4 py-4">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Shared</p>
                  <p className="mt-2 text-2xl font-semibold text-stone-100">{sharedProjectsCount}</p>
                </div>
              </div>
            </article>

            <aside className="grid gap-4">
              <article className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/62 p-5 shadow-[0_24px_80px_-50px_rgba(0,0,0,0.95)]">
                <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Identity</p>
                {session?.user ? (
                  <div className="mt-4 space-y-3">
                    <p className="text-lg font-semibold text-stone-100">{session.user.name ?? "Unknown user"}</p>
                    <p className="text-sm text-stone-400">{session.user.email ?? "No email returned"}</p>
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/76 px-4 py-3">
                      <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">App presence</p>
                      <p className="mt-2 text-sm text-stone-100">{currentUser ? "Linked to local user record" : "Session exists but local user is missing"}</p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950/76 px-4 py-4 text-sm leading-6 text-stone-400">
                    Sign in to see your account and board summary.
                  </div>
                )}
              </article>

              <article className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/56 p-5">
                <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Quick links</p>
                <div className="mt-4 space-y-3">
                  <Link href="/projects" className="block rounded-3xl border border-zinc-800 bg-zinc-950/72 px-4 py-4 transition hover:border-zinc-600">
                    <p className="text-sm font-medium text-stone-100">Boards</p>
                    <p className="mt-1 text-sm leading-6 text-stone-400">See all boards.</p>
                  </Link>
                  <Link href="/settings" className="block rounded-3xl border border-zinc-800 bg-zinc-950/72 px-4 py-4 transition hover:border-zinc-600">
                    <p className="text-sm font-medium text-stone-100">Invites</p>
                    <p className="mt-1 text-sm leading-6 text-stone-400">Review access and invites.</p>
                  </Link>
                </div>
              </article>
            </aside>
          </section>

          <section className="grid gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:px-6 lg:py-6">
            <article className="rounded-[30px] border border-zinc-800/80 bg-zinc-900/52 p-5 lg:p-6">
              <p className="text-[9px] uppercase tracking-[0.24em] text-stone-500">Recent</p>
              <h3 className="mt-2 text-2xl font-semibold text-stone-100">Recent boards</h3>
              {projects.length > 0 ? (
                <div className="mt-6 space-y-3">
                  {projects.slice(0, 5).map((project) => (
                    <Link
                      key={project.id}
                      href={`/projects/${project.slug}`}
                      className="group flex items-center justify-between gap-4 rounded-[26px] border border-zinc-800/80 bg-zinc-950/72 p-4 transition hover:border-zinc-600 hover:-translate-y-0.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">{project.slug}</p>
                        <h4 className="mt-2 truncate text-lg font-semibold text-stone-100">{project.name}</h4>
                        <p className="mt-2 text-sm text-stone-400">Updated {formatDate(project.updatedAt)}</p>
                      </div>
                      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-200 transition group-hover:text-amber-100">
                        Open
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="mt-6 rounded-[26px] border border-dashed border-zinc-700 bg-zinc-950/42 px-5 py-8">
                  <p className="text-base font-medium text-stone-100">No boards yet</p>
                  <p className="mt-2 text-sm leading-6 text-stone-400">Create or join a board to see it here.</p>
                </div>
              )}
            </article>

            <aside className="rounded-[30px] border border-zinc-800/80 bg-zinc-900/60 p-5 lg:p-6">
              <p className="text-[9px] uppercase tracking-[0.24em] text-stone-500">At a glance</p>
              <div className="mt-4 space-y-3">
                <div className="rounded-3xl border border-zinc-800 bg-zinc-950/72 px-4 py-4">
                  <p className="text-sm font-medium text-stone-100">Pending invites</p>
                  <p className="mt-1 text-sm leading-6 text-stone-400">{pendingInvites.length > 0 ? `${pendingInvites.length} invite${pendingInvites.length === 1 ? "" : "s"} waiting in Settings.` : "No invites waiting."}</p>
                </div>
                <div className="rounded-3xl border border-zinc-800 bg-zinc-950/72 px-4 py-4">
                  <p className="text-sm font-medium text-stone-100">Latest board</p>
                  <p className="mt-1 text-sm leading-6 text-stone-400">{latestProject ? latestProject.name : "No recent board yet."}</p>
                </div>
              </div>
            </aside>
          </section>
        </div>
      </div>
      </div>
    </main>
  );
}
