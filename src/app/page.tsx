import Link from "next/link";

import { googleAuthEnabled, signIn, signOut } from "@/auth";
import { createProject } from "@/app/actions/project-actions";
import { db } from "@/lib/db";
import { getSessionSafely } from "@/lib/auth-session";
import { getCurrentUser } from "@/lib/current-user";
const setupSteps = [
  "Connect Prisma to MongoDB.",
  "Complete a Google login with Auth.js.",
  "Create the first private project for the signed-in user.",
  "Build the first board screen.",
];

export default async function Home() {
  const session = await getSessionSafely();
  const currentUser = await getCurrentUser(session);
  const projects = currentUser
    ? await db.project.findMany({
        where: {
          OR: [{ ownerId: currentUser.id }, { memberships: { some: { userId: currentUser.id } } }],
        },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          name: true,
          slug: true,
          ownerId: true,
          createdAt: true,
          updatedAt: true,
        },
      })
    : [];

  return (
    <main className="min-h-screen bg-stone-950 px-6 py-16 text-stone-50">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10">
        <section className="space-y-4">
          <p className="text-sm uppercase tracking-[0.3em] text-amber-300">Mini Trello</p>
          <h1 className="max-w-2xl text-5xl font-semibold tracking-tight text-balance">
            Auth now feeds the first private project flow.
          </h1>
          <p className="max-w-2xl text-lg text-stone-300">
            The important bridge is now visible: the signed-in user becomes the owner of each project,
            and every read is already scoped by that ownership rule.
          </p>
        </section>

        <section className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
          <article className="rounded-3xl border border-stone-800 bg-stone-900/80 p-6 shadow-[0_24px_90px_-44px_rgba(251,191,36,0.55)]">
            <p className="text-sm uppercase tracking-[0.24em] text-stone-400">Current Session</p>
            {session?.user ? (
              <div className="mt-4 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-2xl font-semibold text-stone-100">Signed in</h2>
                  <p className="text-stone-300">{session.user.name ?? "Unknown user"}</p>
                  <p className="text-sm text-stone-400">{session.user.email ?? "No email returned"}</p>
                  <p className="text-sm text-stone-500">
                    Domain user found: {currentUser ? "yes" : "no"}
                  </p>
                </div>

                <form
                  action={async () => {
                    "use server";

                    await signOut({ redirectTo: "/" });
                  }}
                >
                  <button
                    type="submit"
                    className="rounded-full border border-stone-700 px-4 py-2 text-sm font-medium text-stone-100 transition hover:border-stone-500 hover:bg-stone-800"
                  >
                    Sign out
                  </button>
                </form>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-2xl font-semibold text-stone-100">No active session</h2>
                  <p className="text-stone-300">
                    The first Google login should create a user, an account link, and a database-backed session.
                  </p>
                </div>

                {googleAuthEnabled ? (
                  <form
                    action={async () => {
                      "use server";

                      await signIn("google", { redirectTo: "/" });
                    }}
                  >
                    <button
                      type="submit"
                      className="rounded-full bg-amber-300 px-4 py-2 text-sm font-semibold text-stone-950 transition hover:bg-amber-200"
                    >
                      Sign in with Google
                    </button>
                  </form>
                ) : (
                  <p className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
                    Add AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET to enable the Google login flow.
                  </p>
                )}
              </div>
            )}
          </article>

          <article className="rounded-3xl border border-stone-800 bg-stone-900/55 p-6">
            <p className="text-sm uppercase tracking-[0.24em] text-stone-400">First Project Flow</p>
            {currentUser ? (
              <div className="mt-4 space-y-5">
                <div className="space-y-1 text-sm text-stone-300">
                  <p className="font-medium text-stone-100">What happens on create</p>
                  <p>
                    The project name is slugified, checked for uniqueness, then saved with ownerId = current user and three default columns.
                  </p>
                </div>

                <form action={createProject} className="space-y-3">
                  <label className="block space-y-2">
                    <span className="text-sm text-stone-300">Project name</span>
                    <input
                      name="name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      placeholder="Product roadmap"
                      className="w-full rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                    />
                  </label>

                  <button
                    type="submit"
                    className="rounded-full bg-amber-300 px-4 py-2 text-sm font-semibold text-stone-950 transition hover:bg-amber-200"
                  >
                    Create project
                  </button>
                </form>
              </div>
            ) : (
              <p className="mt-4 text-sm text-stone-300">
                Sign in first, then this panel becomes the entry point for your private projects.
              </p>
            )}
          </article>
        </section>

        <section className="rounded-3xl border border-stone-800 bg-stone-900/65 p-6 shadow-[0_24px_90px_-54px_rgba(251,191,36,0.45)]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-stone-400">Projects</p>
              <h2 className="mt-1 text-2xl font-semibold text-stone-100">
                {currentUser ? `${projects.length} project${projects.length === 1 ? "" : "s"}` : "Sign in to load projects"}
              </h2>
            </div>
            {currentUser ? (
              <p className="text-sm text-stone-400">You can open both boards you own and boards shared with you.</p>
            ) : null}
          </div>

          {currentUser ? (
            projects.length > 0 ? (
              <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {projects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.slug}`}
                    className="rounded-2xl border border-stone-800 bg-stone-950/80 p-5"
                  >
                    <p className="text-xs uppercase tracking-[0.24em] text-stone-500">{project.slug}</p>
                    <h3 className="mt-3 text-xl font-semibold text-stone-100">{project.name}</h3>
                    <p className="mt-3 text-xs uppercase tracking-[0.2em] text-stone-500">
                      {project.ownerId === currentUser.id ? "Owned by you" : "Shared with you"}
                    </p>
                    <p className="mt-4 text-sm text-stone-400">
                      Updated {project.updatedAt.toLocaleDateString("en-GB")}
                    </p>
                    <p className="mt-4 text-sm font-medium text-amber-300">Open board</p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-6 rounded-2xl border border-dashed border-stone-700 px-4 py-6 text-sm text-stone-400">
                No projects yet. Create one above or wait for a teammate to add you to a board.
              </p>
            )
          ) : (
            <p className="mt-6 rounded-2xl border border-dashed border-stone-700 px-4 py-6 text-sm text-stone-400">
              This list stays empty until the request can resolve both a valid session and the matching User document.
            </p>
          )}
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          {setupSteps.map((step, index) => (
            <article
              key={step}
              className="rounded-2xl border border-stone-800 bg-stone-900/70 p-5 shadow-[0_20px_80px_-40px_rgba(251,191,36,0.45)]"
            >
              <p className="text-sm text-stone-400">Step {index + 1}</p>
              <p className="mt-2 text-xl font-medium text-stone-100">{step}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
