"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";

import { LoaderIcon } from "./icons";

type PendingIconButtonProps = {
  label: string;
  className: string;
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function PendingIconButton({ label, className, children, disabled, type = "submit", ...props }: PendingIconButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type={type}
      disabled={pending || disabled}
      aria-label={label}
      aria-busy={pending}
      className={className}
      {...props}
    >
      {pending ? <LoaderIcon className="h-3.5 w-3.5 animate-spin" /> : children}
    </button>
  );
}