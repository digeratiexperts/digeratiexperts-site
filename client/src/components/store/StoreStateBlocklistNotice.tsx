import { useState, type ReactNode } from "react";
import {
  STORE_STATE_BLOCKLIST_NOTICE,
  STORE_STATE_OPTIONS,
  isBlockedUsRegion,
  normalizeUsRegion,
} from "@shared/storeStateBlocklist";

type Tone = "paper" | "dark";

const NOTICE_TONE: Record<Tone, string> = {
  paper:
    "rounded-xl border border-[var(--de-paper-hairline)] bg-white px-4 py-3 text-sm leading-relaxed text-[#3A3448]",
  dark: "rounded-lg border border-white/15 bg-white/5 px-4 py-3 text-sm leading-relaxed text-white/80",
};

const SELECT_TONE: Record<Tone, string> = {
  paper:
    "mt-1 w-full min-h-11 rounded-md border border-[var(--de-paper-hairline)] bg-white px-3 text-base text-[#1A1228] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899]",
  dark: "mt-1 w-full min-h-11 rounded-md border border-white/20 bg-white/5 px-3 text-base text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A]",
};

export function StoreStateBlocklistNotice({
  tone = "paper",
  className = "",
  testId = "store-state-blocklist-notice",
}: {
  tone?: Tone;
  className?: string;
  testId?: string;
}) {
  return (
    <p role="status" data-testid={testId} className={`${NOTICE_TONE[tone]} ${className}`.trim()}>
      {STORE_STATE_BLOCKLIST_NOTICE}
    </p>
  );
}

export function UsStateSelect({
  id,
  name,
  value,
  onChange,
  tone = "paper",
  required = true,
  autoComplete = "address-level1",
  testId = "select-service-state",
  label = "State",
  error,
}: {
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  tone?: Tone;
  required?: boolean;
  autoComplete?: string;
  testId?: string;
  label?: string;
  error?: string;
}) {
  const labelClass = tone === "dark" ? "text-white/80" : "text-[#1A1228]";
  const errorClass = tone === "dark" ? "text-red-400" : "text-red-700";
  return (
    <div>
      <label htmlFor={id} className={`block text-sm font-medium ${labelClass}`}>
        {label}
        {required ? " *" : ""}
      </label>
      <select
        id={id}
        name={name}
        value={value}
        required={required}
        autoComplete={autoComplete}
        aria-required={required}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={SELECT_TONE[tone]}
        data-testid={testId}
      >
        <option value="">Select a state</option>
        {STORE_STATE_OPTIONS.map((option) => (
          <option key={option.code} value={option.code}>
            {option.name}
            {isBlockedUsRegion(option.code) ? " — not served" : ""}
          </option>
        ))}
      </select>
      {error ? (
        <p id={`${id}-error`} className={`mt-1 text-sm ${errorClass}`} data-testid={`${testId}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function serviceStateError(value: string): string | undefined {
  if (!normalizeUsRegion(value)) return "Select a US state.";
  if (isBlockedUsRegion(value)) return STORE_STATE_BLOCKLIST_NOTICE;
  return undefined;
}

export function BookingStateGate({
  tone = "paper",
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) {
  const [serviceState, setServiceState] = useState("");
  const error = serviceState ? serviceStateError(serviceState) : undefined;
  const allowed = !!normalizeUsRegion(serviceState) && !isBlockedUsRegion(serviceState);

  return (
    <div className="space-y-4" data-testid="booking-state-gate">
      <StoreStateBlocklistNotice tone={tone} />
      <UsStateSelect
        id={`booking-service-state-${tone}`}
        label="Service state"
        value={serviceState}
        onChange={setServiceState}
        tone={tone}
        error={error}
        testId="select-booking-state"
      />
      {allowed ? (
        children
      ) : (
        <p className={tone === "dark" ? "text-sm text-white/70" : "text-sm text-[#3A3448]"} data-testid="booking-state-needed">
          {error ?? "Select your state to open the calendar."}
        </p>
      )}
    </div>
  );
}
