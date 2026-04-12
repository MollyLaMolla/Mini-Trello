"use client";

import { useDeferredValue, useEffect, useEffectEvent, useRef, useState } from "react";

import { deleteTask, restoreArchivedTask } from "../actions";
import { ArchiveIcon, CalendarIcon, ChatBubbleIcon, ChecklistIcon, CheckIcon, ChevronDownIcon, SearchIcon, TagIcon, TrashIcon, UserCircleIcon } from "./icons";
import { PendingIconButton } from "./pending-icon-button";
import { showToast } from "./toast-events";
import type { BoardArchivedTask } from "./types";
import { getTaskLabelOption } from "@/lib/task-metadata";

type ArchivedTasksDialogProps = {
  open: boolean;
  onClose: () => void;
  projectSlug: string;
  archivedTasks: BoardArchivedTask[];
};

const FILTER_SELECT_WRAPPER_CLASSNAME = "relative h-10 min-w-[11rem]";
const FILTER_SELECT_CLASSNAME = "h-10 w-full appearance-none rounded-full border border-zinc-700 bg-zinc-900/70 pl-3 pr-9 text-[10px] uppercase tracking-[0.16em] text-stone-300 outline-none transition hover:border-zinc-500 focus:border-amber-300";

function formatMetaDate(value: string | Date) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function ArchivedTasksDialog({ open, onClose, projectSlug, archivedTasks }: ArchivedTasksDialogProps) {
  const overlayPressStartedRef = useRef(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [columnFilter, setColumnFilter] = useState("all");
  const deferredSearchQuery = useDeferredValue(searchQuery.trim().toLowerCase());
  const availableColumns = Array.from(new Set(archivedTasks.map((task) => task.column.name))).sort((left, right) => left.localeCompare(right));
  const filteredArchivedTasks = archivedTasks.filter((task) => {
    if (columnFilter !== "all" && task.column.name !== columnFilter) {
      return false;
    }

    if (!deferredSearchQuery) {
      return true;
    }

    const searchableText = [
      task.title,
      task.description ?? "",
      task.column.name,
      task.assignee?.name ?? "",
      task.assignee?.email ?? "",
      task.label ?? "",
    ]
      .join(" ")
      .toLowerCase();

    return searchableText.includes(deferredSearchQuery);
  });
  const hasFilters = searchQuery.trim().length > 0 || columnFilter !== "all";

  function handleClose() {
    setSearchQuery("");
    setColumnFilter("all");
    onClose();
  }

  const handleDismiss = useEffectEvent(() => {
    handleClose();
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleDismiss();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!open) {
    return null;
  }

  function handleOverlayMouseDown(event: React.MouseEvent<HTMLDivElement>) {
    overlayPressStartedRef.current = event.target === event.currentTarget;
  }

  function handleOverlayMouseUp(event: React.MouseEvent<HTMLDivElement>) {
    const shouldClose = overlayPressStartedRef.current && event.target === event.currentTarget;
    overlayPressStartedRef.current = false;

    if (shouldClose) {
      handleClose();
    }
  }

  async function handleRestoreTask(formData: FormData) {
    try {
      await restoreArchivedTask(formData);
      showToast({ title: "Card restored", description: "The card is back on the board.", variant: "success" });
    } catch {
      showToast({ title: "Card not restored", description: "Something went wrong while restoring this card.", variant: "error" });
    }
  }

  async function handleDeleteTask(formData: FormData) {
    try {
      await deleteTask(formData);
      showToast({ title: "Archived card deleted", description: "The card was permanently removed.", variant: "success" });
    } catch {
      showToast({ title: "Archived card not deleted", description: "Something went wrong while deleting this archived card.", variant: "error" });
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-zinc-950/78 backdrop-blur-sm" onMouseDown={handleOverlayMouseDown} onMouseUp={handleOverlayMouseUp} />
      <div className="pointer-events-none relative flex h-full items-center justify-center overflow-hidden p-4">
        <div className="pointer-events-auto flex h-full max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-[30px] border border-zinc-700/80 bg-linear-to-b from-zinc-900/98 to-zinc-950/98 shadow-[0_36px_120px_-52px_rgba(0,0,0,0.96)]">
          <div className="shrink-0 border-b border-zinc-800/80 bg-zinc-950/72 px-4 pb-4 pt-4 lg:px-5 lg:pb-5 lg:pt-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-7 items-center rounded-full border border-zinc-700 bg-zinc-900/90 px-3 text-[9px] uppercase tracking-[0.22em] text-stone-400">
                    Archive
                  </span>
                  <span className="inline-flex h-7 items-center rounded-full border border-zinc-700 bg-zinc-900/75 px-3 text-[9px] uppercase tracking-[0.18em] text-stone-300">
                    {filteredArchivedTasks.length}{hasFilters ? ` / ${archivedTasks.length}` : ""} cards
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-semibold text-stone-100">Archived cards</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-400">
                  Restore cards to put them back on the board, or delete them permanently if they are no longer needed.
                </p>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="inline-flex h-10 shrink-0 items-center rounded-full border border-zinc-700 bg-zinc-900/85 px-4 text-[10px] font-medium uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
              >
                Close
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4 lg:px-5 lg:pb-5">
            {archivedTasks.length > 0 ? (
              <>
                <div className="mb-4 flex flex-wrap items-center gap-2.5 rounded-3xl border border-zinc-800/80 bg-zinc-950/45 p-3">
                  <label className="relative min-w-64 flex-1">
                    <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-500" />
                    <input
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      type="text"
                      placeholder="Search archived title, notes, assignee or label"
                      className="h-10 w-full rounded-full border border-zinc-700 bg-zinc-900/70 pl-9 pr-3 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                    />
                  </label>

                  <div className={FILTER_SELECT_WRAPPER_CLASSNAME}>
                    <select
                      value={columnFilter}
                      onChange={(event) => setColumnFilter(event.target.value)}
                      className={FILTER_SELECT_CLASSNAME}
                    >
                      <option value="all">All lanes</option>
                      {availableColumns.map((columnName) => (
                        <option key={columnName} value={columnName}>
                          {columnName}
                        </option>
                      ))}
                    </select>
                    <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-500" />
                  </div>

                  {hasFilters ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setColumnFilter("all");
                      }}
                      className="inline-flex h-10 items-center rounded-full border border-zinc-700 bg-zinc-900/75 px-4 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
                    >
                      Clear filters
                    </button>
                  ) : null}
                </div>

                {filteredArchivedTasks.length > 0 ? (
              <div className="space-y-3">
                {filteredArchivedTasks.map((task) => {
                  const taskLabel = getTaskLabelOption(task.label);

                  return (
                    <article key={task.id} className="rounded-[26px] border border-zinc-800/80 bg-zinc-900/62 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex h-7 items-center rounded-full border border-zinc-700 bg-zinc-950/80 px-3 text-[9px] uppercase tracking-[0.18em] text-stone-300">
                              {task.column.name}
                            </span>
                            <span className="inline-flex h-7 items-center rounded-full border border-zinc-700 bg-zinc-950/80 px-3 text-[9px] uppercase tracking-[0.18em] text-stone-500">
                              Archived {formatMetaDate(task.archivedAt)}
                            </span>
                            {taskLabel ? (
                              <span className={`inline-flex h-7 items-center gap-1 rounded-full border px-3 text-[9px] uppercase tracking-[0.16em] ${taskLabel.badgeClassName}`}>
                                <TagIcon className="h-3.5 w-3.5" />
                                <span>{taskLabel.label}</span>
                              </span>
                            ) : null}
                          </div>

                          <h3 className="mt-3 text-base font-semibold text-stone-100">{task.title}</h3>
                          <p className="mt-2 text-sm leading-6 text-stone-400">
                            {task.description?.trim() || "No additional description was saved for this card."}
                          </p>

                          <div className="mt-4 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-stone-300">
                            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-950/82 px-3">
                              <UserCircleIcon className="h-3.5 w-3.5" />
                              <span>{task.assignee?.name ?? task.assignee?.email ?? "Unassigned"}</span>
                            </span>
                            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-950/82 px-3">
                              <ChecklistIcon className="h-3.5 w-3.5" />
                              <span>{task.checklistCompletedCount}/{task.checklistItemsCount} checklist</span>
                            </span>
                            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-950/82 px-3">
                              <ChatBubbleIcon className="h-3.5 w-3.5" />
                              <span>{task.commentsCount} comments</span>
                            </span>
                            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-950/82 px-3">
                              <CalendarIcon className="h-3.5 w-3.5" />
                              <span>{task.dueDate ? formatMetaDate(task.dueDate) : "No due date"}</span>
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 self-center">
                          <form action={handleRestoreTask}>
                            <input type="hidden" name="projectSlug" value={projectSlug} />
                            <input type="hidden" name="taskId" value={task.id} />
                            <PendingIconButton label={`Restore ${task.title}`} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-4 text-[10px] uppercase tracking-[0.16em] text-emerald-100 transition hover:border-emerald-300/55 hover:bg-emerald-400/16">
                              <span className="inline-flex items-center gap-1.5"><CheckIcon className="h-3.5 w-3.5" /><span>Restore</span></span>
                            </PendingIconButton>
                          </form>

                          <form action={handleDeleteTask}>
                            <input type="hidden" name="projectSlug" value={projectSlug} />
                            <input type="hidden" name="taskId" value={task.id} />
                            <PendingIconButton label={`Delete archived card ${task.title}`} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-red-500/35 px-4 text-[10px] uppercase tracking-[0.16em] text-red-200 transition hover:bg-red-500/10">
                              <span className="inline-flex items-center gap-1.5"><TrashIcon className="h-3.5 w-3.5" /><span>Delete</span></span>
                            </PendingIconButton>
                          </form>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
                ) : (
                  <div className="flex min-h-72 items-center justify-center rounded-[28px] border border-dashed border-zinc-700 bg-zinc-900/45 p-10 text-center">
                    <div>
                      <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/82 text-stone-400">
                        <SearchIcon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-stone-100">No archived cards match these filters</h3>
                      <p className="mt-2 max-w-md text-sm leading-6 text-stone-400">
                        Try a different search term or switch the selected lane to reveal more archived cards.
                      </p>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex h-full min-h-72 items-center justify-center rounded-[28px] border border-dashed border-zinc-700 bg-zinc-900/45 p-10 text-center">
                <div>
                  <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/82 text-stone-400">
                    <ArchiveIcon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-stone-100">No archived cards</h3>
                  <p className="mt-2 max-w-md text-sm leading-6 text-stone-400">
                    Archived cards will appear here so you can restore them later instead of deleting work too early.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}