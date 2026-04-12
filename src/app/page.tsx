import Link from "next/link";

import { googleAuthEnabled, signIn } from "@/auth";
import { createProject } from "@/app/actions/project-actions";
import { AppTopBar } from "@/app/components/app-top-bar";
import { getAppShellData } from "@/lib/app-shell";

const featureCards = [
  {
    eyebrow: "Boards",
    title: "Private by default",
    description: "Boards stay limited to owners and invited members.",
  },
  {
    eyebrow: "Cards",
    title: "Details stay together",
    description: "Descriptions, checklists, comments and activity live in one place.",
  },
  {
    eyebrow: "Activity",
    title: "Short, useful history",
    description: "Activity stays trimmed to the latest 18 updates.",
  },
  {
    eyebrow: "Realtime",
    title: "Live updates",
    description: "Board changes stay in sync while people work together.",
  },
];

function formatProjectDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

export default async function Home() {
  const { session, currentUser, projects, pendingInvites, ownedProjectsCount, sharedProjectsCount, latestProject } = await getAppShellData();

  return (
    <main className="min-h-screen bg-stone-950 px-4 py-4 text-stone-50 sm:px-6 lg:pr-4 lg:py-4">
      <AppTopBar currentPath="/" session={session} latestProject={latestProject} pendingInvites={pendingInvites} currentUserName={currentUser?.name} />

      <div className="w-full lg:pl-76">
        <div className="min-h-[calc(100vh-2rem)] overflow-hidden rounded-[34px] border border-zinc-800/80 bg-zinc-950/88 shadow-[0_40px_140px_-72px_rgba(251,191,36,0.26)] backdrop-blur">
          <div className="min-h-[calc(100vh-2rem)] overflow-y-auto">
          <section className="grid gap-4 border-b border-zinc-800/70 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:px-6 lg:py-6">
            <article className="relative overflow-hidden rounded-[30px] border border-zinc-800/80 bg-[radial-gradient(circle_at_top_left,rgba(251,191,36,0.16),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(245,158,11,0.1),transparent_28%),linear-gradient(180deg,rgba(39,39,42,0.94),rgba(9,9,11,0.96))] p-6 lg:p-8">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-8 items-center rounded-full border border-amber-300/35 bg-amber-300/10 px-3 text-[9px] uppercase tracking-[0.22em] text-amber-100">
                    Home base
                  </span>
                </div>

                <h2 className="mt-5 max-w-4xl text-4xl font-semibold tracking-[-0.04em] text-stone-100 sm:text-5xl lg:text-6xl">
                  Boards, projects and recent work in one place.
                </h2>

                <p className="mt-5 max-w-2xl text-base leading-7 text-stone-300 lg:text-lg">
                  Open your latest board, create a new one, or jump into shared work.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {latestProject ? (
                    <Link
                      href={`/projects/${latestProject.slug}`}
                      className="inline-flex h-11 items-center rounded-full border border-amber-300 bg-amber-300 px-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-950! transition hover:border-amber-200 hover:bg-amber-200"
                    >
                      Open {latestProject.name}
                    </Link>
                  ) : currentUser ? (
                    <span className="inline-flex h-11 items-center rounded-full border border-zinc-700 bg-zinc-900/76 px-5 text-[10px] uppercase tracking-[0.16em] text-stone-300">
                      Create your first board
                    </span>
                  ) : googleAuthEnabled ? (
                    <form
                      action={async () => {
                        "use server";

                        await signIn("google", { redirectTo: "/" });
                      }}
                    >
                      <button
                        type="submit"
                        className="inline-flex h-11 items-center rounded-full border border-amber-300 bg-amber-300 px-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-950 transition hover:bg-amber-200 hover:border-amber-200"
                      >
                        Start with Google
                      </button>
                    </form>
                  ) : (
                    <span className="inline-flex h-11 items-center rounded-full border border-zinc-700 bg-zinc-900/76 px-5 text-[10px] uppercase tracking-[0.16em] text-stone-300">
                      Enable Google login
                    </span>
                  )}

                  <Link
                    href="/projects"
                    className="inline-flex h-11 items-center rounded-full border border-zinc-700 bg-zinc-900/72 px-5 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
                  >
                    Boards
                  </Link>
                </div>
              </div>
            </article>

            <aside className="grid gap-4">
              <article className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/62 p-5 shadow-[0_24px_80px_-50px_rgba(0,0,0,0.95)]">
                <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Session</p>
                {session?.user ? (
                  <div className="mt-4 space-y-4">
                    <div>
                      <p className="text-lg font-semibold text-stone-100">{session.user.name ?? "Unknown user"}</p>
                      <p className="mt-1 text-sm text-stone-400">{session.user.email ?? "No email returned"}</p>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
                      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/76 px-3 py-3">
                        <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Domain user</p>
                        <p className="mt-2 text-sm font-medium text-stone-100">{currentUser ? "Connected" : "Missing"}</p>
                      </div>
                      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/76 px-3 py-3">
                        <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Owned boards</p>
                        <p className="mt-2 text-sm font-medium text-stone-100">{ownedProjectsCount}</p>
                      </div>
                      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/76 px-3 py-3">
                        <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Shared boards</p>
                        <p className="mt-2 text-sm font-medium text-stone-100">{sharedProjectsCount}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    <p className="text-lg font-semibold text-stone-100">No active session</p>
                    <p className="text-sm leading-6 text-stone-400">Sign in to create boards and see recent work.</p>
                    {!googleAuthEnabled ? (
                      <p className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
                        Add AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET to enable the Google login flow.
                      </p>
                    ) : null}
                  </div>
                )}
              </article>

              <article className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/56 p-5">
                <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Highlights</p>
                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 px-4 py-3">
                    <p className="text-sm font-medium text-stone-100">Board view</p>
                    <p className="mt-1 text-sm leading-6 text-stone-400">Columns, drag and drop, filters and live updates.</p>
                  </div>
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 px-4 py-3">
                    <p className="text-sm font-medium text-stone-100">Card detail</p>
                    <p className="mt-1 text-sm leading-6 text-stone-400">Checklist, comments, moves and archive in one flow.</p>
                  </div>
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 px-4 py-3">
                    <p className="text-sm font-medium text-stone-100">Team access</p>
                    <p className="mt-1 text-sm leading-6 text-stone-400">Invites and shared boards stay easy to reach.</p>
                  </div>
                </div>
              </article>
            </aside>
          </section>

          <section id="projects" className="grid gap-4 border-b border-zinc-800/70 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:px-6 lg:py-6">
            <article className="rounded-[30px] border border-zinc-800/80 bg-zinc-900/52 p-5 lg:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.24em] text-stone-500">Boards</p>
                  <h3 className="mt-2 text-2xl font-semibold text-stone-100">
                    {currentUser ? `${projects.length} workspace${projects.length === 1 ? "" : "s"} in reach` : "Your boards will live here"}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {currentUser ? (
                    <p className="text-sm text-stone-400">Recent boards, owned and shared.</p>
                  ) : null}
                  <Link
                    href="/projects"
                    className="inline-flex h-9 items-center rounded-full border border-zinc-700 bg-zinc-900/72 px-3.5 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
                  >
                    All boards
                  </Link>
                </div>
              </div>

              {currentUser ? (
                projects.length > 0 ? (
                  <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {projects.map((project) => (
                      <Link
                        key={project.id}
                        href={`/projects/${project.slug}`}
                        className="group rounded-[26px] border border-zinc-800/80 bg-[linear-gradient(180deg,rgba(24,24,27,0.88),rgba(9,9,11,0.94))] p-5 transition hover:border-zinc-600 hover:-translate-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex h-7 items-center rounded-full border border-zinc-700 bg-zinc-900/80 px-3 text-[9px] uppercase tracking-[0.18em] text-stone-400">
                            {project.ownerId === currentUser.id ? "Owned" : "Shared"}
                          </span>
                          <span className="text-[9px] uppercase tracking-[0.18em] text-stone-500">{project.slug}</span>
                        </div>

                        <h4 className="mt-4 text-lg font-semibold text-stone-100">{project.name}</h4>
                        <p className="mt-3 text-sm leading-6 text-stone-400">
                          Updated {formatProjectDate(project.updatedAt)}
                        </p>
                        <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-200 transition group-hover:text-amber-100">
                          Open board
                        </p>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-[26px] border border-dashed border-zinc-700 bg-zinc-950/42 px-5 py-8">
                    <p className="text-base font-medium text-stone-100">No boards yet</p>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-stone-400">Create a board to see it here.</p>
                  </div>
                )
              ) : (
                <div className="mt-6 rounded-[26px] border border-dashed border-zinc-700 bg-zinc-950/42 px-5 py-8">
                  <p className="text-base font-medium text-stone-100">Sign in to unlock the board list</p>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-stone-400">Your boards appear here after sign-in.</p>
                </div>
              )}
            </article>

            <aside className="rounded-[30px] border border-zinc-800/80 bg-zinc-900/60 p-5 lg:p-6">
              <p className="text-[9px] uppercase tracking-[0.24em] text-stone-500">Quick start</p>
              <h3 className="mt-2 text-2xl font-semibold text-stone-100">Create board</h3>
              <p className="mt-3 text-sm leading-6 text-stone-400">Name it and start working.</p>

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
                      placeholder="Launch planning"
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

              {latestProject ? (
                <div className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-950/72 px-4 py-4">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Latest board</p>
                  <p className="mt-2 text-base font-semibold text-stone-100">{latestProject.name}</p>
                  <p className="mt-1 text-sm text-stone-400">Updated {formatProjectDate(latestProject.updatedAt)}</p>
                  <Link
                    href={`/projects/${latestProject.slug}`}
                    className="mt-4 inline-flex h-10 items-center rounded-full border border-zinc-700 bg-zinc-900/80 px-4 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
                  >
                    Open
                  </Link>
                </div>
              ) : null}
            </aside>
          </section>

          <section className="px-4 py-4 lg:px-6 lg:py-6">
            <div className="max-w-3xl">
              <p className="text-[9px] uppercase tracking-[0.24em] text-stone-500">Overview</p>
              <h3 className="mt-2 text-2xl font-semibold text-stone-100 lg:text-3xl">Core features at a glance.</h3>
              <p className="mt-3 text-sm leading-7 text-stone-400 lg:text-base">
                Boards, cards, activity and sharing stay consistent across the app.
              </p>
            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {featureCards.map((card) => (
                <article key={card.title} className="rounded-[26px] border border-zinc-800/80 bg-zinc-900/56 p-5 shadow-[0_22px_80px_-54px_rgba(0,0,0,0.92)]">
                  <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">{card.eyebrow}</p>
                  <h4 className="mt-3 text-lg font-semibold text-stone-100">{card.title}</h4>
                  <p className="mt-3 text-sm leading-6 text-stone-400">{card.description}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
      </div>
    </main>
  );
}
