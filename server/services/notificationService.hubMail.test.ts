import { afterEach, describe, expect, it, vi } from "vitest";
import * as hubMail from "../integrations/hubTransactionalMail";
import * as optOuts from "../integrations/hubMailOptOuts";
import { notificationService, portalTicketUrl, sendEmail } from "./notificationService";

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.SITE_TRANSACTIONAL_MAIL_ENABLED;
  delete process.env.SITE_SUPPRESSION_CHECK_ENABLED;
  delete process.env.SITE_UNSUBSCRIBE_LINKS_ENABLED;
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

  it("uses unsubscribeUrls from a marketing suppression check when present", async () => {
    process.env.SITE_SUPPRESSION_CHECK_ENABLED = "1";
    process.env.ZEPTOMAIL_API_TOKEN = "Zoho-enczapikey test-token";
    vi.spyOn(optOuts, "siteSuppressionCheckEnabled").mockReturnValue(true);
    vi.spyOn(optOuts, "fetchHubUnsubscribeLinks");
    vi.spyOn(optOuts, "checkHubSuppression").mockResolvedValue({
      ok: true,
      scope: "marketing",
      suppressed: [false],
      unsubscribeUrls: ["https://hub.example.com/api/mail/unsubscribe/v1.token"],
    });
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ request_id: "1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchImpl);
    await expect(sendEmail({ to: "owner@example.com", subject: "News", htmlBody: "<p>Hi</p>", listUnsubscribe: true })).resolves.toBe(true);
    const body = JSON.parse(String(fetchImpl.mock.calls[0][1].body));
    const headers = body.additional_headers as Array<{ header_name: string; header_value: string }>;
    const list = headers.find((h) => h.header_name === "List-Unsubscribe");
    expect(list?.header_value).toContain("https://hub.example.com/api/mail/unsubscribe/v1.token");
    expect(optOuts.fetchHubUnsubscribeLinks).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("asks the Hub for an unsubscribe URL when the links flag is on and the check did not include one", async () => {
    process.env.SITE_UNSUBSCRIBE_LINKS_ENABLED = "1";
    process.env.ZEPTOMAIL_API_TOKEN = "Zoho-enczapikey test-token";
    vi.spyOn(optOuts, "siteUnsubscribeLinksEnabled").mockReturnValue(true);
    vi.spyOn(optOuts, "fetchHubUnsubscribeLinks").mockResolvedValue({
      ok: true,
      urls: ["https://hub.example.com/api/mail/unsubscribe/v1.token"],
    });
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ request_id: "1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchImpl);
    await expect(sendEmail({ to: "owner@example.com", subject: "News", htmlBody: "<p>Hi</p>", listUnsubscribe: true })).resolves.toBe(true);
    expect(optOuts.fetchHubUnsubscribeLinks).toHaveBeenCalledWith(["owner@example.com"]);
    const body = JSON.parse(String(fetchImpl.mock.calls[0][1].body));
    const headers = body.additional_headers as Array<{ header_name: string; header_value: string }>;
    const list = headers.find((h) => h.header_name === "List-Unsubscribe");
    expect(list?.header_value).toContain("https://hub.example.com/api/mail/unsubscribe/v1.token");
    vi.unstubAllGlobals();
  });

  it("does not send marketing mail when unsubscribe links return 503, or when more than one recipient is used with the flag on", async () => {
    process.env.SITE_UNSUBSCRIBE_LINKS_ENABLED = "1";
    process.env.ZEPTOMAIL_API_TOKEN = "Zoho-enczapikey test-token";
    vi.spyOn(optOuts, "siteUnsubscribeLinksEnabled").mockReturnValue(true);
    vi.spyOn(optOuts, "fetchHubUnsubscribeLinks").mockResolvedValue({
      ok: false,
      kind: "unavailable",
      httpStatus: 503,
      code: "unsubscribe_not_configured",
    });
    const fetchImpl = vi.fn();
    vi.stubGlobal("fetch", fetchImpl);
    await expect(sendEmail({ to: "owner@example.com", subject: "News", htmlBody: "<p>Hi</p>", listUnsubscribe: true })).resolves.toBe(false);
    await expect(sendEmail({ to: ["a@example.com", "b@example.com"], subject: "News", htmlBody: "<p>Hi</p>", listUnsubscribe: true })).resolves.toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("notificationService Hub templates", () => {
  it("sends welcome, invite, ticket, lead-ack and newsletter mail through the Hub when the flag is on", async () => {
    process.env.SITE_TRANSACTIONAL_MAIL_ENABLED = "1";
    const accepted = { ok: true as const, status: "accepted" as const, messageId: "msg_hub01", httpStatus: 202 };
    vi.spyOn(hubMail, "sendWelcomeMail").mockResolvedValue(accepted);
    vi.spyOn(hubMail, "sendPortalInviteMail").mockResolvedValue(accepted);
    vi.spyOn(hubMail, "sendTicketUpdateMail").mockResolvedValue(accepted);
    vi.spyOn(hubMail, "sendLeadAcknowledgementMail").mockResolvedValue(accepted);
    vi.spyOn(hubMail, "sendNewsletterMail").mockResolvedValue(accepted);
    const fetchImpl = vi.fn();
    vi.stubGlobal("fetch", fetchImpl);

    await expect(notificationService.sendWelcomeEmail({ email: "owner@example.com", name: "Pat Owner" })).resolves.toBe(true);
    await expect(notificationService.sendPortalInvite({
      email: "owner@example.com",
      name: "Pat Owner",
      companyName: "Example Co",
      setPasswordLink: "https://digeratiexperts.com/portal/reset-password?token=abc",
    })).resolves.toBe(true);
    await expect(notificationService.sendTicketUpdate({
      email: "owner@example.com",
      name: "Pat Owner",
      ticketId: "uuid-should-not-be-used",
      ticketNumber: "TCK-1042",
      status: "Resolved",
      subject: "Printer offline",
    })).resolves.toBe(true);
    await expect(notificationService.sendSolutionRequestAcknowledgement({
      reference: "SR-1001",
      contactName: "Pat Owner",
      contactEmail: "owner@example.com",
    })).resolves.toBe(true);
    await expect(notificationService.sendNewsletterMail({
      to: "owner@example.com",
      subject: "April notes",
      headline: "What changed this month",
      paragraphs: ["A short update for clients."],
    })).resolves.toBe(true);

    expect(hubMail.sendWelcomeMail).toHaveBeenCalledWith({
      to: "owner@example.com",
      firstName: "Pat",
      portalUrl: "https://portal.digeratiexperts.com/portal",
    });
    expect(hubMail.sendPortalInviteMail).toHaveBeenCalledWith({
      to: "owner@example.com",
      firstName: "Pat",
      inviteUrl: "https://digeratiexperts.com/portal/reset-password?token=abc",
      expiresInMinutes: 10080,
    });
    expect(hubMail.sendTicketUpdateMail).toHaveBeenCalledWith({
      to: "owner@example.com",
      subject: "Printer offline",
      status: "resolved",
    });
    expect(hubMail.sendLeadAcknowledgementMail).toHaveBeenCalledWith({
      to: "owner@example.com",
      firstName: "Pat",
      topic: "quote",
      reference: "SR-1001",
    });
    expect(fetchImpl).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("links a ticket update to the portal ticket page and leaves the ticket number out", async () => {
    process.env.SITE_TRANSACTIONAL_MAIL_ENABLED = "1";
    const link = vi.spyOn(hubMail, "sendTicketUpdateMail").mockResolvedValue({ ok: true, status: "accepted", messageId: "ticket004", httpStatus: 202 });
    const uuid = "550E8400-E29B-41D4-A716-446655440000";
    await expect(notificationService.sendTicketUpdate({
      email: "owner@example.com",
      name: "Pat",
      ticketId: uuid,
      ticketNumber: "TCK-1042",
      status: "pending_client",
      subject: "Printer offline",
    })).resolves.toBe(true);
    expect(link).toHaveBeenCalledWith({
      to: "owner@example.com",
      subject: "Printer offline",
      status: "waiting_on_you",
      ticketUrl: "https://portal.digeratiexperts.com/portal/tickets/550e8400-e29b-41d4-a716-446655440000",
    });
    expect(portalTicketUrl("TCK-1042")).toBeUndefined();
    link.mockRestore();
  });

  it("does not fall back to ZeptoMail when a ticket status cannot be mapped", async () => {
    process.env.SITE_TRANSACTIONAL_MAIL_ENABLED = "1";
    process.env.ZEPTOMAIL_API_TOKEN = "Zoho-enczapikey test";
    const send = vi.spyOn(hubMail, "sendTicketUpdateMail");
    const fetchImpl = vi.fn();
    vi.stubGlobal("fetch", fetchImpl);
    await expect(notificationService.sendTicketUpdate({
      email: "owner@example.com",
      name: "Pat",
      ticketId: "TCK-1042",
      status: "waiting-on-vendor",
      subject: "Printer offline",
    })).resolves.toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect(fetchImpl).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
