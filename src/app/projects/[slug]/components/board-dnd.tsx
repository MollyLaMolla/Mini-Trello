"use client";

import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  closestCorners,
  CollisionDetection,
  DndContext,
  DragOverlay,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  PointerSensor,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";

import { moveColumnByDnD, moveTaskByDnD } from "../actions";
import { ColumnCard } from "./column-card";
import { ColumnDragOverlay } from "./column-drag-overlay";
import { markLocalRealtimeMutation } from "./local-realtime-mutation";
import { TaskDragOverlay } from "./task-drag-overlay";
import type { BoardColumn, BoardDensity, BoardMember } from "./types";

type BoardDndProps = {
  projectSlug: string;
  columns: BoardColumn[];
  density: BoardDensity;
  currentUser: BoardMember;
  members: BoardMember[];
  dragEnabled: boolean;
};

type TaskLocation = {
  columnIndex: number;
  taskIndex: number;
};

type PointerPosition = {
  x: number;
  y: number;
};

type TaskDropTarget = {
  columnId: string;
  columnIndex: number;
  insertionIndex: number;
};

type ActiveDrag =
  | {
      type: "task";
      taskId: string;
    }
  | {
      type: "column";
      columnId: string;
    };

const AUTO_SCROLL_EDGE_PX = 96;
const AUTO_SCROLL_STEP_PX = 18;

const densityBoardStyles: Record<BoardDensity, { canvasPadding: string; columnGap: string }> = {
  compact: {
    canvasPadding: "px-2 py-2",
    columnGap: "gap-2.5",
  },
  comfortable: {
    canvasPadding: "px-3 py-3",
    columnGap: "gap-3",
  },
  expanded: {
    canvasPadding: "px-4 py-4",
    columnGap: "gap-4",
  },
};

function getTaskSortableId(taskId: string) {
  return `task:${taskId}`;
}

function getColumnSortableId(columnId: string) {
  return `column:${columnId}`;
}

function cloneColumns(columns: BoardColumn[]) {
  return columns.map((column) => ({
    ...column,
    tasks: [...column.tasks],
  }));
}

function findTaskLocation(columns: BoardColumn[], taskId: string): TaskLocation | null {
  for (let columnIndex = 0; columnIndex < columns.length; columnIndex += 1) {
    const taskIndex = columns[columnIndex].tasks.findIndex((task) => task.id === taskId);

    if (taskIndex !== -1) {
      return { columnIndex, taskIndex };
    }
  }

  return null;
}

function readPointerPositionFromEvent(event: Event | null | undefined): PointerPosition | null {
  if (event instanceof PointerEvent || event instanceof MouseEvent) {
    return {
      x: event.clientX,
      y: event.clientY,
    };
  }

  if (event instanceof TouchEvent && event.touches[0]) {
    return {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
    };
  }

  return null;
}

function getInsertionIndexForColumn(columnId: string, pointerY: number | null): number | null {
  if (typeof document === "undefined") {
    return null;
  }

  const columnElement = document.querySelector<HTMLElement>(`[data-column-dropzone-id="${columnId}"]`);

  if (!columnElement) {
    return null;
  }

  const taskElements = Array.from(columnElement.querySelectorAll<HTMLElement>("[data-task-card-id]"));

  if (taskElements.length === 0) {
    return 0;
  }

  if (pointerY === null) {
    return taskElements.length;
  }

  for (let taskIndex = 0; taskIndex < taskElements.length; taskIndex += 1) {
    const rect = taskElements[taskIndex].getBoundingClientRect();
    const midpointY = rect.top + rect.height / 2;

    if (pointerY < midpointY) {
      return taskIndex;
    }
  }

  return taskElements.length;
}

function resolveTaskDropTarget(
  columns: BoardColumn[],
  over: DragOverEvent["over"] | DragEndEvent["over"],
  pointerY: number | null,
): TaskDropTarget | null {
  if (!over) {
    return null;
  }

  const overType = over.data.current?.type;

  if (overType === "task") {
    const overTaskId = String(over.data.current?.taskId ?? "");
    const overLocation = findTaskLocation(columns, overTaskId);

    if (!overLocation) {
      return null;
    }

    const columnId = columns[overLocation.columnIndex].id;
    const insertionIndex = getInsertionIndexForColumn(columnId, pointerY) ?? overLocation.taskIndex;

    return {
      columnId,
      columnIndex: overLocation.columnIndex,
      insertionIndex,
    };
  }

  if (overType === "column-dropzone") {
    const columnId = String(over.data.current?.columnId ?? "");
    const columnIndex = columns.findIndex((column) => column.id === columnId);

    if (columnIndex === -1) {
      return null;
    }

    return {
      columnId,
      columnIndex,
      insertionIndex: getInsertionIndexForColumn(columnId, pointerY) ?? columns[columnIndex].tasks.length,
    };
  }

  return null;
}

function getColumnInsertionIndex(boardElement: HTMLElement | null, pointerX: number | null): number | null {
  if (!boardElement) {
    return null;
  }

  const columnElements = Array.from(boardElement.querySelectorAll<HTMLElement>("[data-column-shell-id]"));

  if (columnElements.length === 0) {
    return 0;
  }

  if (pointerX === null) {
    return columnElements.length;
  }

  for (let columnIndex = 0; columnIndex < columnElements.length; columnIndex += 1) {
    const rect = columnElements[columnIndex].getBoundingClientRect();

    if (pointerX < rect.left + rect.width / 2) {
      return columnIndex;
    }
  }

  return columnElements.length;
}

function ColumnDropSlot({ index, isActive }: { index: number; isActive: boolean }) {
  const { setNodeRef } = useDroppable({
    id: `column-slot:${index}`,
    data: {
      type: "column-slot",
      index,
    },
  });

  return (
    <div ref={setNodeRef} className="flex h-[calc(100vh-16rem)] min-h-72 w-6 shrink-0 items-center justify-center">
      {isActive ? (
        <div className="flex h-full w-full items-center justify-center rounded-full border border-amber-300/12 bg-linear-to-b from-amber-300/16 via-amber-300/8 to-transparent shadow-[0_0_40px_-24px_rgba(251,191,36,0.9)]">
          <div className="h-full w-1 rounded-full bg-linear-to-b from-amber-200 via-amber-300 to-amber-400 shadow-[0_0_0_4px_rgba(251,191,36,0.16),0_0_22px_-2px_rgba(251,191,36,0.85)]" />
        </div>
      ) : (
        <div className="h-full w-px rounded-full bg-stone-800/45" />
      )}
    </div>
  );
}

function isInteractiveTarget(target: EventTarget | null) {
  return target instanceof HTMLElement
    ? Boolean(target.closest("button, input, textarea, select, form, a, [contenteditable='true']"))
    : false;
}

export function BoardDnd({ projectSlug, columns, density, currentUser, members, dragEnabled }: BoardDndProps) {
  const router = useRouter();
  const boardScrollRef = useRef<HTMLDivElement | null>(null);
  const boardContentRef = useRef<HTMLElement | null>(null);
  const pointerPositionRef = useRef<PointerPosition | null>(null);
  const panStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startScrollLeft: number;
    startScrollTop: number;
  } | null>(null);
  const [boardColumns, setBoardColumns] = useState(columns);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [taskDropTarget, setTaskDropTarget] = useState<TaskDropTarget | null>(null);
  const [columnDropIndex, setColumnDropIndex] = useState<number | null>(null);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
  );
  const { setNodeRef: setBoardDropzoneRef } = useDroppable({
    id: "board-columns",
    data: {
      type: "board-columns",
    },
  });

  function setBoardContentNode(node: HTMLElement | null) {
    boardContentRef.current = node;
    setBoardDropzoneRef(node);
  }

  useEffect(() => {
    setBoardColumns(columns);
  }, [columns]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Space" && !isInteractiveTarget(event.target)) {
        setIsSpacePressed(true);
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        setIsSpacePressed(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  useEffect(() => {
    if (!activeDrag) {
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      pointerPositionRef.current = {
        x: event.clientX,
        y: event.clientY,
      };
    };

    let animationFrameId = 0;

    const tick = () => {
      const pointerPosition = pointerPositionRef.current;
      const boardElement = boardScrollRef.current;

      if (pointerPosition && boardElement) {
        const boardRect = boardElement.getBoundingClientRect();

        if (pointerPosition.x < boardRect.left + AUTO_SCROLL_EDGE_PX) {
          boardElement.scrollLeft -= AUTO_SCROLL_STEP_PX;
        } else if (pointerPosition.x > boardRect.right - AUTO_SCROLL_EDGE_PX) {
          boardElement.scrollLeft += AUTO_SCROLL_STEP_PX;
        }

        if (pointerPosition.y < AUTO_SCROLL_EDGE_PX) {
          window.scrollBy({ top: -AUTO_SCROLL_STEP_PX });
        } else if (pointerPosition.y > window.innerHeight - AUTO_SCROLL_EDGE_PX) {
          window.scrollBy({ top: AUTO_SCROLL_STEP_PX });
        }
      }

      animationFrameId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", handlePointerMove);
    animationFrameId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [activeDrag]);

  const collisionDetection: CollisionDetection = (args) => {
    if (activeDrag?.type === "column") {
      const columnContainers = args.droppableContainers.filter((container) => {
        const type = container.data.current?.type;
        return type === "column-item" || type === "board-columns" || type === "column-slot";
      });

      const pointerCollisions = pointerWithin({
        ...args,
        droppableContainers: columnContainers,
      });

      if (pointerCollisions.length > 0) {
        return pointerCollisions;
      }

      const sortableColumns = columnContainers.filter(
        (container) =>
          container.data.current?.type === "column-item" || container.data.current?.type === "column-slot",
      );

      return closestCorners({ ...args, droppableContainers: sortableColumns });
    }

    const taskContainers = args.droppableContainers.filter((container) => {
      const type = container.data.current?.type;
      return type === "task" || type === "column-dropzone";
    });

    const pointerCollisions = pointerWithin({ ...args, droppableContainers: taskContainers });

    if (pointerCollisions.length > 0) {
      return pointerCollisions;
    }

    return closestCorners({ ...args, droppableContainers: taskContainers });
  };

  const activeTask =
    activeDrag?.type === "task"
      ? (() => {
          const activeLocation = findTaskLocation(boardColumns, activeDrag.taskId);
          return activeLocation ? boardColumns[activeLocation.columnIndex].tasks[activeLocation.taskIndex] : null;
        })()
      : null;

  const activeColumnName =
    activeDrag?.type === "task"
      ? (() => {
          const activeLocation = findTaskLocation(boardColumns, activeDrag.taskId);
          return activeLocation ? boardColumns[activeLocation.columnIndex].name : null;
        })()
      : null;

  const activeColumn =
    activeDrag?.type === "column"
      ? boardColumns.find((column) => column.id === activeDrag.columnId) ?? null
      : null;

  async function persistTaskDnD(
    taskId: string,
    targetColumnId: string,
    previousTaskId: string | null,
    nextTaskId: string | null,
  ) {
    await moveTaskByDnD({
      projectSlug,
      taskId,
      targetColumnId,
      previousTaskId,
      nextTaskId,
    });
  }

  async function persistColumnDnD(
    columnId: string,
    previousColumnId: string | null,
    nextColumnId: string | null,
  ) {
    await moveColumnByDnD({
      projectSlug,
      columnId,
      previousColumnId,
      nextColumnId,
    });
  }

  function handleTaskDragEnd(event: DragEndEvent) {
    const { over } = event;
    const pointerY = pointerPositionRef.current?.y ?? null;
    const resolvedDropTarget = resolveTaskDropTarget(boardColumns, over, pointerY);

    const activeTaskId =
      activeDrag?.type === "task"
        ? activeDrag.taskId
        : String(event.active.data.current?.taskId ?? "");
    const activeLocation = findTaskLocation(boardColumns, activeTaskId);

    if (!activeLocation) {
      return;
    }

    const nextColumns = cloneColumns(boardColumns);
    const sourceColumn = nextColumns[activeLocation.columnIndex];
    const [movedTask] = sourceColumn.tasks.splice(activeLocation.taskIndex, 1);

    if (!movedTask) {
      return;
    }

    let targetColumnIndex = activeLocation.columnIndex;
    let insertionIndex = sourceColumn.tasks.length;

    if (!resolvedDropTarget) {
      return;
    }

    targetColumnIndex = resolvedDropTarget.columnIndex;
    insertionIndex = resolvedDropTarget.insertionIndex;

    if (activeLocation.columnIndex === targetColumnIndex && activeLocation.taskIndex < insertionIndex) {
      insertionIndex -= 1;
    }

    const targetColumn = nextColumns[targetColumnIndex];
    targetColumn.tasks.splice(insertionIndex, 0, movedTask);

    setBoardColumns(nextColumns);

    const newTaskIndex = targetColumn.tasks.findIndex((task) => task.id === movedTask.id);
    const previousTaskId = targetColumn.tasks[newTaskIndex - 1]?.id ?? null;
    const nextTaskId = targetColumn.tasks[newTaskIndex + 1]?.id ?? null;

    startTransition(async () => {
      try {
        markLocalRealtimeMutation();
        await persistTaskDnD(movedTask.id, targetColumn.id, previousTaskId, nextTaskId);
      } finally {
        pointerPositionRef.current = null;
        router.refresh();
      }
    });
  }

  function handleColumnDragEnd(event: DragEndEvent) {
    const activeColumnId =
      activeDrag?.type === "column"
        ? activeDrag.columnId
        : String(event.active.data.current?.columnId ?? "");
    if (columnDropIndex === null) {
      return;
    }

    const sourceIndex = boardColumns.findIndex((column) => column.id === activeColumnId);

    if (sourceIndex === -1) {
      return;
    }

    let targetIndex = columnDropIndex;

    if (sourceIndex < targetIndex) {
      targetIndex -= 1;
    }

    if (targetIndex === sourceIndex) {
      return;
    }

    const nextColumns = cloneColumns(boardColumns);
    const [movedColumn] = nextColumns.splice(sourceIndex, 1);

    if (!movedColumn) {
      return;
    }

    nextColumns.splice(targetIndex, 0, movedColumn);
    setBoardColumns(nextColumns);

    const movedColumnIndex = nextColumns.findIndex((column) => column.id === movedColumn.id);
    const previousColumnId = nextColumns[movedColumnIndex - 1]?.id ?? null;
    const nextColumnId = nextColumns[movedColumnIndex + 1]?.id ?? null;

    startTransition(async () => {
      try {
        markLocalRealtimeMutation();
        await persistColumnDnD(movedColumn.id, previousColumnId, nextColumnId);
      } finally {
        pointerPositionRef.current = null;
        router.refresh();
      }
    });
  }

  function handleDragStart(event: DragStartEvent) {
    const activeType = event.active.data.current?.type;

    if (activeType === "task") {
      setActiveDrag({ type: "task", taskId: String(event.active.data.current?.taskId ?? "") });
    } else if (activeType === "column-item") {
      setActiveDrag({ type: "column", columnId: String(event.active.data.current?.columnId ?? "") });
      setColumnDropIndex(
        getColumnInsertionIndex(boardScrollRef.current, readPointerPositionFromEvent(event.activatorEvent)?.x ?? null),
      );
    }

    pointerPositionRef.current = readPointerPositionFromEvent(event.activatorEvent);
  }

  function handleDragOver(event: DragOverEvent) {
    if (activeDrag?.type === "column") {
      const overType = event.over?.data.current?.type;

      if (overType === "column-slot") {
        setColumnDropIndex(Number(event.over?.data.current?.index ?? 0));
        return;
      }

      if (overType === "column-item" || overType === "board-columns") {
        setColumnDropIndex(getColumnInsertionIndex(boardScrollRef.current, pointerPositionRef.current?.x ?? null));
        return;
      }

      setColumnDropIndex(null);
      return;
    }

    if (activeDrag?.type !== "task") {
      return;
    }

    setTaskDropTarget(resolveTaskDropTarget(boardColumns, event.over, pointerPositionRef.current?.y ?? null));
  }

  function handleDragCancel() {
    setActiveDrag(null);
    setTaskDropTarget(null);
    setColumnDropIndex(null);
    pointerPositionRef.current = null;
  }

  function startCanvasPan(event: Parameters<NonNullable<React.ComponentProps<"div">["onPointerDownCapture"]>>[0]) {
    const boardElement = boardScrollRef.current;
    const wantsMiddleMousePan = event.button === 1;
    const wantsSpacePan = event.button === 0 && isSpacePressed && !isInteractiveTarget(event.target);
    const wantsPan = wantsMiddleMousePan || wantsSpacePan;

    if (!boardElement || activeDrag || !wantsPan) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    panStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startScrollLeft: boardElement.scrollLeft,
      startScrollTop: boardElement.scrollTop,
    };

    setIsPanning(true);
    boardElement.setPointerCapture(event.pointerId);
  }

  function handleCanvasPointerDown(event: Parameters<NonNullable<React.ComponentProps<"div">["onPointerDown"]>>[0]) {
    startCanvasPan(event);
  }

  function handleCanvasPointerMove(event: Parameters<NonNullable<React.ComponentProps<"div">["onPointerMove"]>>[0]) {
    const boardElement = boardScrollRef.current;
    const panState = panStateRef.current;

    if (!boardElement || !panState || panState.pointerId !== event.pointerId) {
      return;
    }

    event.preventDefault();

    boardElement.scrollLeft = panState.startScrollLeft - (event.clientX - panState.startX);
    boardElement.scrollTop = panState.startScrollTop - (event.clientY - panState.startY);
  }

  function handleCanvasPointerUp(event: Parameters<NonNullable<React.ComponentProps<"div">["onPointerUp"]>>[0]) {
    const boardElement = boardScrollRef.current;
    const panState = panStateRef.current;

    if (!boardElement || !panState || panState.pointerId !== event.pointerId) {
      return;
    }

    panStateRef.current = null;
    setIsPanning(false);
    boardElement.releasePointerCapture(event.pointerId);
  }

  function handleCanvasPointerCancel(event: Parameters<NonNullable<React.ComponentProps<"div">["onPointerCancel"]>>[0]) {
    handleCanvasPointerUp(event);
  }

  function handleCanvasAuxClick(event: Parameters<NonNullable<React.ComponentProps<"div">["onAuxClick"]>>[0]) {
    if (event.button !== 1) {
      return;
    }

    event.preventDefault();
  }

  function handleCanvasWheel(event: Parameters<NonNullable<React.ComponentProps<"div">["onWheel"]>>[0]) {
    const boardElement = boardScrollRef.current;

    if (!boardElement) {
      return;
    }

    const canScrollHorizontally = boardElement.scrollWidth > boardElement.clientWidth;
    const hasHorizontalIntent = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    const shouldTranslateWheelToHorizontal = canScrollHorizontally && (event.shiftKey || hasHorizontalIntent);

    if (!shouldTranslateWheelToHorizontal) {
      return;
    }

    const horizontalDelta = hasHorizontalIntent ? event.deltaX : event.deltaY;

    event.preventDefault();
    boardElement.scrollLeft += horizontalDelta;
  }

  function handleDragEnd(event: DragEndEvent) {
    const dragType = activeDrag?.type;

    setActiveDrag(null);
    setTaskDropTarget(null);
    setColumnDropIndex(null);

    if (!event.over || event.active.id === event.over.id) {
      pointerPositionRef.current = null;
      return;
    }

    if (dragType === "task") {
      handleTaskDragEnd(event);
      return;
    }

    if (dragType === "column") {
      handleColumnDragEnd(event);
      return;
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden rounded-3xl border border-zinc-800/70 bg-zinc-900/42">
        <div
          ref={boardScrollRef}
          onPointerDownCapture={startCanvasPan}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerCancel}
          onAuxClick={handleCanvasAuxClick}
          onWheel={handleCanvasWheel}
          className={`relative h-full min-w-0 w-full overflow-auto [scrollbar-color:rgba(113,113,122,0.85)_transparent] ${densityBoardStyles[density].canvasPadding} ${
            isPanning ? "cursor-grabbing select-none" : isSpacePressed ? "cursor-grab" : "cursor-default"
          }`}
        >
          <SortableContext items={boardColumns.map((column) => getColumnSortableId(column.id))} strategy={horizontalListSortingStrategy}>
            <section
              ref={setBoardContentNode}
              className={`flex min-h-full min-w-max items-start ${densityBoardStyles[density].columnGap}`}
            >
              {activeDrag?.type === "column" ? <ColumnDropSlot index={0} isActive={columnDropIndex === 0} /> : null}
              {boardColumns.map((column, columnIndex) => (
                <Fragment key={column.id}>
                  <ColumnCard
                    projectSlug={projectSlug}
                    column={column}
                    columnIndex={columnIndex}
                    taskIds={column.tasks.map((task) => getTaskSortableId(task.id))}
                    activeTaskId={activeDrag?.type === "task" ? activeDrag.taskId : null}
                    dropIndicatorIndex={taskDropTarget?.columnId === column.id ? taskDropTarget.insertionIndex : null}
                    density={density}
                    currentUser={currentUser}
                    members={members}
                    dragEnabled={dragEnabled}
                  />
                  {activeDrag?.type === "column" ? (
                    <ColumnDropSlot index={columnIndex + 1} isActive={columnDropIndex === columnIndex + 1} />
                  ) : null}
                </Fragment>
              ))}
            </section>
          </SortableContext>
        </div>

        {!dragEnabled ? (
          <div className="pointer-events-none absolute right-3 top-3 z-20">
            <div className="rounded-full border border-zinc-700 bg-zinc-900/88 px-3 py-1 text-[9px] uppercase tracking-[0.18em] text-stone-300 shadow-[0_12px_34px_-28px_rgba(0,0,0,0.9)] backdrop-blur">
              Filtered view: drag paused
            </div>
          </div>
        ) : null}

      </div>

      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }}>
        {activeTask && activeColumnName ? (
          <TaskDragOverlay task={activeTask} columnName={activeColumnName} />
        ) : null}
        {activeColumn ? <ColumnDragOverlay column={activeColumn} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
