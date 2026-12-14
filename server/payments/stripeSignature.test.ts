import { describe, expect, it } from "vitest";
import { signStripePayload, stripeSignatureHeader, verifyStripeSignature } from "./stripeSignature";

const SECRET = "whsec_test_only";
const NOW = 1_800_000_000;
const payload = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });

describe("verifyStripeSignature", () => {
  it("accepts a fresh, correctly signed delivery", () => {
    expect(verifyStripeSignature({ payload, header: stripeSignatureHeader(payload, SECRET, NOW), secret: SECRET, nowSeconds: NOW })).toEqual({
      ok: true,
      timestamp: NOW,
    });
  });

  it("accepts when any one of several v1 signatures matches (secret rotation)", () => {
    const header = `t=${NOW},v1=${"0".repeat(64)},v1=${signStripePayload(payload, SECRET, NOW)}`;
    expect(verifyStripeSignature({ payload, header, secret: SECRET, nowSeconds: NOW }).ok).toBe(true);
  });

  it("refuses a missing, malformed, stale or forged header", () => {
    expect(verifyStripeSignature({ payload, header: undefined, secret: SECRET, nowSeconds: NOW })).toEqual({ ok: false, reason: "missing_header" });
    expect(verifyStripeSignature({ payload, header: "v1=abc", secret: SECRET, nowSeconds: NOW })).toEqual({ ok: false, reason: "malformed_header" });
    expect(
      verifyStripeSignature({ payload, header: stripeSignatureHeader(payload, SECRET, NOW - 301), secret: SECRET, nowSeconds: NOW }),
    ).toEqual({ ok: false, reason: "stale_timestamp" });
    expect(
      verifyStripeSignature({ payload, header: stripeSignatureHeader(payload, "whsec_other", NOW), secret: SECRET, nowSeconds: NOW }),
    ).toEqual({ ok: false, reason: "bad_signature" });
  });

  it("refuses a body that changed after signing", () => {
    const header = stripeSignatureHeader(payload, SECRET, NOW);
    expect(verifyStripeSignature({ payload: payload.replace("evt_1", "evt_2"), header, secret: SECRET, nowSeconds: NOW }).ok).toBe(false);
  });
});
