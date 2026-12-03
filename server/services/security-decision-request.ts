// Applied at the existing authorized SDK boundary. No provider calls or logging occur in this module.
import { CISSP_DECISION_GUIDANCE } from "../../shared/cisspSecurityPolicy";

const stop = () => new Response(JSON.stringify({ error: { code: "security_policy_request_invalid", message: "The text request could not be prepared." } }),
  { status: 400, headers: { "content-type": "application/json", "x-should-retry": "false" } });
const trusted = (role: unknown) => role === "developer" || role === "system";

export async function dispatchWithDecisionPolicy(input: RequestInfo | URL, init?: RequestInit, enabled: () => boolean = () => true): Promise<Response> {
  const req = typeof Request !== "undefined" && input instanceof Request ? input : null;
  const url = req?.url ?? String(input);
  let path: string;
  try { path = new URL(url).pathname; } catch { return fetch(input, init); }
  const chat = /\/chat\/completions\/?$/.test(path), responses = /\/responses\/?$/.test(path);
  if ((!chat && !responses) || (init?.method ?? req?.method ?? "GET").toUpperCase() !== "POST") return fetch(input, init);
  let body: Record<string, unknown>;
  try {
    const raw = typeof init?.body === "string" ? init.body : req && init?.body == null ? await req.clone().text() : "";
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) return stop();
    if (chat) {
      if (!Array.isArray(body.messages)) return stop();
      const turns = body.messages.slice();
      const idx = turns.findIndex(m => m && trusted(m.role) && typeof m.content === "string");
      if (idx < 0) turns.unshift({ role: "system", content: CISSP_DECISION_GUIDANCE });
      else if (!turns[idx].content.includes(CISSP_DECISION_GUIDANCE)) {
        turns[idx] = { ...turns[idx], content: CISSP_DECISION_GUIDANCE + "\n\n" + turns[idx].content };
      }
      body.messages = turns;
    } else {
      if (body.instructions != null && typeof body.instructions !== "string") return stop();
      const existing = String(body.instructions ?? "");
      if (!existing.includes(CISSP_DECISION_GUIDANCE)) body.instructions = CISSP_DECISION_GUIDANCE + (existing ? "\n\n" + existing : "");
    }
  } catch { return stop(); }
  if (!enabled()) return new Response(null, {status:503,headers:{"x-should-retry":"false"}});
  // Fetch computes the length of the revised JSON. Do not pass an obsolete fixed length.
  const headers = new Headers(init?.headers ?? req?.headers);
  headers.delete("content-length");
  headers.set("content-type", "application/json");
  return fetch(input, {...init, headers, body: JSON.stringify(body)});
}
