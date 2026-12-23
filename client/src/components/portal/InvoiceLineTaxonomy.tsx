import { describeInvoiceLine, type LooseInvoiceLine } from "@shared/billingTaxonomy";

/** Invoice record that may carry canonical line items (newer Hub/Portal records) or none (older records). */
export interface InvoiceWithLines {
  lineItems?: LooseInvoiceLine[] | null;
  lines?: LooseInvoiceLine[] | null;
}

export function invoiceLines(invoice: InvoiceWithLines | null | undefined): LooseInvoiceLine[] {
  const lines = invoice?.lineItems ?? invoice?.lines;
  return Array.isArray(lines) ? lines.filter((l) => l && typeof l === "object") : [];
}

function lineText(line: LooseInvoiceLine): string {
  const text = line.description ?? line.name;
  return typeof text === "string" ? text : "";
}

function lineAmount(line: LooseInvoiceLine): string | null {
  const qty = Number(line.quantity ?? 1);
  if (typeof line.unitRateCents === "number" && Number.isFinite(line.unitRateCents) && Number.isFinite(qty)) {
    return `$${((line.unitRateCents * qty) / 100).toFixed(2)}`;
  }
  return null;
}

/**
 * Shows each invoice line's canonical billing-unit badge, plain-English reason
 * and source reference (Agreement/SOW/Order/Ticket/Telemetry/Credit #) when
 * present. Older invoices without line taxonomy render nothing.
 */
export function InvoiceLineTaxonomy({ invoice, idPrefix }: { invoice: InvoiceWithLines; idPrefix: string }) {
  const lines = invoiceLines(invoice)
    .map((line, index) => ({ line, index, display: describeInvoiceLine(line) }))
    .filter((entry) => entry.display.hasTaxonomy);
  if (lines.length === 0) return null;
  return (
    <ul className="mt-2 space-y-1.5" data-testid={`invoice-lines-${idPrefix}`}>
      {lines.map(({ line, index, display }) => {
        const amount = lineAmount(line);
        const text = lineText(line);
        return (
          <li key={index} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground" data-testid={`invoice-line-${idPrefix}-${index}`}>
            {display.billingUnitLabel && (
              <span
                className="inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 font-medium text-foreground"
                data-billing-unit={display.billingUnit}
              >
                {display.billingUnitLabel}
              </span>
            )}
            {text && <span className="text-foreground">{text}</span>}
            {display.invoiceReasonLabel && <span>{display.invoiceReasonLabel}</span>}
            {display.sourceRef && <span className="pt-num">{display.sourceRef}</span>}
            {amount && <span className="pt-num ml-auto">{amount}</span>}
          </li>
        );
      })}
    </ul>
  );
}
