import { FileText } from "lucide-react";
import { DataTable, EmptyState, GenericStatus, Panel, type DataColumn } from "@/components/portal/ui";

export interface HubInvoice {
  invoiceNumber: string;
  status: string;
  invoiceDate: string | null;
  dueDate: string | null;
  currencyCode: string | null;
  total: number | string | null;
  balance: number | string | null;
}

export interface HubInvoicesResponse {
  accountId: string | number | null;
  readOnly: true;
  invoices: HubInvoice[];
}

function money(value: number | string | null, currency: string | null): string {
  const n = typeof value === "number" ? value : Number(value);
  if (value === null || value === "" || !Number.isFinite(n)) return "—";
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "USD" }).format(n);
  } catch {
    return n.toFixed(2);
  }
}

function day(value: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

const columns: DataColumn<HubInvoice>[] = [
  { key: "number", header: "Invoice #", primary: true, cell: (inv) => <span className="font-medium">{inv.invoiceNumber || "—"}</span> },
  { key: "status", header: "Status", cell: (inv) => <GenericStatus status={inv.status} /> },
  { key: "date", header: "Issued", cell: (inv) => day(inv.invoiceDate) },
  { key: "due", header: "Due", cell: (inv) => day(inv.dueDate) },
  { key: "total", header: "Total", align: "right", className: "w-32 whitespace-nowrap", cell: (inv) => money(inv.total, inv.currencyCode) },
  { key: "balance", header: "Balance", align: "right", className: "w-32 whitespace-nowrap", cell: (inv) => money(inv.balance, inv.currencyCode) },
];

/** Read-only invoice list served by the Hub's synced copy (Hub sign-in only). */
export function HubInvoicesPanel({ data }: { data: HubInvoicesResponse }) {
  return (
    <Panel
      id="hub-invoice-list"
      title="Invoices"
      description={`${data.invoices.length} invoice${data.invoices.length !== 1 ? "s" : ""} · read-only`}
      flush
    >
      <DataTable<HubInvoice>
        columns={columns}
        rows={data.invoices}
        rowKey={(inv) => inv.invoiceNumber}
        rowTestId={(inv) => `hub-invoice-row-${inv.invoiceNumber}`}
        caption="Invoices"
        empty={<EmptyState icon={FileText} title="No invoices found" description="Invoices appear here as they are issued." />}
      />
    </Panel>
  );
}
