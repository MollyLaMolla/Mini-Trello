export const taskLabelOptions = [
  {
    value: "research",
    label: "Research",
    badgeClassName: "border-sky-400/30 bg-sky-400/12 text-sky-200",
  },
  {
    value: "design",
    label: "Design",
    badgeClassName: "border-fuchsia-400/30 bg-fuchsia-400/12 text-fuchsia-200",
  },
  {
    value: "feature",
    label: "Feature",
    badgeClassName: "border-emerald-400/30 bg-emerald-400/12 text-emerald-200",
  },
  {
    value: "bug",
    label: "Bug",
    badgeClassName: "border-red-400/30 bg-red-400/12 text-red-200",
  },
  {
    value: "ops",
    label: "Ops",
    badgeClassName: "border-amber-300/35 bg-amber-300/12 text-amber-100",
  },
] as const;

export type TaskLabel = (typeof taskLabelOptions)[number]["value"];

const taskLabelOptionMap = new Map(taskLabelOptions.map((option) => [option.value, option]));

export function normalizeTaskLabel(value: string | null | undefined): TaskLabel | null {
  if (!value) {
    return null;
  }

  return taskLabelOptionMap.has(value as TaskLabel) ? (value as TaskLabel) : null;
}

export function getTaskLabelOption(value: string | null | undefined) {
  return normalizeTaskLabel(value) ? taskLabelOptionMap.get(value as TaskLabel) ?? null : null;
}