import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import {
  Shield,
  MapPin,
  Phone,
  ArrowRight,
  Zap,
  Clock,
  CheckCircle,
  Building,
  FileCheck,
  Loader2,
  Monitor,
  Lock,
  Cloud,
  Users,
  HeadphonesIcon,
} from "lucide-react";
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
import { IconWell } from "@/components/visual/IconWell";
import {
  Chapter,
  Container,
  ChapterHeader,
  ClosingCta,
  CheckList,
  FactStrip,
  FeatureGrid,
  IndexedList,
  PageHero,
  FaqChapter,
  HeroActions,
} from "@/components/site/chapters";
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

const serviceIcons = [Monitor, Shield, Lock, Cloud, Users, HeadphonesIcon];

const paperFieldClass =
  "h-11 bg-white border-[var(--de-paper-hairline)] text-[#1A1228] placeholder:text-black/55 focus-visible:ring-2 focus-visible:ring-[#D3126A]/40 focus-visible:border-[#D3126A]";

export function LocationServicePage(props: LocationPageProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const currentSlug = cityPageSlug(props.city);
  const situation = useAnonymousSituation();
  const guide = cityGuide[currentSlug as keyof typeof cityGuide];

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

  const stats = [
    { icon: Shield, value: "Security-first", label: "Operating model" },
    { icon: Zap, value: "15 min", label: "Target response for critical incidents under the SLA" },
    // 24/7 MDR is included in ProActive Enterprise and Enterprise GCCH, and is a paid add-on for other plans; the emergency incident-response SLA line applies to every client.
    { icon: Clock, value: "SLA", label: "Emergency incident response for active clients, as stated in your signed agreement" },
  ];

  const features = [
    { icon: FileCheck, text: "Insurance questionnaire support" },
    { icon: Shield, text: "Emergency incident response for active clients, as stated in your signed agreement" },
    { icon: Building, text: `Visits to ${props.city} under your plan` },
    { icon: CheckCircle, text: "Plain-English risk reports" },
  ];


  const regulatedBadges = ["HIPAA-aligned support", "SOC 2 readiness", "Cyber insurance readiness", "Framework mapping"];
  // Partner programs only from the verified list (client/src/data/credentials.ts).
  const partnerBadges = credentialsOfKind(["partner"]).map((c) => c.name);
  const azFact = getCyberFact("az-ic3-losses-2024");

  return (
    <div className="min-h-screen bg-de-bg">
      <MegaMenu />

      <main id="main-content" tabIndex={-1}>
        <PageHero
          eyebrow={props.localArea + " · Managed IT"}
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

        <CitySwitch slug={currentSlug} />
        <Chapter tone="paper" seam={false}>
          <Container>
            <CityExample slug={currentSlug} city={props.city} />
          </Container>
        </Chapter>

        <details className="city-inside">
          <summary>What’s included in managed IT for {props.city}?</summary>
        <div data-testid="section-location-stats">
          <FactStrip
            label={`Why ${props.city} businesses choose Digerati Experts`}
            facts={features.map((f) => ({ icon: f.icon, title: f.text }))}
          />
        </div>

        <Chapter tone="well" seam={false} data-testid="section-location-services">
          <Container>
            <ChapterHeader
              tone="well"
              eyebrow="Services"
              title={
                <>
                  IT services in {props.city}
                </>
              }
              lede={props.serviceRadius}
            />
            <FeatureGrid
              tone="well"
              items={props.serviceFocus.map((service, index) => ({
                icon: serviceIcons[index % serviceIcons.length],
                title: service,
              }))}
            />
          </Container>
        </Chapter>

        </details>
        <Chapter tone="paper" data-testid="section-location-why">
          <Container>
            <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-5">
                <ChapterHeader
                  tone="paper"
                  layout="stack"
                  eyebrow="Why Digerati Experts"
                  title="Who handles your request?"
                  className={props.localNote ? "mb-5" : "mb-8"}
                />
                {props.localNote && (
                  <p className="mb-8 max-w-xl text-base leading-relaxed text-[#3A3448] md:text-lg" data-testid="location-local-note">
                    {props.localNote}
                  </p>
                )}
                <dl className="divide-y divide-[var(--de-paper-hairline)] border-y border-[var(--de-paper-hairline)]">
                  {stats.map((stat) => (
                    <div key={stat.label} className="flex items-center gap-4 py-4">
                      <IconWell icon={stat.icon} size="sm" surface="light" />
                      <div className="flex min-w-0 flex-col">
                        <dt className="order-2 text-sm text-[#3A3448]">{stat.label}</dt>
                        <dd className="order-1 font-mono text-lg font-semibold text-[#1A1228]">{stat.value}</dd>
                      </div>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="lg:col-span-7">
                <CheckList tone="paper" columns={1} items={props.whyChooseUs} />
              </div>
            </div>
          </Container>
        </Chapter>

        {/* Section fields follow the Homepage v2 role pattern (ink = proof, signal = reach). */}
        <details className="city-inside">
          <summary>Local risks, industries and neighborhoods in {props.city}</summary>
        <Chapter tone="ink" aria-label="Arizona cybersecurity context" data-testid="section-location-context">
          <Container>
            <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-14">
              <div className="lg:col-span-4">
                <ChapterHeader tone="surface" layout="stack" eyebrow="Arizona context" title="Why it matters locally" className="mb-0" />
              </div>
              <div className="lg:col-span-8">
                <p className="font-heading text-2xl font-semibold leading-snug text-white md:text-3xl">
                  <span className="text-de-magenta-ink">{azFact.metric}</span> {azFact.statement}
                </p>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70 md:text-lg">
                  Preparing for an insurance renewal in {props.city}? See how a sample assessment documents risks, priorities and the next step.
                </p>
                <Link href="/resources/reports/cyber-risk-assessment-sample" className="mt-4 block w-fit text-white underline decoration-[#ff79b7] underline-offset-4">View the sample assessment</Link>
                {azFact.sourceUrl ? (
                  <a
                    href={azFact.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex min-h-11 items-center text-sm text-white/60 underline-offset-2 hover:text-white hover:underline"
                  >
                    — {formatFactSource(azFact)}
                  </a>
                ) : (
                  <p className="mt-4 text-sm text-white/60">— {formatFactSource(azFact)}</p>
                )}
              </div>
            </div>
          </Container>
        </Chapter>

        <Chapter tone="signal" data-testid="section-location-reach">
          <Container>
            <div className="grid gap-12 lg:grid-cols-2 lg:gap-14">
              <div>
                <ChapterHeader
                  tone="paper"
                  layout="stack"
                  eyebrow="Industries"
                  title={`Businesses we support in ${props.city}`}
                  as="h2"
                  className="mb-6"
                />
                <IndexedList tone="paper" columns={2} items={props.localProof.industries.map((t) => ({ title: t }))} />
                <Link href="/industries" className="de-local-link mt-4">Explore industries <ArrowRight size={16} /></Link>
              </div>
              <div>
                <ChapterHeader
                  tone="paper"
                  layout="stack"
                  eyebrow="Coverage"
                  title="Nearby service areas"
                  lede={props.serviceRadius}
                  className="mb-6"
                />
                <IndexedList tone="paper" columns={2} items={props.neighborhoods.map((t) => ({ title: t }))} />
              </div>
            </div>
          </Container>
        </Chapter>

        </details>
        <Chapter tone="paper" data-testid="section-location-contact">
          <Container>
            <div className="grid items-start gap-10 lg:grid-cols-[.8fr_1.2fr] lg:gap-16">
              <div data-testid="location-office">
                <p className="de-valley-tag">Chandler, Arizona</p>
                <h2 className="text-4xl font-bold leading-tight text-[#11111b]">Start with a local conversation.</h2>
                <p className="mt-4 max-w-[48ch] text-lg leading-relaxed text-[#3a3448]">
                  Tell us how work gets done in {props.city}. We’ll discuss what we can handle remotely and when it makes sense to schedule a visit from Chandler.
                </p>
                <div className="mt-6 border-t border-[#d8cfc9] pt-6">
                  <p className="flex items-center gap-2 font-semibold text-[#11111b]"><MapPin size={18} aria-hidden />{COMPANY.legalName}</p>
                  <address className="mt-2 not-italic leading-relaxed text-[#3a3448]">{formatAddressOneLine()}</address>
                  <PhoneLink className="de-local-link"><Phone size={16} aria-hidden />{PRIMARY_PHONE.display}</PhoneLink>
                  <p className="mt-4 text-sm leading-relaxed text-[#524952]">
                    Areas we can discuss include {regulatedBadges.join(", ")}.
                    {partnerBadges.length > 0 && ` Verified partners include ${partnerBadges.join(", ")}.`}
                  </p>
                </div>
              </div>
            <div id="city-assessment" className="w-full min-w-0 [contain:inline-size]">
                <div className="de-paper-lift-lg rounded-2xl p-6 md:p-8">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#D3126A]">
                        {props.city} Cyber Risk Assessment
                      </p>
                      <h2 className="font-heading text-xl md:text-2xl font-bold tracking-[-0.02em] text-[#1A1228] mt-1">
                        Request a conversation
                      </h2>
                      <p className="mb-4 mt-1 text-base text-[#2A2438]">
                        {situation
                          ? "We'll size this conversation against the environment you already started in the Store. You do not need to retype users, computers, or sites."
                          : "We’ll contact you to discuss your priorities and explain the cost of a written assessment. Sending this form does not place an order."}
                      </p>
                      {situation ? (
                        <SituationContinuityStrip situation={situation} door="assessment" tone="paper" className="mb-4" />
                      ) : null}

                      <ul
                        aria-label="What this request includes"
                        data-testid="location-request-points"
                        className="mb-6 grid grid-cols-1 gap-2 rounded-xl border border-[var(--de-paper-hairline)] bg-white px-4 py-3 sm:grid-cols-3"
                      >
                        {[`On-site ${props.city} support`, "No switch required", "Arizona-based team"].map((point) => (
                          <li key={point} className="flex min-w-0 items-baseline gap-2 text-xs font-semibold text-[#1A1228]">
                            <span className="mt-[0.55em] h-px w-2.5 shrink-0 bg-[#D3126A]" aria-hidden="true" />
                            <span>{point}</span>
                          </li>
                        ))}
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
                                      placeholder="John Smith"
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
                                      placeholder="john@company.com"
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
                                      placeholder="(480) 000-0000"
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
                            <FormField
                              control={form.control}
                              name="company"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-sm font-medium text-[#1A1228]">Company Name</FormLabel>
                                  <FormControl>
                                    <Input
                                      autoComplete="organization"
                                      placeholder="Your Company Inc."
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

                          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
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
                            <Button
                              asChild
                              type="button"
                              variant="outline"
                              size="lg"
                              className="h-auto min-h-12 w-full whitespace-normal border-[var(--de-paper-hairline)] bg-white px-6 py-3 text-center text-base font-semibold leading-snug text-[#1A1228] hover:border-[#D3126A] hover:bg-[#D3126A]/5 sm:w-auto"
                            >
                              <PhoneLink className="sm:flex-shrink-0">
                                <Phone className="mr-2 h-5 w-5" aria-hidden="true" />
                                {PRIMARY_PHONE.display}
                              </PhoneLink>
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
            </div>
          </Container>
        </Chapter>

        <div data-testid="section-location-faq">
          <FaqChapter faqs={cityFaqs(props.city, props.localNote)} title={`Questions ${props.city} businesses ask`} />
        </div>

        <ClosingCta
          eyebrow="Cyber risk assessment & support"
          title={props.cta}
          lede={`Talk with our Chandler team about your ${props.city} office. The first 30-minute call is free.`}
          primary={{ label: "Choose a time", href: "/book", testId: "button-conversion-assessment" }}
          phoneTestId="button-conversion-call"
        />
      </main>

      <DigeratiEnhancedFooterSection />
    </div>
  );
}
