import React from "react"; void React;
/**
 * California Proposition 65 warning slot for store hardware and kits.
 *
 * Hidden unless VITE_ENABLE_PROP65_WARNINGS is "true" (Digerati Experts is
 * currently exempt with fewer than 10 employees). When on, it shows only the
 * manufacturer-provided warning text passed in; it never writes its own.
 */
export function prop65WarningsEnabled(
  env: { VITE_ENABLE_PROP65_WARNINGS?: string } = import.meta.env as { VITE_ENABLE_PROP65_WARNINGS?: string },
): boolean {
  return String(env.VITE_ENABLE_PROP65_WARNINGS ?? "").trim().toLowerCase() === "true";
}

export default function Prop65Warning({
  prop65Warning,
  enabled = prop65WarningsEnabled(),
}: {
  prop65Warning?: string | null;
  enabled?: boolean;
}) {
  const text = typeof prop65Warning === "string" ? prop65Warning.trim() : "";
  if (!enabled || !text) return null;
  return (
    <p className="de-prop65-warning" data-testid="prop65-warning">
      {text}
    </p>
  );
}
