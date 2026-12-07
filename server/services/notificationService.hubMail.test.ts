import { afterEach, describe, expect, it, vi } from "vitest";
import * as hubMail from "../integrations/hubTransactionalMail";
import * as optOuts from "../integrations/hubMailOptOuts";
import * as unsub from "../integrations/hubUnsubscribe";
import { notificationService, sendEmail } from "./notificationService";

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.SITE_TRANSACTIONAL_MAIL_ENABLED;
  delete process.env.SITE_SUPPRESSION_CHECK_ENABLED;
  delete process.env.SITE_HUB_UNSUBSCRIBE_LINKS;
  delete process.env.ZEPTOMAIL_API_TOKEN;
  delete process.env.DE_STAGING_REVIEW;
});

describe("notificationService Hub cutover", () => {
  it("sends password resets through the Hub when the flag is on, and never to ZeptoMail", async () => {
    process.env.SITE_TRANSACTIONAL_MAIL_ENABLED = "1";
    process.env.ZEPTOMAIL_API_TOKEN = "Zoho-enczapikey test";
    const send = vi.spyOn(hubMail, "sendPasswordResetMail").mockResolvedValue({
      ok: true,
      status: "accepted",
      messageId: "reset_msg1",
      httpStatus: 202,
    });
    const fetchImpl = vi.fn();
    vi.stubGlobal("fetch", fetchImpl);

    const ok = await notificationService.sendPasswordReset({
      email: "owner@example.com",
      name: "Pat",
      resetLink: "https://digeratiexperts.com/portal/reset-password?token=abc",
    });
    expect(ok).toBe(true);
    expect(send).toHaveBeenCalledWith({
      to: "owner@example.com",
      resetUrl: "https://digeratiexperts.com/portal/reset-password?token=abc",
      expiresInMinutes: 60,
    });
    expect(fetchImpl).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("sends sign-in codes and verification links through the Hub when the flag is on", async () => {
    process.env.SITE_TRANSACTIONAL_MAIL_ENABLED = "1";
    vi.spyOn(hubMail, "sendSignInCodeMail").mockResolvedValue({
      ok: true,
      status: "accepted",
      messageId: "code_msg1",
      httpStatus: 202,
    });
    vi.spyOn(hubMail, "sendEmailVerificationMail").mockResolvedValue({
      ok: true,
      status: "accepted",
      messageId: "verify_msg1",
      httpStatus: 202,
    });
    await expect(notificationService.sendMfaCode({ email: "owner@example.com", name: "Pat", code: "123456" })).resolves.toBe(true);
    await expect(
      notificationService.sendEmailVerification({
        email: "owner@example.com",
        name: "Pat",
        verificationLink: "https://digeratiexperts.com/api/portal/verify-email?token=abc",
      }),
    ).resolves.toBe(true);
    expect(hubMail.sendSignInCodeMail).toHaveBeenCalledWith({
      to: "owner@example.com",
      code: "123456",
      expiresInMinutes: 10,
    });
    expect(hubMail.sendEmailVerificationMail).toHaveBeenCalledWith({
      to: "owner@example.com",
      verifyUrl: "https://digeratiexperts.com/api/portal/verify-email?token=abc",
      expiresInMinutes: 1440,
    });
  });

  it("does not fall back to ZeptoMail when the Hub refuses a sign-in code", async () => {
    process.env.SITE_TRANSACTIONAL_MAIL_ENABLED = "1";
    process.env.ZEPTOMAIL_API_TOKEN = "Zoho-enczapikey test";
    vi.spyOn(hubMail, "sendSignInCodeMail").mockResolvedValue({
      ok: false,
      kind: "unavailable",
      messageId: "code_msg1",
      httpStatus: 503,
    });
    const fetchImpl = vi.fn();
    vi.stubGlobal("fetch", fetchImpl);
    await expect(notificationService.sendMfaCode({ email: "owner@example.com", name: "Pat", code: "123456" })).resolves.toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("sendEmail suppression and unsubscribe", () => {
  it("does not send marketing mail when the Hub suppression check fails closed", async () => {
    process.env.SITE_SUPPRESSION_CHECK_ENABLED = "1";
    process.env.ZEPTOMAIL_API_TOKEN = "Zoho-enczapikey test";
    vi.spyOn(optOuts, "siteSuppressionCheckEnabled").mockReturnValue(true);
    vi.spyOn(optOuts, "checkHubSuppression").mockResolvedValue({ ok: false, kind: "unavailable", httpStatus: 503 });
    const fetchImpl = vi.fn();
    vi.stubGlobal("fetch", fetchImpl);
    await expect(sendEmail({ to: "owner@example.com", subject: "News", htmlBody: "<p>Hi</p>", listUnsubscribe: true })).resolves.toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("puts the Hub unsubscribe URL on a single-recipient marketing message", async () => {
    process.env.SITE_HUB_UNSUBSCRIBE_LINKS = "1";
    process.env.ZEPTOMAIL_API_TOKEN = "Zoho-enczapikey test-token";
    vi.spyOn(unsub, "siteHubUnsubscribeLinksEnabled").mockReturnValue(true);
    vi.spyOn(unsub, "hubUnsubscribeUrl").mockReturnValue("https://hub.example.com/api/mail/unsubscribe/v1.token");
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ request_id: "1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchImpl);
    await expect(sendEmail({ to: "owner@example.com", subject: "News", htmlBody: "<p>Hi</p>", listUnsubscribe: true })).resolves.toBe(true);
    const body = JSON.parse(String(fetchImpl.mock.calls[0][1].body));
    const headers = body.additional_headers as Array<{ header_name: string; header_value: string }>;
    const list = headers.find((h) => h.header_name === "List-Unsubscribe");
    expect(list?.header_value).toContain("https://hub.example.com/api/mail/unsubscribe/v1.token");
    vi.unstubAllGlobals();
  });
});
