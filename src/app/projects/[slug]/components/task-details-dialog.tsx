"use client";

import { useEffect, useRef } from "react";

import {
  createChecklistItem,
  createTaskComment,
  deleteChecklistItem,
  deleteTask,
  deleteTaskComment,
  toggleChecklistItem,
  updateTask,
} from "../actions";
import { getTaskLabelOption, taskLabelOptions } from "@/lib/task-metadata";
import { CalendarIcon, ChatBubbleIcon, ChecklistIcon, SaveIcon, TagIcon, TrashIcon, UserCircleIcon } from "./icons";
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
  return base.slice(0, 2).toUpperCase();
}

export function TaskDetailsDialog({ open, onClose, projectSlug, columnName, task, currentUser }: TaskDetailsDialogProps) {
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const overlayPressStartedRef = useRef(false);
  const shortTaskId = task.id.slice(-6).toUpperCase();
  const taskLabel = getTaskLabelOption(task.label);
  const dueDateLabel = task.dueDate ? formatMetaDate(task.dueDate) : "No due date";
  const checklistCompletedCount = task.checklistItems.filter((item) => item.completed).length;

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
      onClose();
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
      <div className="relative flex h-full items-center justify-center overflow-hidden p-4 pointer-events-none">
      <div
        className="pointer-events-auto box-border flex h-full max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-[28px] border border-zinc-700 bg-zinc-900/96 shadow-[0_36px_110px_-58px_rgba(0,0,0,1)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="shrink-0 border-b border-zinc-700/80 bg-zinc-900/96 px-4 pb-4 pt-4 lg:px-5 lg:pb-4 lg:pt-5">
          <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[9px] uppercase tracking-[0.24em] text-stone-500">Task details</p>
            <div className="mt-2 flex min-w-0 items-center gap-2">
              <span title={columnName} className="max-w-44 truncate rounded-full border border-zinc-600 bg-zinc-800/75 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-stone-300">
                {columnName}
              </span>
              <div className="h-4 w-px shrink-0 bg-zinc-700/80" />
              <p className="truncate text-sm text-stone-400">Open, edit and manage this card</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 shrink-0 items-center rounded-full border border-zinc-700 bg-zinc-800/75 px-3 text-[9px] font-medium uppercase tracking-[0.18em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
          >
            Close
          </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-4 [scrollbar-gutter:stable] lg:px-5 lg:pb-5">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-4">
            <form action={handleUpdateTask} className="space-y-4">
            <input type="hidden" name="projectSlug" value={projectSlug} />
            <input type="hidden" name="taskId" value={task.id} />

            <label className="block space-y-2">
              <span className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Title</span>
              <input
                ref={titleInputRef}
                name="title"
                type="text"
                required
                minLength={2}
                maxLength={120}
                defaultValue={task.title}
                title={task.title}
                className="w-full rounded-2xl border border-zinc-700 bg-zinc-800/90 px-4 py-3 text-base font-semibold text-stone-100 outline-none transition focus:border-amber-300 wrap-anywhere"
              />
            </label>

            <div className="grid gap-3 md:grid-cols-3">
              <label className="block space-y-2">
                <span className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] text-stone-500">
                  <TagIcon className="h-3.5 w-3.5" />
                  <span>Label</span>
                </span>
                <select
                  name="label"
                  defaultValue={task.label ?? ""}
                  className="h-11 w-full rounded-2xl border border-zinc-700 bg-zinc-800/90 px-4 text-sm text-stone-100 outline-none transition focus:border-amber-300"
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
                <span className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] text-stone-500">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  <span>Due date</span>
                </span>
                <input
                  name="dueDate"
                  type="datetime-local"
                  defaultValue={formatDateTimeInputValue(task.dueDate)}
                  className="h-11 w-full rounded-2xl border border-zinc-700 bg-zinc-800/90 px-4 text-sm text-stone-100 outline-none transition focus:border-amber-300"
                />
              </label>

              <label className="block space-y-2">
                <span className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] text-stone-500">
                  <UserCircleIcon className="h-3.5 w-3.5" />
                  <span>Assignee</span>
                </span>
                <select
                  name="assigneeId"
                  defaultValue={task.assigneeId ?? ""}
                  className="h-11 w-full rounded-2xl border border-zinc-700 bg-zinc-800/90 px-4 text-sm text-stone-100 outline-none transition focus:border-amber-300"
                >
                  <option value="">Unassigned</option>
                  <option value={currentUser.id}>{currentUser.name ?? currentUser.email}</option>
                </select>
              </label>
            </div>

            <label className="block space-y-2">
              <span className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Description</span>
              <textarea
                name="description"
                rows={10}
                maxLength={280}
                defaultValue={task.description ?? ""}
                title={task.description ?? ""}
                placeholder="Add more context, acceptance criteria or notes for this task"
                className="w-full resize-y rounded-2xl border border-zinc-700 bg-zinc-800/90 px-4 py-3 text-sm leading-6 text-stone-200 outline-none transition placeholder:text-stone-500 focus:border-amber-300 wrap-anywhere"
              />
            </label>

            <div className="flex items-center gap-2 border-t border-zinc-700/80 pt-4">
              <SubmitButton
                idleLabel="Save changes"
                pendingLabel="Saving..."
                className="h-10 min-w-0 flex-1 rounded-full bg-amber-300 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-950 transition hover:bg-amber-200 disabled:opacity-70"
              >
                <SaveIcon className="h-4 w-4" />
              </SubmitButton>

              <button
                type="submit"
                formAction={handleDeleteTask}
                className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-red-500/35 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-red-200 transition hover:bg-red-500/10"
              >
                <TrashIcon className="h-4 w-4" />
                <span>Delete task</span>
              </button>
            </div>
            </form>

            <section className="rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ChecklistIcon className="h-4 w-4 text-amber-300" />
                  <p className="text-sm font-semibold text-stone-100">Checklist</p>
                </div>
                <p className="text-xs text-stone-400">
                  {task.checklistItems.length > 0 ? `${checklistCompletedCount}/${task.checklistItems.length} completed` : "No checklist yet"}
                </p>
              </div>

              <div className="mt-3 space-y-2">
                {task.checklistItems.length > 0 ? (
                  task.checklistItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900/70 px-3 py-2">
                      <form action={handleToggleChecklistItem} className="min-w-0 flex-1">
                        <input type="hidden" name="projectSlug" value={projectSlug} />
                        <input type="hidden" name="checklistItemId" value={item.id} />
                        <button type="submit" className="flex w-full items-center gap-2 text-left text-sm text-stone-200">
                          <span className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${item.completed ? "border-emerald-400/40 bg-emerald-400/12 text-emerald-200" : "border-zinc-600 text-stone-500"}`}>
                            {item.completed ? "✓" : ""}
                          </span>
                          <span className={item.completed ? "line-through text-stone-500" : "text-stone-200"}>{item.title}</span>
                        </button>
                      </form>

                      <form action={handleDeleteChecklistItem}>
                        <input type="hidden" name="projectSlug" value={projectSlug} />
                        <input type="hidden" name="checklistItemId" value={item.id} />
                        <button type="submit" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 text-stone-500 transition hover:border-red-500/35 hover:text-red-200">
                          <TrashIcon className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-zinc-700 px-4 py-5 text-sm text-stone-500">
                    Break the task into concrete steps to make progress more visible.
                  </div>
                )}
              </div>

              <form action={handleCreateChecklistItem} className="mt-3 flex items-center gap-2">
                <input type="hidden" name="projectSlug" value={projectSlug} />
                <input type="hidden" name="taskId" value={task.id} />
                <input
                  name="title"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  placeholder="Add checklist item"
                  className="h-10 min-w-0 flex-1 rounded-2xl border border-zinc-700 bg-zinc-900/92 px-4 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                />
                <SubmitButton
                  idleLabel="Add"
                  pendingLabel="Adding..."
                  className="h-10 rounded-full bg-zinc-100 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-950 transition hover:bg-white disabled:opacity-70"
                />
              </form>
            </section>

            <section className="rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4">
              <div className="flex items-center gap-2">
                <ChatBubbleIcon className="h-4 w-4 text-amber-300" />
                <p className="text-sm font-semibold text-stone-100">Comments</p>
              </div>

              <div className="mt-3 space-y-3">
                {task.comments.length > 0 ? (
                  task.comments.map((comment) => (
                    <div key={comment.id} className="rounded-2xl border border-zinc-700 bg-zinc-900/70 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-700 text-xs font-semibold text-stone-100">
                            {getAuthorInitials(comment.author)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-stone-100">{comment.author.name ?? comment.author.email}</p>
                            <p className="mt-0.5 text-xs text-stone-500">{formatMetaDate(comment.createdAt)}</p>
                            <p className="mt-2 text-sm leading-6 text-stone-300 wrap-anywhere">{comment.content}</p>
                          </div>
                        </div>

                        <form action={handleDeleteTaskComment}>
                          <input type="hidden" name="projectSlug" value={projectSlug} />
                          <input type="hidden" name="commentId" value={comment.id} />
                          <button type="submit" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-zinc-700 text-stone-500 transition hover:border-red-500/35 hover:text-red-200">
                            <TrashIcon className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-zinc-700 px-4 py-5 text-sm text-stone-500">
                    No comments yet. Use this space for decisions, rationale or handoff notes.
                  </div>
                )}
              </div>

              <form action={handleCreateTaskComment} className="mt-3 space-y-2">
                <input type="hidden" name="projectSlug" value={projectSlug} />
                <input type="hidden" name="taskId" value={task.id} />
                <textarea
                  name="content"
                  rows={3}
                  required
                  minLength={2}
                  maxLength={400}
                  placeholder={`Comment as ${currentUser.name ?? currentUser.email}`}
                  className="w-full resize-y rounded-2xl border border-zinc-700 bg-zinc-900/92 px-4 py-3 text-sm leading-6 text-stone-200 outline-none transition placeholder:text-stone-500 focus:border-amber-300 wrap-anywhere"
                />
                <SubmitButton
                  idleLabel="Add comment"
                  pendingLabel="Posting..."
                  className="h-10 rounded-full bg-zinc-100 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-950 transition hover:bg-white disabled:opacity-70"
                >
                  <ChatBubbleIcon className="h-4 w-4" />
                </SubmitButton>
              </form>
            </section>
          </div>

          <aside className="space-y-3">
            <div className="rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4">
              <p className="text-sm font-semibold text-stone-100">Card metadata</p>

              <div className="mt-3 space-y-2 text-sm text-stone-300">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-stone-500">Lane</span>
                  <span title={columnName} className="max-w-28 truncate text-right">{columnName}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-stone-500">Card ID</span>
                  <span>{shortTaskId}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-stone-500">Label</span>
                  {taskLabel ? <span className={`rounded-full border px-2 py-0.5 text-xs ${taskLabel.badgeClassName}`}>{taskLabel.label}</span> : <span>None</span>}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-stone-500">Due</span>
                  <span className="max-w-32 text-right text-xs">{dueDateLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-stone-500">Assignee</span>
                  <span className="max-w-28 truncate text-right">{task.assignee?.name ?? task.assignee?.email ?? "Unassigned"}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-stone-500">Checklist</span>
                  <span>{checklistCompletedCount}/{task.checklistItems.length}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-stone-500">Comments</span>
                  <span>{task.comments.length}</span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4">
              <p className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Activity</p>
              <div className="mt-3 space-y-3 text-sm text-stone-300">
                <div className="rounded-2xl border border-zinc-700 bg-zinc-900/65 px-3 py-2.5">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Created</p>
                  <p className="mt-1.5">{formatMetaDate(task.createdAt)}</p>
                </div>
                <div className="rounded-2xl border border-zinc-700 bg-zinc-900/65 px-3 py-2.5">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-stone-500">Last updated</p>
                  <p className="mt-1.5">{formatMetaDate(task.updatedAt)}</p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4 text-sm text-stone-400">
              <p className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Status</p>
              <p className="mt-3 leading-6">
                This card now supports labels, due dates, assignee, checklist items and comments. The next natural layer would be collaborative assignees and richer activity history.
              </p>
            </div>
          </aside>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}