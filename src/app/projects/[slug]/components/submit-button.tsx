"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

type SubmitButtonProps = {
  idleLabel: string;
  pendingLabel: string;
  className: string;
  type?: "submit" | "button";
  children?: ReactNode;
};

export function SubmitButton({ idleLabel, pendingLabel, className, type = "submit", children }: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type={type}
      disabled={pending}
      className={`inline-flex items-center justify-center align-middle ${className}`}
    >
      <span className="inline-flex items-center justify-center gap-1.5 leading-none">
        {children}
        <span>{pending ? pendingLabel : idleLabel}</span>
      </span>
    </button>
  );
}