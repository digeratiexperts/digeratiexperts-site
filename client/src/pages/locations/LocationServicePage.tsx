import { useState, useEffect } from "react";
import { SmsConsentCheckbox, smsConsentPageUrl } from "@/components/SmsConsentCheckbox";
import { buildSmsConsentFields } from "@shared/smsConsent";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { MapPin, Phone, ArrowRight, Loader2 } from "lucide-react";
import { DigeratiEnhancedFooterSection } from "@/pages/sections/DigeratiEnhancedFooterSection";
import { MegaMenu } from "@/components/MegaMenu";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useSEO } from "@/hooks/useSEO";
import { SituationContinuityStrip } from "@/components/SituationContinuityStrip";
import { situationSubmitPayload, useAnonymousSituation } from "@/lib/anonymousSituation";
import { getCyberFact, formatFactSource } from "@/data/cyberAwarenessFacts";
import { CTA } from "@/lib/ctaCopy";
import { cityFaqs } from "@/data/localFaqs";
import { COMPANY, PRIMARY_PHONE, formatAddressOneLine } from "@/data/companyContact";
import { cityPageSlug } from "@/data/greaterPhoenixCities";
import { credentialsOfKind } from "@/data/credentials";
import { Chapter, Container, PageHero, FaqChapter, HeroActions } from "@/components/site/chapters";
import { CityExample, CitySwitch, ValleyGuide, cityGuide } from "./ValleyGuide";
import { PhoneLink } from "@/components/PhoneLink";

const assessmentFormSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters").max(50),
  email: z.string().email("Please enter a valid email address"),
  phone: z
    .string()
    .regex(/^\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})$/, "Please enter a valid phone number"),
  company: z.string().min(2, "Company name must be at least 2 characters").max(100),
});

type AssessmentFormData = z.infer<typeof assessmentFormSchema>;

interface LocationPageProps {
  city: string;
  state: string;
  localArea: string;
  serviceRadius: string;
  title: string;
  subtitle: string;
  description: string;
  /** ≤155-char search snippet; `description` doubles as on-page copy and was 250–280 chars. */
  metaDescription?: string;
  heroImage: string;
  keywordPhrase: string;
  whyChooseUs: string[];
  /** One city-specific paragraph (Joe 2026-10-24): what being in this city means for service. Facts only. */
  localNote?: string;
  localProof: {
    officeLocation: string;
    yearsServing: string;
    testimonialCount: string;
    industries: string[];
  };
  serviceFocus: string[];
  neighborhoods: string[];
  cta: string;
}

const localCall = {
  "chandler-az": ["Is someone starting soon?", "Bring the start date, their role and a list of apps. We’ll discuss what needs to be in place before their first shift."],
  "phoenix-az": ["How do your offices share support?", "Tell us who handles requests today and where calls get stuck. We’ll discuss what your IT team wants to keep and where we can help."],
  "mesa-az": ["When did you last test a restore?", "Bring the name of one application your office depends on. We’ll discuss how to check that you can recover it."],
  "gilbert-az": ["When do the doors open?", "Bring your move date and the number of people who will work at each site. We’ll discuss which connections to test first."],
  "tempe-az": ["Planning a handoff?", "Tell us which apps your contractors use and how long projects last. We’ll discuss who can approve access and when to review it."],
  "scottsdale-az": ["Who checks a change in payment details?", "Walk us through your approval process. Leave account numbers and private payment details out of the conversation."],
} as const;

const paperFieldClass =
  "h-11 bg-white border-[var(--de-paper-hairline)] text-[#1A1228] placeholder:text-black/55 focus-visible:ring-2 focus-visible:ring-[#D3126A]/40 focus-visible:border-[#D3126A]";

export function LocationServicePage(props: LocationPageProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [smsConsent, setSmsConsent] = useState(false);
  const { toast } = useToast();
  const currentSlug = cityPageSlug(props.city);
  const situation = useAnonymousSituation();
  const guide = cityGuide[currentSlug as keyof typeof cityGuide];

  const [callTitle, callNote] = localCall[currentSlug as keyof typeof localCall] ?? [props.cta, props.subtitle];

  useSEO({
    title: props.title,
    description: props.metaDescription ?? props.description,
    canonical: `/locations/${currentSlug}`,
  });

  useEffect(() => {
    const existingSchema = document.querySelector('script[data-schema="local-business"]');
    if (existingSchema) existingSchema.remove();

    // One business entity sitewide (`/#organization`, injected by the server); a city page
    // describes the service in that city and points at it, instead of repeating the business
    // as a second LocalBusiness with its own address, hours and sameAs.
    const schema = {
      "@context": "https://schema.org",
      "@type": "Service",
      name: props.title,
      serviceType: "Managed IT services and cybersecurity",
      description: props.description,
      url: `${COMPANY.website}/locations/${currentSlug}`,
      provider: { "@id": `${COMPANY.website}/#organization` },
      areaServed: {
        "@type": "City",
        name: props.city,
        containedInPlace: {
          "@type": "State",
          name: "Arizona",
        },
      },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "IT Services",
        itemListElement: props.serviceFocus.map((service) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: service,
          },
        })),
      },
    };

    const scriptTag = document.createElement("script");
    scriptTag.type = "application/ld+json";
    scriptTag.setAttribute("data-schema", "local-business");
    scriptTag.textContent = JSON.stringify(schema);
    document.head.appendChild(scriptTag);

    return () => {
      const schemaToRemove = document.querySelector('script[data-schema="local-business"]');
      if (schemaToRemove) schemaToRemove.remove();
    };
  }, [props.description, props.city, props.serviceFocus, currentSlug]);

  const form = useForm<AssessmentFormData>({
    resolver: zodResolver(assessmentFormSchema),
    defaultValues: { fullName: "", email: "", phone: "", company: "" },
  });

  const handleSubmit = async (data: AssessmentFormData) => {
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/assessment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: data.fullName,
          email: data.email,
          phone: data.phone || "",
          company: data.company || "",
          source: `location_${props.city.toLowerCase().replace(/\s+/g, "_")}`,
          ...buildSmsConsentFields(smsConsent, smsConsentPageUrl()),
          message: `${props.city} assessment request — ${props.serviceFocus || props.title}`,
          ...situationSubmitPayload(),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error((result as { error?: string }).error || "Submission failed");
      }
      toast({
        title: "Assessment Request Submitted!",
        description: `We'll contact you within one business day to discuss your ${props.city} assessment.`,
      });
      form.reset();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const regulatedBadges = ["HIPAA-aligned support", "SOC 2 readiness", "Cyber insurance readiness", "Framework mapping"];
  // Partner programs only from the verified list (client/src/data/credentials.ts).
  const partnerBadges = credentialsOfKind(["partner"]).map((c) => c.name);
  const azFact = getCyberFact("az-ic3-losses-2024");

  return (
    <div className="min-h-screen bg-de-bg">
      <MegaMenu />

      <main id="main-content" className="local-service" data-area={currentSlug} tabIndex={-1}>
        <PageHero
          eyebrow={guide?.topic ?? props.localArea}
          breadcrumbs={[{ label: "Greater Phoenix", href: "/locations" }, { label: props.city }]}
          title={guide?.title ?? props.title}
          lede={guide?.lead ?? props.subtitle}
          actions={
            <HeroActions
              primary={{ label: "Talk to our team", href: "#city-assessment" }}
              secondary={{ label: CTA.secondary, href: CTA.secondaryHref }}
            />
          }
          note={<PhoneLink className="de-local-link"><Phone className="h-4 w-4" aria-hidden />Call {PRIMARY_PHONE.display}</PhoneLink>}
          asideOnMobile
          aside={<ValleyGuide slug={currentSlug} />}
        />

        <Chapter tone="signal" seam={false} pattern="none" data-testid="section-location-why">
          <Container>
            <CityExample slug={currentSlug} city={props.city} />
          </Container>
        </Chapter>

        <Chapter tone="paper" pattern="none" compact>
          <Container className="area-facts">
            <div data-testid="section-location-stats">
              <h2>IT support in {props.city}</h2>
              <p data-testid="location-local-note">{props.localNote ?? props.serviceRadius}</p>
              <dl>
                <div>
                  <div>
                    <dt>Critical incidents</dt>
                    <dd>Our <Link href="/legal/sla">service agreement</Link> sets a 15-minute response target for critical incidents. Your signed agreement determines emergency coverage.</dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="area-questions">
              <details data-testid="section-location-services">
                <summary>Which services are available?</summary>
                <ul>{props.serviceFocus.map(service => <li key={service}>{service}</li>)}</ul>
                <p>We also help with insurance questionnaires, risk reports and planning for on-site visits under your agreement.</p>
                <Link href="/solutions" className="de-local-link">Compare services <ArrowRight size={16} aria-hidden /></Link>
              </details>
              <details data-testid="section-location-reach">
                <summary>Do you visit our area?</summary>
                <p>We schedule on-site work from Chandler when your plan includes a visit. Nearby areas include {props.neighborhoods.join(", ")}.</p>
                <p>We support businesses in these fields.</p>
                <ul>{props.localProof.industries.map(industry => <li key={industry}>{industry}</li>)}</ul>
                <Link href="/industries" className="de-local-link">Explore industries <ArrowRight size={16} aria-hidden /></Link>
              </details>
              <details data-testid="section-location-context">
                <summary>What can we prepare for an insurance review?</summary>
                <p>We’ll help you document your current safeguards and prioritize any gaps. Areas we can discuss include {regulatedBadges.join(", ")}.</p>
                <Link href="/resources/reports/cyber-risk-assessment-sample" className="de-local-link">View a sample assessment <ArrowRight size={16} aria-hidden /></Link>
                <p><b>{azFact.metric}</b> {azFact.statement}{" "}
                  {azFact.sourceUrl ? <a href={azFact.sourceUrl} target="_blank" rel="noopener noreferrer">{formatFactSource(azFact)}</a> : formatFactSource(azFact)}
                </p>
                {partnerBadges.length > 0 && <p>Verified partners include {partnerBadges.join(", ")}.</p>}
              </details>
            </div>
          </Container>
        </Chapter>

        <Chapter tone="signal" pattern="none" data-testid="section-location-contact">
          <Container className="local-contact">
            <div data-testid="location-office">
              <h2>{callTitle}</h2>
              <p>{callNote}</p>
              <Link href="/book" className="de-local-link" data-testid="button-conversion-assessment">
                Book a free 30-minute call <ArrowRight size={17} aria-hidden />
              </Link>
              <address>
                <span><MapPin size={17} aria-hidden />{COMPANY.legalName}</span>
                {formatAddressOneLine()}
              </address>
              <PhoneLink className="de-local-link" data-testid="button-conversion-call"><Phone size={16} aria-hidden />{PRIMARY_PHONE.display}</PhoneLink>
            </div>
            <div id="city-assessment" className="w-full min-w-0 [contain:inline-size]">
              <div className="local-request">
                <h3>Request a Cyber Risk Assessment</h3>
                <p className="mb-4 mt-2 text-base text-[#2A2438]">
                  {situation
                    ? "We’ll use the details you started in the Store. You won’t need to retype users, computers or sites."
                    : "We’ll call to confirm your needs and explain the price before you decide. This request doesn’t place an order."}
                </p>
                {situation ? (
                  <SituationContinuityStrip situation={situation} door="assessment" tone="paper" className="mb-4" />
                ) : null}

                <ul aria-label="What this request includes" data-testid="location-request-points" className="local-request-points">
                  <li>On-site {props.city} support</li>
                  <li>No switch required</li>
                  <li>Arizona-based team</li>
                </ul>

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="fullName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-[#1A1228]">Full Name</FormLabel>
                            <FormControl>
                              <Input
                                autoComplete="name"
                                data-testid={`input-${props.city.toLowerCase()}-name`}
                                className={paperFieldClass}
                                disabled={isSubmitting}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-[#1A1228]">Email Address</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                autoComplete="email"
                                data-testid={`input-${props.city.toLowerCase()}-email`}
                                className={paperFieldClass}
                                disabled={isSubmitting}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-[#1A1228]">Phone Number</FormLabel>
                            <FormControl>
                              <Input
                                type="tel"
                                autoComplete="tel"
                                data-testid={`input-${props.city.toLowerCase()}-phone`}
                                className={paperFieldClass}
                                disabled={isSubmitting}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="sm:col-span-2"><SmsConsentCheckbox checked={smsConsent} onChange={setSmsConsent} /></div>
                      <FormField
                        control={form.control}
                        name="company"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-[#1A1228]">Company Name</FormLabel>
                            <FormControl>
                              <Input
                                autoComplete="organization"
                                data-testid={`input-${props.city.toLowerCase()}-company`}
                                className={paperFieldClass}
                                disabled={isSubmitting}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="flex pt-1">
                      <Button
                        type="submit"
                        size="lg"
                        variant="brand"
                        data-testid={`button-${props.city.toLowerCase()}-submit`}
                        disabled={isSubmitting}
                        className="h-auto min-h-12 w-full whitespace-normal py-3 text-center text-base font-semibold leading-snug sm:flex-1"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Submitting...
                          </>
                        ) : (
                          <>
                            {CTA.primary}
                            <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
                          </>
                        )}
                      </Button>
                    </div>
                    <p className="text-sm text-[#524952]">
                      Digerati Experts uses these details to follow up about this request.{" "}
                      <Link href="/legal/privacy-policy" className="underline underline-offset-4">Privacy policy</Link>
                    </p>
                  </form>
                </Form>
              </div>
            </div>
          </Container>
        </Chapter>

        <div data-testid="section-location-faq">
          <FaqChapter faqs={cityFaqs(props.city)} title={`Questions ${props.city} businesses ask`} />
        </div>

        <CitySwitch slug={currentSlug} />
      </main>

      <DigeratiEnhancedFooterSection />
    </div>
  );
}
