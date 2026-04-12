"use client";

import { useSyncExternalStore } from "react";

type LocalizedDateTextProps = {
  value: string | Date;
  options: Intl.DateTimeFormatOptions;
  fallback?: string;
  locale?: string;
};

function formatDate(value: string | Date, locale: string, options: Intl.DateTimeFormatOptions) {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(locale, options).format(date);
}

export function LocalizedDateText({ value, options, fallback = "", locale = "en" }: LocalizedDateTextProps) {
  const isHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const formattedValue = isHydrated ? formatDate(value, locale, options) : null;

  return <span suppressHydrationWarning>{formattedValue ?? fallback}</span>;
}