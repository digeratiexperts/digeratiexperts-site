import { useState } from "react";
import { Loader2, Calendar, ExternalLink, Phone } from "lucide-react";
import { PRIMARY_PHONE } from "@/data/companyContact";
import { PhoneLink } from "@/components/PhoneLink";
import { hubBookingUrl, publicZohoWidgetsRetired } from "@/lib/publicZohoWidgets";

const BOOKING_URL = "https://meet.digerati-experts.com/portal-embed#/digeratexperts";
const FALLBACK_URL = "https://meet.digerati-experts.com/";

interface ZohoBookingWidgetProps {
  instanceId?: string;
  className?: string;
  height?: string;
}

/**
 * Direct iframe to the already-allowed meet.digerati-experts.com embed, until
 * VITE_RETIRE_ZOHO_PUBLIC_WIDGETS=1. Then the Hub booking URL is used, or
 * /contact when that is unset. Do not inject bookings.nimbuspop.com — that
 * host is not on script-src.
 */
export function ZohoBookingWidget({
  instanceId = "default",
  className = "",
  height = "600px",
}: ZohoBookingWidgetProps) {
  const retired = publicZohoWidgetsRetired();
  const bookingUrl = retired ? hubBookingUrl() : BOOKING_URL;
  const openUrl = retired ? hubBookingUrl() : FALLBACK_URL;
  const embedInPage = !openUrl.startsWith("/");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const title = "Schedule a Cyber Risk Assessment";
  const frameId = `zoho-booking-widget-${instanceId}`;

  if (!embedInPage || status === "error") {
    return <BookingFallback className={className} href={openUrl} />;
  }

  return (
    <div className={`relative flex h-full min-h-[22rem] flex-col ${className}`}>
      {status === "loading" && (
        <div className="absolute inset-x-0 top-0 bottom-16 z-10 flex flex-col items-center justify-center gap-3 bg-[#050312]">
          <Loader2 className="h-7 w-7 animate-spin text-[#D3126A]" />
          <p className="text-sm font-medium text-white/70">Loading the calendar…</p>
        </div>
      )}
      <iframe
        id={frameId}
        title={title}
        src={bookingUrl}
        className="w-full min-h-0 flex-1 rounded-lg border-0 bg-[#050312]"
        style={{ minHeight: height, height }}
        loading="eager"
        referrerPolicy="strict-origin-when-cross-origin"
        data-testid={retired ? "hub-booking-widget" : "zoho-booking-widget"}
        onLoad={() => setStatus("ready")}
        onError={() => setStatus("error")}
      />
      <BookingOpenLink href={openUrl} className="sticky bottom-0 z-20 mt-3 shadow-[0_-12px_24px_rgba(5,3,18,0.9)] focus-visible:ring-offset-[#050312]" />
    </div>
  );
}

function BookingOpenLink({ href, className = "" }: { href: string; className?: string }) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#D3126A] px-5 text-base font-semibold text-white transition-colors hover:bg-[#f0187a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2 ${className}`}
      data-testid="link-open-booking"
    >
      <Calendar className="h-4 w-4" aria-hidden="true" />
      {href === "/contact" ? "Request a conversation" : "Open scheduling calendar"}
      {external ? <ExternalLink className="h-4 w-4 opacity-80" aria-hidden="true" /> : null}
    </a>
  );
}

function BookingFallback({ className = "", href }: { className?: string; href: string }) {
  return (
    <div
      className={`flex h-full min-h-[22rem] flex-col justify-center rounded-xl border border-de-hairline bg-de-raised p-6 md:p-8 ${className}`}
      data-testid="booking-fallback"
    >
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#D3126A]">
        Next step
      </p>
      <h3 className="mt-2 font-heading text-xl font-semibold tracking-[-0.02em] text-white md:text-2xl">
        {href === "/contact" ? "Request a conversation" : "Open the calendar"}
      </h3>
      <p className="mt-3 text-base font-medium leading-relaxed text-white/80">
        {href === "/contact"
          ? "Tell us a little about the environment. We look at identity, email, endpoints and backups before recommending a package."
          : "Pick a time on our scheduling page. Thirty minutes, no obligation — we look at the environment before recommending a package."}
      </p>
      <BookingOpenLink href={href} className="mt-6 focus-visible:ring-offset-[#151217]" />
      <PhoneLink
        className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 text-base font-semibold text-white hover:text-[#D3126A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A]"
      >
        <Phone className="h-4 w-4 text-[#D3126A]" aria-hidden="true" />
        {PRIMARY_PHONE.display}
      </PhoneLink>
    </div>
  );
}
