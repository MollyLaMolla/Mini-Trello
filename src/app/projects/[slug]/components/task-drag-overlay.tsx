import type { BoardTask } from "./types";

type TaskDragOverlayProps = {
  task: BoardTask;
  columnName: string;
};

export function TaskDragOverlay({ task, columnName }: TaskDragOverlayProps) {
  const normalizedDescription = task.description?.trim() ?? "";
  const hasDescription = normalizedDescription.length > 0;
  const shouldShowDescriptionToggle = normalizedDescription.length > 120;

  return (
    <div className="h-full w-full rounded-[22px] border border-amber-300/70 bg-stone-950/96 p-3 shadow-[0_24px_60px_-28px_rgba(251,191,36,0.55)] backdrop-blur">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.28em] text-amber-300">Dragging task</p>
          <h3 title={task.title} className="mt-1.5 line-clamp-2 text-sm font-semibold text-stone-50 wrap-anywhere">
            {task.title}
          </h3>
        </div>
        <span title={columnName} className="max-w-32 truncate rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1 text-[10px] font-medium text-amber-100">
          {columnName}
        </span>
      </div>

      {hasDescription ? (
        <details className="mt-3 group">
          <summary className="list-none [&::-webkit-details-marker]:hidden">
            <div
              title={normalizedDescription}
              className="line-clamp-3 rounded-2xl border border-stone-800 bg-stone-900/80 px-3 py-2.5 text-sm text-stone-300 wrap-anywhere group-open:line-clamp-none"
            >
              {normalizedDescription}
            </div>
            {shouldShowDescriptionToggle ? (
              <>
                <span className="mt-2 inline-flex cursor-pointer rounded-full border border-stone-700 bg-stone-900/70 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.18em] text-stone-300 transition hover:border-stone-500 hover:text-stone-100 group-open:hidden">
                  Show more
                </span>
                <span className="mt-2 hidden cursor-pointer rounded-full border border-stone-700 bg-stone-900/70 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.18em] text-stone-300 transition hover:border-stone-500 hover:text-stone-100 group-open:inline-flex">
                  Show less
                </span>
              </>
            ) : null}
          </summary>
          {shouldShowDescriptionToggle ? (
            <div className="sr-only">Toggle full task description</div>
          ) : null}
        </details>
      ) : (
        <div className="mt-3 rounded-2xl border border-stone-800 bg-stone-900/80 px-3 py-2.5 text-sm text-stone-300">
          Drop it into another position or another column.
        </div>
      )}
    </div>
  );
}