import type { BoardColumn } from "./types";

type ColumnDragOverlayProps = {
  column: BoardColumn;
};

export function ColumnDragOverlay({ column }: ColumnDragOverlayProps) {
  return (
    <div className="w-74 rounded-3xl border border-amber-300/70 bg-stone-950/96 p-4 shadow-[0_24px_60px_-28px_rgba(251,191,36,0.55)] backdrop-blur">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.28em] text-amber-300">Dragging column</p>
          <h3 title={column.name} className="mt-1.5 truncate text-base font-semibold text-stone-50">
            {column.name}
          </h3>
        </div>
        <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1 text-[10px] font-medium text-amber-100">
          {column.tasks.length} task{column.tasks.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="mt-3 space-y-2 rounded-2xl border border-stone-800 bg-stone-900/80 p-3 text-sm text-stone-300">
        {column.tasks.slice(0, 3).map((task) => (
          <div
            key={task.id}
            title={task.title}
            className="line-clamp-2 rounded-2xl border border-stone-800 bg-stone-950/75 px-3 py-2 wrap-anywhere"
          >
            {task.title}
          </div>
        ))}
        {column.tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-800 px-3 py-4 text-center text-stone-500">
            Empty column
          </div>
        ) : null}
        {column.tasks.length > 3 ? (
          <p className="pt-1 text-xs uppercase tracking-[0.22em] text-stone-500">
            +{column.tasks.length - 3} more
          </p>
        ) : null}
      </div>
    </div>
  );
}
