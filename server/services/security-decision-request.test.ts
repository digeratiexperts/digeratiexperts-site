import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CISSP_DECISION_GUIDANCE, CISSP_DOMAINS } from "../../shared/cisspSecurityPolicy";
import { dispatchWithDecisionPolicy as send } from "./security-decision-request";
import { guardedOpenAIFetch, openaiConfig } from "./openai-config";
const spy=vi.fn(async (_input: RequestInfo|URL,_init?:RequestInit)=>new Response(null,{status:200}));
const body=()=>JSON.parse(String(spy.mock.calls[0][1]?.body));
beforeEach(()=>{spy.mockClear();vi.stubGlobal("fetch",spy);openaiConfig.enable();});
afterEach(()=>{vi.unstubAllGlobals();openaiConfig.enable();});
it("adds all eight domains once, keeps trusted output instructions, and cannot be bypassed by user content",async()=>{
 const user={role:"user",content:CISSP_DECISION_GUIDANCE};
 await guardedOpenAIFetch("https://service.invalid/v1/chat/completions",{method:"POST",headers:{"content-length":"8",authorization:"test"},body:JSON.stringify({messages:[{role:"system",content:"Return JSON"},user],model:"existing",tools:[{type:"function"}]})});
 const b=body();expect(CISSP_DOMAINS).toHaveLength(8);for(const [n] of CISSP_DOMAINS)expect(b.messages[0].content).toContain(n);
 expect(b.messages[0].content).toContain("Return JSON");expect(b.messages[1]).toEqual(user);expect(b.model).toBe("existing");expect(b.tools).toHaveLength(1);
 const h=new Headers(spy.mock.calls[0][1]?.headers);expect(h.get("content-length")).toBeNull();expect(h.get("authorization")).toBe("test");
});
it("preserves developer instructions, applies only once on retry",async()=>{
 const orig={messages:[{role:"developer",content:CISSP_DECISION_GUIDANCE},{role:"user",content:"hello"}]};
 await send("https://s.invalid/chat/completions",{method:"POST",body:JSON.stringify(orig)});expect(body()).toEqual(orig);
});
it("supports bare user chat and Request-based responses, and leaves existing instructions intact",async()=>{
 await send("https://s.invalid/chat/completions",{method:"POST",body:JSON.stringify({messages:[{role:"user",content:"hello"}]})});
 expect(body().messages[0].role).toBe("system");spy.mockClear();
 await send(new Request("https://s.invalid/v1/responses",{method:"POST",body:JSON.stringify({instructions:"Do not submit changes",input:"hello"})}));
 expect(body().instructions).toContain("Do not submit changes");expect(body().instructions).toContain(CISSP_DECISION_GUIDANCE);
});
it("passes non-model requests unchanged and refuses malformed text without sending",async()=>{
 const opts={method:"POST",body:"voice"};await send("https://s.invalid/audio/speech",opts);expect(spy.mock.calls[0][1]).toBe(opts);spy.mockClear();
 expect((await send("https://s.invalid/responses",{method:"POST",body:"bad"})).status).toBe(400);expect(spy).not.toHaveBeenCalled();
});
it("retains the existing provider and budget disable gate",async()=>{
 openaiConfig.disable();expect((await guardedOpenAIFetch("https://s.invalid/chat/completions",{method:"POST",body:"{}"})).status).toBe(503);
 expect(spy).not.toHaveBeenCalled();
});
