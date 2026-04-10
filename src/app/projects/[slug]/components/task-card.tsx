"use client";

import { useState } from "react";
import { CSS } from "@dnd-kit/utilities";
import { useSortable } from "@dnd-kit/sortable";

import { CalendarIcon, ChatBubbleIcon, ChecklistIcon, DragIcon, TagIcon, UserCircleIcon } from "./icons";
import { TaskDetailsDialog } from "./task-details-dialog";
import type { BoardDensity, BoardMember, BoardTask } from "./types";
import { getTaskLabelOption } from "@/lib/task-metadata";

type TaskCardProps = {
  projectSlug: string;
  task: BoardTask;
  columnIndex: number;
  columnId: string;
  columnName: string;
  isDragActive: boolean;
  sortableId: string;
  density: BoardDensity;
  currentUser: BoardMember;
  dragEnabled: boolean;
};

const densityStyles: Record<BoardDensity, { padding: string; descriptionLines: string }> = {
  compact: {
    padding: "p-2.5",
    descriptionLines: "line-clamp-2",
  },
  comfortable: {
    padding: "p-3",
    descriptionLines: "line-clamp-3",
  },
  expanded: {
    padding: "p-3.5",
    descriptionLines: "line-clamp-4",
  },
};

export function TaskCard({
  projectSlug,
  task,
  columnIndex,
  columnId,
  columnName,
  isDragActive,
  sortableId,
  density,
  currentUser,
  dragEnabled,
}: TaskCardProps) {
  const densityStyle = densityStyles[density];
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({
      id: sortableId,
      data: {
        type: "task",
        taskId: task.id,
        columnIndex,
        columnId,
      },
    });

  const shouldApplySortableTransform = !isDragActive;
  const style = {
    transform: shouldApplySortableTransform ? CSS.Transform.toString(transform) : undefined,
    transition: shouldApplySortableTransform ? transition : undefined,
  };
  const hasDescription = Boolean(task.description?.trim());
  const taskLabel = getTaskLabelOption(task.label);
  const dueDate = task.dueDate ? new Date(task.dueDate) : null;
  const hasValidDueDate = Boolean(dueDate && !Number.isNaN(dueDate.getTime()));
  const checklistCompletedCount = task.checklistItems.filter((item) => item.completed).length;
  const formattedDueDate = dueDate && hasValidDueDate
    ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(dueDate)
    : null;

  return (
    <>
      <div
        ref={setNodeRef}
        data-task-card-id={task.id}
        style={style}
        className={`group relative rounded-[20px] border transition-[opacity,transform,box-shadow,background-color,border-color] ${densityStyle.padding} ${
          isDragging
            ? "border-dashed border-amber-300/35 bg-amber-300/5 opacity-100 shadow-none"
            : "border-zinc-700 bg-zinc-900/95 opacity-100 shadow-[0_14px_30px_-24px_rgba(0,0,0,0.9)] hover:border-zinc-500 hover:bg-zinc-900"
        }`}
      >
        {isDragging ? (
          <div className="space-y-2.5 text-stone-400">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-amber-300">Moving task</p>
              <span className="rounded-full border border-amber-300/25 bg-amber-300/8 px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.18em] text-amber-200">
                source
              </span>
            </div>

            <div className="rounded-2xl border border-zinc-700 bg-zinc-800/60 px-3 py-1.5 text-sm font-medium text-stone-300/90">
              <div title={task.title} className="line-clamp-2 wrap-anywhere">
                {task.title}
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-700 bg-zinc-800/45 px-3 py-2 text-sm text-stone-500">
              <div
                title={task.description?.trim() || "Release to drop this task in a new position."}
                className="line-clamp-3 wrap-anywhere"
              >
                {task.description?.trim() ? task.description : "Release to drop this task in a new position."}
              </div>
            </div>

            <div className="flex justify-between gap-3">
              <div className="h-8 w-24 rounded-full border border-zinc-700 bg-zinc-800/35" />
              <div className="h-8 w-16 rounded-full border border-amber-300/20 bg-amber-300/5" />
            </div>
          </div>
        ) : (
          <>
            {dragEnabled ? (
              <button
                ref={setActivatorNodeRef}
                type="button"
                aria-label={`Drag task ${task.title}`}
                {...attributes}
                {...listeners}
                className="absolute right-2 top-2 z-10 inline-flex h-8 w-8 cursor-grab items-center justify-center rounded-full border border-zinc-700 bg-zinc-800/80 text-stone-500 opacity-0 transition hover:border-zinc-500 hover:text-stone-200 focus-visible:opacity-100 group-hover:opacity-100 active:cursor-grabbing"
              >
                <DragIcon className="h-3.5 w-3.5" />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setIsDetailsOpen(true)}
              className="block w-full text-left"
            >
              <div className={dragEnabled ? "pr-10" : ""}>
                <h3 title={task.title} className="text-sm font-semibold leading-5 text-stone-100 wrap-anywhere">
                  {task.title}
                </h3>

                <div className="mt-2 text-sm leading-6 text-stone-400">
                  {hasDescription ? (
                    <p title={task.description ?? ""} className={`${densityStyle.descriptionLines} wrap-anywhere`}>
                      {task.description}
                    </p>
                  ) : (
                    <p className="text-stone-500">Open this card to add details, notes or acceptance criteria.</p>
                  )}
                </div>

                {taskLabel || formattedDueDate || task.assignee || task.checklistItems.length > 0 || task.comments.length > 0 ? (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px] text-stone-400">
                    {taskLabel ? (
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 ${taskLabel.badgeClassName}`}>
                        <TagIcon className="h-3 w-3" />
                        <span>{taskLabel.label}</span>
                      </span>
                    ) : null}
                    {formattedDueDate ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800/75 px-2 py-1 text-stone-300">
                        <CalendarIcon className="h-3 w-3" />
                        <span>{formattedDueDate}</span>
                      </span>
                    ) : null}
                    {task.assignee ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800/75 px-2 py-1 text-stone-300">
                        <UserCircleIcon className="h-3 w-3" />
                        <span>{task.assignee.name ?? "You"}</span>
                      </span>
                    ) : null}
                    {task.checklistItems.length > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800/75 px-2 py-1 text-stone-300">
                        <ChecklistIcon className="h-3 w-3" />
                        <span>{checklistCompletedCount}/{task.checklistItems.length}</span>
                      </span>
                    ) : null}
                    {task.comments.length > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800/75 px-2 py-1 text-stone-300">
                        <ChatBubbleIcon className="h-3 w-3" />
                        <span>{task.comments.length}</span>
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-zinc-800/80 pt-3 text-[10px] uppercase tracking-[0.2em] text-stone-500 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
                <span>{hasDescription ? "Task card" : "Empty details"}</span>
                <span className="text-stone-400 transition group-hover:text-stone-200">Open</span>
              </div>
            </button>
          </>
        )}
      </div>

      <TaskDetailsDialog
        open={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        projectSlug={projectSlug}
        columnName={columnName}
        task={task}
        currentUser={currentUser}
      />
    </>
  );
}
