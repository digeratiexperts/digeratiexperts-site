import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { DigeratiEnhancedFooterSection } from "../sections/DigeratiEnhancedFooterSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useSEO } from "@/hooks/useSEO";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import { SolutionOrderSummary } from "@/components/store/SolutionOrderSummary";
import { snapshotSubmitLines } from "@/lib/solutionSnapshotView";
import { readGuidedSession } from "@/lib/storeGuidedSession";
import { writeContactHandoff } from "@/lib/warehouseContactHandoff";
import { warehousePath } from "@/lib/warehousePaths";
import { ADDRESS_ERRORS, missingBillingAddress } from "@/lib/billingAddress";
import { AddressAutocomplete } from "@/components/AddressAutocomplete";
import type { AddressSuggestion } from "@shared/addressLookup";
import { SALES_TAX_STATUS_LABEL, checkoutTaxNote, useSalesTaxReadiness } from "@/hooks/useSalesTaxReadiness";
import { AutoRenewTerms } from "@/components/store/AutoRenewTerms";
import { loadAutoRenewContractEnabled } from "@/lib/autoRenewCapabilities";
import {
  autoRenewConsentRequiredSkus,
  frequencyFromPricingType,
  isAutoRenewGatedSku,
  termMonthsForFrequency,
  type AutoRenewClientConsent,
  type AutoRenewCustomerType,
  type AutoRenewFrequency,
} from "@shared/autoRenewContract";

import {
  ArrowLeft,
  ShoppingCart,
  CreditCard,
  FileText,
  MessageSquare,
  Loader2,
  Check,
} from "lucide-react";

const billingSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  company: z.string().optional(),
  phone: z.string().optional(),
  // Billing address: required for Pay Now only (sales tax is calculated from it).
  line1: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
});


type BillingFormData = z.infer<typeof billingSchema>;

type PaymentMethod = "zoho" | "quote_request" | "subscription";

const Checkout = () => {
  const [, navigate] = useLocation();
  const { items, snapshot, clearCart } = useCart();
  const { toast } = useToast();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("zoho");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [autoRenewEnabled, setAutoRenewEnabled] = useState(false);
  const [autoRenewConsentChecked, setAutoRenewConsentChecked] = useState(false);
  const [autoRenewConsent, setAutoRenewConsent] = useState<AutoRenewClientConsent | null>(null);
  const [customerType, setCustomerType] = useState<AutoRenewCustomerType | "">("");
  const taxReadiness = useSalesTaxReadiness();
  const autoRenewSkusInCart = autoRenewConsentRequiredSkus(items.map((item) => ({ sku: item.product.sku })));
  const autoRenewOnlyCart = items.length > 0 && items.every((item) => isAutoRenewGatedSku(item.product.sku));
  const autoRenewFrequency = autoRenewOnlyCart
    ? frequencyFromPricingType(items[0]?.product.pricingType || "")
    : null;
  const autoRenewPriceCents = items.reduce((sum, item) => {
    const unit = Number(item.clientPrice ?? item.originalPrice);
    return sum + Math.round(unit * 100) * item.quantity;
  }, 0);

  useSEO({
    title: "Staff Pay Now | Digital Warehouse",
    description: "Staff Digital Warehouse checkout — Pay Now or quote. Not a public Store default.",
    canonical: "/internal/warehouse/checkout",
    noIndex: true,
  });

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<BillingFormData>({
    resolver: zodResolver(billingSchema),
    defaultValues: {
      name: "",
      email:
        readGuidedSession()?.workEmail ||
        (typeof window !== "undefined" ? window.localStorage.getItem("userEmail") || "" : ""),
      company: "",
      phone: "",
      line1: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
    },
  });

  // Picking an address suggestion fills the rest of the billing block.
  const fillBillingAddress = (s: AddressSuggestion) => {
    const opts = { shouldValidate: true, shouldDirty: true } as const;
    setValue("line1", s.line1, opts);
    setValue("country", s.country.trim().toUpperCase(), opts);
    if (s.city) setValue("city", s.city, opts);
    if (s.state) setValue("state", s.state.slice(0, 2).toUpperCase(), opts);
    if (s.postalCode) setValue("postalCode", s.postalCode, opts);
  };

  const flagMissingAddress = (data: BillingFormData): boolean => {
    const missing = missingBillingAddress(data);
    for (const field of missing) setError(field, { message: ADDRESS_ERRORS[field] }, { shouldFocus: field === missing[0] });
    return missing.length > 0;
  };

  useEffect(() => {
    if (items.length === 0) {
      navigate("/internal/warehouse");
    }
  }, [items.length, navigate]);

  useEffect(() => {
    const controller = new AbortController();
    loadAutoRenewContractEnabled(controller.signal).then((enabled) => {
      if (!controller.signal.aborted) setAutoRenewEnabled(enabled);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (autoRenewSkusInCart.length === 0) return;
    if (!autoRenewEnabled || !autoRenewOnlyCart) {
      setPaymentMethod((current) => (current === "zoho" || current === "subscription" ? "quote_request" : current));
      return;
    }
    setPaymentMethod((current) => (current === "zoho" ? "subscription" : current));
  }, [autoRenewEnabled, autoRenewOnlyCart, autoRenewSkusInCart.join(",")]);

  const onSubmit = async (data: BillingFormData) => {
    setIsSubmitting(true);
    try {
      const lineItems = snapshotSubmitLines(snapshot);

      if (paymentMethod === "subscription") {
        if (!autoRenewConsentChecked || !autoRenewConsent) {
          toast({
            title: "Confirm automatic renewal",
            description: "Review the auto-renewal terms and check the box before starting this subscription. The box is never pre-checked.",
          });
          return;
        }
        if (customerType !== "business" && customerType !== "consumer") {
          toast({
            title: "Choose a customer type",
            description: "Tell us whether this subscription is for a business or a consumer.",
          });
          return;
        }
        const customerState = (data.state || "").trim().toUpperCase();
        if (customerState.length !== 2) {
          flagMissingAddress(data);
          toast({
            title: "Add a billing state",
            description: "We need the two-letter US state for this subscription.",
          });
          return;
        }
        const frequency = frequencyFromPricingType(items[0]?.product.pricingType || "") as AutoRenewFrequency | null;
        if (!frequency) {
          toast({
            title: "These items need a quote",
            description: "We could not determine a single renewal schedule for this cart.",
          });
          setPaymentMethod("quote_request");
          return;
        }
        const priceCents = items.reduce((sum, item) => {
          const unit = Number(item.clientPrice ?? item.originalPrice);
          return sum + Math.round(unit * 100) * item.quantity;
        }, 0);
        const response = await fetch("/api/store/subscriptions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": "1" },
          credentials: "include",
          body: JSON.stringify({
            portalClientId: undefined,
            skuIds: items.map((item) => item.product.sku),
            priceCents,
            currency: "USD",
            frequency,
            termMonths: termMonthsForFrequency(frequency),
            customerType,
            customerState,
            consent: autoRenewConsent,
            lineItems,
            billing: {
              name: data.name,
              email: data.email,
              company: data.company,
              phone: data.phone,
            },
          }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          if (result.code === "AUTORENEW_CONTRACT_DISABLED") {
            setPaymentMethod("quote_request");
            toast({
              title: "Subscription checkout is not live yet",
              description: "We switched this order to a quote so recurring billing can be set up correctly.",
            });
            return;
          }
          toast({
            title: "Subscription could not be started",
            description: result.error || "Request a quote and we will finish setup.",
            variant: "destructive",
          });
          return;
        }
        clearCart();
        toast({
          title: "Subscription started",
          description: "A confirmation email with the auto-renewal and cancellation terms is on its way.",
        });
        navigate("/internal/warehouse");
        return;
      }

      if (paymentMethod === "zoho") {
        if (flagMissingAddress(data)) return;
        const { line1, city, state, postalCode, country, ...contact } = data;
        const response = await fetch("/api/store/checkout/zoho", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            lineItems,
            billing: {
              ...contact,
              address: {
                line1: line1?.trim(),
                city: city?.trim(),
                state: state?.trim().toUpperCase(),
                postalCode: postalCode?.trim(),
                country: country?.trim().toUpperCase(),
              },
            },
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          if (response.status === 401) {
            writeContactHandoff({ ...data, reason: "auth_required" });
            toast({
              title: "Sign in required to pay online",
              description: "Open ASK DE and sign in once, then retry checkout. Your solution is still here.",
            });
            setPaymentMethod("quote_request");
            return;
          }
          if (response.status === 403) {
            writeContactHandoff({ ...data, reason: "role_required" });
            toast({
              title: "This cart needs a Client Portal role to pay online",
              description:
                "We kept your email and solution. Request a quote, or sign in as an existing co-managed client. This is not a dead 403.",
            });
            setPaymentMethod("quote_request");
            return;
          }
          if (errorData.code === "AUTORENEW_SUBSCRIPTION_REQUIRED" && errorData.subscriptionRequired) {
            setPaymentMethod("subscription");
            toast({
              title: "These items renew automatically",
              description:
                "Confirm the auto-renewal terms to start a subscription instead of charging a one-time payment. Your solution is intact.",
            });
            return;
          }
          if (errorData.code === "SUBSCRIPTION_BILLING_REQUIRED" && errorData.quoteRequired) {
            writeContactHandoff({ ...data, reason: "subscription_billing" });
            toast({
              title: "Recurring services move through subscription setup",
              description:
                "Your solution is intact. We switched checkout to Request Quote so recurring billing can be provisioned correctly instead of charging it as a one-time purchase.",
            });
            setPaymentMethod("quote_request");
            return;
          }
          if (errorData.code === "PHYSICAL_FULFILLMENT_REQUIRED" && errorData.quoteRequired) {
            writeContactHandoff({ ...data, reason: "physical_fulfillment" });
            toast({
              title: "Hardware ships with a quote",
              description:
                "Physical hardware needs a shipping address and tax, so we switched checkout to Request Quote instead of charging it directly. Your solution is intact.",
            });
            setPaymentMethod("quote_request");
            return;
          }
          if (errorData.code === "country_not_served" || errorData.code === "state_not_served") {
            toast({ title: "Online payment unavailable for this address", description: errorData.error });
            return;
          }
          if (errorData.code === "BILLING_ADDRESS_REQUIRED") {
            flagMissingAddress(data);
            toast({
              title: "Add a billing address to pay now",
              description: "Sales tax is calculated from the billing address. Your solution is intact.",
            });
            return;
          }
          if (errorData.code === "TAX_RATE_UNAVAILABLE") {
            // Pay Now fails closed when sales tax cannot be calculated: no Zoho
            // Books connection or verified table, an item without a confirmed Books
            // tax item, or Books not answering (server/services/salesTax.ts). Step aside to a
            // quote instead of a dead-end error: DE confirms tax on the quote.
            writeContactHandoff({ ...data, reason: "tax_unavailable" });
            toast({
              title: "Pay Now is paused while sales tax is set up",
              description:
                "Your solution is intact. We switched checkout to Request Quote, and DE will confirm any sales tax on your quote before you pay.",
            });
            setPaymentMethod("quote_request");
            return;
          }
          if (errorData.code === "DURABLE_DATABASE_REQUIRED") {
            writeContactHandoff({ ...data, reason: "durable_db" });
            toast({
              title: "Online payment is temporarily unavailable",
              description:
                "We will not accept payment without durable order storage. Your solution is intact, and you can request a quote instead.",
            });
            setPaymentMethod("quote_request");
            return;
          }
          throw new Error(errorData.error || "Failed to create checkout session");
        }

        const result = await response.json();
        if (result.url) {
          window.location.href = result.url;
        } else if (result.orderId) {
          clearCart();
          const ct = result.confirmationToken
            ? `&ct=${encodeURIComponent(result.confirmationToken)}`
            : "";
          navigate(`/internal/warehouse/order-confirmation?orderId=${result.orderId}${ct}`);
        }
      } else if (paymentMethod === "quote_request") {
        // The contact fields travel with the buyer (issues #235 / #258): Request
        // Quote opens pre-filled instead of blank.
        writeContactHandoff({ ...data, reason: "user_choice" });
        navigate(warehousePath("/quote-request"));
        return;
      }
    } catch (error: any) {
      console.error("Checkout error:", error);
      toast({
        title: "Checkout Failed",
        description: error.message || "Unable to process your order. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <main className="pb-[calc(5rem+var(--de-cookie-h)+var(--de-sticky-cta-h)+var(--de-unified-bar-h))]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="grid lg:grid-cols-5 gap-8 lg:items-start"
          >
            <div className="order-2 lg:order-1 lg:col-span-3 space-y-8">
          <nav className="mb-2" aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-white/50">
              <li>
                <Link href="/internal/warehouse" className="hover:text-white transition-colors" data-testid="breadcrumb-store">
                  Warehouse
                </Link>
              </li>
              <li>/</li>
              <li className="text-white" data-testid="breadcrumb-checkout">Staff checkout</li>
            </ol>
          </nav>

          <div className="flex items-center gap-4">
            <Link href="/internal/warehouse">
              <Button variant="ghost" className="text-white/60 hover:text-white" data-testid="button-back-to-store">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to warehouse
              </Button>
            </Link>
          </div>

            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2" data-testid="text-checkout-title">
              Staff checkout
            </h1>
            <p className="text-white/60" data-testid="text-checkout-subtitle">
              Pay Now is staff-only (`pay_now`). Quotes stay the path for hardware, recurring, or unsigned lines.
            </p>

                <div className="bg-white/5 border border-white/10 rounded-xl p-6" data-testid="section-billing-info">
                  <h2 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-de-accent-ink" />
                    Billing Information
                  </h2>

                  <form id="checkout-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="name" className="text-white/80">
                          Full Name *
                        </Label>
                        <Input
                          id="name"
                          {...register("name")}
                          required
                          aria-required={true}
                          placeholder="John Smith"
                          className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-de-muted-soft focus:border-de-hairline"
                          data-testid="input-name"
                        />
                        {errors.name && (
                          <p className="text-red-400 text-sm mt-1" data-testid="error-name">
                            {errors.name.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <Label htmlFor="email" className="text-white/80">
                          Email Address *
                        </Label>
                        <Input
                          id="email"
                          type="email"
                          {...register("email")}
                          required
                          aria-required={true}
                          placeholder="john@company.com"
                          className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-de-muted-soft focus:border-de-hairline"
                          data-testid="input-email"
                        />
                        {errors.email && (
                          <p className="text-red-400 text-sm mt-1" data-testid="error-email">
                            {errors.email.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="company" className="text-white/80">
                          Company Name
                        </Label>
                        <Input
                          id="company"
                          {...register("company")}
                          placeholder="Acme Corp"
                          className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-white/55 focus:border-de-hairline"
                          data-testid="input-company"
                        />
                      </div>
                      <div>
                        <Label htmlFor="phone" className="text-white/80">
                          Phone Number
                        </Label>
                        <Input
                          id="phone"
                          type="tel"
                          {...register("phone")}
                          placeholder="(555) 123-4567"
                          className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-white/55 focus:border-de-hairline"
                          data-testid="input-phone"
                        />
                      </div>
                    </div>

                    {paymentMethod === "zoho" && (
                      <fieldset className="space-y-4 border-t border-white/10 pt-4" data-testid="section-billing-address">
                        <legend className="sr-only">Billing address</legend>
                        <p className="text-sm text-white/60" data-testid="text-billing-address-why">
                          Billing address. Pay Now calculates sales tax from it.
                        </p>
                        <div>
                          <Label htmlFor="country" className="text-white/80">Billing country (two-letter code) *</Label>
                          <Input
                            id="country"
                            {...register("country")}
                            autoComplete="billing country"
                            autoCapitalize="characters"
                            aria-required={true}
                            aria-invalid={!!errors.country}
                            aria-describedby={errors.country ? "billing-country-error" : undefined}
                            maxLength={2}
                            className="mt-1 bg-white/5 border-white/20 text-white uppercase focus:border-de-hairline"
                            data-testid="input-address-country"
                          />
                          {errors.country && (
                            <p id="billing-country-error" className="text-red-400 text-sm mt-1">{errors.country.message}</p>
                          )}
                        </div>
                        <div>
                          <Label htmlFor="line1" className="text-white/80">
                            Street Address *
                          </Label>
                          <AddressAutocomplete
                            onSelect={fillBillingAddress}
                            listClassName="border-white/20 bg-de-raised text-white"
                            activeClassName="bg-white/10"
                          >
                            {(combobox) => (
                              <Input
                                id="line1"
                                {...register("line1")}
                                {...combobox}
                                autoComplete="billing address-line1"
                                aria-required={true}
                                aria-invalid={!!errors.line1}
                                placeholder="Start typing your street address"
                                className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-white/55 focus:border-de-hairline"
                                data-testid="input-address-line1"
                              />
                            )}
                          </AddressAutocomplete>
                          {errors.line1 && (
                            <p className="text-red-400 text-sm mt-1" data-testid="error-address-line1">
                              {errors.line1.message}
                            </p>
                          )}
                        </div>
                        <div className="grid grid-cols-6 gap-4">
                          <div className="col-span-6 md:col-span-3">
                            <Label htmlFor="city" className="text-white/80">
                              City *
                            </Label>
                            <Input
                              id="city"
                              {...register("city")}
                              autoComplete="billing address-level2"
                              aria-required={true}
                              aria-invalid={!!errors.city}
                              placeholder="City"
                              className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-white/55 focus:border-de-hairline"
                              data-testid="input-address-city"
                            />
                            {errors.city && (
                              <p className="text-red-400 text-sm mt-1" data-testid="error-address-city">
                                {errors.city.message}
                              </p>
                            )}
                          </div>
                          <div className="col-span-2 md:col-span-1">
                            <Label htmlFor="state" className="text-white/80">
                              State *
                            </Label>
                            <Input
                              id="state"
                              {...register("state")}
                              autoComplete="billing address-level1"
                              aria-required={true}
                              aria-invalid={!!errors.state}
                              maxLength={2}
                              placeholder="ST"
                              className="mt-1 bg-white/5 border-white/20 text-white uppercase placeholder:text-white/55 focus:border-de-hairline"
                              data-testid="input-address-state"
                            />
                          </div>
                          <div className="col-span-4 md:col-span-2">
                            <Label htmlFor="postalCode" className="text-white/80">
                              ZIP *
                            </Label>
                            <Input
                              id="postalCode"
                              {...register("postalCode")}
                              autoComplete="billing postal-code"
                              inputMode="numeric"
                              aria-required={true}
                              aria-invalid={!!errors.postalCode}
                              maxLength={10}
                              placeholder="ZIP"
                              className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-white/55 focus:border-de-hairline"
                              data-testid="input-address-postal"
                            />
                          </div>
                        </div>
                        {errors.state && (
                          <p className="text-red-400 text-sm" data-testid="error-address-state">
                            {errors.state.message}
                          </p>
                        )}
                        {errors.postalCode && (
                          <p className="text-red-400 text-sm" data-testid="error-address-postal">
                            {errors.postalCode.message}
                          </p>
                        )}
                      </fieldset>
                    )}
                  </form>
                </div>

                <div className="bg-white/5 border border-white/10 rounded-xl p-6" data-testid="section-payment-method">
                  <h2 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-de-accent-ink" />
                    Payment Method
                  </h2>

                  <RadioGroup
                    value={paymentMethod}
                    onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}
                    className="space-y-3"
                  >
                    {autoRenewOnlyCart && autoRenewEnabled && (
                      <label
                        htmlFor="payment-subscription"
                        className={`flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-all ${
                          paymentMethod === "subscription"
                            ? "border-de-hairline bg-de-raised"
                            : "border-white/20 hover:border-white/40"
                        }`}
                      >
                        <RadioGroupItem value="subscription" id="payment-subscription" data-testid="radio-subscription" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <CreditCard className="w-5 h-5 text-de-accent-ink" />
                            <span className="font-medium text-white">Start subscription</span>
                          </div>
                          <p className="text-sm text-white/60 mt-1">
                            These items renew automatically. Confirm the terms below; this is not a one-time Pay Now charge.
                          </p>
                        </div>
                        {paymentMethod === "subscription" && (
                          <Check className="w-5 h-5 text-de-accent-ink" />
                        )}
                      </label>
                    )}

                    <label
                      htmlFor="payment-zoho"
                      className={`flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-all ${
                        paymentMethod === "zoho"
                          ? "border-de-hairline bg-de-raised"
                          : "border-white/20 hover:border-white/40"
                      } ${autoRenewSkusInCart.length > 0 ? "opacity-60" : ""}`}
                    >
                      <RadioGroupItem value="zoho" id="payment-zoho" data-testid="radio-zoho" disabled={autoRenewSkusInCart.length > 0} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-5 h-5 text-de-accent-ink" />
                          <span className="font-medium text-white">Staff Pay Now (card)</span>
                        </div>
                        <p className="text-sm text-white/60 mt-1">
                          Charge eligible workshop lines. Not a public Store default.
                        </p>
                        {taxReadiness ? (
                          // Staff know before they try: a paused or incomplete Zoho Books tax setup
                          // means Pay Now will switch to a quote (server/services/salesTaxReadiness.ts).
                          <p className="text-xs text-white/55 mt-2" data-testid="text-paynow-tax-status" data-status={taxReadiness.status}>
                            <span className="font-mono text-de-accent-ink">{SALES_TAX_STATUS_LABEL[taxReadiness.status]}.</span>{" "}
                            {checkoutTaxNote(taxReadiness)}{" "}
                            <Link href="/internal/warehouse/vendors" className="underline underline-offset-2 hover:text-white">
                              Status
                            </Link>
                          </p>
                        ) : null}
                      </div>
                      {paymentMethod === "zoho" && (
                        <Check className="w-5 h-5 text-de-accent-ink" />
                      )}
                    </label>

                    <label
                      htmlFor="payment-quote"
                      className={`flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-all ${
                        paymentMethod === "quote_request"
                          ? "border-de-hairline bg-de-raised"
                          : "border-white/20 hover:border-white/40"
                      }`}
                    >
                      <RadioGroupItem value="quote_request" id="payment-quote" data-testid="radio-quote" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="w-5 h-5 text-emerald-400" />
                          <span className="font-medium text-white">Staff quote (no charge)</span>
                        </div>
                        <p className="text-sm text-white/60 mt-1">
                          Hardware, recurring billing, or unsigned work — quote instead of charging.
                        </p>
                      </div>
                      {paymentMethod === "quote_request" && (
                        <Check className="w-5 h-5 text-de-accent-ink" />
                      )}
                    </label>
                  </RadioGroup>
                  {paymentMethod === "subscription" && autoRenewFrequency && (
                    <div className="mt-6 space-y-4">
                      <div>
                        <p className="mb-2 text-sm font-medium text-white">This subscription is for</p>
                        <RadioGroup
                          value={customerType}
                          onValueChange={(value) => setCustomerType(value as AutoRenewCustomerType)}
                          className="grid gap-3 sm:grid-cols-2"
                        >
                          <label htmlFor="customer-business" className="flex items-center gap-3 rounded-lg border border-white/20 p-3 text-sm text-white">
                            <RadioGroupItem value="business" id="customer-business" data-testid="radio-customer-business" />
                            A business
                          </label>
                          <label htmlFor="customer-consumer" className="flex items-center gap-3 rounded-lg border border-white/20 p-3 text-sm text-white">
                            <RadioGroupItem value="consumer" id="customer-consumer" data-testid="radio-customer-consumer" />
                            A consumer
                          </label>
                        </RadioGroup>
                      </div>
                      <AutoRenewTerms
                        priceCents={autoRenewPriceCents}
                        currency="USD"
                        frequency={autoRenewFrequency}
                        termMonths={termMonthsForFrequency(autoRenewFrequency)}
                        checked={autoRenewConsentChecked}
                        onCheckedChange={(next, consent) => {
                          setAutoRenewConsentChecked(next);
                          setAutoRenewConsent(consent);
                        }}
                      />
                    </div>
                  )}
                  {autoRenewSkusInCart.length > 0 && !autoRenewEnabled && (
                    <p className="mt-4 text-sm text-white/70" data-testid="text-autorenew-quote-only">
                      Phishing simulation and security awareness training renew automatically, so they go through a quote until subscription checkout is turned on.
                    </p>
                  )}
                  <p className="mt-4 text-sm text-white/55">
                    Cost and vendor identity stay on this staff path. Door 2 never receives this checkout.
                  </p>
                </div>
              </div>

              <div className="order-1 lg:order-2 lg:col-span-2">
                <SolutionOrderSummary
                  snapshot={snapshot}
                  title="Order Summary"
                  titleIcon={<ShoppingCart className="h-5 w-5 text-de-accent-ink" />}
                  footer={
                    <>
                      <Button
                        type="submit"
                        form="checkout-form"
                        disabled={isSubmitting}
                        className="mt-6 w-full bg-de-accent py-6 text-lg font-semibold text-white hover:bg-de-accent"
                        data-testid="button-submit-order"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Processing...
                          </>
                        ) : paymentMethod === "quote_request" ? (
                          <>
                            <MessageSquare className="mr-2 h-5 w-5" />
                            Request Quote
                          </>
                        ) : paymentMethod === "subscription" ? (
                          <>
                            <CreditCard className="mr-2 h-5 w-5" />
                            Start subscription
                          </>
                        ) : (
                          <>
                            <CreditCard className="mr-2 h-5 w-5" />
                            Pay Now
                          </>
                        )}
                      </Button>
                      <p className="mt-4 text-center text-xs text-white/55">
                        By completing this order, you agree to our{" "}
                        <Link href="/legal/terms-of-use" className="text-de-accent-ink underline decoration-de-accent-ink/50 underline-offset-4 hover:decoration-de-accent-ink">
                          Terms of Service
                        </Link>{" "}
                        and{" "}
                        <Link href="/legal/privacy-policy" className="text-de-accent-ink underline decoration-de-accent-ink/50 underline-offset-4 hover:decoration-de-accent-ink">
                          Privacy Policy
                        </Link>
                      </p>
                    </>
                  }
                />
              </div>
          </motion.div>
        </div>
      </main>

      <DigeratiEnhancedFooterSection />
    </div>
  );
};

export default Checkout;
