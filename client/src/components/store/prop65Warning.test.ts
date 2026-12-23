import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Prop65Warning, { prop65WarningsEnabled } from "./Prop65Warning";

const makerText = "This product can expose you to chemicals known to the State of California to cause cancer.";
const render = (props: { prop65Warning?: string | null; enabled?: boolean }) =>
  renderToStaticMarkup(createElement(Prop65Warning, props));

describe("Prop 65 warning slot", () => {
  it("is off unless VITE_ENABLE_PROP65_WARNINGS is true", () => {
    expect(prop65WarningsEnabled({})).toBe(false);
    expect(prop65WarningsEnabled({ VITE_ENABLE_PROP65_WARNINGS: "false" })).toBe(false);
    expect(prop65WarningsEnabled({ VITE_ENABLE_PROP65_WARNINGS: "true" })).toBe(true);
  });

  it("renders nothing when disabled", () => {
    expect(render({ prop65Warning: makerText, enabled: false })).toBe("");
    expect(render({ prop65Warning: makerText })).toBe("");
  });

  it("passes through the manufacturer warning when enabled", () => {
    const html = render({ prop65Warning: makerText, enabled: true });
    expect(html).toContain(makerText);
    expect(html).toContain('data-testid="prop65-warning"');
  });

  it("renders nothing when enabled but the manufacturer supplied no warning", () => {
    expect(render({ prop65Warning: null, enabled: true })).toBe("");
    expect(render({ prop65Warning: "   ", enabled: true })).toBe("");
  });
});
