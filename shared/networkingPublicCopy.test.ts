import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "..");

const roots = [
  "client/src/pages",
  "client/src/components",
  "client/src/data",
  "client/src/lib",
  "shared",
];

const serverCopyFiles = [
  "server/aiService.ts",
  "server/portalLearningCatalog.ts",
  "server/portalSurveyStore.ts",
  "server/storage.ts",
  "server/marketingRedirects.ts",
  "server/services/msp-advisor/fallback.ts",
];

const skipDirNames = new Set(["node_modules"]);
const skipFileSuffixes = [".test.ts", ".test.tsx", ".spec.ts", ".d.ts"];
const skipFileNames = new Set([
  "vendorLogos.ts",
  "vendorOfferings.ts",
]);
const skipPathParts = [
  `${path.sep}store${path.sep}WarehouseVendors.tsx`,
  `${path.sep}pages${path.sep}portal${path.sep}PortalCytracom.tsx`,
];

const FORBIDDEN: Array<{ name: string; re: RegExp }> = [
  { name: "VPN", re: /\bVPN\b/i },
  { name: "Cytracom", re: /cytracom/i },
  { name: "ControlOne", re: /control\s*one/i },
  { name: "Uplevel", re: /\buplevel\b/i },
  { name: "CloudShield", re: /cloudshield/i },
];

/** Technical tokens that are not visitor-facing copy. */
const TECHNICAL_VPN_STRINGS = new Set([
  "vpn",
  "vpn_device",
  "vpn protocol",
  "/portal/vpn",
  "/api/portal/vpn",
  "transit-vpn",
]);

function quotedSegments(line: string): string[] {
  const segs: string[] = [];
  const quotes = "'`\"";
  for (let i = 0; i < line.length; i += 1) {
    const quote = line[i];
    if (!quotes.includes(quote)) continue;
    let value = "";
    let closed = false;
    i += 1;
    while (i < line.length) {
      const ch = line[i];
      if (ch === "\\" && i + 1 < line.length) {
        value += ch + line[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) {
        closed = true;
        break;
      }
      value += ch;
      i += 1;
    }
    if (closed) segs.push(value);
  }
  const jsx = />([^<>{}]{1,200})</g;
  let m: RegExpExecArray | null;
  while ((m = jsx.exec(line))) segs.push(m[1]);
  return segs;
}

function isAllowed(relative: string, segment: string, name: string): boolean {
  const rel = relative.replace(/\\/g, "/");
  const trimmed = segment.trim();

  // Hook / test-id values are not visitor-facing copy.
  if (/^(toggle|callout|link|button|input|select|text)-/i.test(trimmed)) return true;

  // Identifiers inside template expressions (e.g. ) are not copy.
  const withoutExpr = segment.replace(/\$\{[^}]*\}/g, "");
  if (name === "CloudShield" && !/cloudshield/i.test(withoutExpr)) return true;

  if (name === "VPN") {
    if (/VPN\s*&\s*Device Management/i.test(segment)) return true;
    if (TECHNICAL_VPN_STRINGS.has(trimmed.toLowerCase())) return true;
    if (/\/portal\/vpn|\/api\/portal\/vpn/.test(segment)) return true;
    if (/^vpn[-_./]/.test(trimmed.toLowerCase())) return true;
    if (trimmed.toLowerCase() === "openvpn" && /PortalVPN/.test(rel)) {
      // leftover protocol value; labels were rewritten. Allow the value token only.
      return trimmed === "openvpn" || trimmed === "ovpn";
    }
  }

  // Internal provider identifiers and routes may still mention Cytracom.
  // Public, store, and portal labels use DE CoreStack Voice.
  if (name === "Cytracom") {
    if (
      rel.endsWith("client/src/components/portal/shell/portalNav.ts") ||
      rel.endsWith("client/src/App.tsx") ||
      rel.endsWith("shared/licenseShelf.ts") ||
      /\/portal\/cytracom/.test(segment) ||
      /PORTAL_PHONE_CYTRACOM/.test(segment) ||
      /starter:cytracom-seat/.test(segment)
    ) {
      return true;
    }
  }

  return false;
}

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (skipDirNames.has(name)) continue;
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      walk(full, out);
      continue;
    }
    if (!/\.(ts|tsx|json)$/.test(name)) continue;
    if (skipFileSuffixes.some((s) => name.endsWith(s))) continue;
    if (skipFileNames.has(name)) continue;
    out.push(full);
  }
  return out;
}

describe("served public copy has no VPN word or networking vendor names", () => {
  it("flags leftover VPN, Cytracom, ControlOne, Uplevel, or CloudShield in served strings", () => {
    const hits: string[] = [];
    const files = [
      ...roots.flatMap((relRoot) => walk(path.join(root, relRoot))),
      ...serverCopyFiles.map((rel) => path.join(root, rel)),
    ];
    for (const file of files) {
      const relative = path.relative(root, file);
      if (skipPathParts.some((part) => file.endsWith(part) || file.includes(part))) continue;
      const lines = readFileSync(file, "utf8").split(/\r?\n/);
      lines.forEach((line, i) => {
        for (const segment of quotedSegments(line)) {
          for (const { name, re } of FORBIDDEN) {
            if (!re.test(segment)) continue;
            if (isAllowed(relative, segment, name)) continue;
            hits.push(`${relative.replace(/\\/g, "/")}:${i + 1} [${name}] ${segment.trim()}`);
          }
        }
      });
    }
    expect(hits, hits.join("\n")).toEqual([]);
  });
});
