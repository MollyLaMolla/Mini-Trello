import { CloseIcon, PanelIcon } from "./icons";
import { ActivityBoardGroup, type CondensedBoardActivityGroup } from "./activity-board-group";
import type { ActivityFilterValue, BoardProjectActivity } from "./types";

type ActivityBoardDrawerProps = {
  open: boolean;
  activityFilter: ActivityFilterValue;
  projectActivity: BoardProjectActivity[];
  unreadActivityCount: number;
  lastActivitySeenAt: number;
  liveUpdateCount: number;
  onClose: () => void;
  onFilterChange: (value: ActivityFilterValue) => void;
  onLocateTask: (entry: BoardProjectActivity) => void;
};

const activityFilterOptions: Array<{ value: ActivityFilterValue; label: string }> = [
  { value: "all", label: "All" },
  { value: "movement", label: "Moves" },
  { value: "comments", label: "Comments" },
  { value: "checklist", label: "Checklist" },
  { value: "assignment", label: "Assignment" },
  { value: "details", label: "Details" },
];

function getActivityCategory(type: string): ActivityFilterValue {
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

function getActivityGroupLabel(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Earlier";
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfEntryDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffInDays = Math.round((startOfToday.getTime() - startOfEntryDay.getTime()) / (1000 * 60 * 60 * 24));

  if (diffInDays <= 0) {
    return "Today";
  }

  if (diffInDays === 1) {
    return "Yesterday";
  }

  return "Earlier";
}

function getActivityTimestamp(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 0;
  }

  return date.getTime();
}

export function ActivityBoardDrawer({
  open,
  activityFilter,
  projectActivity,
  unreadActivityCount,
  lastActivitySeenAt,
  liveUpdateCount,
  onClose,
  onFilterChange,
  onLocateTask,
}: ActivityBoardDrawerProps) {
  const filteredProjectActivity = projectActivity.filter((entry) => activityFilter === "all" || getActivityCategory(entry.type) === activityFilter);
  const condensedProjectActivity = filteredProjectActivity.reduce<CondensedBoardActivityGroup[]>((groups, entry) => {
    const previousGroup = groups.at(-1);
    const isUnread = getActivityTimestamp(entry.createdAt) > lastActivitySeenAt;

    if (previousGroup && previousGroup.task.id === entry.task.id) {
      previousGroup.entries.push(entry);
      previousGroup.unread = previousGroup.unread || isUnread;
      return groups;
    }

    groups.push({
      id: entry.id,
      task: entry.task,
      createdAt: entry.createdAt,
      entries: [entry],
      unread: isUnread,
    });
    return groups;
  }, []);

  const groupedProjectActivity = condensedProjectActivity.reduce<Array<{ label: string; entries: CondensedBoardActivityGroup[] }>>((groups, entryGroup) => {
    const label = getActivityGroupLabel(entryGroup.createdAt);
    const existingGroup = groups.find((group) => group.label === label);

    if (existingGroup) {
      existingGroup.entries.push(entryGroup);
      return groups;
    }

    groups.push({ label, entries: [entryGroup] });
    return groups;
  }, []);

  return (
    <aside
      className={`absolute inset-y-0 right-0 z-20 flex w-full max-w-md flex-col border-l border-zinc-800/70 bg-zinc-950/96 shadow-[-24px_0_80px_-48px_rgba(0,0,0,0.85)] transition-transform duration-300 xl:w-88 xl:max-w-none ${
        open ? "translate-x-0" : "translate-x-full"
      }`}
      aria-hidden={!open}
    >
      <div className="border-b border-zinc-800/70 bg-linear-to-b from-zinc-900/95 to-zinc-950/95 px-4 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-700/80 bg-zinc-900/85 px-3 py-1 text-[9px] uppercase tracking-[0.22em] text-stone-400">
              <PanelIcon className="h-3.5 w-3.5" />
              <span>Board activity</span>
            </div>
            <h2 className="mt-3 text-lg font-semibold leading-7 text-stone-100">Recent changes across the project</h2>
            <p className="mt-2 max-w-xs text-sm leading-6 text-stone-400">Track updates, filter noise, and jump straight to the affected card.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/80 text-stone-400 transition hover:border-zinc-500 hover:text-stone-100"
            aria-label="Close activity panel"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <div className="inline-flex h-10 items-center rounded-full border border-zinc-700 bg-zinc-900/80 px-4 text-[10px] uppercase tracking-[0.18em] text-stone-300">
            {filteredProjectActivity.length} shown
          </div>
          {liveUpdateCount > 0 ? (
            <div className="inline-flex h-10 items-center rounded-full border border-sky-400/35 bg-sky-400/10 px-4 text-[10px] uppercase tracking-[0.18em] text-sky-100">
              {liveUpdateCount} live
            </div>
          ) : null}
          {unreadActivityCount > 0 ? (
            <div className="inline-flex h-10 items-center rounded-full border border-amber-300/35 bg-amber-300/10 px-4 text-[10px] uppercase tracking-[0.18em] text-amber-100">
              {unreadActivityCount} new
            </div>
          ) : null}
        </div>
      </div>

      <div className="border-b border-zinc-800/70 bg-zinc-950/85 px-3 py-3">
        {liveUpdateCount > 0 ? (
          <div className="mb-3 rounded-[20px] border border-sky-400/30 bg-sky-400/8 px-3 py-2 text-sm leading-6 text-sky-100">
            New board updates just arrived. Jump into the latest activity or open the affected card directly.
          </div>
        ) : null}
        <div className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/65 p-2">
          <div className="flex flex-wrap gap-1.5">
            {activityFilterOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onFilterChange(option.value)}
                className={`rounded-full px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] transition ${
                  activityFilter === option.value
                    ? "bg-amber-300 text-stone-950"
                    : "border border-zinc-700 bg-zinc-900/75 text-stone-300 hover:border-zinc-500 hover:text-stone-100"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {filteredProjectActivity.length > 0 ? (
          <div className="space-y-5">
            {groupedProjectActivity.map((group) => (
              <ActivityBoardGroup key={group.label} label={group.label} groups={group.entries} onLocateTask={onLocateTask} />
            ))}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center rounded-[28px] border border-dashed border-zinc-700 bg-zinc-900/45 px-5 text-center text-sm text-stone-500">
            No activity matches this filter yet. Try another filter or wait for the next board update.
          </div>
        )}
      </div>
    </aside>
  );
}