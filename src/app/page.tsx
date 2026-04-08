const setupSteps = [
  "Connect Prisma to MongoDB.",
  "Add authentication with NextAuth.",
  "Model projects, columns, and tasks.",
  "Build the first board screen.",
];

export default function Home() {
  return (
    <main className="min-h-screen bg-stone-950 px-6 py-16 text-stone-50">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-10">
        <section className="space-y-4">
          <p className="text-sm uppercase tracking-[0.3em] text-amber-300">Mini Trello</p>
          <h1 className="max-w-2xl text-5xl font-semibold tracking-tight text-balance">
            A clean Next.js foundation for the board app.
          </h1>
          <p className="max-w-2xl text-lg text-stone-300">
            The project starts small on purpose: we set the app shell and the MongoDB-ready domain first,
            then layer in auth, CRUD flows, and drag and drop with intent.
          </p>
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
