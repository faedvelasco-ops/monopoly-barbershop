"use client";

import { useEffect, useRef } from "react";

/**
 * Step title. When `autoFocus` is set (after the user moves between steps,
 * never on first page load) it takes focus so screen readers announce it.
 */
export function StepHeading({ id, title, autoFocus }: { id: string; title: string; autoFocus: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  return (
    <h2 id={id} ref={ref} tabIndex={-1} className="mb-6 font-display text-2xl tracking-tight outline-none sm:text-3xl">
      {title}
    </h2>
  );
}
