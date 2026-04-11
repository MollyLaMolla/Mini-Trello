"use client";

import { useEffect, useRef } from "react";

import {
  archiveTask,
  createChecklistItem,
  createTaskComment,
  deleteChecklistItem,
  deleteTask,
  deleteTaskComment,
  moveTask,
  moveTaskAcrossColumns,
  toggleChecklistItem,
  updateTask,
} from "../actions";
import { getTaskLabelOption, taskLabelOptions } from "@/lib/task-metadata";
import { ArrowsHorizontalIcon, CalendarIcon, ChatBubbleIcon, ChecklistIcon, SaveIcon, TagIcon, TrashIcon, UserCircleIcon } from "./icons";
import { PendingIconButton } from "./pending-icon-button";
import { SubmitButton } from "./submit-button";
import { showToast } from "./toast-events";
import type { BoardMember, BoardTask } from "./types";

type TaskDetailsDialogProps = {
  open: boolean;
  onClose: () => void;
  projectSlug: string;
  columnName: string;
  task: BoardTask;
  currentUser: BoardMember;
  members: BoardMember[];
};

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

function formatDateTimeInputValue(value: string | Date | null) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const timezoneOffsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - timezoneOffsetMs).toISOString().slice(0, 16);
}

function getAuthorInitials(author: BoardMember) {
  const base = author.name?.trim() || author.email;
  const parts = base.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }

  return base.slice(0, 2).toUpperCase();
}

function getTaskActivityLabel(type: string) {
  switch (type) {
    case "task.created":
      return "Created";
    case "task.renamed":
      return "Title";
    case "task.description":
      return "Description";
    case "task.label":
      return "Label";
    case "task.due-date":
      return "Due date";
    case "task.assignee":
      return "Assignee";
    case "task.reordered":
      return "Reordered";
    case "task.moved-column":
      return "Moved lane";
    case "task.archived":
      return "Archived";
    case "task.restored":
      return "Restored";
    case "checklist.created":
      return "Checklist";
    case "checklist.toggled":
      return "Checklist";
    case "checklist.deleted":
      return "Checklist";
    case "comment.created":
      return "Comment";
    case "comment.deleted":
      return "Comment";
    default:
      return "Update";
  }
}

function getTaskActivityBadgeClassName(type: string) {
  if (type.startsWith("comment.")) {
    return "border-emerald-400/35 bg-emerald-400/10 text-emerald-100";
  }

  if (type.startsWith("checklist.")) {
    return "border-teal-400/35 bg-teal-400/10 text-teal-100";
  }

  if (type === "task.assignee") {
    return "border-fuchsia-400/35 bg-fuchsia-400/10 text-fuchsia-100";
  }

  if (type === "task.reordered" || type === "task.moved-column") {
    return "border-sky-400/35 bg-sky-400/10 text-sky-100";
  }

  if (type === "task.archived" || type === "task.restored") {
    return "border-violet-400/35 bg-violet-400/10 text-violet-100";
  }

  return "border-amber-300/35 bg-amber-300/10 text-amber-100";
}

export function TaskDetailsDialog({ open, onClose, projectSlug, columnName, task, currentUser, members }: TaskDetailsDialogProps) {
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const overlayPressStartedRef = useRef(false);
  const shortTaskId = task.id.slice(-6).toUpperCase();
  const taskLabel = getTaskLabelOption(task.label);
  const dueDateLabel = task.dueDate ? formatMetaDate(task.dueDate) : "No due date";
  const checklistCompletedCount = task.checklistItems.filter((item) => item.completed).length;
  const assignableMembers = members
    .slice()
    .sort((left, right) => (left.role === right.role ? (left.name ?? left.email).localeCompare(right.name ?? right.email) : left.role === "owner" ? -1 : 1));
  const hasDescription = Boolean(task.description?.trim());
  const completionRatio = task.checklistItems.length > 0 ? checklistCompletedCount / task.checklistItems.length : 0;
  const completionPercentage = Math.round(completionRatio * 100);
  const dueDateInputValue = formatDateTimeInputValue(task.dueDate);

  useEffect(() => {
    if (!open) {
      return;
    }

    const documentElement = document.documentElement;
    const previousOverflow = document.body.style.overflow;
    const previousDocumentOverflow = documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    documentElement.style.overflow = "hidden";

    const animationFrameId = window.requestAnimationFrame(() => {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      documentElement.style.overflow = previousDocumentOverflow;
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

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
      onClose();
    }
  }

  async function handleUpdateTask(formData: FormData) {
    try {
      await updateTask(formData);
      showToast({ title: "Task saved", description: "Your task changes were saved.", variant: "success" });
    } catch {
      showToast({ title: "Task not saved", description: "Something went wrong while saving the task.", variant: "error" });
    }
  }

  async function handleDeleteTask(formData: FormData) {
    try {
      await deleteTask(formData);
      showToast({ title: "Task deleted", description: "The task was removed from the board.", variant: "success" });
      onClose();
    } catch {
      showToast({ title: "Task not deleted", description: "Something went wrong while deleting the task.", variant: "error" });
    }
  }

  async function handleArchiveTask(formData: FormData) {
    try {
      await archiveTask(formData);
      showToast({ title: "Card archived", description: "The card was moved out of the active board.", variant: "success" });
      onClose();
    } catch {
      showToast({ title: "Card not archived", description: "Something went wrong while archiving this card.", variant: "error" });
    }
  }

  async function handleMoveTask(formData: FormData) {
    try {
      await moveTask(formData);
      showToast({ title: "Card reordered", description: "The card was moved within the current lane.", variant: "success" });
    } catch {
      showToast({ title: "Card not moved", description: "Something went wrong while reordering this card.", variant: "error" });
    }
  }

  async function handleMoveTaskAcrossColumns(formData: FormData) {
    try {
      await moveTaskAcrossColumns(formData);
      showToast({ title: "Lane updated", description: "The card was moved to a different lane.", variant: "success" });
    } catch {
      showToast({ title: "Lane not updated", description: "Something went wrong while moving this card.", variant: "error" });
    }
  }

  async function handleCreateChecklistItem(formData: FormData) {
    try {
      await createChecklistItem(formData);
      showToast({ title: "Checklist item added", description: "The checklist was updated.", variant: "success" });
    } catch {
      showToast({ title: "Checklist not updated", description: "Something went wrong while adding the checklist item.", variant: "error" });
    }
  }

  async function handleToggleChecklistItem(formData: FormData) {
    try {
      await toggleChecklistItem(formData);
    } catch {
      showToast({ title: "Checklist not updated", description: "Something went wrong while toggling the checklist item.", variant: "error" });
    }
  }

  async function handleDeleteChecklistItem(formData: FormData) {
    try {
      await deleteChecklistItem(formData);
      showToast({ title: "Checklist item removed", description: "The checklist was updated.", variant: "success" });
    } catch {
      showToast({ title: "Checklist not updated", description: "Something went wrong while deleting the checklist item.", variant: "error" });
    }
  }

  async function handleCreateTaskComment(formData: FormData) {
    try {
      await createTaskComment(formData);
      showToast({ title: "Comment added", description: "The activity thread was updated.", variant: "success" });
    } catch {
      showToast({ title: "Comment not added", description: "Something went wrong while posting the comment.", variant: "error" });
    }
  }

  async function handleDeleteTaskComment(formData: FormData) {
    try {
      await deleteTaskComment(formData);
      showToast({ title: "Comment removed", description: "The activity thread was updated.", variant: "success" });
    } catch {
      showToast({ title: "Comment not removed", description: "Something went wrong while deleting the comment.", variant: "error" });
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="absolute inset-0 bg-zinc-950/78 backdrop-blur-sm"
        onMouseDown={handleOverlayMouseDown}
        onMouseUp={handleOverlayMouseUp}
      />
      <div className="pointer-events-none relative flex h-full items-center justify-center overflow-hidden p-3 lg:p-4">
        <div
          className="pointer-events-auto box-border flex h-full max-h-full w-full max-w-368 flex-col overflow-hidden rounded-[30px] border border-zinc-700/80 bg-linear-to-b from-zinc-900/98 to-zinc-950/98 shadow-[0_36px_120px_-52px_rgba(0,0,0,0.96)]"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="shrink-0 border-b border-zinc-800/80 bg-zinc-950/72 px-4 pb-4 pt-4 lg:px-6 lg:pb-5 lg:pt-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-7 items-center rounded-full border border-zinc-700 bg-zinc-900/90 px-3 text-[9px] uppercase tracking-[0.22em] text-stone-400">
                    Card detail
                  </span>
                  <span className="inline-flex h-7 max-w-48 items-center rounded-full border border-zinc-700 bg-zinc-900/75 px-3 text-[9px] uppercase tracking-[0.18em] text-stone-300">
                    <span className="truncate" title={columnName}>{columnName}</span>
                  </span>
                  <span className="inline-flex h-7 items-center rounded-full border border-zinc-700 bg-zinc-900/75 px-3 text-[9px] uppercase tracking-[0.18em] text-stone-500">
                    #{shortTaskId}
                  </span>
                </div>

                <h2 className="mt-3 text-xl font-semibold text-stone-100 lg:text-2xl">{task.title}</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-stone-400">
                  Edit the brief, progress, comments and movement of this card without leaving the board.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {taskLabel ? (
                    <span className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[10px] uppercase tracking-[0.16em] ${taskLabel.badgeClassName}`}>
                      <TagIcon className="h-3.5 w-3.5" />
                      <span>{taskLabel.label}</span>
                    </span>
                  ) : (
                    <span className="inline-flex h-8 items-center rounded-full border border-zinc-700 bg-zinc-900/80 px-3 text-[10px] uppercase tracking-[0.16em] text-stone-400">
                      No label
                    </span>
                  )}

                  <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900/80 px-3 text-[10px] uppercase tracking-[0.16em] text-stone-300">
                    <UserCircleIcon className="h-3.5 w-3.5" />
                    <span className="max-w-40 truncate">{task.assignee?.name ?? task.assignee?.email ?? "Unassigned"}</span>
                  </span>

                  <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900/80 px-3 text-[10px] uppercase tracking-[0.16em] text-stone-300">
                    <CalendarIcon className="h-3.5 w-3.5" />
                    <span>{dueDateInputValue ? dueDateLabel : "No due date"}</span>
                  </span>

                  <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900/80 px-3 text-[10px] uppercase tracking-[0.16em] text-stone-300">
                    <ChecklistIcon className="h-3.5 w-3.5" />
                    <span>{task.checklistItems.length > 0 ? `${completionPercentage}% complete` : "No checklist"}</span>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 shrink-0 items-center rounded-full border border-zinc-700 bg-zinc-900/85 px-4 text-[10px] font-medium uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
              >
                Close
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-4 [scrollbar-gutter:stable] lg:px-6 lg:pb-6 lg:pt-5">
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_24rem]">
              <div className="space-y-5">
                <form action={handleUpdateTask} className="space-y-5 rounded-[28px] border border-zinc-800/80 bg-zinc-900/58 p-4 lg:p-5">
                  <input type="hidden" name="projectSlug" value={projectSlug} />
                  <input type="hidden" name="taskId" value={task.id} />

                  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
                    <div className="space-y-4">
                      <label className="block space-y-2">
                        <span className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Title</span>
                        <input
                          ref={titleInputRef}
                          name="title"
                          type="text"
                          required
                          minLength={2}
                          maxLength={120}
                          defaultValue={task.title}
                          title={task.title}
                          className="w-full rounded-3xl border border-zinc-700 bg-zinc-950/82 px-4 py-3.5 text-lg font-semibold text-stone-100 outline-none transition focus:border-amber-300 wrap-anywhere"
                        />
                      </label>

                      <label className="block space-y-2">
                        <span className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Description</span>
                        <textarea
                          name="description"
                          rows={10}
                          maxLength={280}
                          defaultValue={task.description ?? ""}
                          title={task.description ?? ""}
                          placeholder="Add scope, acceptance criteria, context or handoff notes for this card"
                          className="w-full resize-y rounded-3xl border border-zinc-700 bg-zinc-950/82 px-4 py-3.5 text-sm leading-6 text-stone-200 outline-none transition placeholder:text-stone-500 focus:border-amber-300 wrap-anywhere"
                        />
                      </label>
                    </div>

                    <div className="space-y-3 rounded-3xl border border-zinc-800/80 bg-zinc-950/55 p-3.5">
                      <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Card snapshot</p>

                      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
                        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/80 px-3 py-3">
                          <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Comments</p>
                          <p className="mt-2 text-lg font-semibold text-stone-100">{task.comments.length}</p>
                        </div>
                        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/80 px-3 py-3">
                          <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Checklist</p>
                          <p className="mt-2 text-lg font-semibold text-stone-100">{checklistCompletedCount}/{task.checklistItems.length}</p>
                        </div>
                        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/80 px-3 py-3">
                          <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Created</p>
                          <p className="mt-2 text-sm leading-6 text-stone-300">{formatMetaDate(task.createdAt)}</p>
                        </div>
                        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/80 px-3 py-3">
                          <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Last updated</p>
                          <p className="mt-2 text-sm leading-6 text-stone-300">{formatMetaDate(task.updatedAt)}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-3">
                    <label className="block space-y-2">
                      <span className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[0.22em] text-stone-500">
                        <TagIcon className="h-3.5 w-3.5" />
                        <span>Label</span>
                      </span>
                      <select
                        name="label"
                        defaultValue={task.label ?? ""}
                        className="h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-950/82 px-4 text-sm text-stone-100 outline-none transition focus:border-amber-300"
                      >
                        <option value="">No label</option>
                        {taskLabelOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-2">
                      <span className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[0.22em] text-stone-500">
                        <CalendarIcon className="h-3.5 w-3.5" />
                        <span>Due date</span>
                      </span>
                      <input
                        name="dueDate"
                        type="datetime-local"
                        defaultValue={dueDateInputValue}
                        className="h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-950/82 px-4 text-sm text-stone-100 outline-none transition focus:border-amber-300"
                      />
                    </label>

                    <label className="block space-y-2">
                      <span className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[0.22em] text-stone-500">
                        <UserCircleIcon className="h-3.5 w-3.5" />
                        <span>Assignee</span>
                      </span>
                      <select
                        name="assigneeId"
                        defaultValue={task.assigneeId ?? ""}
                        className="h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-950/82 px-4 text-sm text-stone-100 outline-none transition focus:border-amber-300"
                      >
                        <option value="">Unassigned</option>
                        {assignableMembers.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name ?? member.email}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-4">
                    <SubmitButton
                      idleLabel="Save changes"
                      pendingLabel="Saving..."
                      className="h-11 min-w-40 rounded-full bg-amber-300 px-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-950 transition hover:bg-amber-200 disabled:opacity-70"
                    >
                      <SaveIcon className="h-4 w-4" />
                    </SubmitButton>
                    <span className="text-xs text-stone-500">
                      {hasDescription ? "Keep this card updated as the single source of truth for the work." : "Add enough context here so teammates do not need to open other tools."}
                    </span>
                  </div>
                </form>

                <section className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/58 p-4 lg:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <ChecklistIcon className="h-4 w-4 text-amber-300" />
                      <p className="text-sm font-semibold text-stone-100">Checklist</p>
                    </div>
                    <div className="min-w-52 flex-1 max-w-xs">
                      <div className="h-2 rounded-full bg-zinc-800">
                        <div className="h-2 rounded-full bg-amber-300 transition-[width]" style={{ width: `${completionPercentage}%` }} />
                      </div>
                      <p className="mt-2 text-right text-xs text-stone-400">
                        {task.checklistItems.length > 0 ? `${checklistCompletedCount}/${task.checklistItems.length} completed` : "No checklist yet"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {task.checklistItems.length > 0 ? (
                      task.checklistItems.map((item) => (
                        <div key={item.id} className="flex items-center gap-2 rounded-[22px] border border-zinc-800/80 bg-zinc-950/72 px-3 py-3">
                          <form action={handleToggleChecklistItem} className="min-w-0 flex-1">
                            <input type="hidden" name="projectSlug" value={projectSlug} />
                            <input type="hidden" name="checklistItemId" value={item.id} />
                            <PendingIconButton label={`Toggle checklist item ${item.title}`} className="flex w-full items-center gap-3 text-left text-sm text-stone-200">
                              <span className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${item.completed ? "border-emerald-400/40 bg-emerald-400/12 text-emerald-200" : "border-zinc-600 text-stone-500"}`}>
                                {item.completed ? "✓" : ""}
                              </span>
                              <span className={`wrap-anywhere ${item.completed ? "line-through text-stone-500" : "text-stone-200"}`}>{item.title}</span>
                            </PendingIconButton>
                          </form>

                          <form action={handleDeleteChecklistItem}>
                            <input type="hidden" name="projectSlug" value={projectSlug} />
                            <input type="hidden" name="checklistItemId" value={item.id} />
                            <PendingIconButton label={`Delete checklist item ${item.title}`} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 text-stone-500 transition hover:border-red-500/35 hover:text-red-200">
                              <TrashIcon className="h-3.5 w-3.5" />
                            </PendingIconButton>
                          </form>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-[22px] border border-dashed border-zinc-700 px-4 py-5 text-sm text-stone-500">
                        Break the work into visible steps so progress is obvious at a glance.
                      </div>
                    )}
                  </div>

                  <form action={handleCreateChecklistItem} className="mt-4 flex flex-wrap items-center gap-2">
                    <input type="hidden" name="projectSlug" value={projectSlug} />
                    <input type="hidden" name="taskId" value={task.id} />
                    <input
                      name="title"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      placeholder="Add checklist item"
                      className="h-11 min-w-0 flex-1 rounded-2xl border border-zinc-700 bg-zinc-950/82 px-4 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                    />
                    <SubmitButton
                      idleLabel="Add item"
                      pendingLabel="Adding..."
                      className="h-11 rounded-full border border-amber-300/35 bg-amber-300/12 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-100 transition hover:border-amber-300/55 hover:bg-amber-300/18 disabled:opacity-70"
                    />
                  </form>
                </section>

                <section className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/58 p-4 lg:p-5">
                  <div className="flex items-center gap-2">
                    <ChatBubbleIcon className="h-4 w-4 text-amber-300" />
                    <p className="text-sm font-semibold text-stone-100">Comments</p>
                  </div>

                  <form action={handleCreateTaskComment} className="mt-4 rounded-3xl border border-zinc-800/80 bg-zinc-950/72 p-3.5">
                    <input type="hidden" name="projectSlug" value={projectSlug} />
                    <input type="hidden" name="taskId" value={task.id} />
                    <textarea
                      name="content"
                      rows={3}
                      required
                      minLength={2}
                      maxLength={400}
                      placeholder={`Comment as ${currentUser.name ?? currentUser.email}`}
                      className="w-full resize-y rounded-[20px] border border-zinc-700 bg-zinc-900/88 px-4 py-3 text-sm leading-6 text-stone-200 outline-none transition placeholder:text-stone-500 focus:border-amber-300 wrap-anywhere"
                    />
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <p className="text-xs text-stone-500">Use comments for decisions, blockers and handoff context.</p>
                      <SubmitButton
                        idleLabel="Add comment"
                        pendingLabel="Posting..."
                        className="h-10 rounded-full border border-amber-300/35 bg-amber-300/12 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-100 transition hover:border-amber-300/55 hover:bg-amber-300/18 disabled:opacity-70"
                      >
                        <ChatBubbleIcon className="h-4 w-4" />
                      </SubmitButton>
                    </div>
                  </form>

                  <div className="mt-4 space-y-3">
                    {task.comments.length > 0 ? (
                      task.comments.map((comment) => (
                        <div key={comment.id} className="rounded-3xl border border-zinc-800/80 bg-zinc-950/72 p-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-start gap-3">
                              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-xs font-semibold text-stone-100">
                                {getAuthorInitials(comment.author)}
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <p className="text-sm font-medium text-stone-100">{comment.author.name ?? comment.author.email}</p>
                                  <span className="text-xs text-stone-500">{formatMetaDate(comment.createdAt)}</span>
                                </div>
                                <p className="mt-2 text-sm leading-6 text-stone-300 wrap-anywhere">{comment.content}</p>
                              </div>
                            </div>

                            <form action={handleDeleteTaskComment}>
                              <input type="hidden" name="projectSlug" value={projectSlug} />
                              <input type="hidden" name="commentId" value={comment.id} />
                              <PendingIconButton label={`Delete comment by ${comment.author.name ?? comment.author.email}`} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-700 text-stone-500 transition hover:border-red-500/35 hover:text-red-200">
                                <TrashIcon className="h-3.5 w-3.5" />
                              </PendingIconButton>
                            </form>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-[22px] border border-dashed border-zinc-700 px-4 py-5 text-sm text-stone-500">
                        No comments yet. Use this thread to keep decisions and context attached to the card itself.
                      </div>
                    )}
                  </div>
                </section>
              </div>

              <aside className="space-y-4">
                <section className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/58 p-4">
                  <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Card metadata</p>

                  <div className="mt-3 space-y-2.5 text-sm text-stone-300">
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-950/72 px-3 py-2.5">
                      <span className="text-stone-500">Lane</span>
                      <span title={columnName} className="max-w-36 truncate text-right">{columnName}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-950/72 px-3 py-2.5">
                      <span className="text-stone-500">Card ID</span>
                      <span>{shortTaskId}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-950/72 px-3 py-2.5">
                      <span className="text-stone-500">Assignee</span>
                      <span className="max-w-36 truncate text-right">{task.assignee?.name ?? task.assignee?.email ?? "Unassigned"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-950/72 px-3 py-2.5">
                      <span className="text-stone-500">Due</span>
                      <span className="max-w-36 text-right text-xs">{dueDateLabel}</span>
                    </div>
                  </div>
                </section>

                <section className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/58 p-4">
                  <div className="flex items-center gap-2">
                    <ArrowsHorizontalIcon className="h-4 w-4 text-amber-300" />
                    <p className="text-sm font-semibold text-stone-100">Quick actions</p>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="rounded-[22px] border border-zinc-800/80 bg-zinc-950/72 p-3">
                      <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Reorder in lane</p>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <form action={handleMoveTask}>
                          <input type="hidden" name="projectSlug" value={projectSlug} />
                          <input type="hidden" name="taskId" value={task.id} />
                          <input type="hidden" name="direction" value="up" />
                          <SubmitButton idleLabel="Move up" pendingLabel="Moving..." className="h-10 w-full rounded-full border border-zinc-700 bg-zinc-900/82 px-4 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100 disabled:opacity-70" />
                        </form>
                        <form action={handleMoveTask}>
                          <input type="hidden" name="projectSlug" value={projectSlug} />
                          <input type="hidden" name="taskId" value={task.id} />
                          <input type="hidden" name="direction" value="down" />
                          <SubmitButton idleLabel="Move down" pendingLabel="Moving..." className="h-10 w-full rounded-full border border-zinc-700 bg-zinc-900/82 px-4 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100 disabled:opacity-70" />
                        </form>
                      </div>
                    </div>

                    <div className="rounded-[22px] border border-zinc-800/80 bg-zinc-950/72 p-3">
                      <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Change lane</p>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <form action={handleMoveTaskAcrossColumns}>
                          <input type="hidden" name="projectSlug" value={projectSlug} />
                          <input type="hidden" name="taskId" value={task.id} />
                          <input type="hidden" name="direction" value="left" />
                          <SubmitButton idleLabel="Move left" pendingLabel="Moving..." className="h-10 w-full rounded-full border border-zinc-700 bg-zinc-900/82 px-4 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100 disabled:opacity-70" />
                        </form>
                        <form action={handleMoveTaskAcrossColumns}>
                          <input type="hidden" name="projectSlug" value={projectSlug} />
                          <input type="hidden" name="taskId" value={task.id} />
                          <input type="hidden" name="direction" value="right" />
                          <SubmitButton idleLabel="Move right" pendingLabel="Moving..." className="h-10 w-full rounded-full border border-zinc-700 bg-zinc-900/82 px-4 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100 disabled:opacity-70" />
                        </form>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/58 p-4">
                  <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Activity</p>
                  <div className="mt-4 space-y-3 text-sm text-stone-300">
                    {task.activityEntries.length > 0 ? (
                      task.activityEntries.map((entry) => (
                        <div key={entry.id} className="rounded-[22px] border border-zinc-800/80 bg-zinc-950/72 px-3 py-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`inline-flex h-6 items-center rounded-full border px-2.5 text-[9px] uppercase tracking-[0.14em] ${getTaskActivityBadgeClassName(entry.type)}`}>
                                  {getTaskActivityLabel(entry.type)}
                                </span>
                                <p className="text-sm font-medium text-stone-100">{entry.actorName}</p>
                              </div>
                              <p className="mt-2 text-sm leading-6 text-stone-300">{entry.message}</p>
                            </div>
                            <p className="shrink-0 text-[10px] uppercase tracking-[0.16em] text-stone-500">{formatMetaDate(entry.createdAt)}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-[22px] border border-dashed border-zinc-700 px-4 py-5 text-sm text-stone-500">
                        Activity will appear here as the card changes over time.
                      </div>
                    )}
                  </div>
                </section>

                <section className="rounded-[28px] border border-zinc-800/80 bg-zinc-900/58 p-4">
                  <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Archive and delete</p>
                  <p className="mt-3 text-sm leading-6 text-stone-400">Archive keeps the card recoverable from the workspace archive. Delete permanently removes it together with its comments and checklist history.</p>
                  <form action={handleArchiveTask} className="mt-4">
                    <input type="hidden" name="projectSlug" value={projectSlug} />
                    <input type="hidden" name="taskId" value={task.id} />
                    <SubmitButton
                      idleLabel="Archive card"
                      pendingLabel="Archiving..."
                      className="h-11 w-full rounded-full border border-amber-300/35 bg-amber-300/12 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-100 transition hover:border-amber-300/55 hover:bg-amber-300/18 disabled:opacity-70"
                    >
                      <SaveIcon className="h-4 w-4" />
                    </SubmitButton>
                  </form>
                  <form action={handleDeleteTask} className="mt-3">
                    <input type="hidden" name="projectSlug" value={projectSlug} />
                    <input type="hidden" name="taskId" value={task.id} />
                    <SubmitButton
                      idleLabel="Delete card"
                      pendingLabel="Deleting..."
                      className="h-11 w-full rounded-full border border-red-500/35 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-red-200 transition hover:bg-red-500/10 disabled:opacity-70"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </SubmitButton>
                  </form>
                </section>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}