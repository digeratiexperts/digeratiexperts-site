import { afterEach, describe, expect, it, vi } from "vitest";
import { signSiteRequest } from "./siteSignedRequest";
import {
  SITE_TRANSACTIONAL_MAIL_CONTRACT,
  SITE_TRANSACTIONAL_MAIL_PATH,
  buildTransactionalMailBody,
  newMailMessageId,
  sendEmailVerificationMail,
  sendPasswordResetMail,
  sendSignInCodeMail,
  sendTransactionalMail,
  sendWelcomeMail,
  sendPortalInviteMail,
  sendTicketUpdateMail,
  sendLeadAcknowledgementMail,
  sendNewsletterMail,
  firstNameFromFullName,
  mapTicketStatusForHub,
} from "./hubTransactionalMail";

const SECRET = "test-secret";
const ORIGIN = "https://hub.example.com";
const NOW = new Date("2026-12-07T10:00:00.000Z");

function enabledEnv(): NodeJS.ProcessEnv {
  return { ...process.env, SITE_TRANSACTIONAL_MAIL_ENABLED: "1" };
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.SITE_TRANSACTIONAL_MAIL_ENABLED;
  delete process.env.DE_STAGING_REVIEW;
});

describe("buildTransactionalMailBody", () => {
  it("matches the Hub contract shape and refuses extra data fields", () => {
    const messageId = "msg_ab12CD34";
    const body = buildTransactionalMailBody({
      messageId,
      to: "owner@example.com",
      template: "sign-in-code",
      data: { code: "123456", expiresInMinutes: 10 },
    });
    expect(JSON.parse(body)).toEqual({
      contract: SITE_TRANSACTIONAL_MAIL_CONTRACT,
      messageId,
      to: "owner@example.com",
      template: "sign-in-code",
      data: { code: "123456", expiresInMinutes: 10 },
    });
    expect(() =>
      buildTransactionalMailBody({
        messageId,
        to: "owner@example.com",
        template: "sign-in-code",
        data: { code: "123456", expiresInMinutes: 10, html: "<b>no</b>" },
      }),
    ).toThrow(/invalid transactional mail data/);
  });

  it("accepts the three templates with their required data", () => {
    expect(
      JSON.parse(
        buildTransactionalMailBody({
          messageId: "reset_abcd1234",
          to: "owner@example.com",
          template: "password-reset",
          data: { resetUrl: "https://digeratiexperts.com/portal/reset-password?token=a", expiresInMinutes: 60 },
        }),
      ).data,
    ).toEqual({
      resetUrl: "https://digeratiexperts.com/portal/reset-password?token=a",
      expiresInMinutes: 60,
    });
    expect(
      JSON.parse(
        buildTransactionalMailBody({
          messageId: "verify_abcd1234",
          to: "owner@example.com",
          template: "email-verification",
          data: { verifyUrl: "https://digeratiexperts.com/api/portal/verify-email?token=a", expiresInMinutes: 1440 },
        }),
      ).data,
    ).toEqual({
      verifyUrl: "https://digeratiexperts.com/api/portal/verify-email?token=a",
      expiresInMinutes: 1440,
    });
  });

  it("issues message ids in the Hub's 8-64 character alphabet", () => {
    const id = newMailMessageId();
    expect(id).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
  });
});

describe("sendTransactionalMail", () => {
  it("does nothing when the flag is off", async () => {
    const fetchImpl = vi.fn();
    const result = await sendTransactionalMail(
      { to: "owner@example.com", template: "sign-in-code", data: { code: "123456", expiresInMinutes: 10 } },
      { fetchImpl: fetchImpl as unknown as typeof fetch, resolveOrigin: () => ORIGIN, resolveSecret: () => SECRET, env: {} },
    );
    expect(result).toEqual({ ok: false, kind: "disabled" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("posts the signed body to the Hub path and treats 202 accepted as success", async () => {
    const messageId = "signin_msg01";
    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      expect(url).toBe(`${ORIGIN}${SITE_TRANSACTIONAL_MAIL_PATH}`);
      expect(init.method).toBe("POST");
      const headers = new Headers(init.headers);
      const timestamp = headers.get("X-DE-Timestamp");
      const signature = headers.get("X-DE-Signature");
      const body = String(init.body);
      expect(timestamp).toBe(NOW.toISOString());
      expect(signature).toBe(signSiteRequest({ secret: SECRET, timestamp: timestamp!, rawBody: body }));
      expect(JSON.parse(body)).toMatchObject({
        contract: SITE_TRANSACTIONAL_MAIL_CONTRACT,
        messageId,
        to: "owner@example.com",
        template: "sign-in-code",
        data: { code: "123456", expiresInMinutes: 10 },
      });
      return new Response(JSON.stringify({ status: "accepted", messageId }), { status: 202 });
    });

    const result = await sendSignInCodeMail(
      { to: "owner@example.com", code: "123456", expiresInMinutes: 10, messageId },
      {
        fetchImpl: fetchImpl as unknown as typeof fetch,
        resolveOrigin: () => ORIGIN,
        resolveSecret: () => SECRET,
        now: () => NOW,
        env: enabledEnv(),
      },
    );
    expect(result).toEqual({ ok: true, status: "accepted", messageId, httpStatus: 202 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("fails closed on 403 suppressed and does not retry", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ status: "suppressed", messageId: "m1xxxxxxx" }), { status: 403 }));
    const result = await sendPasswordResetMail(
      { to: "owner@example.com", resetUrl: "https://digeratiexperts.com/portal/reset-password?token=a", expiresInMinutes: 60, messageId: "m1xxxxxxx" },
      { fetchImpl: fetchImpl as unknown as typeof fetch, resolveOrigin: () => ORIGIN, resolveSecret: () => SECRET, env: enabledEnv() },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.kind).toBe("suppressed");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("retries a 503 with the same messageId and then accepts", async () => {
    const messageId = "retry_msg01";
    const fetchImpl = vi.fn();
    fetchImpl
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: "unavailable", messageId }), { status: 503, headers: { "Retry-After": "0" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: "accepted", messageId }), { status: 202 }));
    const result = await sendEmailVerificationMail(
      { to: "owner@example.com", verifyUrl: "https://digeratiexperts.com/api/portal/verify-email?token=a", expiresInMinutes: 1440, messageId },
      { fetchImpl: fetchImpl as unknown as typeof fetch, resolveOrigin: () => ORIGIN, resolveSecret: () => SECRET, env: enabledEnv() },
    );
    expect(result).toEqual({ ok: true, status: "accepted", messageId, httpStatus: 202 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const firstBody = String(fetchImpl.mock.calls[0][1].body);
    const secondBody = String(fetchImpl.mock.calls[1][1].body);
    expect(firstBody).toBe(secondBody);
    expect(JSON.parse(firstBody).messageId).toBe(messageId);
  });

  it("keeps the Hub's 503 reason code and does not retry a route_disabled refusal", async () => {
    const messageId = "disabled01";
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ ok: false, code: "route_disabled", error: "Transactional mail is not enabled" }), {
        status: 503,
        headers: { "Retry-After": "60" },
      }),
    );
    const result = await sendWelcomeMail(
      { to: "pat@example.com", messageId },
      { fetchImpl: fetchImpl as unknown as typeof fetch, resolveOrigin: () => ORIGIN, resolveSecret: () => SECRET, env: enabledEnv() },
    );
    expect(result).toMatchObject({ ok: false, kind: "unavailable", httpStatus: 503, code: "route_disabled" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("accepts a ticket update without a ticket number", () => {
    const body = JSON.parse(buildTransactionalMailBody({
      messageId: "ticket003",
      to: "pat@example.com",
      template: "ticket-update",
      data: { subject: "Printer offline", status: "opened", ticketUrl: "https://portal.digeratiexperts.com/portal/tickets/550e8400-e29b-41d4-a716-446655440000" },
    }));
    expect(body.data).toEqual({
      subject: "Printer offline",
      status: "opened",
      ticketUrl: "https://portal.digeratiexperts.com/portal/tickets/550e8400-e29b-41d4-a716-446655440000",
    });
  });

  it("returns not_configured when the flag is on but the secret or origin is missing", async () => {
    const fetchImpl = vi.fn();
    const result = await sendTransactionalMail(
      { to: "owner@example.com", template: "sign-in-code", data: { code: "123456", expiresInMinutes: 10 } },
      { fetchImpl: fetchImpl as unknown as typeof fetch, resolveOrigin: () => null, resolveSecret: () => SECRET, env: enabledEnv() },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.kind).toBe("not_configured");
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("new Hub templates", () => {
  it("builds welcome, portal-invite, ticket-update, lead-acknowledgement and newsletter bodies", () => {
    expect(JSON.parse(buildTransactionalMailBody({
      messageId: "welcome01",
      to: "pat@example.com",
      template: "welcome",
      data: { firstName: "Pat", portalUrl: "https://portal.digeratiexperts.com/portal" },
    }))).toEqual({
      contract: SITE_TRANSACTIONAL_MAIL_CONTRACT,
      messageId: "welcome01",
      to: "pat@example.com",
      template: "welcome",
      data: { firstName: "Pat", portalUrl: "https://portal.digeratiexperts.com/portal" },
    });
    expect(JSON.parse(buildTransactionalMailBody({
      messageId: "invite001",
      to: "pat@example.com",
      template: "portal-invite",
      data: { inviteUrl: "https://digeratiexperts.com/portal/reset-password?token=abc", expiresInMinutes: 10080 },
    })).data.expiresInMinutes).toBe(10080);
    expect(JSON.parse(buildTransactionalMailBody({
      messageId: "ticket001",
      to: "pat@example.com",
      template: "ticket-update",
      data: { ticketNumber: "TCK-1042", subject: "Printer offline", status: "resolved" },
    })).data.status).toBe("resolved");
    expect(JSON.parse(buildTransactionalMailBody({
      messageId: "leadack01",
      to: "pat@example.com",
      template: "lead-acknowledgement",
      data: { topic: "general", reference: "SR-1001" },
    })).data.topic).toBe("general");
    const newsletter = JSON.parse(buildTransactionalMailBody({
      messageId: "news0001",
      to: "pat@example.com",
      template: "newsletter",
      data: {
        subject: "April notes",
        headline: "What changed this month",
        paragraphs: ["A short update for clients."],
        cta: { label: "Read more", url: "https://digeratiexperts.com/insights" },
      },
    }));
    expect(newsletter.data.paragraphs).toHaveLength(1);
  });

  it("rejects angle brackets, a non-https link, a long ticket number and a future-looking invite expiry", () => {
    expect(() => buildTransactionalMailBody({
      messageId: "welcome02",
      to: "pat@example.com",
      template: "welcome",
      data: { firstName: "Pat<script>" },
    })).toThrow(/invalid transactional mail data/);
    expect(() => buildTransactionalMailBody({
      messageId: "invite002",
      to: "pat@example.com",
      template: "portal-invite",
      data: { inviteUrl: "http://digeratiexperts.com/portal/reset-password?token=abc", expiresInMinutes: 10080 },
    })).toThrow(/invalid transactional mail data/);
    expect(() => buildTransactionalMailBody({
      messageId: "ticket002",
      to: "pat@example.com",
      template: "ticket-update",
      data: { ticketNumber: "550e8400-e29b-41d4-a716-446655440000", subject: "Printer", status: "resolved" },
    })).toThrow(/invalid transactional mail data/);
    expect(() => buildTransactionalMailBody({
      messageId: "invite003",
      to: "pat@example.com",
      template: "portal-invite",
      data: { inviteUrl: "https://digeratiexperts.com/portal/reset-password?token=abc", expiresInMinutes: 43201 },
    })).toThrow(/invalid transactional mail data/);
  });

  it("maps common site ticket statuses onto the Hub list", () => {
    expect(mapTicketStatusForHub("Resolved")).toBe("resolved");
    expect(mapTicketStatusForHub("open")).toBe("opened");
    expect(mapTicketStatusForHub("pending_client")).toBe("waiting_on_you");
    expect(mapTicketStatusForHub("in_progress")).toBe("in_progress");
    expect(mapTicketStatusForHub("unknown")).toBeNull();
    expect(firstNameFromFullName("Pat Owner")).toBe("Pat");
    expect(firstNameFromFullName("Pat<x>")).toBeUndefined();
  });

  it("treats a 503 as not-sent and does not log an address or URL", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ status: "unavailable", messageId: "welcome03" }), { status: 503 }),
    );
    const result = await sendWelcomeMail(
      { to: "pat@example.com", firstName: "Pat", portalUrl: "https://portal.digeratiexperts.com/portal", messageId: "welcome03" },
      { fetchImpl: fetchImpl as unknown as typeof fetch, resolveOrigin: () => ORIGIN, resolveSecret: () => SECRET, env: enabledEnv() },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.kind).toBe("unavailable");
    const dumped = JSON.stringify(warn.mock.calls);
    expect(dumped).not.toContain("pat@example.com");
    expect(dumped).not.toContain("portal.digeratiexperts.com");
    warn.mockRestore();
  });

  it("posts the typed helpers to the transactional route", async () => {
    const seen: string[] = [];
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      seen.push(body.template);
      return new Response(JSON.stringify({ status: "accepted", messageId: body.messageId }), { status: 202 });
    });
    const deps = {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      resolveOrigin: () => ORIGIN,
      resolveSecret: () => SECRET,
      env: enabledEnv(),
    };
    await expect(sendPortalInviteMail({ to: "pat@example.com", inviteUrl: "https://digeratiexperts.com/portal/reset-password?token=abc" }, deps)).resolves.toMatchObject({ ok: true });
    await expect(sendTicketUpdateMail({ to: "pat@example.com", ticketNumber: "TCK-1042", subject: "Printer offline", status: "resolved" }, deps)).resolves.toMatchObject({ ok: true });
    await expect(sendLeadAcknowledgementMail({ to: "pat@example.com", topic: "general", reference: "SR-1001" }, deps)).resolves.toMatchObject({ ok: true });
    await expect(sendNewsletterMail({
      to: "pat@example.com",
      subject: "April notes",
      headline: "What changed this month",
      paragraphs: ["A short update for clients."],
    }, deps)).resolves.toMatchObject({ ok: true });
    expect(seen).toEqual(["portal-invite", "ticket-update", "lead-acknowledgement", "newsletter"]);
  });
});
