import * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Vitest compiles .tsx with the classic JSX runtime, which needs React in scope.
(globalThis as { React?: typeof React }).React = React;

describe("PhoneLink when no public number is set", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.doMock("@shared/companyContact", () => ({
      hasPublicPhone: () => false,
      PRIMARY_PHONE: {
        role: "primary",
        display: "[DE_PUBLIC_PHONE]",
        telHref: "",
        e164: "",
        label: "Sales & Business",
      },
    }));
  });

  it("renders nothing by default, never a tel: link or the placeholder", async () => {
    const { PhoneLink } = await import("./PhoneLink");
    const html = renderToStaticMarkup(
      createElement(PhoneLink, { className: "x", "data-testid": "p" }, "[DE_PUBLIC_PHONE]"),
    );
    expect(html).toBe("");
    expect(html).not.toContain("[DE_PUBLIC_PHONE]");
    expect(html).not.toMatch(/<a\b|href=|tel:|data-phone-pending/);
  });

  it("renders the explicit fallback instead when one is passed", async () => {
    const { PhoneLink } = await import("./PhoneLink");
    expect(renderToStaticMarkup(createElement(PhoneLink, { fallback: null }, "Call"))).toBe("");
    expect(
      renderToStaticMarkup(createElement(PhoneLink, { fallback: "Email us instead" }, "Call")),
    ).toBe("Email us instead");
  });
});

describe("PhoneLink once a real number is configured", () => {
  it("is a tel: link with the published display number", async () => {
    vi.resetModules();
    vi.doUnmock("@shared/companyContact");
    const { PhoneLink } = await import("./PhoneLink");
    const { PRIMARY_PHONE, hasPublicPhone } = await import("@shared/companyContact");
    expect(hasPublicPhone()).toBe(true);
    const html = renderToStaticMarkup(createElement(PhoneLink, null, PRIMARY_PHONE.display));
    expect(html).toContain(`href="${PRIMARY_PHONE.telHref}"`);
    expect(html).toContain("(480) 896-0033");
    expect(html).toContain("tel:+14808960033");
    expect(html).not.toContain("[DE_PUBLIC_PHONE]");
  });
});
