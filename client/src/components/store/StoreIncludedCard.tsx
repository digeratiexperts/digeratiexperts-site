import { planIncludes } from "@/lib/storePlanIncludes";
import type { StorePlanId } from "@/lib/storeAppModel";

/**
 * Rail card: what the selected ProActive plan includes, with an "N of M" bar
 * and the items higher plans add. Built only from the plan highlights.
 */
export default function StoreIncludedCard({
  planId,
  planLabel,
  onComparePlans,
}: {
  planId: StorePlanId;
  planLabel: string;
  onComparePlans?: () => void;
}) {
  const { included, higher, total } = planIncludes(planId);
  const share = total > 0 ? Math.round((included.length / total) * 100) : 0;

  return (
    <div className="de-ivory-card de-included-card" data-testid="rail-included">
      <div className="de-included-head">
        <span className="de-included-title">What&rsquo;s included</span>
        <span className="de-included-count">
          {included.length} of {total} DE protections
        </span>
      </div>
      <div
        className="de-included-bar"
        role="progressbar"
        aria-label={planLabel + " includes " + included.length + " of " + total + " DE protections"}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={included.length}
      >
        <span style={{ width: share + "%" }} />
      </div>
      <ul className="de-included-list">
        {included.map((item) => (
          <li key={item.label}>
            <span className="de-included-check" aria-hidden="true">✓</span>
            <span className="de-included-label">{item.label}</span>
            <span className="de-included-tag">Included</span>
          </li>
        ))}
        {higher.map((item) => (
          <li key={item.label} className="is-higher">
            <span className="de-included-check" aria-hidden="true" />
            <span className="de-included-label">{item.label}</span>
            <span className="de-included-tier">{item.fromPlan.replace(/^ProActive /, "")}</span>
          </li>
        ))}
      </ul>
      {higher.length > 0 && onComparePlans && (
        <button type="button" className="de-store-inline-link de-included-compare" onClick={onComparePlans}>
          Compare plans
        </button>
      )}
    </div>
  );
}
