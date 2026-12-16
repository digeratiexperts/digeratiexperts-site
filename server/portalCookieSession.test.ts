import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "..");

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...sourceFiles(full));
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(full);
  }
  return out;
}

describe("browser session is the HttpOnly cookie only", () => {
  const client = sourceFiles(path.join(root, "client", "src")).map((file) => ({
    file: path.relative(root, file),
    text: readFileSync(file, "utf8"),
  }));

  it("never writes or reads a bearer token in browser storage", () => {
    const offenders = client
      .filter(({ text }) => /(local|session)Storage\.(setItem|getItem)\(\s*["']portalToken["']/.test(text))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  it("never sends a portal Bearer header from the browser", () => {
    const offenders = client.filter(({ text }) => /Authorization:\s*`Bearer \$\{/.test(text)).map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  it("keeps session tokens out of JSON bodies and redirect URLs", () => {
    const routes = readFileSync(path.join(root, "server", "routes.ts"), "utf8");
    expect(routes).not.toMatch(/zoho_sso: "1",\s*token/);
    expect(routes).not.toMatch(/token: impersonationToken/);
    expect(routes).not.toMatch(/token: adminToken/);
    expect(routes).not.toMatch(/success: true,\s*token,\s*sessionId/);
  });

  it("mounts the CSRF guard after the cookie parser", () => {
    const index = readFileSync(path.join(root, "server", "index.ts"), "utf8");
    expect(index).toMatch(/app\.use\(cookieParser\(\)\);[\s\S]{0,120}app\.use\(function csrfProtection\(req, res, next\) \{\s*return portalCsrfGuard\(req, res, next\);/);
  });
});
