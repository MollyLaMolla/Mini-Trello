"use client";

import { useEffect, useState } from "react";

import { subscribeToToasts, type ToastPayload } from "./toast-events";

type ToastItem = ToastPayload & {
  id: number;
};

const variantStyles = {
  success: "border-emerald-400/25 bg-emerald-400/10 text-emerald-50",
  error: "border-red-400/25 bg-red-400/10 text-red-50",
  info: "border-stone-700 bg-stone-900/92 text-stone-50",
};

export function ToastViewport() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    return subscribeToToasts((payload) => {
      const nextToast = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        variant: payload.variant ?? "info",
        ...payload,
      } satisfies ToastItem;

      setToasts((currentValue) => [...currentValue, nextToast]);

      window.setTimeout(() => {
        setToasts((currentValue) => currentValue.filter((toast) => toast.id !== nextToast.id));
      }, 2600);
    });
  }, []);

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-60 flex w-88 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`rounded-2xl border px-3.5 py-3 shadow-[0_22px_80px_-46px_rgba(0,0,0,0.7)] backdrop-blur ${variantStyles[toast.variant ?? "info"]}`}
        >
          <p className="text-sm font-semibold">{toast.title}</p>
          {toast.description ? <p className="mt-1 text-xs leading-5 text-current/80">{toast.description}</p> : null}
        </div>
      ))}
    </div>
  );
}