"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";

import { LoaderIcon } from "./icons";

type SubmitButtonProps = {
  idleLabel: string;
  pendingLabel: string;
  className: string;
  children?: ReactNode;
  showSpinner?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function SubmitButton({ idleLabel, pendingLabel, className, type = "submit", children, showSpinner = true, disabled, ...props }: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type={type}
      disabled={pending || disabled}
      className={`inline-flex items-center justify-center align-middle ${className}`}
      aria-busy={pending}
      {...props}
    >
      <span className="inline-flex items-center justify-center gap-1.5 leading-none">
        {pending && showSpinner ? <LoaderIcon className="h-3.5 w-3.5 animate-spin" /> : children}
        <span>{pending ? pendingLabel : idleLabel}</span>
      </span>
    </button>
  );
}