"use client";

import { useEffect, useRef } from "react";

import { createTask, deleteColumn, updateColumn } from "../actions";
import { PanelIcon, PlusIcon, SaveIcon, TrashIcon } from "./icons";
import { SubmitButton } from "./submit-button";
import { showToast } from "./toast-events";
import type { BoardColumn } from "./types";

type ColumnDetailsDialogProps = {
  open: boolean;
  onClose: () => void;
  projectSlug: string;
  column: BoardColumn;
};

export function ColumnDetailsDialog({ open, onClose, projectSlug, column }: ColumnDetailsDialogProps) {
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const taskTitleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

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
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  async function handleUpdateColumn(formData: FormData) {
    try {
      await updateColumn(formData);
      showToast({ title: "Column saved", description: "The lane name was updated.", variant: "success" });
      onClose();
    } catch {
      showToast({ title: "Column not saved", description: "Something went wrong while saving the lane.", variant: "error" });
    }
  }

  async function handleDeleteColumn(formData: FormData) {
    try {
      await deleteColumn(formData);
      showToast({ title: "Column deleted", description: "The lane was removed from the board.", variant: "success" });
      onClose();
    } catch {
      showToast({ title: "Column not deleted", description: "Something went wrong while deleting the lane.", variant: "error" });
    }
  }

  async function handleCreateTask(formData: FormData) {
    try {
      await createTask(formData);
      showToast({ title: "Task created", description: `A new task was added to ${column.name}.`, variant: "success" });
      onClose();
    } catch {
      showToast({ title: "Task not created", description: "Something went wrong while creating the task.", variant: "error" });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/78 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-3xl rounded-[28px] border border-zinc-700 bg-zinc-900/96 p-4 shadow-[0_36px_110px_-58px_rgba(0,0,0,1)] lg:p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-700/80 pb-4">
          <div className="min-w-0">
            <p className="text-[9px] uppercase tracking-[0.24em] text-stone-500">Lane details</p>
            <div className="mt-2 flex min-w-0 items-center gap-2">
              <span className="max-w-48 truncate rounded-full border border-zinc-600 bg-zinc-800/75 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-stone-300">
                {column.tasks.length} task{column.tasks.length === 1 ? "" : "s"}
              </span>
              <div className="h-4 w-px shrink-0 bg-zinc-700/80" />
              <p title={column.name} className="truncate text-sm text-stone-400">
                Open, rename and manage this lane
              </p>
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

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="space-y-4">
            <form action={handleUpdateColumn} className="space-y-4 rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4">
              <input type="hidden" name="projectSlug" value={projectSlug} />
              <input type="hidden" name="columnId" value={column.id} />

              <div>
                <p className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Name</p>
                <input
                  ref={titleInputRef}
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={40}
                  defaultValue={column.name}
                  title={column.name}
                  className="mt-2 h-11 w-full rounded-2xl border border-zinc-700 bg-zinc-900/92 px-4 text-base font-semibold text-stone-100 outline-none transition focus:border-amber-300"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <SubmitButton
                  idleLabel="Save lane"
                  pendingLabel="Saving..."
                  className="h-10 min-w-0 flex-1 rounded-full bg-amber-300 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-950 transition hover:bg-amber-200 disabled:opacity-70"
                >
                  <SaveIcon className="h-4 w-4" />
                </SubmitButton>

                <button
                  type="submit"
                  formAction={handleDeleteColumn}
                  className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-red-500/35 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-red-200 transition hover:bg-red-500/10"
                >
                  <TrashIcon className="h-4 w-4" />
                  <span>Delete lane</span>
                </button>
              </div>
            </form>

            <form action={handleCreateTask} className="space-y-4 rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4">
              <input type="hidden" name="projectSlug" value={projectSlug} />
              <input type="hidden" name="columnId" value={column.id} />

              <div className="flex items-center gap-2">
                <PanelIcon className="h-4 w-4 text-amber-300" />
                <p className="text-sm font-semibold text-stone-100">Add a new card to this lane</p>
              </div>

              <label className="block space-y-2">
                <span className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Title</span>
                <input
                  ref={taskTitleInputRef}
                  name="title"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  placeholder={`Add to ${column.name}`}
                  className="w-full rounded-2xl border border-zinc-700 bg-zinc-900/92 px-4 py-3 text-sm font-medium text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300 wrap-anywhere"
                />
              </label>

              <label className="block space-y-2">
                <span className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Description</span>
                <textarea
                  name="description"
                  rows={4}
                  maxLength={280}
                  placeholder="Optional context for the task"
                  className="w-full resize-y rounded-2xl border border-zinc-700 bg-zinc-900/92 px-4 py-3 text-sm leading-6 text-stone-200 outline-none transition placeholder:text-stone-500 focus:border-amber-300 wrap-anywhere"
                />
              </label>

              <SubmitButton
                idleLabel="Create task"
                pendingLabel="Creating..."
                className="h-10 rounded-full bg-zinc-100 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-950 transition hover:bg-white disabled:opacity-70"
              >
                <PlusIcon className="h-4 w-4" />
              </SubmitButton>
            </form>
          </div>

          <aside className="space-y-3">
            <div className="rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4">
              <p className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Lane summary</p>
              <div className="mt-3 space-y-2 text-sm text-stone-300">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-stone-500">Cards</span>
                  <span>{column.tasks.length}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-stone-500">Position</span>
                  <span>Column {column.order}</span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-zinc-700 bg-zinc-800/50 p-4 text-sm text-stone-400">
              <p className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Next layer</p>
              <p className="mt-3 leading-6">
                Labels, due dates and assignees are not modeled yet, but this panel is ready for them when we extend the schema.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}