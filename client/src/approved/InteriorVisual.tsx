import { useLocation } from "wouter";
import { studioFor } from "./studioFor";

function artwork(path: string) {
  if (/locations|about\/(mission|team|press)/.test(path)) return "valley";
  if (/incident|disaster|continuity|co-managed/.test(path)) return "continuity";
  if (/identity|access|unified|onboard/.test(path)) return "identity";
  if (/backup|recover|cloud/.test(path)) return "backup";
  if (/compliance|reports|assessment|risk|insurance|guarantee|checklist|rights|questions/.test(path)) return "compliance";
  if (/network|monitor|detect|infrastructure|vcio|strategy|ai-|proactive/.test(path)) return "network";
  if (/security|encryption|protection|threat/.test(path)) return "security";
  if (/workplace|ucaas|phone|business-needs/.test(path)) return "workplace";
  if (/switching|project|standalone|support$/.test(path) && !path.includes("managed-it")) return "engineer";
  return "managed";
}

export function InteriorVisual() {
  const [path] = useLocation();
  const mode = studioFor(path);
  if (!mode || !["services", "local", "industry", "public"].includes(mode)) return null;
  const image = artwork(path);
  return (
    <figure className="studio-illustration" aria-hidden="true">
      <img src={"/de-studio/" + image + ".webp"} alt="" width="764" height="508" />
    </figure>
  );
}
