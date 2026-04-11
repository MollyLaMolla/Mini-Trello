import type { BoardProjectActivity } from "./types";

export type CondensedBoardActivityGroup = {
  id: string;
  task: BoardProjectActivity["task"];
  createdAt: string | Date;
  entries: BoardProjectActivity[];
  unread: boolean;
};

type ActivityBoardGroupProps = {
  label: string;
  groups: CondensedBoardActivityGroup[];
  onLocateTask: (entry: BoardProjectActivity) => void;
};

function formatActivityTimestamp(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getActivityCategory(type: string) {
  if (type.startsWith("comment.")) {
    return "comments";
  }

  if (type.startsWith("checklist.")) {
    return "checklist";
  }

  if (type === "task.assignee") {
    return "assignment";
  }

  if (type === "task.reordered" || type === "task.moved-column") {
    return "movement";
  }

  return "details";
}

function getActivityTypeLabel(type: string) {
  switch (type) {
    case "task.created":
      return "Card created";
    case "task.renamed":
      return "Title changed";
    case "task.description":
      return "Description";
    case "task.label":
      return "Label";
    case "task.due-date":
      return "Due date";
    case "task.assignee":
      return "Assignment";
    case "task.reordered":
      return "Card moved";
    case "task.moved-column":
      return "Lane moved";
    case "task.archived":
      return "Card archived";
    case "task.restored":
      return "Card restored";
    case "checklist.created":
      return "Checklist added";
    case "checklist.toggled":
      return "Checklist progress";
    case "checklist.deleted":
      return "Checklist removed";
    case "comment.created":
      return "Comment added";
    case "comment.deleted":
      return "Comment removed";
    default:
      return "Board update";
  }
}

function getActivityBadgeClassName(category: string) {
  switch (category) {
    case "movement":
      return "border-sky-400/35 bg-sky-400/10 text-sky-100";
    case "comments":
      return "border-emerald-400/35 bg-emerald-400/10 text-emerald-100";
    case "checklist":
      return "border-teal-400/35 bg-teal-400/10 text-teal-100";
    case "assignment":
      return "border-fuchsia-400/35 bg-fuchsia-400/10 text-fuchsia-100";
    default:
      return "border-amber-300/35 bg-amber-300/10 text-amber-100";
  }
}

function getActivityRailClassName(category: string) {
  switch (category) {
    case "movement":
      return "bg-sky-400 shadow-[0_0_18px_-6px_rgba(56,189,248,0.8)]";
    case "comments":
      return "bg-emerald-400 shadow-[0_0_18px_-6px_rgba(52,211,153,0.8)]";
    case "checklist":
      return "bg-teal-400 shadow-[0_0_18px_-6px_rgba(45,212,191,0.8)]";
    case "assignment":
      return "bg-fuchsia-400 shadow-[0_0_18px_-6px_rgba(232,121,249,0.8)]";
    default:
      return "bg-amber-300 shadow-[0_0_18px_-6px_rgba(251,191,36,0.8)]";
  }
}

function getActivitySummary(entry: BoardProjectActivity) {
  return `${entry.actorName} ${entry.message}`;
}

export function ActivityBoardGroup({ label, groups, onLocateTask }: ActivityBoardGroupProps) {
  return (
    <section className="space-y-3.5">
      <div className="flex items-center gap-3 px-1">
        <span className="inline-flex h-7 shrink-0 items-center rounded-full border border-zinc-700/80 bg-zinc-900/95 px-3 text-[9px] uppercase tracking-[0.22em] text-stone-400">
          {label}
        </span>
        <div className="h-px flex-1 bg-linear-to-r from-zinc-700/70 to-transparent" />
      </div>

      <div className="space-y-3.5">
        {groups.map((entryGroup) => {
          const firstEntry = entryGroup.entries[0];
          const firstCategory = getActivityCategory(firstEntry.type);

          return (
            <article
              key={entryGroup.id}
              className={`overflow-hidden rounded-3xl border bg-linear-to-b from-zinc-900/88 to-zinc-950/92 shadow-[0_22px_48px_-34px_rgba(0,0,0,0.95)] ${
                entryGroup.unread ? "border-amber-300/45 shadow-[0_0_0_1px_rgba(251,191,36,0.12)]" : "border-zinc-800/80"
              }`}
            >
              <div className="border-b border-zinc-800/80 px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-stone-100">
                        {entryGroup.entries.length > 1 ? `${entryGroup.entries.length} updates on this card` : getActivityTypeLabel(firstEntry.type)}
                      </p>
                      <span className={`inline-flex h-6 items-center rounded-full border px-2.5 text-[9px] uppercase tracking-[0.14em] ${getActivityBadgeClassName(firstCategory)}`}>
                        {entryGroup.entries.length > 1 ? "grouped" : firstCategory}
                      </span>
                      <span className="inline-flex h-6 items-center rounded-full border border-zinc-700 bg-zinc-950/75 px-2.5 text-[9px] uppercase tracking-[0.14em] text-stone-400">
                        {entryGroup.task.column.name}
                      </span>
                    </div>
                    <p className="max-w-full truncate text-sm text-stone-400">{entryGroup.task.title}</p>
                    {entryGroup.unread ? (
                      <span className="inline-flex h-6 items-center rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 text-[9px] uppercase tracking-[0.18em] text-amber-100">
                        New
                      </span>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Latest</p>
                    <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.14em] text-stone-300">
                      {formatActivityTimestamp(entryGroup.createdAt)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-4 py-3.5">
                <div className="rounded-[22px] border border-zinc-800/80 bg-zinc-950/55 px-3 py-3">
                  <div className="space-y-3">
                    {entryGroup.entries.map((entry, entryIndex) => {
                      const entryCategory = getActivityCategory(entry.type);

                      return (
                        <div key={entry.id} className="grid grid-cols-[14px_minmax(0,1fr)] gap-3">
                          <div className="flex flex-col items-center">
                            <span className={`mt-1 h-2.5 w-2.5 rounded-full ${getActivityRailClassName(entryCategory)}`} />
                            {entryIndex < entryGroup.entries.length - 1 ? <span className="mt-1 h-full w-px bg-zinc-800" /> : null}
                          </div>
                          <div className="min-w-0 rounded-2xl border border-zinc-800/80 bg-zinc-900/68 px-3 py-2.5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 flex-wrap items-center gap-2">
                                <span className={`inline-flex h-6 max-w-full items-center rounded-full border px-2.5 text-[9px] uppercase tracking-[0.12em] ${getActivityBadgeClassName(entryCategory)}`}>
                                  {getActivityTypeLabel(entry.type)}
                                </span>
                              </div>
                              <span className="shrink-0 text-[10px] uppercase tracking-[0.16em] text-stone-500">
                                {formatActivityTimestamp(entry.createdAt)}
                              </span>
                            </div>
                            <p className="mt-2 min-w-0 text-sm leading-6 text-stone-300">{getActivitySummary(entry)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-zinc-800/80 bg-zinc-950/68 px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Quick action</p>
                  <p className="mt-1 text-sm text-stone-400">Jump to the card and inspect the full thread.</p>
                </div>
                <button
                  type="button"
                  onClick={() => onLocateTask(firstEntry)}
                  className="inline-flex h-9 shrink-0 items-center rounded-full border border-zinc-700 bg-zinc-900/90 px-4 text-[10px] font-medium uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
                >
                  Open card
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}