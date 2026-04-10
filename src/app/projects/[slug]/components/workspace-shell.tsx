"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { createColumn, createTask } from "../actions";
import { BoardDnd } from "./board-dnd";
import { BoltIcon, FilterIcon, InfoIcon, PlusIcon, SearchIcon } from "./icons";
import { SubmitButton } from "./submit-button";
import { ToastViewport } from "./toast-viewport";
import { showToast } from "./toast-events";
import type { BoardColumn, BoardDensity, BoardMember, BoardTask } from "./types";
import { taskLabelOptions } from "@/lib/task-metadata";

type WorkspaceShellProps = {
  projectSlug: string;
  projectName: string;
  totalTasks: number;
  columns: BoardColumn[];
  currentUser: BoardMember;
};

type AssigneeFilterValue = "all" | "me" | "unassigned";
type DueDateFilterValue = "all" | "overdue" | "upcoming" | "no-date";

const densityOptions: Array<{ value: BoardDensity; label: string }> = [
  { value: "compact", label: "Compact" },
  { value: "comfortable", label: "Comfortable" },
  { value: "expanded", label: "Expanded" },
];
const DENSITY_STORAGE_KEY = "mini-trello:board-density";
const SELECTED_COLUMN_STORAGE_KEY = "mini-trello:selected-column-id";

function taskMatchesFilters(
  task: BoardTask,
  currentUser: BoardMember,
  labelFilter: string,
  assigneeFilter: AssigneeFilterValue,
  dueDateFilter: DueDateFilterValue,
) {
  if (labelFilter !== "all" && task.label !== labelFilter) {
    return false;
  }

  if (assigneeFilter === "me" && task.assigneeId !== currentUser.id) {
    return false;
  }

  if (assigneeFilter === "unassigned" && task.assigneeId) {
    return false;
  }

  const dueDate = task.dueDate ? new Date(task.dueDate) : null;
  const hasValidDueDate = Boolean(dueDate && !Number.isNaN(dueDate.getTime()));

  if (dueDateFilter === "no-date") {
    return !hasValidDueDate;
  }

  if (dueDateFilter === "overdue") {
    return hasValidDueDate ? (dueDate as Date).getTime() < Date.now() : false;
  }

  if (dueDateFilter === "upcoming") {
    if (!hasValidDueDate) {
      return false;
    }

    const now = Date.now();
    const dueTime = (dueDate as Date).getTime();
    return dueTime >= now && dueTime <= now + 1000 * 60 * 60 * 24 * 7;
  }

  return true;
}

export function WorkspaceShell({ projectSlug, projectName, totalTasks, columns, currentUser }: WorkspaceShellProps) {
  const [density, setDensity] = useState<BoardDensity>("compact");
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [paletteMode, setPaletteMode] = useState<"column" | "task">("column");
  const [paletteQuery, setPaletteQuery] = useState("");
  const [selectedColumnId, setSelectedColumnId] = useState("");
  const [labelFilter, setLabelFilter] = useState<string>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<AssigneeFilterValue>("all");
  const [dueDateFilter, setDueDateFilter] = useState<DueDateFilterValue>("all");
  const [isHydrated, setIsHydrated] = useState(false);
  const columnNameInputRef = useRef<HTMLInputElement | null>(null);
  const paletteSearchInputRef = useRef<HTMLInputElement | null>(null);
  const taskTitleInputRef = useRef<HTMLInputElement | null>(null);

  function openPalette(mode: "column" | "task") {
    setPaletteMode(mode);
    setPaletteQuery("");
    setIsPaletteOpen(true);
  }

  useEffect(() => {
    const storedDensity = window.localStorage.getItem(DENSITY_STORAGE_KEY);
    const storedSelectedColumnId = window.localStorage.getItem(SELECTED_COLUMN_STORAGE_KEY) ?? "";
    const nextDensity =
      storedDensity === "compact" || storedDensity === "comfortable" || storedDensity === "expanded"
        ? storedDensity
        : "compact";

    const animationFrameId = window.requestAnimationFrame(() => {
      setDensity(nextDensity);
      setSelectedColumnId(storedSelectedColumnId);
      setIsHydrated(true);
    });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();

        if (isPaletteOpen) {
          setIsPaletteOpen(false);
          return;
        }

        openPalette("task");
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b") {
        event.preventDefault();
        setIsInfoOpen((currentValue) => !currentValue);
      }

      if (event.key === "Escape") {
        setIsPaletteOpen(false);
        setIsInfoOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPaletteOpen]);

  useEffect(() => {
    if (!isPaletteOpen) {
      return;
    }

    const animationFrameId = window.requestAnimationFrame(() => {
      if (paletteMode === "column") {
        columnNameInputRef.current?.focus();
        return;
      }

      paletteSearchInputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [isPaletteOpen, paletteMode]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    window.localStorage.setItem(DENSITY_STORAGE_KEY, density);
  }, [density, isHydrated]);

  const totalColumns = columns.length;
  const validSelectedColumnId = columns.some((column) => column.id === selectedColumnId)
    ? selectedColumnId
    : (columns[0]?.id ?? "");
  const normalizedPaletteQuery = paletteQuery.trim().toLowerCase();
  const filteredColumns = normalizedPaletteQuery
    ? columns.filter((column) => column.name.toLowerCase().includes(normalizedPaletteQuery))
    : columns;
  const paletteSelectedColumnId = filteredColumns.some((column) => column.id === validSelectedColumnId)
    ? validSelectedColumnId
    : (filteredColumns[0]?.id ?? validSelectedColumnId);
  const paletteSelectedColumnName =
    filteredColumns.find((column) => column.id === paletteSelectedColumnId)?.name ?? "";
  const allTasks = columns.flatMap((column) => column.tasks);
  const availableLabels = taskLabelOptions.filter((option) => allTasks.some((task) => task.label === option.value));
  const boardColumns = columns.map((column) => ({
    ...column,
    tasks: column.tasks.filter((task) => taskMatchesFilters(task, currentUser, labelFilter, assigneeFilter, dueDateFilter)),
  }));
  const visibleTaskCount = boardColumns.reduce((count, column) => count + column.tasks.length, 0);
  const hasActiveTaskFilters = labelFilter !== "all" || assigneeFilter !== "all" || dueDateFilter !== "all";

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    if (!validSelectedColumnId) {
      return;
    }

    window.localStorage.setItem(SELECTED_COLUMN_STORAGE_KEY, validSelectedColumnId);
  }, [validSelectedColumnId, isHydrated]);

  async function handleQuickCreateColumn(formData: FormData) {
    try {
      await createColumn(formData);
      showToast({ title: "Column created", description: "The new lane has been added to the board.", variant: "success" });
    } catch {
      showToast({ title: "Column not created", description: "Something went wrong while creating the column.", variant: "error" });
    }
  }

  async function handleQuickCreateTask(formData: FormData) {
    try {
      await createTask(formData);
      showToast({ title: "Task created", description: "The task has been added to the selected column.", variant: "success" });
    } catch {
      showToast({ title: "Task not created", description: "Something went wrong while creating the task.", variant: "error" });
    }
  }

  return (
    <main className="h-screen overflow-hidden bg-zinc-950 p-1.5 text-stone-50 lg:p-2">
      <ToastViewport />
      <div className="flex h-full w-full flex-col overflow-hidden rounded-[26px] border border-zinc-800/80 bg-zinc-950/88 shadow-[0_32px_120px_-80px_rgba(251,191,36,0.22)] backdrop-blur">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-900/78 px-3 py-2.5 lg:px-4">
          <div className="min-w-0 space-y-1.5">
            <p className="pl-0.5 text-[9px] uppercase leading-none tracking-[0.26em] text-stone-500">Workspace</p>
            <div className="flex min-w-0 items-center gap-2">
              <Link
                href="/"
                className="inline-flex h-8 shrink-0 items-center rounded-full border border-zinc-700 bg-zinc-900/65 px-3 text-[9px] uppercase tracking-[0.18em] text-stone-400 transition hover:border-zinc-500 hover:text-stone-100"
              >
                Projects
              </Link>
              <div className="h-5 w-px shrink-0 bg-zinc-700/80" />
              <h1 title={projectName} className="min-w-0 truncate text-base font-semibold leading-none text-stone-100 lg:text-lg">
                {projectName}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openPalette("task")}
              className="inline-flex items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/70 px-2.5 py-1.5 text-[9px] uppercase tracking-[0.18em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
            >
              <span className="inline-flex items-center justify-center gap-1.5 leading-none">
                <BoltIcon className="h-3.5 w-3.5" />
                <span>Quick add</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setIsInfoOpen(true)}
              className="inline-flex items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/70 px-2.5 py-1.5 text-[9px] uppercase tracking-[0.18em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
            >
              <span className="inline-flex items-center justify-center gap-1.5 leading-none">
                <InfoIcon className="h-3.5 w-3.5" />
                <span>Canvas help</span>
              </span>
            </button>
          </div>
        </header>

        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800/70 bg-zinc-900/45 px-3 py-2 lg:px-4">
          <div className="flex items-center gap-2 overflow-x-auto">
            {densityOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setDensity(option.value)}
                className={`rounded-full px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] transition ${
                  density === option.value
                    ? "bg-amber-300 text-stone-950"
                    : "border border-zinc-700 bg-zinc-900/70 text-stone-300 hover:border-zinc-500 hover:text-stone-100"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <div className="rounded-full border border-zinc-700 bg-zinc-900/70 px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] text-stone-300">
              {totalColumns} columns
            </div>
            <div className="rounded-full border border-zinc-700 bg-zinc-900/70 px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] text-stone-300">
              {hasActiveTaskFilters ? `${visibleTaskCount} / ${totalTasks} tasks` : `${totalTasks} tasks`}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-zinc-800/70 bg-zinc-900/35 px-3 py-2 lg:px-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900/70 px-3 py-1 text-[9px] uppercase tracking-[0.18em] text-stone-300">
            <FilterIcon className="h-3.5 w-3.5" />
            <span>Filters</span>
          </div>

          <select
            value={labelFilter}
            onChange={(event) => setLabelFilter(event.target.value)}
            className="h-8 rounded-full border border-zinc-700 bg-zinc-900/70 px-3 text-[10px] uppercase tracking-[0.16em] text-stone-300 outline-none transition focus:border-amber-300"
          >
            <option value="all">All labels</option>
            {availableLabels.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            value={assigneeFilter}
            onChange={(event) => setAssigneeFilter(event.target.value as AssigneeFilterValue)}
            className="h-8 rounded-full border border-zinc-700 bg-zinc-900/70 px-3 text-[10px] uppercase tracking-[0.16em] text-stone-300 outline-none transition focus:border-amber-300"
          >
            <option value="all">All assignees</option>
            <option value="me">Assigned to {currentUser.name ?? "me"}</option>
            <option value="unassigned">Unassigned</option>
          </select>

          <select
            value={dueDateFilter}
            onChange={(event) => setDueDateFilter(event.target.value as DueDateFilterValue)}
            className="h-8 rounded-full border border-zinc-700 bg-zinc-900/70 px-3 text-[10px] uppercase tracking-[0.16em] text-stone-300 outline-none transition focus:border-amber-300"
          >
            <option value="all">All dates</option>
            <option value="upcoming">Due in 7 days</option>
            <option value="overdue">Overdue</option>
            <option value="no-date">No due date</option>
          </select>

          {hasActiveTaskFilters ? (
            <button
              type="button"
              onClick={() => {
                setLabelFilter("all");
                setAssigneeFilter("all");
                setDueDateFilter("all");
              }}
              className="inline-flex h-8 items-center rounded-full border border-zinc-700 bg-zinc-900/70 px-3 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
            >
              Clear filters
            </button>
          ) : null}

          {hasActiveTaskFilters ? (
            <div className="rounded-full border border-zinc-700 bg-zinc-900/70 px-3 py-1 text-[9px] uppercase tracking-[0.18em] text-stone-300">
              Filtered view active
            </div>
          ) : null}
        </div>

        <div className="flex min-h-0 min-w-0 flex-1">
          <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-zinc-950/25 p-1.5 lg:p-2">
            {columns.length > 0 ? (
              isHydrated ? (
                <BoardDnd
                  projectSlug={projectSlug}
                  columns={boardColumns}
                  density={density}
                  currentUser={currentUser}
                  dragEnabled={!hasActiveTaskFilters}
                />
              ) : (
                <div className="flex h-full items-center justify-center rounded-[28px] border border-zinc-800/70 bg-zinc-900/35 text-sm text-stone-500">
                  Preparing board...
                </div>
              )
            ) : (
              <div className="flex h-full items-center justify-center rounded-[28px] border border-dashed border-zinc-700 bg-zinc-900/50 p-10 text-center text-sm text-stone-400">
                Add your first column from the sidebar or the quick palette to start using the board.
              </div>
            )}
          </section>
        </div>

        {isInfoOpen ? (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-zinc-950/76 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-[26px] border border-zinc-700 bg-zinc-900/95 p-4 shadow-[0_30px_100px_-50px_rgba(251,191,36,0.32)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.24em] text-amber-300">Canvas help</p>
                  <h2 className="mt-1.5 text-lg font-semibold text-stone-100">How to move around the board</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsInfoOpen(false)}
                  className="rounded-full border border-zinc-700 px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] text-stone-400 transition hover:border-zinc-500 hover:text-stone-100"
                >
                  Close
                </button>
              </div>

              <div className="mt-4 grid gap-3 text-sm text-stone-300">
                <div className="rounded-3xl border border-zinc-700 bg-zinc-800/60 p-3">
                  <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Pan</p>
                  <p className="mt-1.5 text-sm leading-6">Hold the middle mouse button anywhere on the canvas and move the mouse to pan freely.</p>
                </div>
                <div className="rounded-3xl border border-zinc-700 bg-zinc-800/60 p-3">
                  <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Wheel</p>
                  <p className="mt-1.5 text-sm leading-6">Use the normal wheel for vertical movement. Hold Shift while using the wheel to scroll horizontally.</p>
                </div>
                <div className="rounded-3xl border border-zinc-700 bg-zinc-800/60 p-3">
                  <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Quick add</p>
                  <p className="mt-1.5 text-sm leading-6">Use the Quick add button or Ctrl/Cmd + K to create tasks and columns without leaving the board.</p>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {isPaletteOpen ? (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-zinc-950/76 p-4 backdrop-blur-sm">
            <div className="w-full max-w-xl rounded-[26px] border border-zinc-700 bg-zinc-900/95 p-4 shadow-[0_30px_100px_-50px_rgba(251,191,36,0.36)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.24em] text-amber-300">Quick add</p>
                  <h2 className="mt-1.5 text-lg font-semibold text-stone-100">Create without leaving the canvas</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPaletteOpen(false)}
                  className="rounded-full border border-zinc-700 px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] text-stone-400 transition hover:border-zinc-500 hover:text-stone-100"
                >
                  Close
                </button>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setPaletteMode("column")}
                  className={`rounded-full px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] transition ${
                    paletteMode === "column"
                      ? "bg-amber-300 text-stone-950"
                      : "border border-zinc-700 bg-zinc-900/65 text-stone-300 hover:border-zinc-500 hover:text-stone-100"
                  }`}
                >
                  Column
                </button>
                <button
                  type="button"
                  onClick={() => setPaletteMode("task")}
                  className={`rounded-full px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] transition ${
                    paletteMode === "task"
                      ? "bg-amber-300 text-stone-950"
                      : "border border-zinc-700 bg-zinc-900/65 text-stone-300 hover:border-zinc-500 hover:text-stone-100"
                  }`}
                >
                  Task
                </button>
              </div>

              {paletteMode === "column" ? (
                <form action={handleQuickCreateColumn} className="mt-4 space-y-2.5">
                  <input type="hidden" name="projectSlug" value={projectSlug} />
                  <input
                    ref={columnNameInputRef}
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={40}
                    placeholder="Add a new production lane"
                    className="w-full rounded-2xl border border-zinc-700 bg-zinc-800/80 px-3 py-2.5 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                  />
                  <SubmitButton
                    idleLabel="Create column"
                    pendingLabel="Creating..."
                    className="rounded-full bg-amber-300 px-3 py-2 text-[11px] font-semibold text-stone-950 transition hover:bg-amber-200 disabled:opacity-70"
                  >
                    <PlusIcon className="h-3.5 w-3.5" />
                  </SubmitButton>
                </form>
              ) : (
                <form action={handleQuickCreateTask} className="mt-4 space-y-2.5">
                  <input type="hidden" name="projectSlug" value={projectSlug} />
                  <div className="space-y-2.5">
                    <label className="block space-y-2">
                      <span className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] text-stone-500">
                        <SearchIcon className="h-3.5 w-3.5" />
                        <span>Find column</span>
                      </span>
                      <div className="relative">
                        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-500" />
                        <input
                        ref={paletteSearchInputRef}
                        value={paletteQuery}
                        onChange={(event) => setPaletteQuery(event.target.value)}
                        type="text"
                        placeholder="Search lane by name"
                        className="w-full rounded-2xl border border-zinc-700 bg-zinc-800/80 pl-9 pr-3 py-2.5 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                        />
                      </div>
                    </label>

                    {filteredColumns.length > 0 ? (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {filteredColumns.slice(0, 8).map((column) => (
                            <button
                              key={column.id}
                              type="button"
                              title={column.name}
                              onClick={() => setSelectedColumnId(column.id)}
                              className={`max-w-44 truncate rounded-full border px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] transition ${
                                paletteSelectedColumnId === column.id
                                  ? "border-amber-300 bg-amber-300 text-stone-950"
                                  : "border-zinc-700 bg-zinc-900/65 text-stone-300 hover:border-zinc-500 hover:text-stone-100"
                              }`}
                            >
                              {column.name}
                            </button>
                          ))}
                        </div>

                        <select
                          name="columnId"
                          value={paletteSelectedColumnId}
                          onChange={(event) => setSelectedColumnId(event.target.value)}
                          title={paletteSelectedColumnName}
                          className="w-full rounded-2xl border border-zinc-700 bg-zinc-800/80 px-3 py-2.5 text-sm text-stone-100 outline-none transition focus:border-amber-300"
                        >
                          {filteredColumns.map((column) => (
                            <option key={column.id} value={column.id} title={column.name}>
                              {column.name}
                            </option>
                          ))}
                        </select>

                        <input
                          ref={taskTitleInputRef}
                          name="title"
                          type="text"
                          required
                          minLength={2}
                          maxLength={120}
                          placeholder="Ship keyboard canvas pan"
                          className="w-full rounded-2xl border border-zinc-700 bg-zinc-800/80 px-3 py-2.5 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                        />
                        <textarea
                          name="description"
                          rows={2}
                          maxLength={280}
                          placeholder="Optional context for the task"
                          className="w-full resize-none rounded-2xl border border-zinc-700 bg-zinc-800/80 px-3 py-2.5 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                        />
                        <SubmitButton
                          idleLabel="Create task"
                          pendingLabel="Creating..."
                          className="rounded-full bg-amber-300 px-3 py-2 text-[11px] font-semibold text-stone-950 transition hover:bg-amber-200 disabled:opacity-70"
                        >
                          <PlusIcon className="h-3.5 w-3.5" />
                        </SubmitButton>
                      </>
                    ) : (
                      <div className="rounded-3xl border border-dashed border-zinc-700 bg-zinc-800/55 px-4 py-5 text-sm text-stone-400">
                        No columns match this search. Clear the filter or create a new column first.
                      </div>
                    )}
                  </div>
                </form>
              )}

              <p className="mt-4 text-xs text-stone-500">Shortcuts: Ctrl/Cmd + K quick add, Ctrl/Cmd + B canvas help.</p>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}