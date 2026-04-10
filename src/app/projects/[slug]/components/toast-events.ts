export type ToastPayload = {
  title: string;
  description?: string;
  variant?: "success" | "error" | "info";
};

const TOAST_EVENT = "mini-trello:toast";

export function showToast(payload: ToastPayload) {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new CustomEvent<ToastPayload>(TOAST_EVENT, { detail: payload }));
}

export function subscribeToToasts(listener: (payload: ToastPayload) => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handleEvent = (event: Event) => {
    const customEvent = event as CustomEvent<ToastPayload>;
    listener(customEvent.detail);
  };

  window.addEventListener(TOAST_EVENT, handleEvent);

  return () => {
    window.removeEventListener(TOAST_EVENT, handleEvent);
  };
}