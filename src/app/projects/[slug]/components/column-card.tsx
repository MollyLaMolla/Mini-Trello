"use client";

import { Fragment, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";

import { DragIcon, PanelIcon } from "./icons";
import { ColumnDetailsDialog } from "./column-details-dialog";
import { TaskCard } from "./task-card";
import type { BoardColumn, BoardDensity, BoardMember } from "./types";

type ColumnCardProps = {
  projectSlug: string;
  column: BoardColumn;
  columnIndex: number;
  taskIds: string[];
  activeTaskId: string | null;
  dropIndicatorIndex: number | null;
  density: BoardDensity;
  currentUser: BoardMember;
  members: BoardMember[];
  dragEnabled: boolean;
};

const densityStyles: Record<BoardDensity, {
  shellWidth: string;
  shellMinHeight: string;
  shellPadding: string;
  dropzoneGap: string;
  dropzonePadding: string;
  taskFormSpacing: string;
  taskTextareaRows: number;
}> = {
  compact: {
    shellWidth: "w-[16.75rem]",
    shellMinHeight: "min-h-[calc(100vh-14rem)]",
    shellPadding: "p-2.5",
    dropzoneGap: "gap-1.5",
    dropzonePadding: "px-0.5 py-1",
    taskFormSpacing: "space-y-1.5",
    taskTextareaRows: 1,
  },
  comfortable: {
    shellWidth: "w-74",
    shellMinHeight: "min-h-[calc(100vh-16rem)]",
    shellPadding: "p-3",
    dropzoneGap: "gap-2",
    dropzonePadding: "px-1 py-1.5",
    taskFormSpacing: "space-y-2",
    taskTextareaRows: 2,
  },
  expanded: {
    shellWidth: "w-[20.5rem]",
    shellMinHeight: "min-h-[calc(100vh-17rem)]",
    shellPadding: "p-3.5",
    dropzoneGap: "gap-2.5",
    dropzonePadding: "px-1.5 py-2",
    taskFormSpacing: "space-y-2.5",
    taskTextareaRows: 3,
  },
};

function DropIndicator({ label }: { label: string }) {
  return (
    <div className="pointer-events-none my-1 flex items-center gap-1.5">
      <span className="rounded-full border border-amber-300/50 bg-amber-300/18 px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.22em] text-amber-100 shadow-[0_0_24px_-12px_rgba(251,191,36,0.8)]">
        {label}
      </span>
      <div className="h-0 flex-1 rounded-full border-t-2 border-amber-300 shadow-[0_0_0_3px_rgba(251,191,36,0.14)]" />
    </div>
  );
}

export function ColumnCard({
  projectSlug,
  column,
  columnIndex,
  taskIds,
  activeTaskId,
  dropIndicatorIndex,
  density,
  currentUser,
  members,
  dragEnabled,
}: ColumnCardProps) {
  const densityStyle = densityStyles[density];
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const {
    attributes,
    listeners,
    setNodeRef: setSortableNodeRef,
    setActivatorNodeRef,
    isDragging,
  } = useSortable({
    id: `column:${column.id}`,
    data: {
      type: "column-item",
      columnId: column.id,
    },
  });

  const { setNodeRef, isOver } = useDroppable({
    id: `column-dropzone:${column.id}`,
    data: {
      type: "column-dropzone",
      columnId: column.id,
    },
  });

  return (
    <>
      <article
        ref={setSortableNodeRef}
        data-column-shell-id={column.id}
        className={`group flex shrink-0 flex-col rounded-3xl border transition-[opacity,box-shadow,border-color,background-color] ${densityStyle.shellMinHeight} ${densityStyle.shellWidth} ${densityStyle.shellPadding} ${
          isDragging
            ? "border-amber-300/30 bg-zinc-800/70 opacity-70 shadow-[0_18px_48px_-30px_rgba(251,191,36,0.4)]"
            : "border-zinc-700/80 bg-linear-to-b from-zinc-800/96 to-zinc-900/94 shadow-[0_20px_40px_-34px_rgba(0,0,0,0.95)] hover:border-zinc-500"
        }`}
      >
        <div className="relative border-b border-zinc-700/80 pb-3">
          {dragEnabled ? (
            <button
              ref={setActivatorNodeRef}
              type="button"
              aria-label={`Drag lane ${column.name}`}
              {...attributes}
              {...listeners}
              className="absolute right-0 top-0 z-10 inline-flex h-9 w-9 cursor-grab items-center justify-center rounded-full border border-zinc-600/80 bg-zinc-900/80 text-stone-400 opacity-65 transition hover:border-zinc-400 hover:text-stone-100 focus-visible:opacity-100 group-hover:opacity-100 active:cursor-grabbing"
            >
              <DragIcon className="h-3.5 w-3.5" />
            </button>
          ) : null}

          <button type="button" onClick={() => setIsDetailsOpen(true)} className={`block w-full text-left ${dragEnabled ? "pr-10" : ""}`}>
            <div className="flex items-center gap-3">
              <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Column {columnIndex + 1}</p>
              <p className="inline-flex h-6 items-center rounded-full border border-zinc-600/80 bg-zinc-900/70 px-2.5 text-[9px] uppercase tracking-[0.14em] text-stone-300">
                {column.tasks.length} task{column.tasks.length === 1 ? "" : "s"}
              </p>
            </div>

            <h2 title={column.name} className="mt-3 truncate text-[15px] font-semibold text-stone-100">
              {column.name}
            </h2>

            <div className="mt-3 flex items-center justify-between border-t border-zinc-800/80 pt-3 text-[10px] uppercase tracking-[0.18em] text-stone-500">
              <span>Lane details</span>
              <span className="inline-flex items-center gap-1 text-stone-400 transition group-hover:text-stone-200">
                <PanelIcon className="h-3.5 w-3.5" />
                <span>Open</span>
              </span>
            </div>
          </button>
        </div>

        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          <div
            ref={setNodeRef}
            data-column-dropzone-id={column.id}
            className={`mt-3 flex flex-1 flex-col rounded-[22px] border border-zinc-800/70 transition ${densityStyle.dropzoneGap} ${densityStyle.dropzonePadding} ${isOver ? "bg-zinc-900/90 ring-1 ring-amber-300/18" : "bg-zinc-950/38"}`}
          >
          {column.tasks.length > 0 ? (
            column.tasks.map((task, taskIndex) => (
              <Fragment key={task.id}>
                {dropIndicatorIndex === taskIndex && activeTaskId ? <DropIndicator label="Drop here" /> : null}
                <TaskCard
                  projectSlug={projectSlug}
                  task={task}
                  columnIndex={columnIndex}
                  columnId={column.id}
                  columnName={column.name}
                  isDragActive={activeTaskId !== null}
                  sortableId={taskIds[taskIndex]}
                  density={density}
                  currentUser={currentUser}
                  members={members}
                  dragEnabled={dragEnabled}
                />
              </Fragment>
            ))
          ) : (
            <button
              type="button"
              onClick={() => setIsDetailsOpen(true)}
              className="flex flex-1 items-center justify-center rounded-[18px] border border-dashed border-zinc-700 px-4 text-center text-xs text-stone-500 transition hover:border-zinc-500 hover:text-stone-300"
            >
              No tasks in this column yet. Open lane to add the first card.
            </button>
          )}

          {dropIndicatorIndex === column.tasks.length && activeTaskId ? (
            <DropIndicator label="Drop here" />
          ) : null}
          </div>
        </SortableContext>

        <div className="mt-3 border-t border-zinc-700/80 pt-3">
          <button
            type="button"
            onClick={() => setIsDetailsOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900/80 px-3.5 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100"
          >
            <PanelIcon className="h-3.5 w-3.5" />
            <span>Manage lane</span>
          </button>
        </div>
      </article>

      <ColumnDetailsDialog
        open={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        projectSlug={projectSlug}
        column={column}
      />
    </>
  );
}
