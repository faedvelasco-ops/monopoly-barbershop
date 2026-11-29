"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, localDateOf } from "@/features/availability/local-time";
import type { LocalDate } from "@/features/availability/types";
import { ButtonLink } from "@/components/ui/button-link";
import { siteConfig } from "@/config/site";
import { formatDuration, formatPrice } from "@/features/catalog/format";
import { cn } from "@/lib/cn";
import { fetchSlots, submitBooking, type SlotDto } from "../api-client";
import { dayChipParts, formatAppointmentDateTime, formatLongDate, hasOpeningHours } from "../format";
import { normalizePhone } from "../phone";
import { customerSchema } from "../schemas";
import type { BookingResult } from "../server/create-booking";
import type { BookingPageData } from "../server/booking-page-data";
import { useOnlineStatus } from "../use-online-status";
import { Choice } from "./choice";
import { BookingProgress, type StepId } from "./progress";
import { StepHeading } from "./step-heading";

type SlotsState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; slots: SlotDto[] };

type Customer = { name: string; phone: string; email: string };
type FieldErrors = Partial<Record<"name" | "phone" | "email", string>>;

const ANY = "any";

type BookingFlowProps = {
  data: BookingPageData;
  initialServiceSlug?: string;
  /** Optional details to prefill "Tus datos" (only into empty fields). */
  initialCustomer?: Customer | null;
  /** Called after the server confirms a booking (e.g. to remember it on the device). */
  onConfirmed?: (result: BookingResult) => void;
};

export function BookingFlow({ data, initialServiceSlug, initialCustomer, onConfirmed }: BookingFlowProps) {
  const { services, barbers, settings } = data;
  const preselected = services.find((s) => s.slug === initialServiceSlug);

  const [step, setStep] = useState<StepId | "done">(preselected ? "barber" : "service");
  const [navigated, setNavigated] = useState(false);
  const [serviceId, setServiceId] = useState<string | null>(preselected?.id ?? null);
  const [barberId, setBarberId] = useState<string>(settings.allowAnyBarber ? ANY : (barbers[0]?.id ?? ""));
  const [date, setDate] = useState<LocalDate | null>(null);
  const [slotsState, setSlotsState] = useState<SlotsState>({ status: "idle" });
  const [slot, setSlot] = useState<SlotDto | null>(null);
  const [customer, setCustomer] = useState<Customer>({ name: "", phone: "", email: "" });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<BookingResult | null>(null);

  const online = useOnlineStatus();
  const abortRef = useRef<AbortController | null>(null);
  const dateStripRef = useRef<HTMLDivElement>(null);

  // Keep the selected day visible inside the horizontal strip (it may be weeks ahead).
  // Scrolls only the strip, never the page.
  useEffect(() => {
    const strip = dateStripRef.current;
    const chip = strip?.querySelector<HTMLElement>("label:has(input:checked)");
    if (!strip || !chip) return;
    strip.scrollTo({ left: chip.offsetLeft - strip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2 });
  }, [date, step]);
  // One key per booking attempt: retries of the same attempt reuse it (no duplicates),
  // changing the selection starts a new attempt.
  const idempotencyKey = useRef<string | null>(null);

  const service = services.find((s) => s.id === serviceId) ?? null;
  const barber = barbers.find((b) => b.id === barberId) ?? null;
  const schedules = useMemo(
    () => (barberId === ANY ? barbers.map((b) => b.hours) : barber ? [barber.hours] : []),
    [barberId, barber, barbers],
  );

  const dates = useMemo(() => {
    if (step !== "datetime") return [];
    const today = localDateOf(new Date(), settings.timeZone);
    return Array.from({ length: settings.maxAdvanceDays + 1 }, (_, i) => {
      const value = addDays(today, i);
      return { value, open: hasOpeningHours(value, schedules) };
    });
  }, [step, settings.timeZone, settings.maxAdvanceDays, schedules]);

  function goTo(next: StepId | "done") {
    setNavigated(true);
    setStep(next);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function loadSlots(forDate: LocalDate) {
    if (!serviceId) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setSlotsState({ status: "loading" });
    fetchSlots({ service: serviceId, barber: barberId, date: forDate }, controller.signal)
      .then((slots) => setSlotsState({ status: "ready", slots }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setSlotsState({ status: "error" });
      });
  }

  function selectDate(value: LocalDate) {
    setDate(value);
    setSlot(null);
    loadSlots(value);
  }

  function enterDateTime() {
    setNotice(null);
    setSlot(null);
    const today = localDateOf(new Date(), settings.timeZone);
    const firstOpen = Array.from({ length: settings.maxAdvanceDays + 1 }, (_, i) => addDays(today, i)).find((d) =>
      hasOpeningHours(d, schedules),
    );
    const target = date && hasOpeningHours(date, schedules) && date >= today ? date : (firstOpen ?? null);
    setDate(target);
    if (target) loadSlots(target);
    else setSlotsState({ status: "ready", slots: [] });
    goTo("datetime");
  }

  function enterDetails() {
    idempotencyKey.current = crypto.randomUUID();
    setFieldErrors({});
    if (initialCustomer && !customer.name && !customer.phone && !customer.email) setCustomer(initialCustomer);
    goTo("details");
  }

  async function confirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!service || !slot || submitting) return;

    const honeypot = new FormData(event.currentTarget).get("website");
    const parsed = customerSchema.safeParse(customer);
    const errors: FieldErrors = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FieldErrors;
        errors[key] ??= issue.message;
      }
    }
    if (!errors.phone && !normalizePhone(customer.phone, siteConfig.defaultCallingCode)) {
      errors.phone = "Teléfono inválido. Ejemplo: 55 1234 5678";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      focusFirstInvalid(errors);
      return;
    }
    if (!online) return;

    setSubmitting(true);
    setNotice(null);
    const outcome = await submitBooking({
      serviceId: service.id,
      barberId,
      startsAt: slot.start,
      customer: { name: customer.name, phone: customer.phone, email: customer.email },
      idempotencyKey: idempotencyKey.current ?? crypto.randomUUID(),
      website: typeof honeypot === "string" ? honeypot : "",
    });
    setSubmitting(false);

    switch (outcome.kind) {
      case "success":
        onConfirmed?.(outcome.result);
        setResult(outcome.result);
        goTo("done");
        return;
      case "slot_unavailable":
        setSlot(null);
        if (date) loadSlots(date);
        goTo("datetime");
        setNotice(outcome.message);
        return;
      case "invalid": {
        const mapped: FieldErrors = {};
        for (const [path, messages] of Object.entries(outcome.fields)) {
          const key = path.replace("customer.", "") as keyof FieldErrors;
          if (key === "name" || key === "phone" || key === "email") mapped[key] = messages[0];
        }
        setFieldErrors(mapped);
        setNotice(Object.keys(mapped).length ? null : outcome.message);
        focusFirstInvalid(mapped);
        return;
      }
      case "network":
        setNotice("No pudimos contactar con el servidor. Tu cita no se ha confirmado. Revisa tu conexión e inténtalo de nuevo.");
        return;
      case "error":
        setNotice(outcome.message);
    }
  }

  function startOver() {
    setResult(null);
    setSlot(null);
    setDate(null);
    setCustomer({ name: "", phone: "", email: "" });
    setSlotsState({ status: "idle" });
    goTo("service");
  }

  if (step === "done" && result) {
    return <Confirmation result={result} onStartOver={startOver} />;
  }

  return (
    <div className="pb-28">
      <BookingProgress current={step as StepId} />

      {notice && (
        <p role="alert" className="mb-6 rounded-2xl border border-accent/50 bg-surface px-4 py-3 text-sm text-fg">
          {notice}
        </p>
      )}

      {step === "service" && (
        <section aria-labelledby="paso-servicio">
          <StepHeading id="paso-servicio" title="Elige un servicio" autoFocus={navigated} />
          {services.length === 0 ? (
            <p className="text-muted">No hay servicios disponibles en este momento.</p>
          ) : (
            <fieldset>
              <legend className="sr-only">Servicio</legend>
              <div className="grid gap-3 md:grid-cols-2">
                {services.map((s) => (
                  <Choice key={s.id} name="service" value={s.id} checked={serviceId === s.id} onChange={setServiceId}>
                    <span className="flex w-full items-start justify-between gap-4">
                      <span>
                        <span className="block font-display text-lg">{s.name}</span>
                        <span className="mt-1 block text-sm text-muted">{s.description}</span>
                      </span>
                      <span className="shrink-0 text-right text-sm">
                        <span className="block font-display text-lg">
                          {formatPrice(s.priceCents, siteConfig.currency, siteConfig.numberLocale)}
                        </span>
                        <span className="block text-subtle">{formatDuration(s.durationMinutes)}</span>
                      </span>
                    </span>
                  </Choice>
                ))}
              </div>
            </fieldset>
          )}
          <ActionBar onNext={() => goTo("barber")} nextDisabled={!serviceId} />
        </section>
      )}

      {step === "barber" && (
        <section aria-labelledby="paso-barbero">
          <StepHeading id="paso-barbero" title="¿Con quién?" autoFocus={navigated} />
          <SelectionSummary items={[service?.name]} />
          <fieldset>
            <legend className="sr-only">Barbero</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {settings.allowAnyBarber && (
                <Choice name="barber" value={ANY} checked={barberId === ANY} onChange={setBarberId}>
                  <span>
                    <span className="block font-display text-lg">Cualquier barbero</span>
                    <span className="mt-1 block text-sm text-muted">El primero disponible a la hora que elijas</span>
                  </span>
                </Choice>
              )}
              {barbers.map((b) => (
                <Choice key={b.id} name="barber" value={b.id} checked={barberId === b.id} onChange={setBarberId}>
                  <span>
                    <span className="block font-display text-lg">{b.name}</span>
                    <span className="mt-1 block text-sm text-accent">{b.role}</span>
                  </span>
                </Choice>
              ))}
            </div>
          </fieldset>
          <ActionBar onBack={() => goTo("service")} onNext={enterDateTime} nextDisabled={!barberId} />
        </section>
      )}

      {step === "datetime" && (
        <section aria-labelledby="paso-fecha">
          <StepHeading id="paso-fecha" title="Elige día y hora" autoFocus={navigated} />
          <SelectionSummary items={[service?.name, barber?.name ?? "Cualquier barbero"]} />

          <fieldset className="mb-8">
            <legend className="mb-3 text-sm text-muted">Día</legend>
            <div ref={dateStripRef} className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
              {dates.map(({ value, open }) => {
                const parts = dayChipParts(value);
                return (
                  <Choice
                    key={value}
                    name="date"
                    value={value}
                    checked={date === value}
                    onChange={selectDate}
                    disabled={!open}
                    variant="chip"
                    ariaLabel={`${formatLongDate(value)}${open ? "" : " (cerrado)"}`}
                    className="w-16 shrink-0 snap-start flex-col items-center px-2 py-3 text-center"
                  >
                    <span aria-hidden="true" className="text-xs text-subtle uppercase group-has-checked:text-on-accent/80">
                      {parts.weekday}
                    </span>
                    <span aria-hidden="true" className="font-display text-2xl leading-tight">{parts.day}</span>
                    <span aria-hidden="true" className="text-xs text-subtle group-has-checked:text-on-accent/80">
                      {parts.month}
                    </span>
                  </Choice>
                );
              })}
            </div>
          </fieldset>

          <fieldset aria-busy={slotsState.status === "loading"}>
            <legend className="mb-3 text-sm text-muted">
              Hora{date ? ` · ${formatLongDate(date)}` : ""}
            </legend>
            <SlotPicker
              state={slotsState}
              selected={slot?.start ?? null}
              onSelect={(start) => setSlot(slotsState.status === "ready" ? (slotsState.slots.find((s) => s.start === start) ?? null) : null)}
              onRetry={() => date && loadSlots(date)}
            />
          </fieldset>

          <ActionBar onBack={() => goTo("barber")} onNext={enterDetails} nextDisabled={!slot} />
        </section>
      )}

      {step === "details" && service && slot && (
        <section aria-labelledby="paso-datos">
          <StepHeading id="paso-datos" title="Tus datos" autoFocus={navigated} />

          <dl className="mb-8 grid gap-3 rounded-2xl border border-line/70 bg-surface p-5 text-sm sm:grid-cols-2">
            <SummaryRow label="Servicio" value={service.name} />
            <SummaryRow label="Barbero" value={barber?.name ?? "Cualquier barbero (se asigna al confirmar)"} />
            <SummaryRow label="Fecha y hora" value={formatAppointmentDateTime(slot.start, settings.timeZone)} />
            <SummaryRow
              label="Duración y precio"
              value={`${formatDuration(service.durationMinutes)} · ${formatPrice(service.priceCents, siteConfig.currency, siteConfig.numberLocale)}`}
            />
          </dl>

          <form noValidate onSubmit={confirm} className="grid gap-5">
            <Field
              id="nombre"
              label="Nombre"
              autoComplete="name"
              value={customer.name}
              error={fieldErrors.name}
              onChange={(name) => setCustomer((c) => ({ ...c, name }))}
            />
            <Field
              id="telefono"
              label="Teléfono"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              hint="Te contactaremos solo por tu cita."
              value={customer.phone}
              error={fieldErrors.phone}
              onChange={(phone) => setCustomer((c) => ({ ...c, phone }))}
            />
            <Field
              id="correo"
              label="Correo (opcional)"
              type="email"
              autoComplete="email"
              value={customer.email}
              error={fieldErrors.email}
              onChange={(email) => setCustomer((c) => ({ ...c, email }))}
            />

            {/* Honeypot: invisible to people, tempting to bots. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="website">No rellenar</label>
              <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
            </div>

            {!online && (
              <p role="status" className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-muted">
                Sin conexión. Necesitas internet para confirmar la cita; tus datos siguen aquí.
              </p>
            )}

            <ActionBar
              onBack={() => goTo("datetime")}
              submit
              nextLabel={submitting ? "Confirmando…" : "Confirmar cita"}
              nextDisabled={submitting || !online}
            />
          </form>
        </section>
      )}
    </div>
  );

  function focusFirstInvalid(errors: FieldErrors) {
    const order: (keyof FieldErrors)[] = ["name", "phone", "email"];
    const ids = { name: "nombre", phone: "telefono", email: "correo" } as const;
    const first = order.find((k) => errors[k]);
    if (first) requestAnimationFrame(() => document.getElementById(ids[first])?.focus());
  }
}

function SelectionSummary({ items }: { items: (string | undefined)[] }) {
  const visible = items.filter(Boolean);
  if (visible.length === 0) return null;
  return (
    <p className="-mt-3 mb-6 flex flex-wrap gap-2 text-sm text-muted">
      {visible.map((item) => (
        <span key={item} className="rounded-full border border-line px-3 py-1">
          {item}
        </span>
      ))}
    </p>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs tracking-[0.15em] text-subtle uppercase">{label}</dt>
      <dd className="mt-1 text-fg first-letter:uppercase">{value}</dd>
    </div>
  );
}

function SlotPicker({
  state,
  selected,
  onSelect,
  onRetry,
}: {
  state: SlotsState;
  selected: string | null;
  onSelect: (start: string) => void;
  onRetry: () => void;
}) {
  if (state.status === "idle") return <p className="text-muted">Elige un día para ver los horarios.</p>;
  if (state.status === "loading") {
    return (
      <div>
        <p className="sr-only" role="status">
          Cargando horarios…
        </p>
        <div aria-hidden="true" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-2xl bg-surface" />
          ))}
        </div>
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div role="alert" className="rounded-2xl border border-line bg-surface p-5">
        <p className="text-fg">No pudimos cargar los horarios.</p>
        <button type="button" onClick={onRetry} className="mt-3 min-h-11 text-sm font-medium text-accent underline underline-offset-4">
          Reintentar
        </button>
      </div>
    );
  }
  if (state.slots.length === 0) {
    return (
      <p role="status" className="rounded-2xl border border-line bg-surface p-5 text-muted">
        No quedan horarios este día. Prueba con otro.
      </p>
    );
  }

  const groups = [
    { label: "Mañana", slots: state.slots.filter((s) => s.time < "12:00") },
    { label: "Tarde", slots: state.slots.filter((s) => s.time >= "12:00" && s.time < "18:00") },
    { label: "Noche", slots: state.slots.filter((s) => s.time >= "18:00") },
  ].filter((g) => g.slots.length > 0);

  return (
    <div className="grid gap-5">
      {groups.map((group) => (
        <div key={group.label}>
          <p aria-hidden="true" className="mb-2 text-xs tracking-[0.2em] text-subtle uppercase">
            {group.label}
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {group.slots.map((s) => (
              <Choice
                key={s.start}
                name="slot"
                value={s.start}
                checked={selected === s.start}
                onChange={onSelect}
                variant="chip"
                className="justify-center px-2 py-3 font-medium tabular-nums"
              >
                {s.time}
              </Choice>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  type = "text",
  inputMode,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
}) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm text-muted">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          "min-h-12 w-full rounded-2xl border bg-surface px-4 text-base text-fg transition-colors outline-none",
          "focus-visible:border-accent focus-visible:outline-none",
          error ? "border-red-400" : "border-line",
        )}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-2 text-xs text-subtle">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

function ActionBar({
  onBack,
  onNext,
  nextLabel = "Continuar",
  nextDisabled,
  submit,
}: {
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  submit?: boolean;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line/60 bg-canvas/90 backdrop-blur-md md:static md:mt-10 md:border-0 md:bg-transparent md:backdrop-blur-none">
      <div className="mx-auto flex max-w-3xl gap-3 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:px-0 md:py-0">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="min-h-12 rounded-full border border-line px-5 text-sm font-medium text-fg transition-colors hover:border-accent"
          >
            Atrás
          </button>
        )}
        <button
          type={submit ? "submit" : "button"}
          onClick={submit ? undefined : onNext}
          disabled={nextDisabled}
          className="min-h-12 flex-1 rounded-full bg-accent px-6 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40 md:flex-none"
        >
          {nextLabel}
        </button>
      </div>
    </div>
  );
}

function Confirmation({ result, onStartOver }: { result: BookingResult; onStartOver: () => void }) {
  const { appointment } = result;
  const confirmed = appointment.status === "confirmed";
  return (
    <section aria-labelledby="confirmacion" className="rounded-[2rem] border border-accent/40 bg-surface p-6 sm:p-10">
      <div className="mb-6 flex size-12 items-center justify-center rounded-full bg-accent text-on-accent" aria-hidden="true">
        ✓
      </div>
      <StepHeading id="confirmacion" title={confirmed ? "¡Cita confirmada!" : "Solicitud recibida"} autoFocus />
      <p className="-mt-3 mb-8 text-muted">
        {confirmed
          ? "Te esperamos. Si necesitas cambiar algo, contáctanos."
          : "Te avisaremos cuando la barbería confirme tu cita."}
      </p>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <SummaryRow label="Servicio" value={appointment.service.name} />
        <SummaryRow label="Barbero" value={appointment.barber.name} />
        <SummaryRow label="Fecha y hora" value={formatAppointmentDateTime(appointment.startsAt, appointment.timeZone)} />
        <SummaryRow
          label="Duración y precio"
          value={`${formatDuration(appointment.service.durationMinutes)} · ${formatPrice(appointment.service.priceCents, siteConfig.currency, siteConfig.numberLocale)}`}
        />
      </dl>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <ButtonLink href="/mis-citas" size="lg">
          Ver mis citas
        </ButtonLink>
        <ButtonLink href="/" size="lg" variant="secondary">
          Volver al inicio
        </ButtonLink>
        <button
          type="button"
          onClick={onStartOver}
          className={cn("min-h-12 rounded-full border border-line px-6 text-sm font-medium text-fg hover:border-accent")}
        >
          Reservar otra cita
        </button>
      </div>
    </section>
  );
}
