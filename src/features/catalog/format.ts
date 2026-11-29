import { wallTimeToMinutes } from "@/features/availability/local-time";
import type { OpeningWindow, Weekday } from "@/features/availability/types";

export function formatPrice(priceCents: number, currency: string, locale: string): string {
  const whole = priceCents % 100 === 0;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(priceCents / 100);
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

const WEEKDAY_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"] as const;
const WEEKDAY_LONG = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"] as const;
/** Display order: the week starts on Monday. */
const WEEK_ORDER: Weekday[] = [1, 2, 3, 4, 5, 6, 0];

export interface HoursRow {
  label: string;
  /** Human text, e.g. "10:00 – 14:00 · 16:00 – 20:00" or "Cerrado". */
  hours: string;
  closed: boolean;
}

/**
 * Collapses opening windows into rows, merging consecutive weekdays with the
 * same schedule: "Lun – Vie 10:00 – 20:00".
 */
export function summarizeHours(windows: readonly OpeningWindow[]): HoursRow[] {
  const dayText = (weekday: Weekday) => {
    const parts = windows
      .filter((w) => w.weekday === weekday)
      .sort((a, b) => wallTimeToMinutes(a.opens) - wallTimeToMinutes(b.opens))
      .map((w) => `${w.opens} – ${w.closes}`);
    return parts.length ? parts.join(" · ") : null;
  };

  const rows: HoursRow[] = [];
  let groupStart = 0;
  for (let i = 1; i <= WEEK_ORDER.length; i++) {
    const prev = dayText(WEEK_ORDER[i - 1]);
    const curr = i < WEEK_ORDER.length ? dayText(WEEK_ORDER[i]) : Symbol("end");
    if (curr === prev) continue;

    const first = WEEK_ORDER[groupStart];
    const last = WEEK_ORDER[i - 1];
    const wholeWeek = groupStart === 0 && i === WEEK_ORDER.length;
    rows.push({
      label: wholeWeek ? "Todos los días" : first === last ? WEEKDAY_LONG[first] : `${WEEKDAY_SHORT[first]} – ${WEEKDAY_SHORT[last]}`,
      hours: prev ?? "Cerrado",
      closed: prev === null,
    });
    groupStart = i;
  }
  return rows;
}
