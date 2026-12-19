import { lazy } from "react";
import { useLocation } from "wouter";

const AboutExperience = lazy(() => import("./AboutExperience").then(module => ({ default: module.AboutExperience })));

// An illustration belongs to one specific service. Other pages use their own
// content or the single-column intro, including future routes.
const art = new Map([
  ["/solutions/managed-it-support", "managed"],
  ["/solutions/cloud-backup", "backup"],
  ["/solutions/security-operations", "security"],
  ["/solutions/compliance-reports", "compliance"],
  ["/solutions/switching-it-providers", "engineer"],
]);

export function InteriorVisual() {
  const [path] = useLocation();
  const route = path.split(/[?#]/)[0].replace(/\/+$/, "");
  if (/^\/(about|legal|trust|resources\/case-studies)(?:\/|$)/.test(route)) return <AboutExperience path={route} />;
  const image = art.get(route);
  if (!image) return null;
  return (
    <figure className="studio-illustration" aria-hidden="true">
      <img src={"/de-studio/" + image + ".webp"} alt="" width="764" height="508" />
    </figure>
  );
}
