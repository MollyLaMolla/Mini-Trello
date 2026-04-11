import type { ReactNode } from "react";

type IconProps = {
  className?: string;
};

function IconBase({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </IconBase>
  );
}

export function SaveIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M5 20h14" />
      <path d="M7 20V6l2-2h8l2 2v14" />
      <path d="M9 4v6h6V4" />
    </IconBase>
  );
}

export function TrashIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M4 7h16" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M6 7l1 12h10l1-12" />
      <path d="M9 7V4h6v3" />
    </IconBase>
  );
}

export function DragIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="8" cy="8" r="1" />
      <circle cx="8" cy="12" r="1" />
      <circle cx="8" cy="16" r="1" />
      <circle cx="16" cy="8" r="1" />
      <circle cx="16" cy="12" r="1" />
      <circle cx="16" cy="16" r="1" />
    </IconBase>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-4.2-4.2" />
    </IconBase>
  );
}

export function PanelIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <path d="M10 5v14" />
    </IconBase>
  );
}

export function BoltIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M13 3L6 13h5l-1 8 7-10h-5l1-8z" />
    </IconBase>
  );
}

export function LayoutIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <path d="M4 10h16" />
      <path d="M10 10v9" />
    </IconBase>
  );
}

export function ArrowsHorizontalIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M4 12h16" />
      <path d="M8 8l-4 4 4 4" />
      <path d="M16 8l4 4-4 4" />
    </IconBase>
  );
}

export function InfoIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </IconBase>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M5 12l4 4 10-10" />
    </IconBase>
  );
}

export function CalendarIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <rect x="4" y="6" width="16" height="14" rx="2" />
      <path d="M8 4v4" />
      <path d="M16 4v4" />
      <path d="M4 10h16" />
    </IconBase>
  );
}

export function TagIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M20 13l-7 7-9-9V4h7l9 9z" />
      <circle cx="8.5" cy="8.5" r="1" />
    </IconBase>
  );
}

export function UserCircleIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="10" r="3" />
      <path d="M7 18c1.3-2.3 3-3.5 5-3.5s3.7 1.2 5 3.5" />
    </IconBase>
  );
}

export function ChecklistIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M9 7h9" />
      <path d="M9 12h9" />
      <path d="M9 17h9" />
      <path d="M5 7l1 1 2-2" />
      <path d="M5 12l1 1 2-2" />
      <path d="M5 17l1 1 2-2" />
    </IconBase>
  );
}

export function ChatBubbleIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M6 18l-2 2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6z" />
    </IconBase>
  );
}

export function FilterIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M4 6h16" />
      <path d="M7 12h10" />
      <path d="M10 18h4" />
    </IconBase>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M6 6l12 12" />
      <path d="M18 6l-12 12" />
    </IconBase>
  );
}

export function PencilIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4z" />
      <path d="M13.5 6.5l4 4" />
    </IconBase>
  );
}

export function LoaderIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M21 12a9 9 0 1 1-4.2-7.5" />
    </IconBase>
  );
}

export function ArchiveIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M4 7h16" />
      <path d="M6 7l1 11h10l1-11" />
      <path d="M9 11h6" />
      <path d="M12 11v5" />
    </IconBase>
  );
}

export function ChevronDownIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M6 9l6 6 6-6" />
    </IconBase>
  );
}