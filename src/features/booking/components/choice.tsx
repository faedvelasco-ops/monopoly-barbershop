"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type ChoiceProps = {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Overrides the accessible name when the visible content is abbreviated. */
  ariaLabel?: string;
  /** `card`: rich option (services, barbers). `chip`: compact option filled with the accent when selected (days, times). */
  variant?: "card" | "chip";
  className?: string;
  children: ReactNode;
};

/** A native radio rendered as a selectable card. Keyboard and screen-reader behaviour come from the input. */
export function Choice({ name, value, checked, onChange, disabled, ariaLabel, variant = "card", className, children }: ChoiceProps) {
  return (
    <label
      className={cn(
        "group relative flex cursor-pointer rounded-2xl border border-line/70 bg-surface p-4 transition-colors duration-300 ease-premium",
        "hover:border-accent/50",
        variant === "card"
          ? "has-checked:border-accent has-checked:bg-surface-raised"
          : "has-checked:border-accent has-checked:bg-accent has-checked:text-on-accent",
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
        "has-disabled:cursor-not-allowed has-disabled:opacity-40 has-disabled:hover:border-line/70",
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={() => onChange(value)}
        // Transparent but covering the whole card: the click lands on the radio
        // itself, and it keeps native keyboard / screen-reader behaviour.
        className="absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-none rounded-2xl opacity-0 disabled:cursor-not-allowed"
      />
      {children}
    </label>
  );
}
