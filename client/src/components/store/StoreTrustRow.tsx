import { BadgeCheck, MapPin, ReceiptText } from "lucide-react";
import { storeTrustItems, type StoreTrustItem } from "@/lib/storeTrustRow";
import type { StorePlanOption } from "@/lib/storeAppModel";

const ICONS: Record<StoreTrustItem["id"], typeof BadgeCheck> = {
  billing: ReceiptText,
  "first-month": BadgeCheck,
  local: MapPin,
};

/** Three short, true promises shown under the Store's main button. */
export default function StoreTrustRow({ plan }: { plan: Pick<StorePlanOption, "baseTier" | "isGcch"> }) {
  return (
    <ul className="de-trust-row" data-testid="store-trust-row" aria-label="What to expect">
      {storeTrustItems(plan).map((item) => {
        const Icon = ICONS[item.id];
        const body = (
          <>
            <Icon className="de-trust-icon" aria-hidden="true" />
            <span className="de-trust-title">{item.title}</span>
            <span className="de-trust-detail">{item.detail}</span>
          </>
        );
        return (
          <li key={item.id}>
            {item.href ? (
              <a href={item.href} className="de-trust-item" target="_blank" rel="noopener">
                {body}
              </a>
            ) : (
              <span className="de-trust-item">{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
