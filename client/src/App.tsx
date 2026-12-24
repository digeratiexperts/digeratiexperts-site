import { Switch, Route, Redirect, useLocation } from "wouter";
import { storeBuildoutEnabled, storeGuideEnabled } from "@/lib/storeGuideFlag";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { HelmetProvider } from "react-helmet-async";

import { lazy, Suspense, useEffect } from "react";
import { isAnalyticsDocumentContextCurrent } from "@/lib/analyticsNavigation";
import { ScrollProgress } from "@/components/ScrollProgress";
import { usePublicNavigation } from "@/approved/usePublicNavigation";
import { studioFor } from "@/approved/studioFor";
import { PageStyles } from "@/approved/PageStyles";
import { StickyCTABar } from "@/components/StickyCTABar";
import { SiteBottomBar } from "@/components/SiteBottomBar";
import { MarketingChrome } from "@/components/MarketingChrome";
import { VersionFrame } from "@/pages/versions/VersionFrame";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { PageLoadingSkeleton } from "@/components/LoadingSkeleton";
import { AnnouncerProvider } from "@/components/AccessibleAnnouncer";
import { SkipToContent } from "@/components/SkipToContent";
import { DefaultCanonical } from "@/components/DefaultCanonical";
import { useGlobalShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useStoreChromeGestures } from "@/hooks/useStoreChromeGestures";
import { BookingProvider } from "@/contexts/BookingContext";
import { BookingModal } from "@/components/BookingModal";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";
import { StagingReviewBadge } from "@/components/StagingReviewBadge";
import { isDoor2Path } from "@/lib/isDoor2Path";
import { isWarehousePath } from "@/lib/warehousePaths";

const NotFound = lazy(() => import("@/pages/not-found"));
const SolutionsIndex = lazy(() => import("@/pages/solutions/SolutionsIndex"));
const ManagedITSupport = lazy(() => import("@/pages/solutions/ManagedITSupport"));
const ProActiveITEcosystemPage = lazy(() => import("@/pages/solutions/ProActiveITEcosystemPage"));
const ProActiveOfficeEcosystemPage = lazy(() => import("@/pages/solutions/ProActiveOfficeEcosystemPage"));
const ProActiveBusinessEcosystemPage = lazy(() => import("@/pages/solutions/ProActiveBusinessEcosystemPage"));
const ProActiveEnterpriseEcosystemPage = lazy(() => import("@/pages/solutions/ProActiveEnterpriseEcosystemPage"));
const StandaloneServices = lazy(() => import("@/pages/solutions/StandaloneServices"));
const ManagedWorkplace = lazy(() => import("@/pages/solutions/ManagedWorkplace"));
const BackupDisasterRecovery = lazy(() => import("@/pages/solutions/BackupDisasterRecovery"));
const ProActiveEcosystemPage = lazy(() => import("@/pages/solutions/ProActiveEcosystemPage"));
const CoManagedIT = lazy(() => import("@/pages/solutions/CoManagedIT"));
const EfficiencyBeforeAI = lazy(() => import("@/pages/solutions/EfficiencyBeforeAI"));
const BusinessNeedsIndex = lazy(() => import("@/pages/solutions/BusinessNeedsIndex"));
const BusinessNeedsFamily = lazy(() => import("@/pages/solutions/BusinessNeedsFamily"));
const SolutionRequest = lazy(() => import("@/pages/solutions/SolutionRequest"));
const SolutionSubmitted = lazy(() => import("@/pages/store/SolutionSubmitted"));
const UCaaS = lazy(() => import("@/pages/services/UCaaS"));
const Healthcare = lazy(() => import("@/pages/industries/Healthcare"));
const Accounting = lazy(() => import("@/pages/industries/Accounting"));
const LawFirms = lazy(() => import("@/pages/industries/LawFirms"));
const RealEstate = lazy(() => import("@/pages/industries/RealEstate"));
const Nonprofits = lazy(() => import("@/pages/industries/Nonprofits"));
const AnimalHospitals = lazy(() => import("@/pages/industries/AnimalHospitals"));
const IndustriesIndex = lazy(() => import("@/pages/industries/IndustriesIndex"));
const CaseStudies = lazy(() => import("@/pages/resources/CaseStudies"));
const CaseStudyDetail = lazy(() => import("@/pages/resources/CaseStudyDetail"));
const Blog = lazy(() => import("@/pages/resources/Blog"));
const BlogPost = lazy(() => import("@/pages/resources/BlogPost"));
const CyberFacts = lazy(() => import("@/pages/resources/CyberFacts"));
const SecurityUpdates = lazy(() => import("@/pages/resources/SecurityUpdates"));
const Videos = lazy(() => import("@/pages/resources/Videos"));
const SecurityChecklist = lazy(() => import("@/pages/resources/SecurityChecklist"));
const Datasheets = lazy(() => import("@/pages/resources/Datasheets"));
const DowntimeCalculator = lazy(() => import("@/pages/resources/DowntimeCalculator"));
const ResourcesIndex = lazy(() => import("@/pages/resources/ResourcesIndex"));
const TheBox = lazy(() => import("@/pages/TheBox"));
const EventsIndex = lazy(() => import("@/pages/events/EventsIndex"));
const EventSession = lazy(() => import("@/pages/events/EventSession"));
const KnowledgeBase = lazy(() => import("@/pages/support/KnowledgeBase"));
const RemoteSupport = lazy(() => import("@/pages/support/RemoteSupport"));
const PayInvoice = lazy(() => import("@/pages/support/PayInvoice"));
const MissionValues = lazy(() => import("@/pages/about/MissionValues"));
const Team = lazy(() => import("@/pages/about/Team"));
const Compliance = lazy(() => import("@/pages/about/Compliance"));
const SupportPage = lazy(() => import("@/pages/about/Support"));
const Insurance = lazy(() => import("@/pages/about/Insurance"));
const ComplianceCertifications = lazy(() => import("@/pages/about/ComplianceCertifications"));
const ClientBillOfRights = lazy(() => import("@/pages/about/ClientBillOfRights"));
const Guarantee = lazy(() => import("@/pages/about/Guarantee"));
const HelpDesk = lazy(() => import("@/pages/support/HelpDesk"));
const SwitchingProviders = lazy(() => import("@/pages/solutions/SwitchingProviders"));
const TwentyOneQuestions = lazy(() => import("@/pages/about/TwentyOneQuestions"));
const Press = lazy(() => import("@/pages/about/Press"));
const PrivacyPolicy = lazy(() => import("@/pages/legal/PrivacyPolicy"));
const TermsOfUse = lazy(() => import("@/pages/legal/TermsOfUse"));
const MSA = lazy(() => import("@/pages/legal/MSA"));
const InvoiceTerms = lazy(() => import("@/pages/legal/InvoiceTerms"));
const LegalArchive = lazy(() => import("@/pages/legal/LegalArchive"));
const SLA = lazy(() => import("@/pages/legal/SLA"));
const SmsTerms = lazy(() => import("@/pages/legal/SmsTerms"));
const AUP = lazy(() => import("@/pages/legal/AUP"));
const DPA = lazy(() => import("@/pages/legal/DPA"));
const SampleSOW = lazy(() => import("@/pages/legal/SampleSOW"));
const ChainOfCustodyPolicy = lazy(() => import("@/pages/legal/ChainOfCustodyPolicy"));
const ChainOfCustodyAddendum = lazy(() => import("@/pages/legal/ChainOfCustodyAddendum"));
const TrustCenter = lazy(() => import("@/pages/trust/TrustCenter"));
const VulnerabilityDisclosure = lazy(() => import("@/pages/trust/VulnerabilityDisclosure"));
const Accessibility = lazy(() => import("@/pages/trust/Accessibility"));
const SubmitTicket = lazy(() => import("@/pages/support/SubmitTicket"));
const TicketConfirmation = lazy(() => import("@/pages/support/TicketConfirmation"));
const GenericServicePage = lazy(() => import("@/pages/GenericServicePage"));

// Location pages
const DocumentIndex = lazy(() => import("@/pages/resources/DocumentIndex"));
const LocationsIndex = lazy(() => import("@/pages/locations/LocationsIndex"));
const ChandlerAZ = lazy(() => import("@/pages/locations/ChandlerAZ"));
const PhoenixAZ = lazy(() => import("@/pages/locations/PhoenixAZ"));
const MesaAZ = lazy(() => import("@/pages/locations/MesaAZ"));
const GilbertAZ = lazy(() => import("@/pages/locations/GilbertAZ"));
const TempeAZ = lazy(() => import("@/pages/locations/TempeAZ"));
const ScottsdalAZ = lazy(() => import("@/pages/locations/ScottsdalAZ"));

// Portal pages
const PortalLogin = lazy(() => import("@/pages/portal/PortalLogin"));
const PortalSignedOut = lazy(() => import("@/pages/portal/PortalSignedOut"));
const PortalSignup = lazy(() => import("@/pages/portal/PortalSignup"));
const PortalForgotPassword = lazy(() => import("@/pages/portal/PortalForgotPassword"));
const PortalResetPassword = lazy(() => import("@/pages/portal/PortalResetPassword"));
const PortalDashboard = lazy(() => import("@/pages/portal/PortalDashboard"));
const PortalTickets = lazy(() => import("@/pages/portal/PortalTickets"));
const PortalTicketDetail = lazy(() => import("@/pages/portal/PortalTicketDetail"));
const PortalCreateTicket = lazy(() => import("@/pages/portal/PortalCreateTicket"));
const PortalServices = lazy(() => import("@/pages/portal/PortalServices"));
const PortalInvoices = lazy(() => import("@/pages/portal/PortalInvoices"));
const PortalPayment = lazy(() => import("@/pages/portal/PortalPayment"));
const PortalKB = lazy(() => import("@/pages/portal/PortalKB"));
const PortalStatus = lazy(() => import("@/pages/portal/PortalStatus"));
const AdminRoadmap = lazy(() => import("@/pages/portal/AdminRoadmap"));
const AdminBusinessReviews = lazy(() => import("@/pages/portal/AdminBusinessReviews"));
const AdminStatusNotices = lazy(() => import("@/pages/portal/AdminStatusNotices"));
const PortalLearning = lazy(() => import("@/pages/portal/PortalLearning"));
const PortalChat = lazy(() => import("@/pages/portal/PortalChat"));
const PortalAgent = lazy(() => import("@/pages/portal/PortalAgent"));
const PortalSettings = lazy(() => import("@/pages/portal/PortalSettings"));
const PortalAgreementGate = lazy(() => import("@/pages/portal/PortalAgreementGate"));
const PortalShipCenter = lazy(() => import("@/pages/portal/PortalShipCenter"));
const PortalChainOfCustody = lazy(() => import("@/pages/portal/PortalChainOfCustody"));
const PortalProcurementStore = lazy(() => import("@/pages/portal/PortalProcurementStore"));
const PortalAdvancedForms = lazy(() => import("@/pages/portal/PortalAdvancedForms").then(m => ({ default: m.PortalAdvancedForms })));
const PortalSatisfactionSurvey = lazy(() => import("@/pages/portal/PortalSatisfactionSurvey").then(m => ({ default: m.PortalSatisfactionSurvey })));
const PortalApprovals = lazy(() => import("@/pages/portal/PortalApprovals").then(m => ({ default: m.PortalApprovals })));
const PortalPeople = lazy(() => import("@/pages/portal/PortalPeople").then(m => ({ default: m.PortalPeople })));
const PortalInfrastructure = lazy(() => import("@/pages/portal/PortalInfrastructure").then(m => ({ default: m.PortalInfrastructure })));
const PortalMyQuestionnaires = lazy(() => import("@/pages/portal/PortalMyQuestionnaires"));
const PortalQuestionnaireCalendar = lazy(() => import("@/pages/portal/PortalQuestionnaireCalendar").then(m => ({ default: m.PortalQuestionnaireCalendar })));
const PortalVPN = lazy(() => import("@/pages/portal/PortalVPN"));
const PortalCytracom = lazy(() => import("@/pages/portal/PortalCytracom"));
const PortalFiles = lazy(() => import("@/pages/portal/PortalFiles"));
const PortalOrders = lazy(() => import("@/pages/portal/PortalOrders"));
const PortalMarketplace = lazy(() => import("@/pages/portal/PortalMarketplace"));
const PortalOrderDetail = lazy(() => import("@/pages/portal/PortalOrderDetail"));
const PortalBilling = lazy(() => import("@/pages/portal/PortalBilling"));
const PortalCompany = lazy(() => import("@/pages/portal/PortalCompany"));
const AdminImportPage = lazy(() => import("@/pages/portal/AdminImport").then(m => ({ default: m.AdminImport })));
const AdminAgentsPage = lazy(() => import("@/pages/portal/AdminAgents").then(m => ({ default: m.AdminAgents })));
const AdminOpenAIPage = lazy(() => import("@/pages/portal/AdminOpenAI").then(m => ({ default: m.AdminOpenAI })));
const AdminCompaniesPage = lazy(() => import("@/pages/portal/AdminCompanies").then(m => ({ default: m.AdminCompanies })));
const AdminClientWorkspacePage = lazy(() => import("@/pages/portal/AdminClientWorkspace").then(m => ({ default: m.AdminClientWorkspace })));
const AdminDataSourcesPage = lazy(() => import("@/pages/portal/PortalAdminDataSources").then(m => ({ default: m.PortalAdminDataSources })));
const AdminLoginKnocksPage = lazy(() => import("@/pages/portal/AdminLoginKnocks").then(m => ({ default: m.AdminLoginKnocks })));
const AdminLifecyclePage = lazy(() => import("@/pages/portal/AdminLifecycle").then(m => ({ default: m.AdminLifecycle })));
const AdminContractsPage = lazy(() => import("@/pages/portal/AdminContracts").then(m => ({ default: m.AdminContracts })));
const PortalContracts = lazy(() => import("@/pages/portal/PortalContracts").then(m => ({ default: m.PortalContracts })));
const OrderForm = lazy(() => import("@/pages/portal/OrderForm").then(m => ({ default: m.OrderForm })));
const LeadQuoteWizard = lazy(() => import("@/pages/LeadQuoteWizard"));
const QuoteConfirmation = lazy(() => import("@/pages/QuoteConfirmation"));
const ThankYouSuccess = lazy(() => import("@/pages/ThankYouSuccess"));
const SalesProcess = lazy(() => import("@/pages/portal/SalesProcess"));
const PortalRoadmap = lazy(() => import("@/pages/portal/PortalRoadmap"));
const PortalQBR = lazy(() => import("@/pages/portal/PortalQBR"));
const PortalSelfService = lazy(() => import("@/pages/portal/PortalSelfService"));
const PortalLicenseRequest = lazy(() => import("@/pages/portal/requests/PortalLicenseRequest"));
const PortalLicensing = lazy(() => import("@/pages/portal/PortalLicensing"));
const AdminLicenseBoard = lazy(() => import("@/pages/portal/AdminLicenseBoard"));
const PortalOrganization = lazy(() => import("@/pages/portal/PortalOrganization"));
const PortalRepresentation = lazy(() => import("@/pages/portal/PortalRepresentation"));
const PortalKbArticle = lazy(() => import("@/pages/portal/kb/PortalKbArticle"));
const AdminKb = lazy(() => import("@/pages/portal/kb/AdminKb"));
const AdminOrderRequests = lazy(() => import("@/pages/portal/AdminOrderRequests"));
const PortalServiceRequests = lazy(() => import("@/pages/portal/requests/PortalServiceRequests"));
const PortalHubHelp = lazy(() => import("@/components/portal/shell/PortalHub").then(m => ({ default: m.HelpHub })));
const PortalHubPeopleDevices = lazy(() => import("@/components/portal/shell/PortalHub").then(m => ({ default: m.PeopleDevicesHub })));
const PortalHubBillingContracts = lazy(() => import("@/components/portal/shell/PortalHub").then(m => ({ default: m.BillingContractsHub })));
const PortalHubOrderEquipment = lazy(() => import("@/components/portal/shell/PortalHub").then(m => ({ default: m.OrderEquipmentHub })));
const PortalHubItPlan = lazy(() => import("@/components/portal/shell/PortalHub").then(m => ({ default: m.ItPlanHub })));
const PortalLoanerComputerRequest = lazy(() => import("@/pages/portal/requests/PortalLoanerComputerRequest"));
const PortalReturnComputerRequest = lazy(() => import("@/pages/portal/requests/PortalReturnComputerRequest"));
const PortalMobileRequest = lazy(() => import("@/pages/portal/requests/PortalMobileRequest"));
const PortalRequestBasket = lazy(() => import("@/pages/portal/requests/PortalRequestBasket"));
const PortalServiceRequestDetail = lazy(() => import("@/pages/portal/requests/PortalServiceRequestDetail"));
const ProActiveEcosystemPricing = lazy(() => import("@/pages/ProActiveEcosystemPricing"));
const EcosystemPricing = lazy(() => import("@/pages/EcosystemPricing"));
const EcosystemMatrixOfficial = lazy(() => import("@/pages/EcosystemMatrixOfficial"));
const NetworkPlannerOfficial = lazy(() => import("@/pages/NetworkPlannerOfficial"));
const Ebook = lazy(() => import("@/pages/resources/Ebook"));
const BookingPage = lazy(() => import("@/pages/BookingPage"));
const ContactPage = lazy(() => import("@/pages/Contact"));
const DigeratiHomepage = lazy(() => import("@/pages/DigeratiHomepage").then((m) => ({ default: m.DigeratiHomepage })));

// Homepage versions: a frozen, reachable copy of every homepage the site has
// had or is considering (client/src/pages/versions/README.md). Reference only.
const DesignSystem = lazy(() => import("@/pages/DesignSystem"));
const VersionsIndex = lazy(() => import("@/pages/versions/VersionsIndex"));
const VersionTwoForward = lazy(() => import("@/pages/versions/VersionTwoForward"));
const HomepageV1 = lazy(() => import("@/pages/versions/v1/DigeratiHomepage").then((m) => ({ default: m.DigeratiHomepage })));
const ExperienceInSite = lazy(() => import("@/pages/ExperienceInSite"));
const HomepageV3 = lazy(() => import("@/pages/versions/v3/DigeratiHomepage").then((m) => ({ default: m.DigeratiHomepage })));
const HomepageV4 = lazy(() => import("@/pages/versions/v4/HomepageV4"));
const HomepageV5 = lazy(() => import("@/pages/versions/v5/HomepageV5"));
const HomepageV6 = lazy(() => import("@/pages/versions/v6/HomepageV6"));
const HomepageV7 = lazy(() => import("@/pages/versions/v7/HomepageV7"));
const HomepageV2 = lazy(() => import("@/approved/Homepage"));
const HomeClassic = lazy(() => import("@/pages/concepts/HomeClassic"));
const HomepageV9 = lazy(() => import("@/pages/versions/v9/HomepageV9"));
const HomepageV10 = lazy(() => import("@/pages/versions/v10/HomepageV10"));
const HomeChapters = lazy(() => import("@/pages/concepts/HomeChapters").then((m) => ({ default: m.HomeChapters })));
const HomeMesh = lazy(() => import("@/pages/concepts/HomeMesh").then((m) => ({ default: m.HomeMesh })));
const MascotsConcept = lazy(() => import("@/pages/concepts/MascotsConcept").then((m) => ({ default: m.MascotsConcept })));

const WarehouseGate = lazy(() => import("@/pages/store/WarehouseGate"));
const PublicStoreCheckout = lazy(() => import("@/pages/store/PublicStoreCheckout"));
// Question-led store guide. Off unless the build sets VITE_STORE_GUIDE; not linked from /store yet.
const StoreGuide = lazy(() => import("@/pages/store/StoreGuide"));
const STORE_GUIDE_ON = storeGuideEnabled(import.meta.env);
const StoreBuildout = lazy(() => import("@/pages/store/StoreBuildout"));
const StoreApp = lazy(() => import("@/pages/store/StoreApp"));
// Review copies: the previous store (/store-old) and today's Store App update (/store-v3). Both noindex.
const StoreAppV3 = lazy(() => import("@/pages/store/v3/StoreApp"));
const StoreCheckoutTechPoints = lazy(() => import("@/pages/store/StoreCheckoutTechPoints"));
const ReviewNoIndex = lazy(() => import("@/components/ReviewNoIndex"));
const STORE_BUILDOUT_ON = storeBuildoutEnabled(import.meta.env);
const StorePay = lazy(() => import("@/pages/store/StorePay"));
const StorePayComplete = lazy(() => import("@/pages/store/StorePayComplete"));

// Internal DE sales pages were removed from the public bundle for security.
// They now live behind authentication in the Intelligence Hub (techsales).

import { servicePageData, industryPageData, supportPageData } from "@/pages/routes/servicePages";

function Router() {
  if (!isAnalyticsDocumentContextCurrent()) return null;
  return (
    <Switch>
      {/* Approved public homepage. The previous homepage is kept at /concepts/home-classic (noindex). */}
      <Route path="/" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <HomepageV2 />
        </Suspense>
      )} />

      {/* Concept: dark-first premium homepage (Exploration, 2026-10-19) - review only, noindex, not in navigation */}
      <Route path="/concepts/home-chapters" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <HomeChapters />
        </Suspense>
      )} />

      {/* Concept: the homepage before Homepage v2 (Exploration, 2026-10-23) - review only, noindex, not in navigation */}
      <Route path="/concepts/home-classic" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <HomeClassic />
        </Suspense>
      )} />

      {/* Concept: the live homepage and /concepts/home-chapters meshed (Exploration, 2026-10-21) - review only, noindex, not in navigation */}
      <Route path="/concepts/home-mesh" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <HomeMesh />
        </Suspense>
      )} />

      {/* Concept: Dex and Rati mascots (Exploration, 2026-10-21) - review only, noindex, not in navigation */}
      <Route path="/concepts/mascots" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <MascotsConcept />
        </Suspense>
      )} />

      {/* Experience v1 in the site's own chrome â€” review only, noindex, not in navigation */}
      <Route path="/experience" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ExperienceInSite />
        </Suspense>
      )} />

      {/* Living styleguide: generated from code, reference only, noindex, not in navigation */}
      <Route path="/design-system" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <DesignSystem />
        </Suspense>
      )} />

      {/* Homepage versions â€” reference archive, noindex, not in navigation */}
      <Route path="/versions" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <VersionsIndex />
        </Suspense>
      )} />
      <Route path="/version-1" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <VersionFrame n={1}>
            <HomepageV1 />
          </VersionFrame>
        </Suspense>
      )} />
      <Route path="/version-2" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <VersionTwoForward />
        </Suspense>
      )} />
      <Route path="/version-3" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <VersionFrame n={3}>
            <HomepageV3 />
          </VersionFrame>
        </Suspense>
      )} />
      <Route path="/version-4" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <VersionFrame n={4}>
            <HomepageV4 />
          </VersionFrame>
        </Suspense>
      )} />
      <Route path="/version-5" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <VersionFrame n={5}>
            <HomepageV5 />
          </VersionFrame>
        </Suspense>
      )} />

      <Route path="/version-6" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <VersionFrame n={6}>
            <HomepageV6 />
          </VersionFrame>
        </Suspense>
      )} />
      {/* Joe, 2026-10-03: the previous homepage, kept as a noindex reference after Version 8 replaced it at /. */}
      <Route path="/version-0" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <VersionFrame n={0}>
            <DigeratiHomepage structuredData={false} />
          </VersionFrame>
        </Suspense>
      )} />
      <Route path="/version-7" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <VersionFrame n={7}>
            <HomepageV7 />
          </VersionFrame>
        </Suspense>
      )} />
      {/* Version 8 is the homepage now; the server answers /version-8 with a 301 to /. */}
      <Route path="/version-8" component={() => <Redirect to="/" replace />} />
      {/* Version 9: Version 8 with the Signal Thread section backgrounds. Preview only; Joe decides whether it replaces /. */}
      <Route path="/version-9" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <VersionFrame n={9}>
            <HomepageV9 />
          </VersionFrame>
        </Suspense>
      )} />
      {/* Version 10: Version 8 with the scene story (one evolving scene behind the opening chapters). Preview only. */}
      <Route path="/version-10" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <VersionFrame n={10}>
            <HomepageV10 />
          </VersionFrame>
        </Suspense>
      )} />

      {/* Solutions Pages */}
      <Route path="/solutions" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <SolutionsIndex />
        </Suspense>
      )} />
      <Route path="/solutions/managed-it-support" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ManagedITSupport />
        </Suspense>
      )} />
      <Route path="/solutions/managed-workplace" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ManagedWorkplace />
        </Suspense>
      )} />
      <Route path="/solutions/backup-disaster-recovery" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <BackupDisasterRecovery />
        </Suspense>
      )} />
      <Route path="/solutions/ProActive-Ecosystem-Packages">{() => <Redirect to="/solutions/proactive-ecosystem" />}</Route>
      <Route path="/solutions/proactive-ecosystem-packages">{() => <Redirect to="/solutions/proactive-ecosystem" />}</Route>
      <Route path="/solutions/proactive-ecosystem" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ProActiveEcosystemPage />
        </Suspense>
      )} />
      <Route path="/solutions/proactive-it-ecosystem" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ProActiveITEcosystemPage />
        </Suspense>
      )} />
      <Route path="/solutions/proactive-office-ecosystem" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ProActiveOfficeEcosystemPage />
        </Suspense>
      )} />
      <Route path="/solutions/proactive-business-ecosystem" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ProActiveBusinessEcosystemPage />
        </Suspense>
      )} />
      <Route path="/solutions/proactive-enterprise-ecosystem" component={() => (
        <ErrorBoundary>
          <Suspense fallback={<PageLoadingSkeleton />}>
            <ProActiveEnterpriseEcosystemPage />
          </Suspense>
        </ErrorBoundary>
      )} />
      <Route path="/solutions/standalone-services" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <StandaloneServices />
        </Suspense>
      )} />
      <Route path="/solutions/co-managed-it" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <CoManagedIT />
        </Suspense>
      )} />
      <Route path="/solutions/efficiency-before-ai" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <EfficiencyBeforeAI />
        </Suspense>
      )} />
      {/* Mirror the top-level server redirect when visitors follow a client-side link. */}
      <Route path="/solutions/business-needs">{() => <Redirect to="/store" replace />}</Route>
      <Route path="/store/solutions">{() => <Redirect to="/store" replace />}</Route>
      <Route path="/store/order">{() => <Redirect to="/store" replace />}</Route>
      <Route path="/store/solution/submitted">{() => <Redirect to="/store/solution" replace />}</Route>
      <Route path="/store/solution/submitted/:reference" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <SolutionSubmitted />
        </Suspense>
      )} />
      <Route path="/store/solutions/:family" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <BusinessNeedsFamily />
        </Suspense>
      )} />
      <Route path="/store/solution" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PublicStoreCheckout />
        </Suspense>
      )} />
      <Route path="/store/build" component={() =>
        STORE_BUILDOUT_ON ? (
          <Suspense fallback={<PageLoadingSkeleton />}>
            <StoreBuildout />
          </Suspense>
        ) : (
          <Redirect to="/store" />
        )
      } />
      <Route path="/store/guide" component={() =>
        // One guided flow: with the build-out on, the older guide hands over to it.
        STORE_BUILDOUT_ON ? (
          <Redirect to="/store" />
        ) : STORE_GUIDE_ON ? (
          <Suspense fallback={<PageLoadingSkeleton />}>
            <StoreGuide />
          </Suspense>
        ) : (
          <Redirect to="/store" />
        )
      } />
      <Route path="/store/pay/complete" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <StorePayComplete />
        </Suspense>
      )} />
      <Route path="/store/pay" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <StorePay />
        </Suspense>
      )} />
      <Route path="/store/checkout" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PublicStoreCheckout />
        </Suspense>
      )} />
      {/* Review only, noindex: the previous Business Needs store, as it was before the Store App. */}
      <Route path="/store-old" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ReviewNoIndex />
          <BusinessNeedsIndex />
        </Suspense>
      )} />
      {/* Review only, noindex: today's Store App update with the horizontal white reason cards. */}
      <Route path="/store-v3/checkout" component={() => (
        <ErrorBoundary>
          <StoreCheckoutTechPoints />
        </ErrorBoundary>
      )} />
      <Route path="/store-v3" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ReviewNoIndex />
          <StoreAppV3 />
        </Suspense>
      )} />
      <Route path="/store" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <StoreApp />
        </Suspense>
      )} />
      <Route path="/solutions/request" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <SolutionRequest />
        </Suspense>
      )} />
      {Object.entries(servicePageData).filter(([key]) => !['managed-workplace', 'backup-disaster-recovery', 'co-managed-it', 'managed-it-support', 'ProActive-Ecosystem-Packages'].includes(key)).map(([key, data]) => (
        <Route key={key} path={`/solutions/${key}`} component={() => (
          <Suspense fallback={<PageLoadingSkeleton />}>
            <GenericServicePage {...data} serviceKey={key} canonical={`/solutions/${key}`} />
          </Suspense>
        )} />
      ))}
      
      <Route path="/internal/warehouse/*" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <WarehouseGate />
        </Suspense>
      )} />
      <Route path="/internal/warehouse" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <WarehouseGate />
        </Suspense>
      )} />
      
      {/* Services Pages */}
      <Route path="/services/ucaas" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <UCaaS />
        </Suspense>
      )} />
      
      {/* Industries Pages */}
      <Route path="/industries" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <IndustriesIndex />
        </Suspense>
      )} />
      <Route path="/industries/healthcare" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Healthcare />
        </Suspense>
      )} />
      <Route path="/industries/accounting-finance" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Accounting />
        </Suspense>
      )} />
      <Route path="/industries/law-firms" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <LawFirms />
        </Suspense>
      )} />
      <Route path="/industries/real-estate" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <RealEstate />
        </Suspense>
      )} />
      <Route path="/industries/nonprofits" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Nonprofits />
        </Suspense>
      )} />
      <Route path="/industries/animal-hospitals" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AnimalHospitals />
        </Suspense>
      )} />
      {Object.entries(industryPageData).map(([key, data]) => (
        <Route key={key} path={`/industries/${key}`} component={() => (
          <Suspense fallback={<PageLoadingSkeleton />}>
            <GenericServicePage {...data} serviceKey={key} canonical={`/industries/${key}`} />
          </Suspense>
        )} />
      ))}
      
      {/* The Digerati Box â€” marketing core, deliberately NOT under /resources
          so it does not inherit the Journal colour lock. */}
      <Route path="/the-box" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <TheBox />
        </Suspense>
      )} />

      {/* Live sessions: public webinars only (client/src/data/deEvents.ts).
          The internal operating calendar lives in docs/marketing/. */}
      <Route path="/events" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <EventsIndex />
        </Suspense>
      )} />
      <Route path="/events/:slug" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <EventSession />
        </Suspense>
      )} />

      {/* Resources Pages */}
      <Route path="/resources/checklists">{() => <DocumentIndex type="checklist" />}</Route>
      <Route path="/resources/reports">{() => <DocumentIndex type="report" />}</Route>
      <Route path="/resources" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ResourcesIndex />
        </Suspense>
      )} />
      <Route path="/resources/case-studies/:slug" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <CaseStudyDetail />
        </Suspense>
      )} />
      <Route path="/resources/case-studies" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <CaseStudies />
        </Suspense>
      )} />
      <Route path="/resources/blog" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Blog />
        </Suspense>
      )} />
      <Route path="/resources/blog/:slug" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <BlogPost />
        </Suspense>
      )} />
      <Route path="/resources/cyber-facts" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <CyberFacts />
        </Suspense>
      )} />
      <Route path="/resources/ebook/defending-digital-realm" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Ebook />
        </Suspense>
      )} />
      <Route path="/resources/security-updates" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <SecurityUpdates />
        </Suspense>
      )} />
      <Route path="/resources/videos" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Videos />
        </Suspense>
      )} />
      <Route path="/resources/security-checklist" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <SecurityChecklist />
        </Suspense>
      )} />
      <Route path="/resources/datasheets" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Datasheets />
        </Suspense>
      )} />
      <Route path="/resources/downtime-calculator" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <DowntimeCalculator />
        </Suspense>
      )} />
      {/* About Pages */}
      <Route path="/about/mission">{() => <Redirect to="/about/mission-values" />}</Route>
      <Route path="/about/mission-values" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <MissionValues />
        </Suspense>
      )} />
      <Route path="/about/team" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Team />
        </Suspense>
      )} />
      <Route path="/about/compliance" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Compliance />
        </Suspense>
      )} />
      <Route path="/support">{() => <Redirect to="/about/support" replace />}</Route>
      <Route path="/about/support" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <SupportPage />
        </Suspense>
      )} />
      <Route path="/about/insurance" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Insurance />
        </Suspense>
      )} />
      <Route path="/about/compliance-certifications" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ComplianceCertifications />
        </Suspense>
      )} />
      <Route path="/about/client-bill-of-rights" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ClientBillOfRights />
        </Suspense>
      )} />
      <Route path="/about/guarantee" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Guarantee />
        </Suspense>
      )} />
      <Route path="/about/21-questions" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <TwentyOneQuestions />
        </Suspense>
      )} />
      <Route path="/about/press" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Press />
        </Suspense>
      )} />
      
      {/* Support Pages */}
      <Route path="/support/ticket-confirmation" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <TicketConfirmation />
        </Suspense>
      )} />
      <Route path="/support/submit-ticket" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <SubmitTicket />
        </Suspense>
      )} />
      <Route path="/support/knowledge-base" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <KnowledgeBase />
        </Suspense>
      )} />
      <Route path="/help-desk" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <HelpDesk />
        </Suspense>
      )} />
      <Route path="/solutions/switching-it-providers" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <SwitchingProviders />
        </Suspense>
      )} />
      <Route path="/support/remote-support" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <RemoteSupport />
        </Suspense>
      )} />
      <Route path="/support/pay-invoice" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PayInvoice />
        </Suspense>
      )} />
      {Object.entries(supportPageData).map(([key, data]) => (
        <Route key={key} path={`/support/${key}`} component={() => (
          <Suspense fallback={<PageLoadingSkeleton />}>
            <GenericServicePage {...data} canonical={`/support/${key}`} />
          </Suspense>
        )} />
      ))}
      
      <Route path="/privacy">{() => <Redirect to="/legal/privacy-policy" />}</Route>
      <Route path="/terms">{() => <Redirect to="/legal/terms-of-use" />}</Route>

      {/* Legal Pages */}
      <Route path="/legal/privacy-policy" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PrivacyPolicy />
        </Suspense>
      )} />
      <Route path="/legal/terms-of-use" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <TermsOfUse />
        </Suspense>
      )} />
      <Route path="/legal/sms-terms" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <SmsTerms />
        </Suspense>
      )} />
      <Route path="/legal/msa" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <MSA />
        </Suspense>
      )} />
      {/* Invoice Terms and the version archive. /legal/msa is the full MSA; its earlier summary lives in the archive. */}
      <Route path="/legal/invoice-terms" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <InvoiceTerms />
        </Suspense>
      )} />
      <Route path="/legal/archive" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <LegalArchive />
        </Suspense>
      )} />
      <Route path="/legal/sla" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <SLA />
        </Suspense>
      )} />
      <Route path="/legal/aup" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AUP />
        </Suspense>
      )} />
      <Route path="/legal/dpa" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <DPA />
        </Suspense>
      )} />
      <Route path="/legal/sample-sow" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <SampleSOW />
        </Suspense>
      )} />
      <Route path="/legal/chain-of-custody" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ChainOfCustodyPolicy />
        </Suspense>
      )} />
      <Route path="/legal/chain-of-custody-addendum" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ChainOfCustodyAddendum />
        </Suspense>
      )} />
      
      {/* Trust Pages */}
      <Route path="/trust">{() => <Redirect to="/trust/trust-center" />}</Route>
      <Route path="/trust/trust-center" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <TrustCenter />
        </Suspense>
      )} />
      <Route path="/trust/vulnerability-disclosure" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <VulnerabilityDisclosure />
        </Suspense>
      )} />
      <Route path="/trust/accessibility" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Accessibility />
        </Suspense>
      )} />
      
      {/* Location Pages */}
      <Route path="/locations" component={LocationsIndex} />
      <Route path="/locations/chandler-az" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ChandlerAZ />
        </Suspense>
      )} />
      <Route path="/locations/phoenix-az" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PhoenixAZ />
        </Suspense>
      )} />
      <Route path="/locations/mesa-az" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <MesaAZ />
        </Suspense>
      )} />
      <Route path="/locations/gilbert-az" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <GilbertAZ />
        </Suspense>
      )} />
      <Route path="/locations/tempe-az" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <TempeAZ />
        </Suspense>
      )} />
      <Route path="/locations/scottsdale-az" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ScottsdalAZ />
        </Suspense>
      )} />
      
      {/* Short portal aliases (bookmarks / mistyped URLs) */}
      <Route path="/login">
        <Redirect to="/portal/login" />
      </Route>
      <Route path="/signup">
        <Redirect to="/portal/signup" />
      </Route>

      {/* Portal root redirect */}
      <Route path="/portal">
        <Redirect to="/portal/login" />
      </Route>

      {/* Portal Pages */}
      <Route path="/portal/login" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalLogin />
        </Suspense>
      )} />
      <Route path="/portal/signed-out" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalSignedOut />
        </Suspense>
      )} />
      <Route path="/portal/signup" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalSignup />
        </Suspense>
      )} />
      <Route path="/portal/forgot-password" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalForgotPassword />
        </Suspense>
      )} />
      <Route path="/portal/reset-password" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalResetPassword />
        </Suspense>
      )} />
      <Route path="/portal/dashboard" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalDashboard />
        </Suspense>
      )} />
      {/* Target-menu hubs (lane A: merged routes stay mounted at their own paths) */}
      <Route path="/portal/help" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalHubHelp />
        </Suspense>
      )} />
      <Route path="/portal/people-devices" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalHubPeopleDevices />
        </Suspense>
      )} />
      <Route path="/portal/billing-contracts" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalHubBillingContracts />
        </Suspense>
      )} />
      <Route path="/portal/order-equipment" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalHubOrderEquipment />
        </Suspense>
      )} />
      <Route path="/portal/it-plan" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalHubItPlan />
        </Suspense>
      )} />
      <Route path="/portal/tickets" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalTickets />
        </Suspense>
      )} />
      <Route path="/portal/tickets/create" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalCreateTicket />
        </Suspense>
      )} />
      <Route path="/portal/tickets/new" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalCreateTicket />
        </Suspense>
      )} />
      <Route path="/portal/tickets/:id" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalTicketDetail />
        </Suspense>
      )} />
      <Route path="/portal/services" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalServices />
        </Suspense>
      )} />
      <Route path="/portal/files" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalFiles />
        </Suspense>
      )} />
      <Route path="/portal/invoices" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalInvoices />
        </Suspense>
      )} />
      <Route path="/portal/orders" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalOrders />
        </Suspense>
      )} />
      <Route path="/portal/orders/:id" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalOrderDetail />
        </Suspense>
      )} />
      <Route path="/portal/invoices/:id/pay" component={({ params }) => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalPayment invoiceId={params.id || ""} />
        </Suspense>
      )} />
      <Route path="/portal/kb" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalKB />
        </Suspense>
      )} />
      <Route path="/portal/status" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalStatus />
        </Suspense>
      )} />
      <Route path="/portal/learning" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalLearning />
        </Suspense>
      )} />
      <Route path="/portal/chat" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalChat />
        </Suspense>
      )} />
      <Route path="/portal/agent" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalAgent />
        </Suspense>
      )} />
      <Route path="/portal/agreement-gate" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalAgreementGate />
        </Suspense>
      )} />
      <Route path="/agreement-gate">{() => <Redirect to="/portal/agreement-gate" replace />}</Route>
      <Route path="/portal/settings" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalSettings />
        </Suspense>
      )} />
      <Route path="/portal/billing" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalBilling />
        </Suspense>
      )} />
      <Route path="/portal/company" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalCompany />
        </Suspense>
      )} />
      <Route path="/portal/ship-center" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalShipCenter />
        </Suspense>
      )} />
      <Route path="/portal/procurement" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalProcurementStore />
        </Suspense>
      )} />
      <Route path="/portal/marketplace" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalMarketplace />
        </Suspense>
      )} />
      <Route path="/portal/forms" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalAdvancedForms />
        </Suspense>
      )} />
      <Route path="/portal/surveys" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalSatisfactionSurvey />
        </Suspense>
      )} />
      <Route path="/portal/approvals" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalApprovals />
        </Suspense>
      )} />
      <Route path="/portal/people" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalPeople />
        </Suspense>
      )} />
      <Route path="/portal/infrastructure" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalInfrastructure />
        </Suspense>
      )} />
      <Route path="/portal/vpn">{() => <Redirect to="/portal/connect-to-office" replace />}</Route>
      <Route path="/portal/connect-to-office" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalVPN />
        </Suspense>
      )} />
      <Route path="/portal/cytracom" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalCytracom />
        </Suspense>
      )} />
      <Route path="/portal/questionnaires" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalQuestionnaireCalendar />
        </Suspense>
      )} />
      <Route path="/portal/admin/status" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminStatusNotices />
        </Suspense>
      )} />
      <Route path="/portal/admin/business-reviews" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminBusinessReviews />
        </Suspense>
      )} />
      <Route path="/portal/admin/roadmap" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminRoadmap />
        </Suspense>
      )} />
      <Route path="/portal/my-questionnaires" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalMyQuestionnaires />
        </Suspense>
      )} />
      <Route path="/portal/admin/import" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminImportPage />
        </Suspense>
      )} />
      <Route path="/portal/admin/agents" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminAgentsPage />
        </Suspense>
      )} />
      <Route path="/portal/admin/openai" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminOpenAIPage />
        </Suspense>
      )} />
      <Route path="/portal/admin/license-board" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminLicenseBoard />
        </Suspense>
      )} />
      <Route path="/portal/admin/companies" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminCompaniesPage />
        </Suspense>
      )} />
      <Route path="/portal/admin/clients/:id" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminClientWorkspacePage />
        </Suspense>
      )} />
      <Route path="/portal/admin/data-sources" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminDataSourcesPage />
        </Suspense>
      )} />
      <Route path="/portal/admin/login-knocks" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminLoginKnocksPage />
        </Suspense>
      )} />
      <Route path="/portal/admin/lifecycle" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminLifecyclePage />
        </Suspense>
      )} />
      <Route path="/portal/admin/contracts" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminContractsPage />
        </Suspense>
      )} />
      <Route path="/portal/contracts" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalContracts />
        </Suspense>
      )} />
      <Route path="/portal/custody" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalChainOfCustody />
        </Suspense>
      )} />
      <Route path="/portal/order-form" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <OrderForm />
        </Suspense>
      )} />
      <Route path="/portal/sales-process" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <SalesProcess />
        </Suspense>
      )} />
      <Route path="/portal/roadmap" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalRoadmap />
        </Suspense>
      )} />
      <Route path="/portal/qbr" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalQBR />
        </Suspense>
      )} />
      <Route path="/portal/self-service" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalSelfService />
        </Suspense>
      )} />
      <Route path="/portal/requests" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalServiceRequests />
        </Suspense>
      )} />
      <Route path="/portal/requests/loaner-computer" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalLoanerComputerRequest />
        </Suspense>
      )} />
      <Route path="/portal/requests/return-computer" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalReturnComputerRequest />
        </Suspense>
      )} />
      <Route path="/portal/requests/mobile" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalMobileRequest />
        </Suspense>
      )} />
      <Route path="/portal/requests/license" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalLicenseRequest />
        </Suspense>
      )} />
      <Route path="/portal/organization" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalOrganization />
        </Suspense>
      )} />
      <Route path="/portal/representation" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalRepresentation />
        </Suspense>
      )} />
      <Route path="/portal/licensing" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalLicensing />
        </Suspense>
      )} />
      <Route path="/portal/kb/:number" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalKbArticle />
        </Suspense>
      )} />
      <Route path="/portal/admin/order-requests" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminOrderRequests />
        </Suspense>
      )} />
      <Route path="/portal/admin/kb" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <AdminKb />
        </Suspense>
      )} />
      <Route path="/portal/requests/basket" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalRequestBasket />
        </Suspense>
      )} />
      <Route path="/portal/requests/:id" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PortalServiceRequestDetail />
        </Suspense>
      )} />
      
      {/* Lead Quote */}
      <Route path="/quote-wizard" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <LeadQuoteWizard />
        </Suspense>
      )} />
      <Route path="/quote-confirmation" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <QuoteConfirmation />
        </Suspense>
      )} />
      <Route path="/thank-you-success-page" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ThankYouSuccess />
        </Suspense>
      )} />
      
      {/* ProActive Ecosystem Pricing */}
      {/* /pricing is canonical; the server 301s /proactive-ecosystem-pricing (server/marketingRedirects.ts). */}
      <Route path="/proactive-ecosystem-pricing">{() => <Redirect to="/pricing" />}</Route>
      <Route path="/pricing" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ProActiveEcosystemPricing />
        </Suspense>
      )} />
      
      {/* Ecosystem Pricing - Service Matrix */}
      <Route path="/ecosystem-pricing" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <EcosystemPricing />
        </Suspense>
      )} />
      
      <Route path="/de-ecosystem-matrix-offical" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <EcosystemMatrixOfficial />
        </Suspense>
      )} />
      <Route path="/official-network-planner" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <NetworkPlannerOfficial />
        </Suspense>
      )} />
      
      <Route path="/book" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <BookingPage />
        </Suspense>
      )} />

      {/* Legacy / shorthand URLs â†’ canonical routes */}
      <Route path="/assessment">{() => <Redirect to="/book" />}</Route>
      <Route path="/contact" component={() => (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <ContactPage />
        </Suspense>
      )} />
      <Route path="/case-studies">{() => <Redirect to="/resources/case-studies" />}</Route>
      {/* Guessed URLs: the server 301s these (server/marketingRedirects.ts); the SPA mirrors it for in-app links. */}
      <Route path="/about">{() => <Redirect to="/about/mission-values" />}</Route>
      <Route path="/services">{() => <Redirect to="/solutions" />}</Route>
      <Route path="/services/proactive">{() => <Redirect to="/solutions/proactive-ecosystem" replace />}</Route>
      <Route path="/services/standalone">{() => <Redirect to="/solutions/standalone-services" replace />}</Route>
      <Route path="/services/co-managed-it">{() => <Redirect to="/solutions/co-managed-it" replace />}</Route>
      <Route path="/solutions/endpoint-management">{() => <Redirect to="/solutions/threat-detection" />}</Route>
      <Route path="/solutions/identity-management">{() => <Redirect to="/solutions/unified-security" />}</Route>
      <Route path="/solutions/email-security">{() => <Redirect to="/solutions/security-operations" />}</Route>

      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

/*
 * Page families keep one hue of their own. It only ever colours topical
 * signals â€” eyebrows, glyphs, chips, inline links â€” while the field, type,
 * spacing and primary CTA stay identical sitewide. Anything unlisted inherits
 * the brand magenta default.
 */
const ACCENT_BY_PREFIX: ReadonlyArray<readonly [string, string]> = [
  ["/internal/warehouse", "electric"],
  ["/store", "electric"],
  // The Store's contact step keeps the Store's channel (source of truth Â§16.1).
  ["/solutions/request", "electric"],
  ["/support", "cyan"],
  ["/resources/blog", "amber"],
];

function accentFor(location: string): string | undefined {
  const match = ACCENT_BY_PREFIX.find(([prefix]) => location.startsWith(prefix));
  return match?.[1];
}

function AppContent() {
  useGlobalShortcuts();
  const [location] = useLocation();
  useStoreChromeGestures(location);
  usePublicNavigation(location);
  const isPortal = location.startsWith("/portal");
  const isHome = location === "/";
  // / (Version 8), /version-0 (the previous homepage), /version-7, /version-9 and /version-10 mount their own bottom bar.
  const ownsBottomBar = isHome || location === "/version-0" || location === "/version-7" || location === "/version-9" || location === "/version-10" || location === "/concepts/home-chapters" || location === "/concepts/home-mesh" || location === "/concepts/home-classic";
  const hideDoor2HelpDock = isDoor2Path(location) && location.split("?")[0] !== "/store";
  const hideWarehouseChrome = isWarehousePath(location);
  const accent = isPortal ? undefined : accentFor(location);
  const studioPath = location.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  const isStoreApp = studioPath === "/store" || studioPath === "/store-v3" || studioPath === "/store-v3/checkout";

  useEffect(() => {
    document.documentElement.classList.toggle("de-marketing-canvas", !isPortal && !isStoreApp);
    return () => document.documentElement.classList.remove("de-marketing-canvas");
  }, [isPortal, isStoreApp]);

  return (
    <AnnouncerProvider>
      <DefaultCanonical />
      <SkipToContent />
      {!isStoreApp && <ScrollProgress />}
      <div
        id="app-canvas"
        data-accent={accent}
        data-studio={studioFor(location)}
        data-studio-path={isPortal && studioPath !== "/portal/login" ? undefined : studioPath}
        className={isPortal || isStoreApp ? undefined : "de-site-canvas"}
      >
        <Suspense fallback={<PageLoadingSkeleton />}>
          <PageStyles page={isStoreApp ? undefined : studioFor(location)} path={studioPath} />
          <Router />
        </Suspense>
      </div>
      {!isStoreApp && <MarketingChrome />}
      {!isStoreApp && !ownsBottomBar && !hideDoor2HelpDock && !hideWarehouseChrome && <SiteBottomBar />}
      {/* Public pages already have navigation and contextual calls to action. */}
      {!studioFor(location) && <StickyCTABar />}
      <CookieConsentBanner />
      <StagingReviewBadge />
    </AnnouncerProvider>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <HelmetProvider>
        <QueryClientProvider client={queryClient}>
          <BookingProvider>
            <TooltipProvider>
              <Toaster />
              <BookingModal />
              <AppContent />
            </TooltipProvider>
          </BookingProvider>
        </QueryClientProvider>
      </HelmetProvider>
    </ErrorBoundary>
  );
}

export default App;

