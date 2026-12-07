import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { REMOTE_SUPPORT_HREF } from "./portalUrls";

const files = [
  "lib/portalUrls.ts",
  "components/MegaMenu.tsx",
  "pages/sections/DigeratiEnhancedFooterSection.tsx",
  "pages/support/RemoteSupport.tsx",
  "pages/support/KnowledgeBase.tsx",
];

describe("public remote support links", () => {
  it("points at the DE remote support page, not Zoho Assist", () => {
    expect(REMOTE_SUPPORT_HREF).toBe("/support/remote-support");
    expect(REMOTE_SUPPORT_HREF).not.toContain("assist.zoho.com");
  });

  it("does not send visitors to assist.zoho.com from live public pages", () => {
    const root = path.resolve(__dirname, "..");
    for (const relative of files) {
      const source = readFileSync(path.join(root, relative), "utf8");
      expect(source, relative).not.toContain("assist.zoho.com");
      expect(source, relative).not.toContain("Open Zoho Assist");
    }
  });
});
