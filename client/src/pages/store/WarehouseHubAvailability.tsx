import { useEffect, useState } from "react";
import { isViteStoreHubAvailabilityEnabled } from "@/lib/storeHubAvailability";

type StaffRow = {
  code: string;
  siteSkus: string[];
  payableOnline: boolean;
  buyerLabel: string | null;
  unitCostCents: number | null;
  quantityOnHand: number | null;
};

type FulfillmentView = {
  source: string;
  fulfillment: {
    orderId: string;
    state: string;
    label: string;
    buyerMessage: string | null;
    shipments: Array<{ carrier: string; trackingNumber: string }>;
    estimatedDeliveryDate: string | null;
  } | null;
};

function formatCents(value: number | null): string {
  if (value === null) return "—";
  return `$${(value / 100).toFixed(2)}`;
}

/**
 * Staff-only Hub availability and fulfillment lookup. Hidden while the flag is
 * off. Cost is the Hub unit cost; it is not shown on the public store.
 */
export function WarehouseHubAvailability() {
  if (!isViteStoreHubAvailabilityEnabled()) return null;
  return <WarehouseHubAvailabilityLive />;
}

function WarehouseHubAvailabilityLive() {
  const [rows, setRows] = useState<StaffRow[]>([]);
  const [source, setSource] = useState<"hub" | "none" | "loading">("loading");
  const [message, setMessage] = useState("");
  const [orderId, setOrderId] = useState("");
  const [fulfillment, setFulfillment] = useState<FulfillmentView | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await fetch("/api/internal/warehouse/availability", { credentials: "include" });
      if (!res.ok) {
        if (!cancelled) {
          setSource("none");
          setMessage("The Hub availability feed is not available.");
        }
        return;
      }
      const body = (await res.json()) as { source?: string; items?: StaffRow[] };
      if (cancelled) return;
      setSource(body.source === "hub" ? "hub" : "none");
      setRows(Array.isArray(body.items) ? body.items : []);
      setMessage(body.source === "hub" ? "" : "The Hub did not return an availability feed.");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function lookupFulfillment() {
    setFulfillment(null);
    const id = orderId.trim();
    if (!id) return;
    const res = await fetch(`/api/internal/warehouse/orders/${encodeURIComponent(id)}/fulfillment`, {
      credentials: "include",
    });
    if (!res.ok) {
      setMessage("That order could not be loaded.");
      return;
    }
    setMessage("");
    setFulfillment((await res.json()) as FulfillmentView);
  }

  return (
    <section
      className="mb-10 rounded-2xl border border-de-hairline bg-de-raised px-4 py-5 text-white"
      aria-label="Hub availability and fulfillment"
    >
      <h3 className="font-semibold">Hub availability</h3>
      <p className="mt-1 text-sm text-white/70">
        Stock, lead time, payable status and unit cost from the Hub. The public store never names a
        supplier. Nothing is shown here from a local guess.
      </p>
      {source === "loading" ? <p className="mt-4 text-sm text-white/60">Loading the Hub feed…</p> : null}
      {message ? <p className="mt-4 text-sm">{message}</p> : null}
      {source === "hub" && rows.length === 0 ? (
        <p className="mt-4 text-sm text-white/60">The Hub feed is connected, but it has no items yet.</p>
      ) : null}
      {rows.length > 0 ? (
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-white/60">
              <tr>
                <th className="py-2 pr-4 font-medium">Hub code</th>
                <th className="py-2 pr-4 font-medium">Site SKUs</th>
                <th className="py-2 pr-4 font-medium">Availability</th>
                <th className="py-2 pr-4 font-medium">Payable online</th>
                <th className="py-2 pr-4 font-medium">Hub cost</th>
                <th className="py-2 font-medium">On hand</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.code} className="border-t border-white/10">
                  <td className="py-2 pr-4 font-mono">{row.code}</td>
                  <td className="py-2 pr-4 font-mono">{row.siteSkus.join(", ") || "—"}</td>
                  <td className="py-2 pr-4">{row.buyerLabel || "—"}</td>
                  <td className="py-2 pr-4">{row.payableOnline ? "Yes" : "No"}</td>
                  <td className="py-2 pr-4">{formatCents(row.unitCostCents)}</td>
                  <td className="py-2">{row.quantityOnHand ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <h3 className="mt-8 font-semibold">Hub fulfillment</h3>
      <p className="mt-1 text-sm text-white/70">Look up an order by its store order id. Status comes from the Hub only.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          className="rounded border border-white/20 bg-black px-3 py-2"
          value={orderId}
          onChange={(event) => setOrderId(event.target.value)}
          placeholder="Order id"
          aria-label="Order id"
        />
        <button type="button" className="rounded bg-[#D3126A] px-3 py-2" onClick={() => void lookupFulfillment()}>
          Look up
        </button>
      </div>
      {fulfillment?.source === "none" ? (
        <p className="mt-3 text-sm text-white/60">The Hub has no fulfillment record for that order yet.</p>
      ) : null}
      {fulfillment?.fulfillment ? (
        <div className="mt-3 text-sm" data-testid="warehouse-hub-fulfillment">
          <p>
            <span className="text-white/60">Status: </span>
            {fulfillment.fulfillment.label}
          </p>
          {fulfillment.fulfillment.buyerMessage ? <p className="mt-1">{fulfillment.fulfillment.buyerMessage}</p> : null}
          {fulfillment.fulfillment.estimatedDeliveryDate ? (
            <p className="mt-1">Estimated delivery: {fulfillment.fulfillment.estimatedDeliveryDate}</p>
          ) : null}
          {fulfillment.fulfillment.shipments.map((shipment) => (
            <p key={shipment.trackingNumber} className="mt-1">
              {shipment.carrier}: {shipment.trackingNumber}
            </p>
          ))}
        </div>
      ) : null}
    </section>
  );
}
