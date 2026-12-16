"use client";

import Image from "next/image";
import { sendGTMEvent } from "@next/third-parties/google";
import { siteInfo } from "@/data/site-info";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AUTO_PACKAGES,
  AUTO_VEHICLES,
  calculateAutoTotal,
  getAutoExtrasForPackage,
} from "@/lib/auto-quiz-pricing";
import {
  SERVICES,
  TIME_TO_CONFIRM,
  WEATHER_NOTE,
  type ServiceId,
  type SlotDay,
  autoCalendarPaused,
  formatSlot,
  getAvailableSlots,
  getService,
  submitBooking,
} from "@/lib/booking";
import {
  NOT_SURE,
  OTHER_MAKE,
  VEHICLE_MAKES,
  type VehicleModel,
  fetchModels,
  guessVehicleType,
  vehicleYears,
} from "@/lib/vehicles";

type Answers = Record<string, string | string[] | boolean | undefined>;

type Option = { value: string; label: string; hint?: string; price?: number };

type Step =
  | {
      id: string;
      kind: "choice";
      field: string;
      title: string;
      subtitle?: string;
      options: (a: Answers) => Option[];
    }
  | {
      id: string;
      kind: "multi";
      field: string;
      title: string;
      subtitle?: string;
      options: (a: Answers) => Option[];
    }
  | {
      id: string;
      kind: "text";
      field: string;
      title: string;
      subtitle?: string;
      inputType: "text" | "email" | "tel";
      placeholder: string;
      autoComplete?: string;
      inputMode?: "numeric" | "tel" | "email" | "text";
      validate: (v: string) => string | null;
      withSmsConsent?: boolean;
    }
  | {
      id: string;
      kind: "fields";
      title: string;
      subtitle?: string;
      fields: {
        name: string;
        label: string;
        placeholder: string;
        autoComplete?: string;
        inputMode?: "numeric" | "text";
        span?: string;
      }[];
      validate?: (a: Answers) => string | null;
    }
  | { id: string; kind: "vehicle"; title: string; subtitle?: string }
  | { id: string; kind: "slot"; title: string; subtitle?: string }
  | { id: string; kind: "notice"; title: string; subtitle?: string; body: string }
  | { id: string; kind: "review"; title: string; subtitle?: string };

const money = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const required = (label: string) => (v: string) =>
  v.trim() ? null : `Please enter your ${label}.`;

const SERVICE_STEP: Step = {
  id: "service",
  kind: "choice",
  field: "service",
  title: "Which service are you looking for?",
  subtitle: "Pick one. You can always add more later.",
  options: () =>
    SERVICES.map((s) => ({ value: s.id, label: s.name, hint: s.tagline })),
};

const VEHICLE_STEP: Step = {
  id: "vehicle",
  kind: "choice",
  field: "vehicle",
  title: "What kind of vehicle do you have?",
  options: () => AUTO_VEHICLES.map((v) => ({ value: v, label: v })),
};

const PACKAGE_STEP: Step = {
  id: "package",
  kind: "choice",
  field: "package",
  title: "Which detailing package would you like?",
  subtitle: "Prices for your vehicle type.",
  options: (a) =>
    AUTO_PACKAGES.map((p) => ({
      value: p.value,
      label: p.label,
      hint: p.hint,
      price: a.vehicle
        ? calculateAutoTotal(String(a.vehicle), p.value, [])
        : undefined,
    })),
};

const EXTRAS_STEP: Step = {
  id: "extras",
  kind: "multi",
  field: "extras",
  title: "Want to add any extras?",
  subtitle: "Optional. Choose as many as you like.",
  options: (a) =>
    getAutoExtrasForPackage(String(a.package ?? "")).map((e) => ({
      value: e.id,
      label: e.label,
      price: e.price,
    })),
};

const CONTACT_STEPS: Step[] = [
  {
    id: "name",
    kind: "text",
    field: "name",
    title: "First, what's your name?",
    inputType: "text",
    placeholder: "Full name",
    autoComplete: "name",
    validate: required("name"),
  },
  {
    id: "email",
    kind: "text",
    field: "email",
    title: "What's the best email for your confirmation?",
    inputType: "email",
    placeholder: "name@example.com",
    autoComplete: "email",
    inputMode: "email",
    validate: (v) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
        ? null
        : "Please enter a valid email.",
  },
  {
    id: "phone",
    kind: "text",
    field: "phone",
    title: "And your phone number?",
    subtitle: "We'll only use it about your appointment.",
    inputType: "tel",
    placeholder: "(970) 555-0100",
    autoComplete: "tel",
    inputMode: "tel",
    withSmsConsent: true,
    validate: (v) =>
      v.replace(/\D/g, "").length >= 10
        ? null
        : "Please enter a 10-digit phone number.",
  },
];

const VEHICLE_INFO_STEP: Step = {
  id: "vehicleInfo",
  kind: "vehicle",
  title: "Which vehicle is it?",
  subtitle: "Pick the year, then the brand, then the model. Not sure of the model? Choose \u201cNot sure\u201d and we\u2019ll check when we arrive.",
};

const ADDRESS_STEP: Step = {
  id: "address",
  kind: "fields",
  title: "Where should we come?",
  subtitle:
    "We're fully mobile and serve Fort Collins, Timnath, Windsor, Wellington and Loveland.",
  fields: [
    { name: "street", label: "Street address", placeholder: "123 Main St", autoComplete: "street-address", span: "sm:col-span-4" },
    { name: "city", label: "City", placeholder: "Fort Collins", autoComplete: "address-level2", span: "sm:col-span-2" },
    { name: "state", label: "State", placeholder: "CO", autoComplete: "address-level1" },
    { name: "zip", label: "Zip code", placeholder: "80525", autoComplete: "postal-code", inputMode: "numeric" },
  ],
  validate: (a) =>
    /^\d{5}$/.test(String(a.zip ?? "").trim()) ? null : "Please enter a 5-digit zip code.",
};

const SLOT_STEP: Step = {
  id: "slot",
  kind: "slot",
  title: "When should we come by?",
  subtitle: "Pick a day and an arrival window (Mountain Time).",
};

// Replaces the calendar for auto detailing during the winter pause.
const WEATHER_STEP: Step = {
  id: "weather",
  kind: "notice",
  title: "We\u2019ll reach out to you shortly to pick a date and time.",
  subtitle: "No need to choose a time right now.",
  body: WEATHER_NOTE,
};

const WALKTHROUGH_SLOT_STEP: Step = {
  ...SLOT_STEP,
  title: "When would you like us to stop by for your complimentary walkthrough?",
};

const REVIEW_STEP: Step = {
  id: "review",
  kind: "review",
  title: "All set? Review and send.",
  subtitle: "No payment now. We'll confirm your visit right away.",
};

function stepsFor(service: ServiceId | undefined, typeKnown = false): Step[] {
  const tail = [...CONTACT_STEPS];
  switch (service) {
    case "auto":
      return [
        SERVICE_STEP,
        VEHICLE_INFO_STEP,
        // vehicle type comes from the model when we can tell; ask only otherwise
        ...(typeKnown ? [] : [VEHICLE_STEP]),
        PACKAGE_STEP,
        EXTRAS_STEP,
        ...tail,
        ADDRESS_STEP,
        autoCalendarPaused() ? WEATHER_STEP : SLOT_STEP,
        REVIEW_STEP,
      ];
    case "bundle":
      return [
        SERVICE_STEP,
        VEHICLE_INFO_STEP,
        ...(typeKnown ? [] : [VEHICLE_STEP]),
        PACKAGE_STEP,
        ...tail,
        ADDRESS_STEP,
        WALKTHROUGH_SLOT_STEP,
        REVIEW_STEP,
      ];
    case "home":
    case "commercial":
      return [SERVICE_STEP, ...tail, ADDRESS_STEP, WALKTHROUGH_SLOT_STEP, REVIEW_STEP];
    default:
      return [SERVICE_STEP];
  }
}

function selectedExtras(a: Answers) {
  const valid = getAutoExtrasForPackage(String(a.package ?? ""));
  return valid.filter((e) => ((a.extras as string[]) ?? []).includes(e.id));
}

function estimate(a: Answers): number | null {
  if ((a.service === "auto" || a.service === "bundle") && a.vehicle && a.package) {
    return calculateAutoTotal(
      String(a.vehicle),
      String(a.package),
      a.service === "auto" ? selectedExtras(a).map((e) => e.id) : [],
    );
  }
  return null;
}

function formatAddress(a: Answers) {
  const street = String(a.street ?? "").trim();
  const city = String(a.city ?? "").trim();
  const tail = `${String(a.state ?? "").trim()} ${String(a.zip ?? "").trim()}`.trim();
  return [street, city, tail].filter(Boolean).join(", ");
}

function summary(a: Answers) {
  const rows: { label: string; value: string }[] = [
    { label: "Service", value: getService(a.service as ServiceId).name },
  ];
  if (a.service === "auto" || a.service === "bundle") {
    const car = `${a.year ?? ""} ${a.make ?? ""} ${a.model === NOT_SURE ? "(model not sure)" : (a.model ?? "")}`.trim();
    if (car) rows.push({ label: "Vehicle", value: car });
  }
  if (a.vehicle) rows.push({ label: "Vehicle type", value: String(a.vehicle) });
  if (a.package) rows.push({ label: "Package", value: String(a.package) });
  if (a.service === "auto" && a.package) {
    const ex = selectedExtras(a);
    rows.push({
      label: "Extras",
      value: ex.length ? ex.map((e) => e.label).join(", ") : "None",
    });
  }
  rows.push(
    { label: "Name", value: String(a.name ?? "") },
    { label: "Email", value: String(a.email ?? "") },
    { label: "Phone", value: String(a.phone ?? "") },
    { label: "Address", value: formatAddress(a) },
  );
  if (a.slot) rows.push({ label: "Preferred time", value: formatSlot(String(a.slot)) });
  else if (a.service === "auto" && autoCalendarPaused())
    rows.push({ label: "Preferred time", value: TIME_TO_CONFIRM });
  return rows;
}

export function BookingFlow({
  initialService,
  onClose,
}: {
  initialService?: ServiceId;
  onClose: () => void;
}) {
  const [answers, setAnswers] = useState<Answers>(() =>
    initialService
      ? { service: initialService, smsConsent: false, state: "CO" }
      : { smsConsent: false, state: "CO" },
  );
  const [index, setIndex] = useState(initialService ? 1 : 0);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");

  const steps = useMemo(
    () => stepsFor(answers.service as ServiceId | undefined, Boolean(answers.vehicleAuto)),
    [answers.service, answers.vehicleAuto],
  );
  const step = steps[Math.min(index, steps.length - 1)];
  const total = steps.length > 1 ? steps.length : 6;
  const progress = status === "done" ? 100 : Math.round((index / total) * 100);

  const set = useCallback((field: string, value: Answers[string]) => {
    setAnswers((a) => ({ ...a, [field]: value }));
    setError(null);
  }, []);

  const validate = useCallback((): string | null => {
    switch (step.kind) {
      case "choice":
        return answers[step.field] ? null : "Please choose an option.";
      case "text":
        return step.validate(String(answers[step.field] ?? ""));
      case "fields":
        if (!step.fields.every((f) => String(answers[f.name] ?? "").trim()))
          return "Please fill in all fields.";
        return step.validate ? step.validate(answers) : null;
      case "vehicle":
        if (!answers.year) return "Please pick the year.";
        if (!String(answers.make ?? "").trim()) return "Please pick the brand.";
        return String(answers.model ?? "").trim() ? null : "Please pick the model (or \u201cNot sure\u201d).";
      case "slot":
        return answers.slot ? null : "Please pick a time.";
      default:
        return null;
    }
  }, [step, answers]);

  const next = useCallback(async () => {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    if (step.kind === "review") {
      setStatus("sending");
      const result = await submitBooking({
        service: answers.service as ServiceId,
        name: String(answers.name ?? ""),
        email: String(answers.email ?? ""),
        phone: String(answers.phone ?? ""),
        street: String(answers.street ?? "").trim(),
        city: String(answers.city ?? "").trim(),
        state: String(answers.state ?? "").trim(),
        zip: String(answers.zip ?? "").trim(),
        slot: String(answers.slot ?? ""),
        smsConsent: Boolean(answers.smsConsent),
        details: summary(answers).filter(
          (r) => !["Name", "Email", "Phone", "Address", "Preferred time", "Service"].includes(r.label),
        ),
        estimatedTotal: estimate(answers),
      });
      if (!result.ok) {
        setStatus("idle");
        setError(
          `We couldn\u2019t send your request. Please try again, or call or text ${siteInfo.phone}.`,
        );
        return;
      }
      // Conversion event for GTM/GA4 (no personal data).
      sendGTMEvent({
        event: "booking_submitted",
        service: answers.service,
        value: estimate(answers) ?? undefined,
        currency: "USD",
      });
      setStatus("done");
      return;
    }
    setIndex((i) => Math.min(i + 1, steps.length - 1));
  }, [validate, step, answers, steps.length]);

  const back = () => {
    setError(null);
    setIndex((i) => Math.max(0, i - 1));
  };

  // Escape closes; Enter advances (except inside multi-select buttons).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "Enter" && status === "idle") {
        const target = e.target as HTMLElement;
        // Buttons that act on their own (options, back, close, checkbox) keep Enter.
        if (target.closest("[data-enter-skip]")) return;
        e.preventDefault();
        void next();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, onClose, status]);

  const service = answers.service ? getService(answers.service as ServiceId) : null;
  const est = estimate(answers);
  const liveSummary = answers.service
    ? summary(answers).filter((r) => r.value && r.label !== "Service" && r.label !== "Email")
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Book a service"
      className="gd-grain fixed inset-0 z-[10000] flex overflow-hidden bg-gd-ink text-white"
    >
      {/* Left panel: service photo + live summary (desktop) */}
      <aside className="relative hidden w-[38%] max-w-xl shrink-0 overflow-hidden lg:block">
        {service ? (
          <div key={service.id} className="gd-step-in absolute inset-0 flex">
            {[service.image, service.image2].filter(Boolean).map((src) => (
              <div key={src} className="relative h-full flex-1">
                <Image src={src!} alt="" fill sizes="40vw" className="object-cover" />
              </div>
            ))}
          </div>
        ) : (
          <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-1">
            {SERVICES.map((s) => (
              <div key={s.id} className="relative">
                <Image src={s.image} alt="" fill sizes="20vw" className="object-cover" />
              </div>
            ))}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-gd-ink from-35% via-gd-ink/75 to-gd-ink/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-gd-ink/90" />

        <div className="absolute inset-x-0 bottom-0 p-10">
          <p className="text-[0.7rem] uppercase tracking-[0.3em] text-white/50">Your booking</p>
          <h3 className="mt-3 font-heading text-4xl font-semibold tracking-tight">
            {service ? service.name : (
              <>
                Let&apos;s get you <span className="font-serif font-normal italic text-gd-yellow">sorted.</span>
              </>
            )}
          </h3>
          {liveSummary.length ? (
            <dl className="mt-6 space-y-2 text-sm">
              {liveSummary.map((r) => (
                <div key={r.label} className="flex justify-between gap-6 border-b border-white/10 pb-2">
                  <dt className="text-white/50">{r.label}</dt>
                  <dd className="text-right">{r.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 max-w-sm text-white/60">
              A few quick questions, then pick a time. No payment now.
            </p>
          )}
          {est != null ? (
            <div className="mt-6 flex items-end justify-between rounded-2xl border border-gd-yellow/30 bg-gd-yellow/10 px-5 py-4 backdrop-blur">
              <span className="text-sm text-white/70">Estimated total</span>
              <span className="font-heading text-3xl font-semibold text-gd-yellow">{money(est)}</span>
            </div>
          ) : null}
        </div>
      </aside>

      {/* Right: the question */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
        <div aria-hidden className="pointer-events-none fixed inset-y-0 right-0 w-full overflow-hidden lg:w-[62%]">
          <div className="gd-grid absolute inset-0" />
          <div className="absolute -right-40 -top-40 h-[30rem] w-[30rem] rounded-full bg-gd-blue/25 blur-[120px]" />
        </div>

        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 py-5 md:px-10">
          <Image src="/images/logo.avif" alt="Go Details" width={96} height={40} className="h-10 w-auto lg:opacity-0" />
          <div className="flex flex-1 items-center justify-end gap-4">
            {status !== "done" ? (
              <div className="hidden w-48 items-center gap-3 sm:flex">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gd-yellow transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
                <span className="text-xs tabular-nums text-white/50">{progress}%</span>
              </div>
            ) : null}
            <button
              type="button"
              data-enter-skip
              onClick={onClose}
              aria-label="Close"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/15 text-xl text-white/70 transition hover:rotate-90 hover:bg-white/10 hover:text-white"
            >
              ×
            </button>
          </div>
        </div>
        <div className="h-0.5 bg-white/10 sm:hidden">
          <div className="h-full bg-gd-yellow transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>

        <div className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 pb-16 pt-6 md:px-10">
          {status === "done" ? (
            <Done answers={answers} onClose={onClose} />
          ) : (
            <div key={step.id} className="gd-step-in">
              <p className="mb-4 font-serif text-xl italic text-gd-yellow">
                Step {index + 1}
                <span className="text-white/35"> / {steps.length > 1 ? steps.length : "…"}</span>
              </p>
              <h2 className="font-heading text-[2rem] font-semibold leading-[1.05] tracking-[-0.03em] md:text-5xl">
                {step.title}
              </h2>
              {step.subtitle ? <p className="mt-3 text-lg text-white/55">{step.subtitle}</p> : null}

              <div className="mt-10">
                <StepBody
                  step={step}
                  answers={answers}
                  set={set}
                  onPicked={() =>
                    setTimeout(() => setIndex((i) => Math.min(i + 1, steps.length - 1)), 220)
                  }
                  onServicePicked={(id) => {
                    setAnswers((a) => ({ service: id, smsConsent: a.smsConsent, state: "CO" }));
                    setError(null);
                    setTimeout(() => setIndex(1), 220);
                  }}
                />
              </div>

              {error ? (
                <p role="alert" className="mt-5 inline-flex items-center gap-2 rounded-full bg-red-500/15 px-4 py-2 text-sm text-red-300">
                  {error}
                </p>
              ) : null}

              <div className="mt-10 flex flex-wrap items-center gap-4">
                {index > 0 ? (
                  <button
                    type="button"
                    data-enter-skip
                    onClick={back}
                    aria-label="Back"
                    className="grid h-12 w-12 place-items-center rounded-full border border-white/15 text-white/80 transition hover:bg-white/10"
                  >
                    ←
                  </button>
                ) : null}
                {step.kind !== "choice" || (step.field !== "service" && answers[step.field]) ? (
                  <button
                    type="button"
                    data-enter-skip
                    onClick={() => void next()}
                    disabled={status === "sending"}
                    className="group inline-flex items-center gap-3 rounded-full bg-gd-yellow py-1.5 pl-6 pr-1.5 text-[0.95rem] font-semibold text-gd-ink shadow-[0_10px_40px_-10px_rgba(247,198,2,0.6)] transition disabled:opacity-60"
                  >
                    {step.kind === "review"
                      ? status === "sending"
                        ? "Sending…"
                        : "Confirm booking"
                      : "Continue"}
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-gd-ink text-white transition group-hover:translate-x-0.5">
                      →
                    </span>
                  </button>
                ) : null}
                {step.kind !== "choice" && step.kind !== "review" ? (
                  <span className="hidden text-xs text-white/35 md:inline">
                    or press <kbd className="rounded border border-white/20 px-1.5 py-0.5 font-sans text-white/60">Enter ↵</kbd>
                  </span>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StepBody({
  step,
  answers,
  set,
  onPicked,
  onServicePicked,
}: {
  step: Step;
  answers: Answers;
  set: (field: string, value: Answers[string]) => void;
  onPicked: () => void;
  onServicePicked: (id: ServiceId) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, [step.id]);

  if (step.kind === "choice" || step.kind === "multi") {
    const options = step.options(answers);
    const multi = step.kind === "multi";
    const current = answers[step.field];

    if (step.field === "service") {
      return (
        <div className="grid grid-cols-2 gap-3 md:gap-4">
          {SERVICES.map((s) => {
            const selected = current === s.id;
            return (
              <button
                key={s.id}
                type="button"
                data-enter-skip
                aria-pressed={selected}
                onClick={() => onServicePicked(s.id)}
                className={`group relative isolate flex h-40 flex-col justify-end overflow-hidden rounded-2xl p-4 text-left ring-1 transition md:h-48 ${
                  selected ? "ring-2 ring-gd-yellow" : "ring-white/10 hover:ring-white/40"
                }`}
              >
                <span className="absolute inset-0 -z-10 flex">
                  {[s.image, s.image2].filter(Boolean).map((src) => (
                    <span key={src} className="relative h-full flex-1">
                      <Image src={src!} alt="" fill sizes="300px" className="object-cover transition duration-700 group-hover:scale-110" />
                    </span>
                  ))}
                </span>
                <span className="absolute inset-0 -z-10 bg-gradient-to-t from-gd-ink via-gd-ink/40 to-transparent" />
                <span className="font-heading text-lg font-semibold leading-tight md:text-xl">{s.name}</span>
                <span className="mt-1 text-xs text-white/65 md:text-sm">{s.fromPrice}</span>
              </button>
            );
          })}
        </div>
      );
    }

    const autoType =
      step.field === "package" && answers.vehicleAuto ? String(answers.vehicle ?? "") : null;

    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {autoType ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white/70 sm:col-span-2">
            <span className="text-gd-yellow">✦</span>
            <span>
              {`${answers.year ?? ""} ${answers.make ?? ""} ${answers.model ?? ""}`.trim()} · priced as
            </span>
            <label className="relative">
              <span className="sr-only">Vehicle type</span>
              <select
                data-enter-skip
                value={autoType}
                onChange={(e) => set("vehicle", e.target.value)}
                className="appearance-none rounded-full border border-gd-yellow/50 bg-gd-yellow/10 py-1.5 pl-3 pr-8 font-semibold text-gd-yellow outline-none transition hover:border-gd-yellow focus:border-gd-yellow [&>option]:bg-gd-navy [&>option]:text-white"
              >
                {AUTO_VEHICLES.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
              <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gd-yellow" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </label>
            <span className="text-white/45">Not right? Tap to change.</span>
          </div>
        ) : null}
        {options.map((o, i) => {
          const selected = multi
            ? ((current as string[]) ?? []).includes(o.value)
            : current === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={selected}
              data-enter-skip
              onClick={() => {
                if (multi) {
                  const list = new Set((current as string[]) ?? []);
                  if (list.has(o.value)) list.delete(o.value);
                  else list.add(o.value);
                  set(step.field, [...list]);
                } else if (step.field === "service") {
                  onServicePicked(o.value as ServiceId);
                } else {
                  set(step.field, o.value);
                  if (step.field === "vehicle" && o.value !== current) set("vehicleAuto", false);
                  onPicked();
                }
              }}
              className={`group flex items-start gap-3 rounded-2xl border px-4 py-4 text-left backdrop-blur transition ${
                selected
                  ? "border-gd-yellow bg-gradient-to-br from-gd-yellow/15 to-gd-yellow/5 shadow-[0_10px_40px_-15px_rgba(247,198,2,0.5)]"
                  : "border-white/10 bg-white/[0.035] hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/[0.06]"
              }`}
            >
              <span
                className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[0.7rem] font-semibold ${
                  selected
                    ? "border-gd-yellow bg-gd-yellow text-gd-ink"
                    : "border-white/25 text-white/60"
                }`}
              >
                {multi && selected ? "✓" : String.fromCharCode(65 + i)}
              </span>
              <span className="flex-1">
                <span className="block font-semibold">{o.label}</span>
                {o.hint ? <span className="block text-sm text-white/55">{o.hint}</span> : null}
              </span>
              {o.price != null ? (
                <span className="shrink-0 text-sm font-semibold text-gd-yellow">
                  {multi ? "+" : ""}
                  {money(o.price)}
                </span>
              ) : null}
            </button>
          );
        })}
        {multi && options.length === 0 ? (
          <p className="text-white/60">No extras for this package. Just continue.</p>
        ) : null}
      </div>
    );
  }

  if (step.kind === "text") {
    return (
      <div>
        <input
          ref={inputRef}
          type={step.inputType}
          inputMode={step.inputMode}
          autoComplete={step.autoComplete}
          placeholder={step.placeholder}
          value={String(answers[step.field] ?? "")}
          onChange={(e) => set(step.field, e.target.value)}
          className="w-full border-b border-white/20 bg-transparent pb-3 font-heading text-3xl tracking-tight text-white caret-gd-yellow outline-none transition placeholder:text-white/20 focus:border-gd-yellow md:text-4xl"
        />
        {step.withSmsConsent ? (
          <label data-enter-skip className="mt-6 flex cursor-pointer items-start gap-3 text-sm text-white/60">
            <input
              type="checkbox"
              checked={Boolean(answers.smsConsent)}
              onChange={(e) => set("smsConsent", e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#f7c602]"
            />
            <span>
              Text me about my appointment. By checking this box, I agree to
              receive SMS messages from Go Details. Msg &amp; data rates may
              apply. Reply STOP to opt out. Optional.
            </span>
          </label>
        ) : null}
      </div>
    );
  }

  if (step.kind === "fields") {
    return (
      <div className="grid gap-6 sm:grid-cols-4">
        {step.fields.map((f, i) => (
          <label key={f.name} className={`block ${f.span ?? ""}`}>
            <span className="text-sm text-white/55">{f.label}</span>
            <input
              ref={i === 0 ? inputRef : undefined}
              placeholder={f.placeholder}
              autoComplete={f.autoComplete}
              inputMode={f.inputMode}
              value={String(answers[f.name] ?? "")}
              onChange={(e) => set(f.name, e.target.value)}
              className="mt-1 w-full border-b border-white/20 bg-transparent pb-2 font-heading text-2xl text-white caret-gd-yellow outline-none placeholder:text-white/20 focus:border-gd-yellow"
            />
          </label>
        ))}
      </div>
    );
  }

  if (step.kind === "vehicle") {
    return <VehiclePicker answers={answers} set={set} />;
  }

  if (step.kind === "notice") {
    return (
      <div className="rounded-2xl border border-gd-yellow/30 bg-gd-yellow/[0.06] p-6 md:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gd-yellow">Winter scheduling</p>
        <p className="mt-3 text-lg leading-relaxed text-white/85 md:text-xl">{step.body}</p>
        <p className="mt-4 text-sm text-white/55">
          Send your request and we&rsquo;ll reach out to find a day that works with the weather.
        </p>
      </div>
    );
  }

  if (step.kind === "slot") {
    return <SlotPicker value={String(answers.slot ?? "")} onChange={(v) => set("slot", v)} />;
  }

  // review
  const est = estimate(answers);
  return (
    <div className="rounded-2xl border border-white/15 bg-white/[0.04]">
      <dl className="divide-y divide-white/10">
        {summary(answers).map((r) => (
          <div key={r.label} className="flex justify-between gap-6 px-5 py-3 text-sm">
            <dt className="text-white/55">{r.label}</dt>
            <dd className="text-right font-medium">{r.value}</dd>
          </div>
        ))}
      </dl>
      {est != null ? (
        <div className="flex items-center justify-between rounded-b-2xl bg-gd-yellow/10 px-5 py-4">
          <span className="text-sm text-white/70">
            Estimated total{answers.service === "bundle" ? " (detailing only)" : ""}
          </span>
          <span className="text-2xl font-bold text-gd-yellow">{money(est)}</span>
        </div>
      ) : (
        <p className="px-5 py-4 text-sm text-white/60">
          We&apos;ll send your exact quote after a quick look at your space.
        </p>
      )}
    </div>
  );
}

function SlotPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [days, setDays] = useState<SlotDay[] | null>(null);
  const [day, setDay] = useState<string | null>(value ? value.split("T")[0] : null);

  useEffect(() => {
    let alive = true;
    getAvailableSlots().then((d) => {
      if (!alive) return;
      setDays(d);
      setDay((cur) => cur ?? d.find((x) => x.slots.some((s) => s.available))?.date ?? null);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!days) {
    return (
      <div className="flex gap-2" aria-busy="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-20 w-20 animate-pulse rounded-xl bg-white/10" />
        ))}
      </div>
    );
  }

  const current = days.find((d) => d.date === day);
  return (
    <div>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {days.map((d) => {
          const open = d.slots.some((s) => s.available);
          const active = d.date === day;
          return (
            <button
              key={d.date}
              type="button"
              disabled={!open}
              onClick={() => setDay(d.date)}
              className={`flex w-20 shrink-0 flex-col items-center rounded-xl border py-3 transition disabled:opacity-30 ${
                active
                  ? "border-gd-yellow bg-gd-yellow text-gd-navy"
                  : "border-white/15 bg-white/[0.04] hover:border-white/40"
              }`}
            >
              <span className={`text-xs uppercase ${active ? "text-gd-navy/70" : "text-white/50"}`}>
                {d.weekday}
              </span>
              <span className="text-base font-bold">{d.dayLabel}</span>
            </button>
          );
        })}
      </div>
      {current ? (
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {current.slots.map((s) => {
            const active = s.iso === value;
            return (
              <button
                key={s.iso}
                type="button"
                disabled={!s.available}
                onClick={() => onChange(s.iso)}
                className={`rounded-xl border px-4 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:line-through disabled:opacity-30 ${
                  active
                    ? "border-gd-yellow bg-gd-yellow/15 text-gd-yellow"
                    : "border-white/15 bg-white/[0.04] hover:border-white/40"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function Done({ answers, onClose }: { answers: Answers; onClose: () => void }) {
  const first = String(answers.name ?? "").trim().split(" ")[0];
  return (
    <div className="gd-step-in text-center">
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gd-yellow text-3xl text-gd-ink shadow-[0_0_80px_-10px_rgba(247,198,2,0.7)]">
        ✓
      </div>
      <h2 className="mt-8 font-heading text-4xl font-semibold tracking-[-0.03em] md:text-5xl">
        Thanks{first ? `, ${first}` : ""}.
        <br />
        <span className="font-serif font-normal italic text-gd-yellow">Request received.</span>
      </h2>
      {answers.slot ? (
        <p className="mx-auto mt-3 max-w-md text-lg text-white/65">
          You asked for{" "}
          <span className="font-semibold text-white">{formatSlot(String(answers.slot))}</span>.
        </p>
      ) : (
        <p className="mx-auto mt-3 max-w-md text-lg text-white/65">{WEATHER_NOTE}</p>
      )}

      <div className="mx-auto mt-8 max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-5 text-left md:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/45">What happens next</p>
        <ol className="mt-4 space-y-4">
          {[
            {
              t: "Your official quote",
              d: `We'll email you${answers.smsConsent ? " and text you" : ""} an official quote with everything you picked.`,
            },
            {
              t: "Approve and save your card",
              d: "Review it, approve the quote and pay the security deposit. Your card is kept on file securely.",
            },
            {
              t: "You're booked",
              d: "Once the quote is approved, your appointment is officially secured.",
            },
          ].map((s, i) => (
            <li key={s.t} className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gd-yellow/50 font-serif text-sm italic text-gd-yellow">
                {i + 1}
              </span>
              <span>
                <span className="block font-semibold text-white">{s.t}</span>
                <span className="block text-sm text-white/60">{s.d}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-5 border-t border-white/10 pt-4 text-xs text-white/45">
          Don&apos;t see the email? Check your spam folder or call{" "}
          <a href={siteInfo.phoneHref} className="whitespace-nowrap text-white/70 underline underline-offset-2">{siteInfo.phone}</a>.
        </p>
      </div>
      <button
        type="button"
        data-enter-skip
        onClick={onClose}
        className="mt-8 rounded-full bg-gd-yellow px-7 py-3 text-sm font-bold text-gd-navy"
      >
        Back to site
      </button>
    </div>
  );
}

const selectCls =
  "mt-2 w-full appearance-none rounded-2xl border border-white/15 bg-white/[0.04] py-4 pl-4 pr-12 font-heading text-lg text-white outline-none transition focus:border-gd-yellow disabled:cursor-not-allowed disabled:opacity-35 [&>option]:bg-gd-navy [&>option]:text-white";

function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute bottom-5 right-4 h-5 w-5 text-gd-yellow" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function VehiclePicker({
  answers,
  set,
}: {
  answers: Answers;
  set: (field: string, value: Answers[string]) => void;
}) {
  const year = String(answers.year ?? "");
  const make = String(answers.make ?? "");
  const model = String(answers.model ?? "");
  const otherMake = Boolean(answers.makeOther);
  const years = useMemo(() => vehicleYears(), []);
  const [models, setModels] = useState<{ key: string; list: VehicleModel[] } | null>(null);
  const key = `${year}|${make}`;
  const loading = Boolean(year && make && !otherMake && models?.key !== key);

  useEffect(() => {
    if (!year || !make || otherMake) return;
    let live = true;
    fetchModels(year, make).then((list) => {
      if (live) setModels({ key: `${year}|${make}`, list });
    });
    return () => {
      live = false;
    };
  }, [year, make, otherMake]);

  const list = models?.key === key ? models.list : [];
  const clearAuto = () => {
    if (answers.vehicleAuto) {
      set("vehicle", undefined);
      set("vehicleAuto", false);
    }
  };
  const yearRef = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (!year) yearRef.current?.focus();
  }, [year]);

  return (
    <div className="grid gap-5 sm:grid-cols-3">
      <label className="relative block">
        <span className="text-sm text-white/55">1. Year</span>
        <select
          ref={yearRef}
          value={year}
          onChange={(e) => {
            set("year", e.target.value);
            if (!otherMake) {
              set("model", "");
              clearAuto();
            }
          }}
          className={selectCls}
        >
          <option value="" disabled>Select year</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        <Chevron />
      </label>

      <label className="relative block">
        <span className="text-sm text-white/55">2. Make</span>
        <select
          value={otherMake ? OTHER_MAKE : make}
          disabled={!year}
          onChange={(e) => {
            const v = e.target.value;
            set("makeOther", v === OTHER_MAKE);
            set("make", v === OTHER_MAKE ? "" : v);
            set("model", "");
            clearAuto();
          }}
          className={selectCls}
        >
          <option value="" disabled>Select make</option>
          {VEHICLE_MAKES.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
          <option value={OTHER_MAKE}>Other brand</option>
        </select>
        <Chevron />
      </label>

      <label className="relative block">
        <span className="text-sm text-white/55">3. Model</span>
        {otherMake ? (
          <input
            placeholder="Model"
            value={model}
            onChange={(e) => set("model", e.target.value)}
            className={selectCls + " placeholder:text-white/25"}
          />
        ) : (
          <select
            value={model}
            disabled={!year || !make || loading}
            onChange={(e) => {
              const v = e.target.value;
              set("model", v);
              const guess = guessVehicleType(v, list.find((m) => m.name === v)?.type);
              if (guess) {
                set("vehicle", guess);
                set("vehicleAuto", true);
              } else clearAuto();
            }}
            className={selectCls}
          >
            <option value="" disabled>{loading ? "Loading models\u2026" : "Select model"}</option>
            {list.map((m) => (
              <option key={m.name} value={m.name}>{m.name}</option>
            ))}
            <option value={NOT_SURE}>{list.length ? "Not sure / not listed" : NOT_SURE}</option>
          </select>
        )}
        {otherMake ? null : <Chevron />}
      </label>

      {otherMake ? (
        <label className="block sm:col-span-3">
          <span className="text-sm text-white/55">Brand</span>
          <input
            autoFocus
            placeholder="Type the brand"
            value={make}
            onChange={(e) => set("make", e.target.value)}
            className={selectCls + " placeholder:text-white/25"}
          />
        </label>
      ) : null}
    </div>
  );
}
