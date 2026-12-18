import { useLocation } from "wouter";
import { studioFor } from "./studioFor";
import account from "@/assets/flagship/accounting-ledger-grid.jpg?w=800&format=webp";
import layers from "@/assets/flagship/backup-layered-glass.jpg?w=800&format=webp";
import recovery from "@/assets/flagship/cloud-backup-mirrored-stack.jpg?w=800&format=webp";
import encryption from "@/assets/flagship/encryption-sealed-layers.jpg?w=800&format=webp";
import identity from "@/assets/flagship/identity-gated-path.jpg?w=800&format=webp";
import monitor from "@/assets/flagship/monitoring-quiet-field.jpg?w=800&format=webp";
import security from "@/assets/flagship/secops-watch-ring.jpg?w=800&format=webp";
import shared from "@/assets/flagship/solutions-co-managed.jpg?w=800&format=webp";
import library from "@/assets/flagship/resources-library-fan.jpg?w=800&format=webp";
import advice from "@/assets/flagship/vcio-rising-path.jpg?w=800&format=webp";
import office from "@/assets/flagship/about-aligned-stack.jpg?w=800&format=webp";
import local from "@/assets/flagship/locations-arizona-stone.jpg?w=800&format=webp";
import assessment from "@/assets/flagship/assessment-lattice-scan.jpg?w=800&format=webp";

function artwork(path: string) {
  if (path.includes("locations/")) return local;
  if (path.includes("about/")) return office;
  if (/assess|audit|test/.test(path)) return assessment;
  if (/accounting|pricing/.test(path)) return account;
  if (/identity|access/.test(path)) return identity;
  if (/backup|recover/.test(path)) return recovery;
  if (/encryption|compliance|privacy/.test(path)) return encryption;
  if (/monitor|detect|network/.test(path)) return monitor;
  if (/co-managed|workplace|ucaas/.test(path)) return shared;
  if (/security|incident|protection/.test(path)) return security;
  if (/vcio|strategy|advisory/.test(path)) return advice;
  if (/resources|blog/.test(path)) return library;
  return layers;
}

/** Only add an illustration where it aids orientation. Forms and readers start immediately. */
export function InteriorVisual() {
  const [path] = useLocation();
  const mode = studioFor(path);
  if (!mode || !["services", "local", "industry", "public"].includes(mode)) return null;
  const image = artwork(path);
  return (
    <div className="studio-illustration" aria-hidden="true">
      <img src={image} alt="" width="800" height="460" data-natural={image === local || undefined} />
    </div>
  );
}
