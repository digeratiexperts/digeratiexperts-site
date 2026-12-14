import { portalCompanyProfile } from "./portalCompanyProfile";
import { registerPortalOpenAIRoutes } from "./portalOpenAIRoutes";
import {
  clientSignInStep,
  zohoCallbackSignInStep,
  type PortalMfaMethod,
  MFA_ENROLL_REQUIRED_CODE,
  MFA_ENROLL_REQUIRED_MESSAGE,
} from "./portalClientMfaPolicy";
import express, { type Express, type Request, type Response, NextFunction } from "express";
import { storage } from "./storage";
import {
  isTokenRevoked,
  issuedBeforeCutoff,
  revocationsReady,
  cutoffNow,
  revokeToken,
  loadRevokedSessions,
} from "./portalSessionRevocation";
import {
  issueAuthToken,
  consumeAuthToken,
  releaseAuthToken,
  hasFreshAuthToken,
  EMAIL_VERIFICATION_TTL_MS,
  PASSWORD_RESET_TTL_MS,
} from "./portalAuthTokens";
import { durableMutationGate } from "./durableMutationGate";
import { buildCompanyMetrics } from "./adminCompanyMetrics";
import { randomBytes, randomInt, createHash, timingSafeEqual } from "crypto";
import rateLimit from "express-rate-limit";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { registerObjectStorageRoutes, ObjectStorageService } from "./replit_integrations/object_storage";
import { zohoClient, zohoDeskService, zohoCRMService, zohoBillingService } from "./zoho";
import { websiteLeadTaxonomy } from "./zoho/leadTaxonomy";
import { zohoProductHealth } from "./zoho/zohoHealth";
import { createZohoConnectHandlers, requireZohoConnectEnabled } from "./zohoConnectRoutes";
import { describeQuoteContext, quoteLeadDescription, sanitizeQuoteContext } from "@shared/quoteContext";
import { followUpHeadline, planLeadFollowUp } from "@shared/leadFollowUp";
import { createQuoteLeadWithCall, normalizeLeadPhone, zohoLeadUrl } from "./quoteLeadCrm";
import { findBackupCodeIndex, generateBackupCodes } from "./portalMfaCrypto";
import { generateTotpSecret, totpKeyUri, verifyTotp } from "./portalTotp";
import {
  publicPasskeyView,
  resolveRpId,
} from "./portalPasskeys";
import { registerPortalPasskeyEnrollmentRoutes } from "./portalPasskeyEnrollmentRoutes";
import { registerPortalPasskeyLoginRoutes, type PortalMfaChallenge } from "./portalPasskeyLoginRoutes";
import { sendStorageUnavailable } from "./storageUnavailableResponse";
import { rejectMissingOrBlockedStoreState, rejectIfStoreStateBlocked, readStateField } from "./storeStateBlocklistGuard";
import { registerPortalDashboardRoute } from "./portalDashboardStats";
import {
  parseZohoTicketId,
  validatePortalTicketUpload,
  PortalTicketUploadError,
} from "./portalTicketUploads";
import { PORTAL_TICKET_MAX_FILE_BYTES } from "@shared/portalTicketFileRules";
import { validatePortalOrderSelection } from "@shared/portalOrderCatalog";
import { THREAT_ATTRIBUTION } from "@shared/threatFeed";
import {
  clearZohoPkceCookie,
  createZohoStartPayload,
  exchangeZohoAuthCode,
  fetchZohoUserInfo,
  getZohoPortalConfig,
  isEmailAllowedForPortalOAuth,
  isMasterPortalEmail,
  portalLoginErrorRedirect,
  portalMfaChallengeRedirect,
  readZohoPkceCookie,
  marketplaceReturnTo,
  setZohoPkceCookie,
  verifyZohoOAuthState,
} from "./portalZohoAuth";
import { verifyTurnstile } from "./middleware/security";
import { csrfOriginGuard, defaultAutoRenewRouteDeps, registerAutoRenewRoutes } from "./autoRenewRoutes";
import { eventBus, EventTypes } from "./eventBus";
import { notificationService, sendEmail } from "./services/notificationService";
import { logger } from "./logger";
import { newPasswordError } from "./passwordBreach";
import { passwordPolicyError, type PasswordContext } from "@shared/passwordPolicy";
import {
  initPortalAuthStore,
  getUser as portalAuthGetUser,
  hasUser as portalAuthHasUser,
  setUser as portalAuthSetUser,
  commitUser as portalAuthCommitUser,
  commitClient as portalAuthCommitClient,
  removeUserKeys as portalAuthRemoveUserKeys,
  listUniqueUsers as portalAuthListUsers,
  getClient as portalAuthGetClient,
  setClient as portalAuthSetClient,
  listClients as portalAuthListClients,
  createProspectClientForUser,
  saveOrderForm,
  PortalPersistenceError,
  updateUserOrgFields,
  ensureInternalMspClient,
} from "./portalAuthStore";
import { annotateTicketOrg, resolveTicketCreateTarget } from "./portalTicketCreate";
import { sendCardDataRejected, sendCardDataRejectedError } from "./pciGuard";
import {
  initPortalChatStore,
  conversationIdForUser,
  listMessages as listLiveChatMessages,
  appendMessage as appendLiveChatMessage,
  ensureWelcomeMessage,
  getChatStoreStatus,
  listSessions as listLiveChatSessions,
  currentSessionId as currentLiveChatSessionId,
} from "./portalChatStore";
import {
  initPortalSurveyStore,
  listSurveysForUser,
  getSurveyById,
  validateAnswers,
  getUserResponseForSurvey,
  submitSurveyResponse,
  getSurveyStoreStatus,
} from "./portalSurveyStore";
import {
  initPortalOrg,
  canInitiateChat,
  canAccessApprovals,
  canManageOrg,
  orgPublicUser,
  listClientUsers,
  listDepartments,
  findUserById,
  validateManagerApproverEmail,
  managerSummaryForUser,
  type OrgUserFields,
} from "./portalOrg";
import { registerPortalDepartmentRoutes } from "./portalDepartmentRoutes";
import { registerPortalTenantFileRoutes } from "./portalTenantFileRoutes";
import { createDbVaultMetaStore, createConfiguredVaultBlobStore, registerClientVaultRoutes } from "./portalClientVault";
import { registerPortalIntegrationStatusRoute } from "./portalIntegrations";
import { registerManualRecordAdminRoutes } from "./portalManualRecords";
import { registerHubServiceRequestStatusRoute, registerServiceRequestRoutes, startHoldSweeper, type ServiceRequestRouteDeps } from "./serviceRequestRoutes";
import { registerRepresentationRoutes } from "./representationRoutes";
import { requireDeSyncAuth } from "./integrations/deSyncAuth";
import { registerPortalAssistRoutes } from "./portalAssistRoutes";
import { registerAgentReleaseRoutes } from "./agentReleaseRoutes";
import { envReleaseSource } from "./agentRelease";
import { registerStatusNoticeRoutes } from "./statusNoticeRoutes";
import { companyHasRoadmap, registerRoadmapRoutes } from "./roadmapRoutes";
import { companyHasPublishedReview, registerBusinessReviewRoutes } from "./businessReviewRoutes";
import { registerQuestionnaireRoutes } from "./questionnaireRoutes";
import { registerLicensingRoutes } from "./licensingRoutes";
import { registerPortalAgreementRoutes } from "./portalAgreementRoutes";
import { registerLicenseBoardRoutes } from "./licenseBoardRoutes";
import { msAssignLicense, msGraphConfigured, msSubscribedSkus } from "./integrations/msGraph";
import { googleAssignLicense, googleLicensingConfigured } from "./integrations/googleLicensing";
import {
  jumpcloudAssociateSoftware,
  jumpcloudConfigured,
  jumpcloudEnsureChocoApp,
  jumpcloudFindSystem,
} from "./integrations/jumpcloud";
import { registerKbRoutes } from "./kbRoutes";
import { registerOrgDirectoryRoutes } from "./orgDirectoryRoutes";
import { registerStoreOrderControlRoutes } from "./storeOrderControls";
import { registerPortalDataSourceRoutes } from "./portalDataSources";
import { registerPortalVpnRoutes } from "./integrations/vpn/routes";
import { registerPortalPhoneRoutes } from "./integrations/phone/routes";
import { registerPortalShippingRoutes } from "./integrations/shipping/routes";
import { registerPortalDeskAgentRoutes } from "./portalDeskAgentRoutes";
import { registerPortalUserInviteRoute } from "./portalUserInvite";
import { canAccessPortalTicket } from "./portalTicketAccess";
import {
  canSeeDeskTicket,
  createDeskTicketSync,
  deskConversationsToComments,
  deskHtmlToText,
  deskTicketToListed,
  mapDeskPriority,
  mapDeskStatus,
  mergePortalAndDeskTickets,
  parseDeskPortalTicketId,
  startDeskTicketSyncWorker,
  ticketInScope,
} from "./portalDeskTickets";
import { createHubTicketClient } from "./integrations/hubTicketClient";
import { SECURE_FIELDS_UNAVAILABLE, registerPortalSecureFieldRoutes } from "./portalSecureFields";
import { hubPriorityFromPortal, type HubTicket } from "./integrations/hubTicketsContract";
import {
  canSeeHubTicket,
  hubAssignedTo,
  hubFailureFields,
  hubIdempotencyKey,
  hubTicketToListed,
  mergePortalAndHubTickets,
  parseHubAssignedTo,
  parseHubPortalTicketId,
  recordTicketReconciliation,
  ticketsSource,
} from "./ticketsSource";
import { RESEND_COOLDOWN_MS } from "./portalVerificationThrottle";
import {
  initPortalApprovals,
  createApprovalRequest,
  listApprovalsForUser,
  getApprovalWithSteps,
  actOnApproval,
  attachFulfillmentTicket,
} from "./portalApprovalsStore";
import {
  initPortalLoginKnocks,
  recordLoginKnock,
  listLoginKnocks,
  summarizeLoginKnocks,
  clientIpFromReq,
  type KnockKind,
} from "./portalLoginKnocksStore";
import {
  initLifecycleOrchestrator,
  lifecycleIntegrationStatus,
  runLifecycle,
  listLifecycleEvents,
  latestLifecycleByEmail,
} from "./lifecycleOrchestrator";
import { buildProvisioningSummary } from "@shared/provisioning";
import {
  buildLearningPayload,
  resolveLearningAudience,
  LEARNING_HUB_DOC_SLUGS,
  LEARNING_LESSONS,
} from "./portalLearningCatalog";
import {
  fetchHubCompanyDocuments,
  fetchHubCompanyOrders,
  fetchHubContractDownload,
  fetchHubRepresentation,
  mayPersistHubAccount,
  persistHubAccountId,
  resolvePortalCompanyName,
  resolvePortalHubAccountId,
} from "./integrations/techSalesClient";
import { registerDeSyncRoutes } from "./integrations/deSyncRoutes";
import { resolveJwtSecret } from "./config/authSecrets";
import { registerRetiredLegacyAuthRoutes } from "./legacyAuthRetired";
import { registerAddressLookupRoutes } from "./addressLookup";
import { registerRetiredLegacyGenericRoutes } from "./legacyGenericRetired";
import { loginRateLimiter, loginKnockRateLimiter, formSubmissionRateLimiter, apiGeneralRateLimiter, paymentRateLimiter } from "./middleware/rateLimiter";
import { actingCompanyId, auditMutation, requirePermission, sendBreakGlassAlert } from "./portalAccess";
import { registerPortalAccessRoutes } from "./portalAccessRoutes";
import {
  accountClassOf,
  can,
  effectiveClientRoles,
  isDeStaff,
  type ClientRole,
  type EntitlementKey,
} from "@shared/permissions";
import { getEntitlements, hasSharedFiles } from "./portalAccessStore";
import { enqueueOutbox } from "./integrations/deSyncStore";
import { COMPANY, PRIMARY_PHONE, hasPublicPhone } from "@shared/companyContact";
import {
  ACCOUNT_MANAGERS,
  DEFAULT_ACCOUNT_MANAGER_ID,
  SALES_DEPARTMENT,
  accountTeamFor,
  isAccountManagerId,
  resolveAccountManager,
} from "@shared/accountManagers";
import { appendSituationToDescription, parseAnonymousSituation } from "@shared/anonymousSituation";
import { canAccessQuote, toClientQuote } from "./storeQuoteAccess";
import { configureHubIdp, getHubIdp } from "./hubIdp/hubIdpRoutes";

/** Assigned account manager + sales department for a prospect/client (default when unassigned). */
function accountTeamForClient(clientId: string | null | undefined) {
  return accountTeamFor(clientId ? portalAuthGetClient(clientId)?.accountManager : null);
}

// Canonical JWT secret — resolved per call so dotenv/env load order cannot
// split signing and verification across different secrets (see config/authSecrets).
const jwtSecret = () => resolveJwtSecret();
const SALT_ROUNDS = 12;

/** HttpOnly JWT cookie — survives localStorage loss; shared across digeratexperts.com hosts. */
const PORTAL_AUTH_COOKIE = "portalAuth";

function portalCookieOptions(maxAgeMs = 24 * 60 * 60 * 1000) {
  const isProd = process.env.NODE_ENV === "production";
  const opts: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax";
    maxAge: number;
    path: string;
    domain?: string;
  } = {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    maxAge: maxAgeMs,
    path: "/",
  };
  // Share session between digeratexperts.com and portal.digeratiexperts.com
  if (isProd) {
    opts.domain = ".digeratiexperts.com";
  }
  return opts;
}

function setPortalAuthCookie(res: Response, token: string, maxAgeMs?: number) {
  res.cookie(PORTAL_AUTH_COOKIE, token, portalCookieOptions(maxAgeMs));
}

function clearPortalAuthCookies(res: Response) {
  const opts = portalCookieOptions();
  res.clearCookie("sessionId", opts);
  res.clearCookie(PORTAL_AUTH_COOKIE, opts);
}

// Utility function for generating IDs
const randomId = () => randomBytes(16).toString('hex');

/** Constant-time string comparison (length-safe) for short secrets like MFA codes. */
function timingSafeStrEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

// HTML-escape user-supplied strings interpolated into server-rendered HTML
// (e.g. the order receipt). CSP allows inline scripts, so escaping is the guard.
const escapeHtml = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Types
interface AuthenticatedRequest extends Request {
  userId?: string;
  user?: any;
}

interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  storeRole?: string;
  clientId?: string | null;
  orgRole?: string | null;
  departmentId?: string | null;
  managerUserId?: string | null;
  isCompanyItContact?: boolean;
  iat?: number;
  exp?: number;
}

// Session store for tracking active sessions with rotation (module-level for authMiddleware access)
export const sessionStore = new Map<string, { userId: string; createdAt: number; lastRotated: number }>();
const SESSION_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

// ========== MIDDLEWARE ==========

type LivePortalRecord = NonNullable<ReturnType<typeof findUserById>>;

function liveRecordUnusable(live: any): boolean {
  return (
    live.disabled ||
    live.status === "disabled" ||
    live.status === "revoked" ||
    live.isActive === false
  );
}

function isLiveDeImpersonation(live: LivePortalRecord, decoded: any): { companyId: string | null; companyName: string | null } | null {
  const role = live.role || "user";
  if (role !== "admin" && role !== "staff") return null;
  return { companyId: decoded?.impersonatingCompanyId || null, companyName: decoded?.impersonatingCompanyName || null };
}

/** The live Portal record is authoritative for authorization and tenancy on every request. */
function attachLivePortalUser(
  req: AuthenticatedRequest,
  live: LivePortalRecord,
  impersonation: { companyId: string | null; companyName: string | null } | null,
) {
  // JWT proves the session; the live Portal record is authoritative for
  // authorization and tenancy on every request.
  const liveRole = live.role || "user";
  const isLiveAdmin = liveRole === "admin";
  // DE staff (role=staff) is a client manager across all companies and uses the
  // same company switcher; the break-glass class is unchanged (lane A D8).
  const isLiveDe = isLiveAdmin || liveRole === "staff";

  req.user = {
    id: live.id,
    email: live.email,
    role: liveRole,
    storeRole:
      (live as any).storeRole ??
      (isLiveAdmin ? "admin" : "public"),
    clientId: live.clientId ?? null,
    /** Client hats for can(); empty = legacy org-role derivation only (lane A). */
    clientRoles: Array.isArray((live as any).clientRoles) ? (live as any).clientRoles : [],
    orgRole:
      live.orgRole ??
      (isLiveAdmin ? "company_it_contact" : "staff"),
    departmentId: live.departmentId ?? null,
    managerUserId: live.managerUserId ?? null,
    isCompanyItContact:
      live.isCompanyItContact ?? isLiveAdmin,
    fullName: live.fullName,
    impersonatingCompanyId: isLiveDe ? impersonation?.companyId || null : null,
    impersonatingCompanyName: isLiveDe ? impersonation?.companyName || null : null,
  };
  req.userId = live.id;
}

/**
 * Hub sign-in (PORTAL_HUB_IDP_ENABLED): the opaque __Host-de_portal session maps
 * to the live site account; the Hub tokens stay on the server.
 */
async function continueWithHubIdentity(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const hub = getHubIdp();
  const resolved = hub ? await hub.resolveSession(req, res) : ({ status: "none" } as const);
  if (resolved.status === "unavailable") {
    return res.status(503).json({ code: "AUTH_NOT_READY", error: "Sign-in is temporarily unavailable. Please try again shortly." });
  }
  if (resolved.status !== "ok") {
    return res.status(401).json({ error: resolved.status === "ended" ? "Session ended. Please log in again." : "Authentication required" });
  }
  const live = findUserById(resolved.siteUser.id);
  if (!live || liveRecordUnusable(live)) {
    return res.status(401).json({ error: "Account disabled or revoked" });
  }
  // A site-side "sign out everywhere" also ends Hub-backed sessions started before it.
  if (issuedBeforeCutoff(Math.floor(resolved.record.createdAt / 1000), (live as any).sessionsValidAfter)) {
    return res.status(401).json({ error: "Session ended. Please log in again." });
  }
  attachLivePortalUser(req, live, null);
  if (!(await auditMutation(req, res))) return;
  return next();
}


// JWT-based auth: Authorization Bearer and/or httpOnly portalAuth cookie
export async function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const bearer =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length).trim()
      : "";
  const cookieToken =
    typeof req.cookies?.[PORTAL_AUTH_COOKIE] === "string"
      ? req.cookies[PORTAL_AUTH_COOKIE]
      : "";
  // Browser sessions are canonical across digeratiexperts.com + portal subdomains.
  // Prefer the shared HttpOnly cookie; Bearer remains a fallback for non-browser/API clients.
  const token = cookieToken || bearer;
  if (!token) {
    return continueWithHubIdentity(req, res, next);
  }
  // Fail closed until the durable revocation set is loaded (#393): checking a
  // token against an empty set would accept one that was logged out.
  if (!revocationsReady()) {
    return res.status(503).json({
      code: "AUTH_NOT_READY",
      error: "Sign-in is temporarily unavailable. Please try again shortly.",
    });
  }
  
  try {
    const decoded = jwt.verify(token, jwtSecret()) as JWTPayload;
    // Bind the token to the identity it was issued for. Every portal token mint
    // carries userId and email from the same record, so an email lookup is only
    // trusted when it resolves to that same userId; otherwise fall back to the
    // userId. Without this, a validly-signed token whose email claim names a
    // different account — e.g. one minted by the legacy /api/auth/register path,
    // which lets the caller pick any email — would resolve to that account and
    // take on its role. An email-changed user still resolves via the userId
    // fallback, because the old email no longer indexes their live record.
    const byEmail = decoded.email ? portalAuthGetUser(decoded.email) : null;
    const live =
      byEmail && byEmail.id === decoded.userId
        ? byEmail
        : decoded.userId
          ? findUserById(decoded.userId)
          : null;
    // Fail closed: a validly-signed JWT for a user with no live record (deleted, never
    // indexed, or a store that has not finished loading) must be denied, not fall back to
    // trusting the token's embedded role/storeRole/clientId claims. See docs/MASTER-GUARDRAILS.md #7-8.
    if (!live) {
      return res.status(401).json({ error: "Account not found. Please log in again." });
    }
    if (
      (live as any).disabled ||
      (live as any).status === "disabled" ||
      (live as any).status === "revoked" ||
      (live as any).isActive === false
    ) {
      return res.status(401).json({ error: "Account disabled or revoked" });
    }

    // Server-side revocation (#242): a logged-out token, or any token issued before the
    // user's sessions-valid-after cutoff (password reset), is dead even though its signature is fine.
    if (isTokenRevoked(token) || issuedBeforeCutoff(decoded.iat, (live as any).sessionsValidAfter)) {
      return res.status(401).json({ error: "Session ended. Please log in again." });
    }

    attachLivePortalUser(req, live, isLiveDeImpersonation(live, decoded));

    // Break-glass / DE staff action audit (lane A): written before the handler so
    // a break-glass action with no audit row does not run.
    if (!(await auditMutation(req, res))) return;
    
    // Optional session validation from cookies
    const sessionId = req.cookies?.sessionId;
    if (sessionId) {
      const session = sessionStore.get(sessionId);
      if (session) {
        // Validate session belongs to same user and hasn't expired
        const now = Date.now();
        if (session.userId === decoded.userId && (now - session.createdAt) < SESSION_EXPIRY_MS) {
          // Session is valid, attach session info
          (req as any).sessionId = sessionId;
          (req as any).sessionValid = true;
        } else {
          // Session expired or user mismatch - remove stale session but allow JWT auth to proceed
          sessionStore.delete(sessionId);
          (req as any).sessionValid = false;
        }
      } else {
        // Session ID present but not found in store - allow JWT auth to proceed
        (req as any).sessionValid = false;
      }
    }
    
    next();
  } catch (e: any) {
    if (e.name === 'TokenExpiredError') {
      return res.status(401).json({ error: "Token expired" });
    }
    res.status(401).json({ error: "Invalid token" });
  }
}

// Store role types for RBAC
export type StoreRole = 'public' | 'prospect' | 'managed' | 'comanaged' | 'admin';

// Role-based access control middleware for store routes
export function requireRole(...allowedRoles: StoreRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const userStoreRole = req.user.storeRole || 'public';
    if (!allowedRoles.includes(userStoreRole as StoreRole)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

// Middleware that requires admin role for portal admin routes.
// Lane A: enforced through the one permission helper (can() → "portal.admin",
// super-admin-only), so behaviour is identical to `role !== 'admin'` before it.
export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!can(req.user, "portal.admin", actingCompanyId(req))) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

function asOrgUser(req: AuthenticatedRequest): OrgUserFields {
  return {
    id: req.user?.id || req.userId || "",
    email: req.user?.email || "",
    fullName: req.user?.fullName || req.user?.email || "",
    role: req.user?.role || "user",
    orgRole: req.user?.orgRole || "staff",
    clientId: req.user?.clientId || null,
    departmentId: req.user?.departmentId || null,
    managerUserId: req.user?.managerUserId || null,
    isCompanyItContact: !!req.user?.isCompanyItContact,
  };
}

function requireChatAccess(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: "Authentication required" });
  if (!canInitiateChat(asOrgUser(req))) {
    return res.status(403).json({
      error: "Live Chat is limited to your company's IT Contact. Submit a ticket or request instead.",
      code: "CHAT_IT_CONTACT_ONLY",
    });
  }
  next();
}

function requireApprovalsAccess(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: "Authentication required" });
  // Staff may view their own submissions; mutating actions check assignee in store
  next();
}

function requireOrgManage(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: "Authentication required" });
  if (!canManageOrg(asOrgUser(req))) {
    return res.status(403).json({ error: "Company IT Contact or DE admin required" });
  }
  next();
}

function buildPortalJwtClaims(user: any, storeRole: StoreRole) {
  return {
    userId: user.id,
    email: user.email,
    role: user.role,
    storeRole,
    clientId: user.clientId || null,
    orgRole: user.orgRole || (user.role === "admin" ? "company_it_contact" : "staff"),
    departmentId: user.departmentId || null,
    managerUserId: user.managerUserId || null,
    isCompanyItContact: !!user.isCompanyItContact || user.role === "admin",
  };
}

function publicPortalUser(user: any, storeRole: StoreRole) {
  const org = {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    orgRole: user.orgRole || "staff",
    clientId: user.clientId || null,
    departmentId: user.departmentId || null,
    managerUserId: user.managerUserId || null,
    isCompanyItContact: !!user.isCompanyItContact,
  };
  return {
    username: user.username,
    storeRole,
    ...orgPublicUser(org),
  };
}

// Rate limiters
const chatRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: "Too many chat messages",
});

const leadQuoteRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 3,
  message: "Too many quote requests. Please try again later.",
});

const advisorChatRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many chat messages. Please try again shortly." },
});

// Widget polls every ~2.5s for portal agent replies — must NOT share the chat budget
// (20/15min would exhaust in ~50s and silently drop agent messages).
const advisorPollRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many poll requests. Please try again shortly." },
});

const advisorActionRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again shortly." },
});

const speechRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many audio requests. Please wait a moment." },
});

// Input validation middleware
const validateInput = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  // Basic size check
  if (JSON.stringify(req.body).length > 1024 * 1024) {
    return res.status(413).json({ error: "Payload too large" });
  }
  next();
};

// Security event logger (+ durable login-door knocks for auth-related events)
const SECURITY_KNOCK_MAP: Record<string, KnockKind> = {
  PORTAL_LOGIN_FAILED: "login_failed",
  PORTAL_USER_LOGIN: "login_success",
  PORTAL_LOGIN_UNVERIFIED: "login_failed",
  MFA_VERIFICATION_FAILED: "mfa_failed",
  MFA_VERIFICATION_SUCCESS: "mfa_success",
  MFA_LOCKED_OUT: "locked_out",
  TURNSTILE_FAILED: "turnstile_failed",
};

/** Lane A: break-glass strong-MFA enforcement — built, default OFF, waiting on Joe. */
const requireStrongMfa = (): boolean => {
  const v = (process.env.PORTAL_BREAK_GLASS_REQUIRE_STRONG_MFA || "").trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "on";
};

const logSecurityEvent = (event: string, req: AuthenticatedRequest, data: any) => {
  console.log(`[SECURITY] ${event}`, { userId: req.user?.id, ...data });
  const kind = SECURITY_KNOCK_MAP[event];
  if (!kind) return;
  const email = data?.email || req.user?.email || null;
  void recordLoginKnock({
    kind,
    email,
    ip: clientIpFromReq(req),
    userAgent: typeof req.headers?.["user-agent"] === "string" ? req.headers["user-agent"] : null,
    path: req.originalUrl || req.url || null,
    meta: {
      event,
      method: data?.method,
      userId: data?.userId || req.user?.id,
      turnstileFailed: kind === "turnstile_failed",
    },
  });
};

// ========== ROUTES ==========

export async function registerRoutes(app: Express) {
  // Register object storage routes for file uploads (auth + per-object ownership ACL)
  registerObjectStorageRoutes(app, {
    auth: authMiddleware,
    admin: requireAdmin,
    // findTenantFileByFileUrl only answers for a live (not soft-deleted) row (#259).
    resolveTenantOwnerClientId: async (objectPath) => {
      const file = await storage.findTenantFileByFileUrl(objectPath);
      return file?.clientId ?? null;
    },
  });
  registerDeSyncRoutes(app, authMiddleware as any);

  // Live MSP threat feed (CISA / FIRST / NVD / MSRC). Never invents CVEs.
  app.get("/api/public/threats", async (req: Request, res: Response) => {
    try {
      const { getThreatFeed } = await import("./services/threat-intel/ingest");
      const scope = req.query.scope === "all" ? "all" : "homepage";
      const payload = await getThreatFeed(scope);
      const cacheControl =
        payload.status === "ok"
          ? "public, max-age=300, stale-while-revalidate=3600"
          : "public, max-age=60";
      res.setHeader("Cache-Control", cacheControl);
      res.json(payload);
    } catch (error: any) {
      console.error("public-threats error:", error);
      res.status(500).json({
        status: "empty",
        generatedAt: null,
        items: [],
        sources: {},
        attribution: THREAT_ATTRIBUTION,
        message: "Unable to load the threat feed",
      });
    }
  });

  app.post("/api/internal/threats/refresh", async (req: Request, res: Response) => {
    const { isLocalRequest, refreshThreatFeed } = await import("./services/threat-intel/ingest");
    if (!isLocalRequest(req)) {
      return res.status(403).json({ error: "Refresh is limited to localhost" });
    }
    try {
      const feed = await refreshThreatFeed();
      res.json({
        ok: true,
        generatedAt: feed.generatedAt,
        count: feed.items.length,
        sources: feed.sources,
      });
    } catch (error: any) {
      res.status(502).json({ ok: false, error: error?.message || "Refresh failed" });
    }
  });

  // Public Google Business reviews (soft trust — never invents quotes)
  app.get("/api/google-reviews", async (_req: Request, res: Response) => {
    try {
      const { getGoogleReviews } = await import("./googleReviews");
      const payload = await getGoogleReviews();
      const cacheControl =
        payload.status === "ok" || payload.status === "empty"
          ? "public, max-age=300, stale-while-revalidate=3600"
          : "public, max-age=60";
      res.setHeader("Cache-Control", cacheControl);
      res.json(payload);
    } catch (error: any) {
      console.error("google-reviews error:", error);
      res.status(500).json({
        status: "error",
        configured: false,
        missing: [],
        message: "Unable to load Google reviews",
        placeIdMasked: null,
        placeName: null,
        rating: null,
        userRatingsTotal: null,
        reviews: [],
        mapsUri: null,
        fetchedAt: null,
      });
    }
  });

  // Multi-source reviews (live Google when available + curated catalog)
  app.get("/api/public/reviews", async (_req: Request, res: Response) => {
    try {
      const { getPublicReviews } = await import("./reviews");
      const payload = await getPublicReviews();
      const cacheControl =
        payload.status === "ok" || payload.status === "partial"
          ? "public, max-age=300, stale-while-revalidate=3600"
          : "public, max-age=60";
      res.setHeader("Cache-Control", cacheControl);
      res.json(payload);
    } catch (error: any) {
      console.error("public-reviews error:", error);
      res.status(500).json({
        status: "empty",
        message: "Unable to load reviews",
        sources: [],
        reviews: [],
        mapsUri: "https://maps.google.com/?cid=1710856351091471339",
        listingUrls: {
          google: "https://maps.google.com/?cid=1710856351091471339",
        },
        yelp: { status: "error" },
        google: {
          status: "error",
          configured: false,
          missing: [],
          message: "Unable to load Google reviews",
          placeIdMasked: null,
          placeName: null,
          rating: null,
          userRatingsTotal: null,
          reviews: [],
          mapsUri: null,
          fetchedAt: null,
        },
        fetchedAt: new Date().toISOString(),
      });
    }
  });

  // Durable portal auth (Neon) — Map-compatible shim for existing handlers
  await initPortalAuthStore();
  await loadRevokedSessions();
  await initPortalOrg();
  await initPortalApprovals();
  await initPortalChatStore();
  try {
    const { initDeskChatStore } = await import("./services/msp-advisor");
    await initDeskChatStore();
  } catch (err: any) {
    console.warn("[msp-advisor] desk store init skipped:", err?.message || err);
  }
  await initPortalSurveyStore();
  await initPortalLoginKnocks();
  await initLifecycleOrchestrator();
  const portalUsers = {
    get: (key: string) => portalAuthGetUser(key),
    has: (key: string) => portalAuthHasUser(key),
    set: (_key: string, user: any) => {
      portalAuthSetUser(user);
      return portalUsers;
    },
    /** Awaited durable write (#245): throws PortalPersistenceError if the DB did not confirm. */
    commit: (user: any) => portalAuthCommitUser(user),
    values: () => portalAuthListUsers(),
  };
  /** 503 for a durable write the database did not confirm; false for any other error. */
  const sendPersistenceFailure = (res: Response, error: unknown): boolean => {
    if (!(error instanceof PortalPersistenceError)) return false;
    logger.error("Durable write failed", error);
    res.status(503).json({
      code: error.code,
      message: "We could not save that change just now. Nothing was changed; please try again in a moment.",
      error: "We could not save that change just now. Nothing was changed; please try again in a moment.",
    });
    return true;
  };
  const portalClients = {
    get: (id: string) => portalAuthGetClient(id),
    set: (_id: string, client: any) => {
      portalAuthSetClient(client);
      return portalClients;
    },
    commit: (client: any) => portalAuthCommitClient(client),
    values: () => portalAuthListClients(),
  };

  // Live Zoho Desk tickets per company (server/portalDeskTickets.ts). Page loads
  // read a 60s cache; the worker re-reads recently viewed companies every 5 min.
  const deskTicketSync = createDeskTicketSync({
    api: zohoDeskService,
    isConfigured: () => zohoClient.isConfigured(),
    log: (message, meta) => console.log(`[DESK-SYNC] ${message}`, meta ?? ""),
  });
  /** What the Desk sync needs to find a company's tickets: its name and its own emails. */
  const deskSnapshot = (client: { id: string; companyName: string; contactEmail?: string | null }) => ({
    id: client.id,
    companyName: client.companyName,
    contactEmail: client.contactEmail,
    memberEmails: Array.from(portalUsers.values())
      .filter((u: any) => u?.clientId === client.id && u?.email)
      .map((u: any) => String(u.email)),
  });
  // TICKETS_SOURCE=hub (server/ticketsSource.ts): the portal and widget write
  // tickets through the Hub ticket API; default desk keeps the paths below.
  const hubTickets = createHubTicketClient();
  startDeskTicketSyncWorker(
    deskTicketSync,
    Number(process.env.PORTAL_DESK_TICKET_SYNC_MS ?? 5 * 60_000),
    (message, meta) => console.log(`[DESK-SYNC] ${message}`, meta ?? ""),
  );
  
  // Legacy generic data APIs (workspaces, projects, boards, tasks, labels,
  // comments) and /api/chat are retired (#232): nothing calls them. Mounted
  // ahead of the durable-storage gate so every method answers 410 Gone.
  registerRetiredLegacyGenericRoutes(app);

  // Production: durable-authoritative writes fail closed (503) when the database is down (#248).
  app.use(durableMutationGate);

  // ===== AUTHENTICATION ROUTES =====
  
  // Legacy generic register/login are retired (#236): they minted tokens for a
  // second identity model with a caller-chosen email. Both now answer 410 Gone.
  registerRetiredLegacyAuthRoutes(app);
  // Address type-ahead for checkout and portal forms (Geoapify; off without GEOAPIFY_API_KEY).
  registerAddressLookupRoutes(app);

  // Get current user
  app.get("/api/auth/me", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = await storage.getUser(req.userId || "");
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      const { password: _, ...safeUser } = user;
      res.json({ user: safeUser });
    } catch (error: any) {
      if (sendStorageUnavailable(res, error)) return;
      res.status(500).json({ error: error.message });
    }
  });

  // ===== PORTAL AI/INTEGRATION ROUTES =====
  app.get("/api/portal/jumpcloud/devices", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      res.json({ success: true, configured: false, devices: [] });
      logSecurityEvent("JUMPCLOUD_DEVICES_FETCHED", req, {});
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/portal/tickets/classify", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { title, description } = req.body;
      if (!title || !description) {
        return res.status(400).json({ error: "Title and description required" });
      }
      if (sendCardDataRejected(res, title, description)) return;

      const { classifyTicket } = await import("./openaiService");
      const classification = await classifyTicket(title, description);
      
      res.json({
        success: true,
        classification: {
          category: classification.category,
          priority: classification.priority,
          tags: classification.suggestedTags,
        },
      });
      logSecurityEvent("TICKET_CLASSIFIED", req, {});
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/portal/chat/message", [authMiddleware, chatRateLimiter, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { message, conversationHistory = [] } = req.body;
      if (!message) {
        return res.status(400).json({ error: "Message required" });
      }
      const historyText = Array.isArray(conversationHistory)
        ? conversationHistory.map((m: { content?: unknown }) => String(m?.content ?? "")).join("\n")
        : "";
      if (sendCardDataRejected(res, message, historyText)) return;

      const { generateChatResponse } = await import("./openaiService");
      const aiResponse = await generateChatResponse(message, conversationHistory);
      
      res.json({
        success: true,
        message: {
          id: randomId(),
          content: aiResponse,
          respondedBy: "ai",
          timestamp: new Date().toISOString(),
        },
      });
      logSecurityEvent("CHAT_MESSAGE_SENT", req, {});
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Live chat status — HTTP poll transport (WebSocket /api/ws is not used in production)
  app.get("/api/portal/chat/status", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const org = asOrgUser(req);
      const allowed = canInitiateChat(org);
      const store = getChatStoreStatus();
      const openaiConfigured = !!(
        process.env.OPENAI_API_KEY ||
        process.env.OPENAI_API ||
        (process.env.AI_INTEGRATIONS_OPENAI_BASE_URL && process.env.AI_INTEGRATIONS_OPENAI_API_KEY)
      );
      res.json({
        success: true,
        connected: allowed,
        allowed,
        transport: store.transport,
        durable: store.durable,
        assistantAvailable: openaiConfigured,
        supportHours: "Monday - Friday, 9 AM - 6 PM EST",
        message: allowed
          ? undefined
          : "Live Chat is limited to your Company or Department IT Contact. Submit a ticket, request, or infrastructure issue instead.",
      });
    } catch (error: any) {
      res.status(500).json({ success: false, connected: false, error: error.message });
    }
  });

  // Live chat — send message (persisted + AI support reply)
  app.post("/api/portal/chat/messages", [authMiddleware, requireChatAccess, chatRateLimiter, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const { content, senderName } = req.body;
      if (!content || typeof content !== "string" || !content.trim()) {
        return res.status(400).json({ error: "Message content required" });
      }
      if (sendCardDataRejected(res, content)) return;

      const conversationId = conversationIdForUser(req.userId);
      await ensureWelcomeMessage(conversationId, req.userId);
      // Resolved once, so the visitor's message, the history the model sees and
      // its reply all land in the same chat even if the idle boundary falls
      // between them.
      const sessionId = await currentLiveChatSessionId(conversationId);

      const displayName =
        (typeof senderName === "string" && senderName.trim()) ||
        req.user?.fullName ||
        req.user?.email ||
        "You";

      const message = await appendLiveChatMessage({
        conversationId,
        userId: req.userId,
        senderName: displayName,
        senderRole: "client",
        content: content.trim(),
        sessionId,
      });

      let reply = null as Awaited<ReturnType<typeof appendLiveChatMessage>> | null;
      try {
        // This chat only. Feeding the model a transcript from weeks ago made it
        // answer questions nobody had just asked.
        const history = await listLiveChatMessages(conversationId, { limit: 20, sessionId });
        const conversationHistory = history
          .filter((m) => m.id !== message.id)
          .map((m) => ({
            role: (m.senderRole === "client" ? "user" : "assistant") as "user" | "assistant",
            content: m.content,
          }));
        const { generateChatResponse } = await import("./openaiService");
        const aiText = await generateChatResponse(content.trim(), conversationHistory);
        if (aiText) {
          reply = await appendLiveChatMessage({
            conversationId,
            userId: req.userId!,
            senderName: "DE Support",
            senderRole: "support",
            content: aiText,
            sessionId,
          });
        }
      } catch (aiErr: any) {
        console.warn("[live-chat] AI reply failed:", aiErr?.message || aiErr);
      }

      res.json({
        success: true,
        message,
        reply,
        conversationId,
        sessionId,
      });
      logSecurityEvent("LIVE_CHAT_MESSAGE", req, { conversationId });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Live chat — history / poll (optional ?since=ISO for incremental updates)
  app.get("/api/portal/chat/messages", [authMiddleware, requireChatAccess], async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const conversationId = conversationIdForUser(req.userId);
      await ensureWelcomeMessage(conversationId, req.userId);
      // Default to the chat in progress rather than the whole history. Someone
      // returning after a week opens a new thread; the old ones are still
      // there, asked for by id, but they do not pour into the live pane.
      const sessionId =
        typeof req.query.sessionId === "string" && req.query.sessionId
          ? req.query.sessionId
          : await currentLiveChatSessionId(conversationId);
      const since = typeof req.query.since === "string" ? req.query.since : undefined;
      const messages = await listLiveChatMessages(conversationId, { since, limit: 200, sessionId });

      res.json({
        success: true,
        connected: true,
        conversationId,
        sessionId,
        messages,
        transport: "http-poll",
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message, connected: false });
    }
  });

  // Live chat — the user's own past chats, collapsed to one row each.
  // Closed chats are kept deliberately: a conversation nobody continued is
  // still one DE may need to pick up.
  app.get("/api/portal/chat/sessions", [authMiddleware, requireChatAccess], async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const conversationId = conversationIdForUser(req.userId);
      const sessions = await listLiveChatSessions(conversationId);
      res.json({
        success: true,
        conversationId,
        // Newest first: the collapsed list is read from the top.
        sessions: [...sessions].reverse(),
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // DE Desk (public site advisor) conversations visible in portal
  app.get("/api/portal/desk-chats", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { listDeskSessions, getDeskStoreStatus } = await import("./services/msp-advisor");
      const isAdmin = req.user?.role === "admin";
      const email = req.user?.email;
      // ?archived=1 is the staff archive (company folders). Clients always see
      // their own threads, archived or not.
      const wantsArchive = isAdmin && String(req.query.archived || "") === "1";
      const sessions = await listDeskSessions({
        email: isAdmin ? undefined : email,
        limit: isAdmin ? (wantsArchive ? 500 : 100) : 50,
        archived: isAdmin ? wantsArchive : "all",
      });
      // Non-admin: only sessions linked to their email (listDeskSessions already filtered)
      res.json({
        success: true,
        sessions,
        durable: getDeskStoreStatus().durable,
        scope: isAdmin ? "all" : "email",
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to load DE Desk chats" });
    }
  });

  app.get("/api/portal/desk-chats/:sessionId", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { getDeskSessionMessages } = await import("./services/msp-advisor");
      const { session, messages } = await getDeskSessionMessages(req.params.sessionId);
      if (!session) return res.status(404).json({ error: "Conversation not found" });
      const isAdmin = req.user?.role === "admin";
      const userEmail = (req.user?.email || "").toLowerCase();
      if (!isAdmin && session.email && session.email.toLowerCase() !== userEmail) {
        return res.status(403).json({ error: "Not allowed to view this conversation" });
      }
      if (!isAdmin && !session.email) {
        return res.status(403).json({ error: "Conversation is not linked to an account email yet" });
      }
      res.json({ success: true, session, messages });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to load conversation" });
    }
  });

  // DE Desk live-handoff actions (reply/claim/release) are DE-staff only and
  // live in their own module so the authorization is testable (#249). The read
  // routes above stay here: a client may see their own linked Desk thread.
  registerPortalDeskAgentRoutes(app, {
    actionGuards: [authMiddleware, requireAdmin],
    replyGuards: [authMiddleware, requireAdmin, validateInput],
  });

  // ----- Portal org / multi-role -----
  app.get("/api/portal/me", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const live = portalAuthGetUser(req.user!.email) || findUserById(req.userId!);
      if (!live) return res.status(404).json({ error: "User not found" });
      let storeRole: StoreRole = ((live as any).storeRole as StoreRole) || "prospect";
      if (live.role === "admin") storeRole = "admin";
      const user = publicPortalUser(live, storeRole);
      const mgr = managerSummaryForUser(live as OrgUserFields);
      // Lane A: account class, effective client hats, and the nav context the
      // target menu is built from (entitlements + honest data gates).
      const actingCompany = (req.user as any)?.impersonatingCompanyId || live.clientId || null;
      const [entitlements, sharedFiles, itPlan] = await Promise.all([
        getEntitlements(actingCompany),
        hasSharedFiles(actingCompany),
        actingCompany
          ? Promise.all([companyHasRoadmap(actingCompany), companyHasPublishedReview(actingCompany)])
              .then(([roadmap, reviews]) => roadmap || reviews)
              .catch(() => false)
          : Promise.resolve(false),
      ]);
      res.json({
        success: true,
        user: {
          ...user,
          managerUserId: mgr.managerUserId,
          manager: mgr.manager,
          companyDomains: mgr.companyDomains,
          accountClass: accountClassOf(req.user),
          clientRoles: effectiveClientRoles(req.user),
          navContext: {
            entitlements,
            // itPlan: the company has roadmap items or a published business review (Lane C).
            data: { sharedFiles, itPlan },
          },
        },
        accountTeam: accountTeamForClient(live.clientId),
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/portal/org/people", [authMiddleware, requireOrgManage], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const clientId = req.user!.clientId;
      if (!clientId && req.user!.role !== "admin") {
        return res.status(400).json({ error: "No client associated" });
      }
      const targetClient = (req.query.clientId as string) || clientId;
      if (!targetClient) return res.status(400).json({ error: "clientId required" });
      if (req.user!.role !== "admin" && targetClient !== clientId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      const people = listClientUsers(targetClient).map((u) => orgPublicUser(u));
      const departments = await listDepartments(targetClient);
      res.json({ success: true, people, departments });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Provisioning status (JumpCloud + Blackpoint lifecycle) for every person in
  // the company, polled by People & Org. Same scoping as /org/people.
  app.get("/api/portal/org/provisioning", [authMiddleware, requireOrgManage], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const clientId = req.user!.clientId;
      const targetClient = (req.query.clientId as string) || clientId;
      if (!targetClient) return res.status(400).json({ error: "clientId required" });
      if (req.user!.role !== "admin" && targetClient !== clientId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      const emails = listClientUsers(targetClient).map((u) => String(u.email || "").toLowerCase()).filter(Boolean);
      const runs = await latestLifecycleByEmail(emails);
      const byEmail: Record<string, ReturnType<typeof buildProvisioningSummary>> = {};
      for (const email of emails) byEmail[email] = buildProvisioningSummary({ email, latestRun: runs.get(email) || null });
      res.json({ byEmail, checkedAt: new Date().toISOString() });
    } catch (error: any) {
      console.error("[ERROR] org provisioning:", error);
      res.status(500).json({ error: "Failed to load provisioning status" });
    }
  });

  app.patch("/api/portal/org/people/:userId", [authMiddleware, requireOrgManage, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const target = findUserById(req.params.userId);
      if (!target) return res.status(404).json({ error: "User not found" });
      if (req.user!.role !== "admin" && target.clientId !== req.user!.clientId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      const { orgRole, departmentId, managerUserId, isCompanyItContact, fullName } = req.body || {};
      if (managerUserId) {
        const mgr = findUserById(managerUserId);
        if (!mgr || mgr.clientId !== target.clientId) {
          return res.status(400).json({ error: "Manager must be in the same company" });
        }
        if (managerUserId === target.id) {
          return res.status(400).json({ error: "User cannot be their own manager" });
        }
      }
      const updated = await updateUserOrgFields(target.id, {
        orgRole,
        departmentId: departmentId === undefined ? undefined : departmentId || null,
        managerUserId: managerUserId === undefined ? undefined : managerUserId || null,
        isCompanyItContact,
        fullName,
      });
      res.json({ success: true, user: orgPublicUser(updated as OrgUserFields) });
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      res.status(500).json({ error: error.message });
    }
  });

  // Department create/update: the company comes from the signed-in user, not the body (#254).
  registerPortalDepartmentRoutes(app, { guards: [authMiddleware, requireOrgManage, validateInput] });

  // VPN, phone and shipping data sources: PORTAL_*_PROVIDER (server/portalIntegrations.ts).
  registerPortalIntegrationStatusRoute(app, { guards: [authMiddleware] });
  registerPortalVpnRoutes(app, { guards: [authMiddleware] });
  registerPortalPhoneRoutes(app, { guards: [authMiddleware] });
  registerPortalShippingRoutes(app, { guards: [authMiddleware] });
  registerManualRecordAdminRoutes(app, { guards: [authMiddleware, requirePermission("manualRecords.manage"), validateInput] });

  // Manage Companies "Add user": the person sets their own password from an emailed link.
  registerPortalUserInviteRoute(app, {
    guards: [authMiddleware, requirePermission("company.manage", (req) => req.params.id || null), validateInput],
    deps: { logEvent: (event, req, data) => logSecurityEvent(event, req as AuthenticatedRequest, data) },
  });

  // Service requests (Request Loaner Computer, Return Computer): server/serviceRequestRoutes.ts.
  const directoryUser = (u: any) => ({
    id: u.id,
    clientId: u.clientId ?? null,
    fullName: u.fullName,
    email: u.email,
    isActive: u.isActive,
    departmentId: u.departmentId ?? null,
    managerUserId: u.managerUserId ?? null,
    isCompanyItContact: u.isCompanyItContact ?? null,
    orgRole: u.orgRole ?? null,
  });
  const serviceRequestDeps: ServiceRequestRouteDeps = {
    guards: [authMiddleware, validateInput],
    adminGuards: [authMiddleware, requireAdmin, validateInput],
    getClient: (id) => portalClients.get(id),
    findUser: (id) => {
      const u: any = findUserById(id);
      return u ? directoryUser(u) : undefined;
    },
    listClientUsers: (clientId) => listClientUsers(clientId).map((u: any) => directoryUser(u)),
    listDepartments: async (clientId) => (await listDepartments(clientId)).map((d: any) => ({ id: d.id, name: d.name })),
    notify: {
      approvalNeeded: (input) => notificationService.sendServiceRequestApprovalNeeded(input),
      leaderCopy: (input) => notificationService.sendServiceRequestLeaderCopy(input),
    },
    // Linked Zoho Desk ticket, as for portal tickets: skipped when Zoho is not
    // configured, and a Desk failure never fails the request (no ticket id is stored).
    createDeskTicket: async ({ subject, description, email }) => {
      try {
        const { zohoClient } = await import("./zoho/zohoClient");
        if (!zohoClient.isConfigured()) return null;
        const { zohoDeskService } = await import("./zoho/zohoDesk");
        let contactId: string | undefined;
        try {
          contactId = email ? (await zohoDeskService.getContactByEmail(email))?.id : undefined;
        } catch {
          contactId = undefined;
        }
        const ticket = await zohoDeskService.createTicket({
          source: "client-portal",
          subject,
          description,
          contactId,
          email: contactId ? undefined : email || undefined,
          priority: "Medium",
        });
        return ticket?.id ? String(ticket.id) : null;
      } catch (error: any) {
        console.warn("[service-requests] Zoho Desk ticket not created:", error?.message || error);
        return null;
      }
    },
  };
  registerServiceRequestRoutes(app, serviceRequestDeps);
  // Requests on hold resume on their end date, even if nobody opens them.
  if (process.env.NODE_ENV !== "test") startHoldSweeper(serviceRequestDeps);
  registerHubServiceRequestStatusRoute(app, serviceRequestDeps, requireDeSyncAuth("hub_to_portal"));
  // Hub-defined representatives: the groups I represent and group-level requests
  // (server/representationRoutes.ts; docs/PORTAL-REPRESENTATION-CONTRACT.md).
  registerRepresentationRoutes(app, {
    guards: [authMiddleware, validateInput],
    getClient: (id) => portalClients.get(id) as any,
    findUser: (id) => {
      const u: any = findUserById(id);
      return u ? { id: u.id, email: u.email, fullName: u.fullName, isActive: u.isActive } : undefined;
    },
    fetchProjection: (hubAccountId, portalClientId) => fetchHubRepresentation(hubAccountId, portalClientId),
    createDeskTicket: serviceRequestDeps.createDeskTicket,
  });
  // DE endpoint agent release: verified de-release envelope (server/agentReleaseRoutes.ts).
  registerAgentReleaseRoutes(app, {
    guards: [authMiddleware, validateInput],
    adminGuards: [authMiddleware, requireAdmin, validateInput],
    source: envReleaseSource(),
  });
  // System Status notices (server/statusNoticeRoutes.ts).
  registerStatusNoticeRoutes(app, {
    guards: [authMiddleware, validateInput],
    // DE staff manage notices too, matching the Status notices menu item (deOnly).
    adminGuards: [authMiddleware, requirePermission("status.manage"), validateInput],
    getClient: serviceRequestDeps.getClient,
    findUser: serviceRequestDeps.findUser,
  });
  // IT Roadmap (server/roadmapRoutes.ts). DE side: roadmap.manage on the company in the path.
  registerRoadmapRoutes(app, {
    guards: [authMiddleware, validateInput],
    adminGuards: [authMiddleware, requirePermission("roadmap.manage", (req) => req.params.companyId || null), validateInput],
    getClient: serviceRequestDeps.getClient,
    findUser: serviceRequestDeps.findUser,
  });
  // Business reviews (server/businessReviewRoutes.ts). DE side: reviews.manage on the company in the path.
  registerBusinessReviewRoutes(app, {
    guards: [authMiddleware, validateInput],
    adminGuards: [authMiddleware, requirePermission("reviews.manage", (req) => req.params.companyId || null), validateInput],
    getClient: serviceRequestDeps.getClient,
    findUser: serviceRequestDeps.findUser,
    listCompanyFiles: (clientId) => storage.getTenantFilesByClientId(clientId),
  });
  // DE Questionnaires on the Surveys engine (server/questionnaireRoutes.ts).
  registerQuestionnaireRoutes(app, {
    guards: [authMiddleware, validateInput],
    adminGuards: [authMiddleware, requirePermission("questionnaires.manage"), validateInput],
    getClient: serviceRequestDeps.getClient,
    findUser: (id) => {
      const u: any = findUserById(id);
      return u ? { id: u.id, clientId: u.clientId ?? null, fullName: u.fullName, email: u.email, isActive: u.isActive } : undefined;
    },
    listClientUsers: serviceRequestDeps.listClientUsers,
    getSurvey: (id) => getSurveyById(id),
    listSurveys: () => listSurveysForUser(""),
    validateAnswers: (survey, answers) => validateAnswers(survey as any, answers),
  });
  // Licensing: account types and the company licence policy (server/licensingRoutes.ts).
  registerLicensingRoutes(app, {
    guards: [authMiddleware, validateInput],
    adminGuards: [authMiddleware, requireAdmin, validateInput],
    getClient: serviceRequestDeps.getClient,
    findUser: serviceRequestDeps.findUser,
    listClientUsers: serviceRequestDeps.listClientUsers,
    canManagePeople: (user: any) => Boolean(user) && (user.role === "admin" || canManageOrg(user as OrgUserFields)),
  });

  // Client Portal agreement gate: company + personal agreements, welcome videos (server/portalAgreementRoutes.ts).
  registerPortalAgreementRoutes(app, {
    guards: [authMiddleware, validateInput],
    adminGuards: [authMiddleware, requireAdmin, validateInput],
    getClient: serviceRequestDeps.getClient,
    isCompanySigner: (user: any) => Boolean(user) && user.role !== "admin" && canManageOrg(user as OrgUserFields),
  });

  // License patch bay: DE's vendor licence pool, company seats, assignments (server/licenseBoardRoutes.ts).
  registerLicenseBoardRoutes(app, {
    adminGuards: [authMiddleware, requirePermission("licenses.manage"), validateInput],
    listClients: () =>
      portalClients.values().map((c: any) => ({ id: c.id, companyName: c.companyName, hubAccountId: c.hubAccountId ?? null })),
    getClient: (id) => {
      const c: any = portalClients.get(id);
      return c ? { id: c.id, companyName: c.companyName, hubAccountId: c.hubAccountId ?? null } : undefined;
    },
    listClientUsers: serviceRequestDeps.listClientUsers,
    listDepartments: serviceRequestDeps.listDepartments!,
    fetchHubCatalog: async () => (await import("./integrations/techSalesClient")).fetchStaffCatalog(),
    // LICENSE_BOARD_SOURCE=portal (default) | shadow | hub: server/licenseBoardHubSource.ts.
    fetchHubLicenses: async (accountId, portalClientId) =>
      (await import("./integrations/techSalesClient")).fetchHubLicenses(accountId, portalClientId),
    jumpcloud: {
      configured: () => jumpcloudConfigured(),
      ensureChocoApp: (name, pkg, orgId) => jumpcloudEnsureChocoApp(name, pkg, orgId),
      associate: (appId, target, orgId) => jumpcloudAssociateSoftware(appId, target, orgId),
      findSystem: (name, orgId) => jumpcloudFindSystem(name, orgId),
    },
    vendors: {
      microsoft: {
        configured: (cloud) => msGraphConfigured(cloud),
        subscribedSkus: (tenant, cloud) => msSubscribedSkus(tenant, cloud),
        assign: (tenant, cloud, upn, skuId) => msAssignLicense(tenant, cloud, upn, skuId),
      },
      google: {
        configured: () => googleLicensingConfigured(),
        assign: (adminEmail, productId, skuId, userEmail) => googleAssignLicense(adminEmail, productId, skuId, userEmail),
      },
    },
    vaultTitles: async (clientId) => {
      const meta = await createDbVaultMetaStore();
      if (!meta.ready()) return null;
      return (await meta.list(clientId)).map((i) => ({ kind: i.kind, title: i.title }));
    },
  });

  // Company structure (site / department leaders) and the people directory (server/orgDirectoryRoutes.ts).
  registerOrgDirectoryRoutes(app, {
    guards: [authMiddleware, validateInput],
    getClient: serviceRequestDeps.getClient,
    findUser: serviceRequestDeps.findUser,
    listClientUsers: serviceRequestDeps.listClientUsers,
    listDepartments: serviceRequestDeps.listDepartments,
    canManage: (user: any) => Boolean(user) && (user.role === "admin" || canManageOrg(user as OrgUserFields)),
    setDepartment: (userId, departmentId) => updateUserOrgFields(userId, { departmentId }),
  });

  // Store orders: cancel (now if unpaid, else a request to DE), amend requests, holds (server/storeOrderControls.ts).
  registerStoreOrderControlRoutes(app, {
    guards: [authMiddleware, validateInput],
    adminGuards: [authMiddleware, requirePermission("orders.manage"), validateInput],
    getClient: serviceRequestDeps.getClient,
    findUser: serviceRequestDeps.findUser,
    listClientUsers: serviceRequestDeps.listClientUsers,
    listDepartments: serviceRequestDeps.listDepartments,
    getOrder: async (id) => {
      const o: any = await storage.getStoreOrder(id);
      return o ? { id: o.id, orderNumber: o.orderNumber, status: o.status ?? null, userId: o.userId ?? null, clientId: o.clientId ?? null } : undefined;
    },
    cancelUnpaidOrder: async (id, reason) => {
      const { db: portalDb, dbReady: portalDbReady } = await import("./db");
      if (!portalDbReady || !portalDb) return false;
      const { storeOrders } = await import("@shared/schema");
      const { and: dAnd, eq: dEq, inArray, sql: dSql } = await import("drizzle-orm");
      const { UNPAID_CANCELLABLE } = await import("@shared/storeOrderControls");
      const [row] = await portalDb
        .update(storeOrders)
        .set({ status: "cancelled", notes: dSql`coalesce(${storeOrders.notes} || E'\n', '') || ${`Cancelled in the portal: ${reason}`}`, updatedAt: new Date() })
        .where(dAnd(dEq(storeOrders.id, id), inArray(storeOrders.status, [...UNPAID_CANCELLABLE] as any)))
        .returning({ id: storeOrders.id });
      return Boolean(row);
    },
    notifyDe: (r) =>
      notificationService.sendSystemAlert({
        type: "info",
        title: `Store order ${r.kind === "cancel" ? "cancellation" : "change"} request: ${r.orderNumber}`,
        message: r.details,
        details: { order: r.orderNumber, requestedBy: `${r.requestedBy.name} (${r.requestedBy.role})`, review: "/portal/admin/order-requests" },
      }),
  });

  // Knowledge base (server/kbRoutes.ts): articles, views, ratings, subscriptions, DE authoring.
  registerKbRoutes(app, {
    guards: [authMiddleware],
    adminGuards: [authMiddleware, requirePermission("kb.manage")],
    findUser: serviceRequestDeps.findUser,
    getClient: serviceRequestDeps.getClient,
    notifySubscriber: (input) => notificationService.sendKbArticleUpdate(input),
  });

  // Ask DE help chat in the portal (server/portalAssistRoutes.ts, advisor portal mode).
  registerPortalAssistRoutes(app, {
    guards: [authMiddleware, validateInput],
    getClient: serviceRequestDeps.getClient,
    findUser: serviceRequestDeps.findUser,
  });
  registerPortalDataSourceRoutes(app, { guards: [authMiddleware, requireAdmin, validateInput] });

  // ----- Approvals -----
  app.get("/api/portal/approvals", [authMiddleware, requireApprovalsAccess], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const scope = (req.query.scope as "mine" | "team" | "company") || "mine";
      const org = asOrgUser(req);
      if (scope !== "mine" && !canAccessApprovals(org) && org.role !== "admin") {
        return res.status(403).json({ error: "Approvals queue requires manager or IT Contact role" });
      }
      const items = await listApprovalsForUser(org, scope);
      res.json({ success: true, approvals: items });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/portal/approvals/:id", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const bundle = await getApprovalWithSteps(req.params.id);
      if (!bundle) return res.status(404).json({ error: "Not found" });
      const org = asOrgUser(req);
      if (org.role !== "admin" && bundle.request.clientId !== org.clientId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      const isParty =
        bundle.request.requesterUserId === org.id ||
        bundle.steps.some((s: any) => s.approverUserId === org.id) ||
        canAccessApprovals(org) ||
        org.role === "admin";
      if (!isParty) return res.status(403).json({ error: "Forbidden" });
      const requester = findUserById(bundle.request.requesterUserId);
      res.json({
        success: true,
        approval: {
          ...bundle.request,
          requesterName: requester?.fullName,
          steps: bundle.steps.map((s: any) => ({
            ...s,
            approverName: s.approverUserId ? findUserById(s.approverUserId)?.fullName : null,
          })),
        },
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/portal/approvals", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const org = asOrgUser(req);
      if (!org.clientId) {
        return res.status(400).json({ error: "No client account associated with this user." });
      }
      const { type, title, description, priority, amountCents, payload } = req.body || {};
      if (!type || !title || !description) {
        return res.status(400).json({ error: "type, title, and description are required" });
      }

      const fields =
        payload && typeof payload === "object" && (payload as any).fields && typeof (payload as any).fields === "object"
          ? ((payload as any).fields as Record<string, unknown>)
          : {};
      const managerEmailRaw =
        (typeof fields.managerEmail === "string" && fields.managerEmail) ||
        (typeof fields.approverEmail === "string" && fields.approverEmail) ||
        (typeof (payload as any)?.managerEmail === "string" && (payload as any).managerEmail) ||
        "";
      const managerEmail = String(managerEmailRaw || "").trim();
      const accessLevel = String(fields.accessLevel || "");
      const privileged =
        /admin|privileged/i.test(accessLevel) ||
        /privileged|admin/i.test(String(fields.resourceType || ""));

      if (managerEmail) {
        const check = validateManagerApproverEmail({ requester: org, managerEmail });
        if (!check.ok) {
          return res.status(400).json({ error: check.error, companyDomains: check.domains });
        }
      } else if (privileged && !org.managerUserId) {
        return res.status(400).json({
          error:
            "Admin / privileged requests need a manager on your profile (People & Org) and their company-domain email in Manager / approver email.",
        });
      }

      const created = await createApprovalRequest({
        clientId: org.clientId,
        requester: org,
        type: String(type),
        title: String(title),
        description: String(description),
        priority: priority || "medium",
        amountCents: typeof amountCents === "number" ? amountCents : null,
        payload: payload && typeof payload === "object" ? payload : {},
      });
      res.status(201).json({ success: true, ...created });
      logSecurityEvent("APPROVAL_CREATED", req, { requestId: created.request.id });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  async function fulfillApprovedRequest(requestId: string, req: AuthenticatedRequest) {
    const bundle = await getApprovalWithSteps(requestId);
    if (!bundle || bundle.request.status !== "approved") return null;
    if (bundle.request.fulfillmentTicketId) return bundle.request.fulfillmentTicketId;

    const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`;
    const ticket = await storage.createPortalTicket({
      clientId: bundle.request.clientId,
      createdBy: bundle.request.requesterUserId,
      ticketNumber,
      subject: `[Approved] ${bundle.request.title}`,
      description:
        `${bundle.request.description}\n\n---\nApproved via portal workflow ${bundle.request.requestNumber}.\nType: ${bundle.request.type}\n` +
        `Payload: ${JSON.stringify(bundle.request.payload || {}, null, 2)}`,
      status: "open",
      priority: bundle.request.priority || "medium",
      category: bundle.request.type || "Access & Security",
    });
    await attachFulfillmentTicket(requestId, ticket.id);

    try {
      const { zohoDeskService } = await import("./zoho/zohoDesk");
      const { zohoClient } = await import("./zoho/zohoClient");
      if (zohoClient.isConfigured()) {
        const requester = findUserById(bundle.request.requesterUserId);
        await zohoDeskService.createTicket({
          source: "internal-request",
          subject: `[Approved] ${bundle.request.title}`,
          description: bundle.request.description,
          email: requester?.email,
          priority: bundle.request.priority === "critical" || bundle.request.priority === "high" ? "High" : "Medium",
        });
      }
    } catch (e: any) {
      console.warn("[approvals] Zoho sync failed:", e?.message);
    }
    return ticket.id;
  }

  app.post("/api/portal/approvals/:id/approve", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const result = await actOnApproval({
        requestId: req.params.id,
        actor: asOrgUser(req),
        action: "approve",
        note: req.body?.note,
      });
      let fulfillmentTicketId: string | null = null;
      if (result.finalized && !result.rejected) {
        fulfillmentTicketId = await fulfillApprovedRequest(req.params.id, req);
      }
      const client = req.user?.clientId ? portalClients.get(req.user.clientId) : undefined;
      void enqueueOutbox({
        eventType: "approval.submitted",
        source: "portal",
        destination: "hub",
        entityType: "approval",
        entityId: req.params.id,
        canonicalAccountId: client?.hubAccountId || null,
        payload: {
          action: "approve",
          note: req.body?.note || null,
          finalized: !!result.finalized,
          portalClientId: req.user?.clientId || null,
          actorUserId: req.userId || null,
        },
      });
      res.json({ success: true, ...result, fulfillmentTicketId });
    } catch (error: any) {
      // Fulfilment writes the ticket to storage; a database outage is a 503, not a 400.
      if (sendStorageUnavailable(res, error)) return;
      const status = /Forbidden|not the current/i.test(error.message) ? 403 : 400;
      res.status(status).json({ error: error.message });
    }
  });

  app.post("/api/portal/approvals/:id/reject", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const result = await actOnApproval({
        requestId: req.params.id,
        actor: asOrgUser(req),
        action: "reject",
        note: req.body?.note,
      });
      const client = req.user?.clientId ? portalClients.get(req.user.clientId) : undefined;
      void enqueueOutbox({
        eventType: "approval.submitted",
        source: "portal",
        destination: "hub",
        entityType: "approval",
        entityId: req.params.id,
        canonicalAccountId: client?.hubAccountId || null,
        payload: {
          action: "reject",
          note: req.body?.note || null,
          portalClientId: req.user?.clientId || null,
          actorUserId: req.userId || null,
        },
      });
      res.json({ success: true, ...result });
    } catch (error: any) {
      const status = /Forbidden|not the current/i.test(error.message) ? 403 : 400;
      res.status(status).json({ error: error.message });
    }
  });

  app.post("/api/portal/approvals/:id/request-info", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const result = await actOnApproval({
        requestId: req.params.id,
        actor: asOrgUser(req),
        action: "request-info",
        note: req.body?.note,
      });
      res.json({ success: true, ...result });
    } catch (error: any) {
      const status = /Forbidden|not the current/i.test(error.message) ? 403 : 400;
      res.status(status).json({ error: error.message });
    }
  });

  // ===== PORTAL SURVEYS (first-party CSAT / onboarding / awareness) =====
  app.get("/api/portal/surveys", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const surveys = await listSurveysForUser(req.userId);
      const store = getSurveyStoreStatus();
      res.json({
        success: true,
        surveys,
        durable: store.durable,
        pendingCount: surveys.filter((s) => s.status === "pending").length,
        completedCount: surveys.filter((s) => s.status === "completed").length,
      });
      logSecurityEvent("SURVEYS_LISTED", req, { count: surveys.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/portal/surveys/:id", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const survey = await getSurveyById(req.params.id);
      if (!survey) {
        return res.status(404).json({ error: "Survey not found" });
      }
      const response = await getUserResponseForSurvey(req.userId, survey.id);
      res.json({
        success: true,
        survey,
        status: response ? "completed" : "pending",
        response: response
          ? {
              id: response.id,
              answers: response.answers,
              rating: response.rating,
              submittedAt: response.submittedAt,
            }
          : null,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/portal/surveys/:id/responses", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const answers = req.body?.answers;
      if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
        return res.status(400).json({ error: "answers object is required" });
      }

      const response = await submitSurveyResponse({
        surveyId: req.params.id,
        userId: req.userId,
        clientId: req.user?.clientId || null,
        answers,
      });

      res.json({
        success: true,
        response: {
          id: response.id,
          surveyId: response.surveyId,
          rating: response.rating,
          submittedAt: response.submittedAt,
        },
      });
      logSecurityEvent("SURVEY_SUBMITTED", req, { surveyId: req.params.id });
    } catch (error: any) {
      const message = error?.message || "Failed to submit survey";
      const status =
        message === "Survey not found"
          ? 404
          : message === "Survey already completed"
            ? 409
            : message.startsWith("Missing") ||
                message.startsWith("Select") ||
                message.startsWith("Rating") ||
                message.startsWith("Invalid")
              ? 400
              : 500;
      res.status(status).json({ error: message });
    }
  });

  // ===== ADMIN OPENAI CONTROL =====
  registerPortalOpenAIRoutes(app, {
    guards: [authMiddleware, requireAdmin],
    audit: (req, enabled) => logSecurityEvent("OPENAI_STATE_SET", req, { enabled }),
  });

  // ===== TTS (blog listen / read-aloud) — public with rate limit =====
  app.post("/api/tts", [speechRateLimiter], async (req: Request, res: Response) => {
    try {
      const { text, voice } = req.body;
      if (!text || typeof text !== "string") {
        return res.status(400).json({ error: "text is required" });
      }
      const { generateSpeech } = await import("./openaiService");
      const mp3 = await generateSpeech(text, voice || "nova");
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader(
        "Cache-Control",
        "public, max-age=86400, s-maxage=604800, immutable",
      );
      res.send(mp3);
    } catch (error: any) {
      console.error("TTS error:", error);
      const msg = error.message || "Failed to generate audio";
      if (/429|quota|exceeded|rate.limit|billing/i.test(msg)) {
        return res.status(429).json({
          error: "Audio quota exceeded. Check your OpenAI billing details.",
        });
      }
      res.status(500).json({ error: msg });
    }
  });

  // ===== PORTAL TICKET ROUTES =====
  // A company's tickets: its portal tickets plus the live ones in its Zoho Desk
  // account. Clients see their company (subject to canAccessPortalTicket /
  // canSeeDeskTicket); an admin viewing as a company sees that company; an
  // admin not viewing as anyone sees every local ticket.
  app.get("/api/portal/tickets", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const isAdmin = req.user?.role === "admin";
      const scope = portalCompanyContext(req);
      const scopedClientId = isAdmin ? scope.impersonatingCompanyId : scope.companyId;

      const toListed = (t: any) => {
        const org = annotateTicketOrg(t, (id) => portalClients.get(id));
        return {
          id: t.id,
          ticketNumber: t.ticketNumber || `#TK${String(t.id).padStart(3, '0')}`,
          subject: t.subject,
          description: t.description,
          status: t.status,
          priority: t.priority,
          category: t.category || "General",
          createdAt: t.createdAt,
          updatedAt: t.updatedAt,
          clientId: t.clientId || null,
          companyName: org.companyName,
          isInternal: org.isInternal,
          zohoTicketId: parseZohoTicketId(t.assignedTo),
          hubTicketId: parseHubAssignedTo(t.assignedTo),
        };
      };

      if (isAdmin && !scopedClientId) {
        const tickets = await storage.getPortalTickets(undefined);
        return res.json({
          tickets: tickets.map(toListed).map(({ zohoTicketId: _z, hubTicketId: _h, ...t }) => ({ ...t, source: "portal" })),
          desk: { scope: "all-local", syncedAt: null, error: null },
        });
      }

      if (!scopedClientId) {
        // A signed-in user with no company: only what they opened themselves.
        const own = await storage.getPortalTickets(req.userId || "");
        return res.json({
          tickets: own.map(toListed).map(({ zohoTicketId: _z, hubTicketId: _h, ...t }) => ({ ...t, source: "portal" })),
          desk: { scope: "own", syncedAt: null, error: null },
        });
      }

      const allLocal = await storage.getPortalTickets(undefined);
      const local = allLocal
        .filter((t) => t.clientId === scopedClientId)
        .filter((t) => isAdmin || canAccessPortalTicket(req.user, t))
        .map(toListed);

      const client = portalClients.get(scopedClientId);
      const listCtx = { clientId: scopedClientId, companyName: client?.companyName || scope.companyName || null };

      // TICKETS_SOURCE=hub: the account's tickets come from the Hub. A Hub
      // that cannot answer falls through to the Desk list, so the page still
      // shows the company's tickets.
      if (ticketsSource() === "hub" && client?.hubAccountId) {
        const fromHub = await hubTickets.list({ accountId: String(client.hubAccountId), portalClientId: client.id });
        if (fromHub.ok) {
          const visibleHub = isAdmin
            ? fromHub.data.tickets
            : fromHub.data.tickets.filter((t) => canSeeHubTicket(req.user, t));
          return res.json({
            tickets: mergePortalAndHubTickets(local, visibleHub, listCtx),
            desk: { scope: "company", source: "hub", linked: true, syncedAt: fromHub.data.generatedAt, error: null },
          });
        }
      }

      const desk = client
        ? await deskTicketSync.getTicketsForClient(deskSnapshot(client))
        : null;
      const deskTickets = desk?.tickets ?? [];
      const visibleDesk = isAdmin
        ? deskTickets
        : deskTickets.filter((t) => canSeeDeskTicket(req.user, t, desk?.scope));

      res.json({
        tickets: mergePortalAndDeskTickets(local.map(({ hubTicketId: _h, ...t }) => t), visibleDesk, listCtx),
        desk: {
          scope: "company",
          linked: !!desk?.linked,
          syncedAt: desk?.syncedAt ? new Date(desk.syncedAt).toISOString() : null,
          error: desk?.error ?? null,
        },
      });
    } catch (error: any) {
      if (sendStorageUnavailable(res, error)) return;
      res.status(500).json({ error: error.message });
    }
  });

  /**
   * Load a Desk-only ticket (`desk-<id>`) for the caller, or answer the request.
   * Allowed when the ticket is in the Desk scope (account or contacts) of the
   * company the caller is scoped to and canSeeDeskTicket passes; an unscoped
   * admin may read any.
   */
  async function loadScopedDeskTicket(req: AuthenticatedRequest, res: Response, deskTicketId: string) {
    if (!zohoClient.isConfigured()) {
      res.status(404).json({ error: "Ticket not found" });
      return null;
    }
    const isAdmin = req.user?.role === "admin";
    const scope = portalCompanyContext(req);
    const scopedClientId = isAdmin ? scope.impersonatingCompanyId : scope.companyId;
    const ticket = await zohoDeskService.getTicketById(deskTicketId);
    if (!ticket) {
      res.status(404).json({ error: "Ticket not found" });
      return null;
    }
    const client = scopedClientId ? portalClients.get(scopedClientId) : undefined;
    if (!(isAdmin && !scopedClientId)) {
      const deskScope = client ? await deskTicketSync.scopeFor(deskSnapshot(client)) : null;
      if (!deskScope || !ticketInScope(ticket, deskScope)) {
        res.status(404).json({ error: "Ticket not found" });
        return null;
      }
      if (!isAdmin && !canSeeDeskTicket(req.user, ticket, deskScope)) {
        res.status(403).json({ error: "Access denied" });
        return null;
      }
    }
    return { ticket, clientId: client?.id || null, companyName: client?.companyName || null };
  }

  /**
   * Load a Hub-only ticket (`hub-<id>`) for the caller, or answer the request.
   * The Hub only returns tickets of the account named in the signed query, so
   * the company the caller is scoped to is the tenant check; a non-admin also
   * needs canSeeHubTicket. An unscoped admin has no account to ask with.
   */
  async function loadScopedHubTicket(req: AuthenticatedRequest, res: Response, hubTicketId: number) {
    const isAdmin = req.user?.role === "admin";
    const scope = portalCompanyContext(req);
    const scopedClientId = isAdmin ? scope.impersonatingCompanyId : scope.companyId;
    const client = scopedClientId ? portalClients.get(scopedClientId) : undefined;
    if (!client?.hubAccountId) {
      res.status(404).json({ error: "Ticket not found" });
      return null;
    }
    const tenant = { accountId: String(client.hubAccountId), portalClientId: client.id };
    const found = await hubTickets.get(tenant, hubTicketId);
    if (!found.ok) {
      if (found.reason === "refused" && (found.status === 404 || found.status === 409)) {
        res.status(404).json({ error: "Ticket not found" });
      } else {
        res.status(503).json({ error: "Tickets are unavailable right now. Please try again in a moment." });
      }
      return null;
    }
    if (!isAdmin && !canSeeHubTicket(req.user, found.data.ticket)) {
      res.status(403).json({ error: "Access denied" });
      return null;
    }
    return { tenant, ticket: found.data.ticket as HubTicket, conversation: found.data.conversation, client };
  }

  // DE Desk secure fields (#1179 slice 2): the portal ticket page and portal
  // chat (client side and DE side) hand a password or key to the Hub ticket
  // instead of the thread. Same tenant checks as the ticket detail route.
  // No validateInput/sanitiser here on purpose: it would rewrite the value.
  registerPortalSecureFieldRoutes(app, {
    guards: [authMiddleware as any],
    hubTickets,
    onStored: (req, meta) => logSecurityEvent("SECURE_FIELD_STORED", req as AuthenticatedRequest, meta),
    resolveTarget: async (rawReq, res, id) => {
      const req = rawReq as AuthenticatedRequest;
      const isDeStaff = req.user?.role === "admin";
      const authorName = String(req.user?.fullName || req.user?.email || (isDeStaff ? "DE staff" : "Client")).trim().slice(0, 120);
      const hubOnlyId = parseHubPortalTicketId(id);
      if (hubOnlyId != null) {
        const loaded = await loadScopedHubTicket(req, res, hubOnlyId);
        if (!loaded) return null;
        return { tenant: loaded.tenant, hubTicketId: hubOnlyId, isDeStaff, authorName };
      }
      if (parseDeskPortalTicketId(id)) {
        res.status(409).json({ error: SECURE_FIELDS_UNAVAILABLE, code: "secure_fields_unavailable" });
        return null;
      }
      let ticket: Awaited<ReturnType<typeof storage.getPortalTicket>>;
      try {
        ticket = await storage.getPortalTicket(id);
      } catch (error: any) {
        if (sendStorageUnavailable(res, error)) return null;
        throw error;
      }
      if (!ticket) {
        res.status(404).json({ error: "Ticket not found" });
        return null;
      }
      if (!canAccessPortalTicket(req.user, ticket)) {
        res.status(403).json({ error: "Access denied" });
        return null;
      }
      const linkedHubId = parseHubAssignedTo(ticket.assignedTo);
      const owner = ticket.clientId ? portalClients.get(ticket.clientId) : undefined;
      if (linkedHubId == null || !owner?.hubAccountId) {
        res.status(409).json({ error: SECURE_FIELDS_UNAVAILABLE, code: "secure_fields_unavailable" });
        return null;
      }
      return { tenant: { accountId: String(owner.hubAccountId), portalClientId: owner.id }, hubTicketId: linkedHubId, isDeStaff, authorName };
    },
  });

  // Create new ticket
  app.post("/api/portal/tickets", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { subject, description, priority, category, clientId: requestedClientId } = req.body;
      
      if (!subject || !description) {
        return res.status(400).json({ error: "Subject and description are required" });
      }
      if (sendCardDataRejected(res, subject, description)) return;

      const userId = req.userId || "";
      const userEmail = req.user?.email || "";
      const liveUser = userEmail ? portalUsers.get(userEmail) : undefined;

      const target = resolveTicketCreateTarget({
        actor: {
          role: req.user?.role || liveUser?.role || "user",
          clientId: req.user?.clientId || liveUser?.clientId || null,
          impersonatingCompanyId: req.user?.impersonatingCompanyId || null,
          impersonatingCompanyName: req.user?.impersonatingCompanyName || null,
        },
        requestedClientId: typeof requestedClientId === "string" ? requestedClientId : null,
        getClient: (id) => portalClients.get(id),
        listClients: () => Array.from(portalClients.values()),
        ensureInternalClient: () => ensureInternalMspClient(),
      });
      if (!target.ok) {
        return res.status(target.status).json({ error: target.error });
      }
      const resolvedClientId = target.clientId;

      // Generate ticket number
      const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`;

      // Map priority to Zoho-compatible values
      const priorityMap: Record<string, string> = {
        low: "Low",
        medium: "Medium",
        high: "High",
        critical: "High",
      };

      // Create ticket in local database
      const ticket = await storage.createPortalTicket({
        clientId: resolvedClientId,
        createdBy: userId,
        ticketNumber,
        subject,
        description,
        status: "open",
        priority: priority || "medium",
        category: category || "general",
      });

      // TICKETS_SOURCE=hub: the Hub takes the ticket first (Desk gets it
      // through the Hub sync). Otherwise, or when the Hub cannot take it, the
      // Desk path below runs as before and a reconciliation note records the miss.
      let hubTicketId: number | null = null;
      let hubMiss: ReturnType<typeof hubFailureFields> | null = null;
      const ticketHubAccountId = resolvedClientId ? portalClients.get(resolvedClientId)?.hubAccountId ?? null : null;
      if (ticketsSource() === "hub") {
        if (!ticketHubAccountId) {
          hubMiss = hubFailureFields({ reason: "no_account" });
        } else {
          const created = await hubTickets.create(
            { accountId: String(ticketHubAccountId), portalClientId: resolvedClientId },
            {
              idempotencyKey: hubIdempotencyKey("portal", ticketNumber),
              channel: "client_portal",
              subject: String(subject).slice(0, 200),
              description: String(description).slice(0, 8000),
              priority: hubPriorityFromPortal(priority),
              requesterEmail: String(userEmail).trim().toLowerCase(),
              requesterName: req.user?.fullName ? String(req.user.fullName).slice(0, 120) : null,
              portalReference: ticketNumber,
            },
          );
          if (created.ok) {
            hubTicketId = created.data.ticket.id;
            try {
              await storage.updatePortalTicket(ticket.id, { assignedTo: hubAssignedTo(hubTicketId) });
            } catch {}
          } else {
            hubMiss = hubFailureFields(created);
          }
        }
      }

      // Sync to Zoho Desk (non-blocking — local ticket succeeds regardless)
      let zohoTicketId: string | null = null;
      if (hubTicketId == null) try {
        const { zohoDeskService } = await import("./zoho/zohoDesk");
        const { zohoClient } = await import("./zoho/zohoClient");
        
        if (zohoClient.isConfigured()) {
          // Look up or reference the contact in Zoho Desk by email
          let contactId: string | undefined;
          try {
            const contact = await zohoDeskService.getContactByEmail(userEmail);
            if (contact) {
              contactId = contact.id;
            }
          } catch (contactErr) {
            console.warn("Could not look up Zoho Desk contact:", contactErr);
          }

          const hubAccountId = resolvedClientId
            ? portalClients.get(resolvedClientId)?.hubAccountId
            : null;
          const zohoTicket = await zohoDeskService.createTicket({
            source: "client-portal",
            subject,
            description: hubAccountId
              ? `${description}\n\ncanonicalAccountId: ${hubAccountId}`
              : description,
            contactId,
            email: contactId ? undefined : userEmail,
            priority: priorityMap[priority] || "Medium",
          });
          zohoTicketId = zohoTicket.id;
          console.log(`✅ Ticket ${ticketNumber} synced to Zoho Desk: ${zohoTicket.id}`);

          // Store the Zoho ticket ID on the local ticket for reference
          try {
            await storage.updatePortalTicket(ticket.id, { assignedTo: `zoho:${zohoTicket.id}` });
          } catch {}
        }
      } catch (zohoError: any) {
        console.warn("Could not sync ticket to Zoho Desk:", zohoError?.message || zohoError);
      }
      if (hubTicketId == null && !zohoTicketId) {
        // desk-ticket-failover: the portal keeps its own row, and the Desk gets
        // the ticket by email now and by API when the token works again.
        try {
          const { fallbackTicket, saveTicketOutsideDesk } = await import("./deskTicketFallback");
          await saveTicketOutsideDesk(
            fallbackTicket({
              source: "client-portal",
              email: userEmail,
              subject,
              description: `${description}\n\n---\nPortal ticket ${ticketNumber} (client ${resolvedClientId}).`,
              priority: priorityMap[priority] || "Medium",
              reason: "desk_sync_failed",
              reference: ticketNumber,
            }),
            { acknowledge: false },
          );
        } catch (fallbackError: any) {
          console.error("Desk fallback for portal ticket failed:", fallbackError?.message || fallbackError);
        }
      }

      if (hubMiss) {
        recordTicketReconciliation({
          kind: "create",
          channel: "client_portal",
          ...hubMiss,
          handedTo: "desk",
          reference: ticketNumber,
          portalClientId: resolvedClientId,
          hubAccountId: ticketHubAccountId ? String(ticketHubAccountId) : null,
          deskTicketId: zohoTicketId,
          requesterEmail: userEmail,
          subject: String(subject).slice(0, 200),
          hubTicketId: null,
        });
      }

      res.status(201).json({
        success: true,
        ticket: {
          ...ticket,
          companyName: target.companyName,
          isInternal: target.isInternal,
        },
        zohoTicketId,
        ...(hubTicketId != null ? { hubTicketId } : {}),
      });
      logSecurityEvent("TICKET_CREATED", req, {
        ticketId: ticket.id,
        ticketNumber,
        zohoTicketId,
        hubTicketId,
        clientId: resolvedClientId,
        isInternal: target.isInternal,
      });
    } catch (error: any) {
      if (sendStorageUnavailable(res, error)) return;
      console.error("Ticket creation error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Attach a file after ticket create. Zoho Desk create-ticket is JSON-only;
  // attachments go to POST /tickets/{id}/attachments (multipart) once the ticket exists.
  app.post(
    "/api/portal/tickets/:id/attachments",
    authMiddleware,
    express.raw({ type: "*/*", limit: PORTAL_TICKET_MAX_FILE_BYTES }),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const ticket = await storage.getPortalTicket(req.params.id);
        if (!ticket) {
          return res.status(404).json({ error: "Ticket not found" });
        }

        if (!canAccessPortalTicket(req.user, ticket)) {
          return res.status(403).json({ error: "Access denied" });
        }

        const rawName = req.headers["x-filename"];
        const headerName = Array.isArray(rawName) ? rawName[0] : rawName;
        let filename = "attachment";
        try {
          filename = decodeURIComponent(String(headerName || "attachment"));
        } catch {
          filename = String(headerName || "attachment");
        }

        const body = req.body;
        const buffer = Buffer.isBuffer(body)
          ? body
          : Buffer.from(body || [], typeof body === "string" ? "binary" : undefined);

        const validated = validatePortalTicketUpload({
          filename,
          buffer,
          declaredMime: req.headers["content-type"],
        });

        const zohoTicketId = parseZohoTicketId(ticket.assignedTo);
        if (!zohoTicketId || !zohoClient.isConfigured()) {
          return res.status(503).json({
            error:
              "Ticket was created, but file upload needs Zoho Desk sync. Email support with your ticket ID and attach the file there.",
          });
        }

        await zohoDeskService.uploadTicketAttachment(zohoTicketId, {
          filename: validated.filename,
          contentType: validated.contentType,
          buffer,
        });

        logSecurityEvent("TICKET_ATTACHMENT_UPLOADED", req, {
          ticketId: ticket.id,
          filename: validated.filename,
          bytes: buffer.length,
        });
        res.json({ success: true, filename: validated.filename });
      } catch (error: any) {
        if (sendStorageUnavailable(res, error)) return;
        if (error instanceof PortalTicketUploadError) {
          return res.status(error.status).json({ error: error.message });
        }
        console.error("Ticket attachment error:", error?.response?.data || error?.message || error);
        res.status(502).json({ error: "Could not attach the file to the support ticket." });
      }
    },
  );

  // Get single ticket by ID
  app.get("/api/portal/tickets/:id", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      const hubOnlyId = parseHubPortalTicketId(id);
      if (hubOnlyId != null) {
        const loaded = await loadScopedHubTicket(req, res, hubOnlyId);
        if (!loaded) return;
        return res.json({
          ticket: {
            ...hubTicketToListed(loaded.ticket, { clientId: loaded.client.id, companyName: loaded.client.companyName || null }),
            comments: loaded.conversation.map((m) => ({
              id: `hub-${m.id}`,
              author: m.from === "client" ? m.authorName || "Client" : "Support",
              role: m.from === "client" ? "Client" : "Support",
              content: m.body,
              timestamp: m.at,
            })),
          },
        });
      }
      const deskTicketId = parseDeskPortalTicketId(id);
      if (deskTicketId) {
        const loaded = await loadScopedDeskTicket(req, res, deskTicketId);
        if (!loaded) return;
        const isAdmin = req.user?.role === "admin";
        let conversations: Awaited<ReturnType<typeof zohoDeskService.getTicketConversations>> = [];
        try {
          conversations = await zohoDeskService.getTicketConversations(deskTicketId);
        } catch (convError: any) {
          console.warn("Could not read Desk conversations:", convError?.message || convError);
        }
        const listed = deskTicketToListed(loaded.ticket, { clientId: loaded.clientId, companyName: loaded.companyName });
        return res.json({
          ticket: {
            ...listed,
            description: deskHtmlToText(loaded.ticket.description),
            status: mapDeskStatus(loaded.ticket.status, loaded.ticket.statusType),
            priority: mapDeskPriority(loaded.ticket.priority),
            comments: deskConversationsToComments(conversations, { isAdmin, viewerEmail: req.user?.email }),
          },
        });
      }
      const ticket = await storage.getPortalTicket(id);
      if (!ticket) {
        return res.status(404).json({ error: "Ticket not found" });
      }

      const isAdmin = req.user?.role === "admin";
      if (!canAccessPortalTicket(req.user, ticket)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const comments = await storage.getPortalTicketComments(id);
      // Never expose internal support notes to non-admin clients
      const visibleComments = isAdmin
        ? comments
        : comments.filter((c) => !c.isInternal);

      const org = annotateTicketOrg(ticket, (id) => portalClients.get(id));
      res.json({
        ticket: {
          ...ticket,
          ticketNumber: ticket.ticketNumber || `#TK${String(ticket.id).padStart(3, '0')}`,
          companyName: org.companyName,
          isInternal: org.isInternal,
          comments: visibleComments.map(c => ({
            id: c.id,
            author: c.userId === req.userId ? "You" : "Support",
            role: isAdmin && c.isInternal ? "Support Engineer" : (c.userId === req.userId ? "Client" : "Support"),
            content: c.content,
            timestamp: c.createdAt,
            ...(isAdmin ? { isInternal: !!c.isInternal } : {}),
          })),
        },
      });
    } catch (error: any) {
      if (sendStorageUnavailable(res, error)) return;
      res.status(500).json({ error: "Failed to retrieve ticket" });
    }
  });

  app.post("/api/portal/tickets/:id/comments", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      const { content } = req.body;
      
      if (!content) {
        return res.status(400).json({ error: "Content is required" });
      }
      if (sendCardDataRejected(res, content)) return;

      const hubOnlyId = parseHubPortalTicketId(id);
      if (hubOnlyId != null) {
        const loaded = await loadScopedHubTicket(req, res, hubOnlyId);
        if (!loaded) return;
        const sent = await hubTickets.reply(loaded.tenant, hubOnlyId, {
          idempotencyKey: hubIdempotencyKey("reply"),
          authorName: String(req.user?.fullName || req.user?.email || "Client").slice(0, 120),
          authorEmail: String(req.user?.email || "").trim().toLowerCase(),
          body: String(content).slice(0, 8000),
        });
        if (!sent.ok) {
          // The Hub took the read a moment ago; when its Desk copy is known,
          // the reply still reaches DE through Desk and the miss is noted.
          const deskCopy = loaded.ticket.deskTicketId;
          if (deskCopy && sent.reason !== "refused") {
            try {
              const author = req.user?.fullName || req.user?.email || "Client";
              await zohoDeskService.addPublicTicketComment(deskCopy, `${author}:\n${String(content).slice(0, 8000)}`);
              recordTicketReconciliation({
                kind: "reply",
                channel: "client_portal",
                ...hubFailureFields(sent),
                handedTo: "desk",
                reference: loaded.ticket.number,
                portalClientId: loaded.client.id,
                hubAccountId: loaded.tenant.accountId,
                deskTicketId: deskCopy,
                requesterEmail: String(req.user?.email || ""),
                subject: null,
                hubTicketId: hubOnlyId,
              });
              res.json({ success: true });
              logSecurityEvent("TICKET_COMMENT_ADDED", req, { ticketId: id, zohoTicketId: deskCopy, hubMissed: true });
              return;
            } catch (deskError: any) {
              console.warn("Could not post reply to Zoho Desk after the Hub missed it:", deskError?.message || deskError);
            }
          }
          return res.status(502).json({ error: "We couldn't send that reply just now. Please try again in a moment." });
        }
        res.json({ success: true });
        logSecurityEvent("TICKET_COMMENT_ADDED", req, { ticketId: id, hubTicketId: hubOnlyId });
        return;
      }

      const deskTicketId = parseDeskPortalTicketId(id);
      if (deskTicketId) {
        const loaded = await loadScopedDeskTicket(req, res, deskTicketId);
        if (!loaded) return;
        const author = req.user?.fullName || req.user?.email || "Client";
        try {
          await zohoDeskService.addPublicTicketComment(deskTicketId, `${author}:\n${String(content).slice(0, 8000)}`);
        } catch (deskError: any) {
          console.warn("Could not post reply to Zoho Desk:", deskError?.response?.data || deskError?.message);
          return res.status(502).json({ error: "We couldn't send that reply just now. Please try again in a moment." });
        }
        res.json({ success: true });
        logSecurityEvent("TICKET_COMMENT_ADDED", req, { ticketId: id, zohoTicketId: deskTicketId });
        return;
      }

      const ticket = await storage.getPortalTicket(id);
      if (!ticket) {
        return res.status(404).json({ error: "Ticket not found" });
      }

      if (!canAccessPortalTicket(req.user, ticket)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const comment = await storage.createPortalTicketComment({
        id: randomId(),
        ticketId: id,
        content,
        authorId: req.userId || "",
        authorName: req.user?.fullName || "Client",
        isInternal: false,
        createdAt: new Date(),
      });

      const zohoTicketId = parseZohoTicketId(ticket.assignedTo);
      if (zohoTicketId && zohoClient.isConfigured()) {
        const author = req.user?.fullName || req.user?.email || "Client";
        void zohoDeskService.addTicketComment(
          zohoTicketId,
          `${author}:\n${String(content).slice(0, 8000)}`,
        );
      }

      // A portal ticket created through the Hub (`hub:<id>`): the reply goes
      // to the Hub too. The comment is already stored here, so a Hub miss
      // loses nothing; it is noted for reconciliation.
      const linkedHubId = parseHubAssignedTo(ticket.assignedTo);
      const ticketClient = ticket.clientId ? portalClients.get(ticket.clientId) : undefined;
      if (linkedHubId != null) {
        const accountId = ticketClient?.hubAccountId ? String(ticketClient.hubAccountId) : null;
        const replyKey = hubIdempotencyKey("reply", comment.id);
        void (async () => {
          const sent = accountId
            ? await hubTickets.reply({ accountId, portalClientId: ticketClient!.id }, linkedHubId, {
                idempotencyKey: replyKey,
                authorName: String(req.user?.fullName || req.user?.email || "Client").slice(0, 120),
                authorEmail: String(req.user?.email || "").trim().toLowerCase(),
                body: String(content).slice(0, 8000),
              })
            : ({ ok: false, reason: "no_account" } as const);
          if (!sent.ok) {
            recordTicketReconciliation({
              kind: "reply",
              channel: "client_portal",
              ...hubFailureFields(sent),
              handedTo: "portal_only",
              reference: ticket.ticketNumber || null,
              portalClientId: ticket.clientId || null,
              hubAccountId: accountId,
              deskTicketId: null,
              requesterEmail: String(req.user?.email || ""),
              subject: null,
              hubTicketId: linkedHubId,
            });
          }
        })().catch((err) => console.warn("[TICKETS-SOURCE] Hub reply failed:", err?.message || err));
      }

      res.json({ success: true, comment });
      logSecurityEvent("TICKET_COMMENT_ADDED", req, { ticketId: id });
    } catch (error: any) {
      if (sendStorageUnavailable(res, error)) return;
      res.status(500).json({ error: error.message });
    }
  });

  // ===== PORTAL AUTHENTICATION =====
  // Note: portalUsers / portalClients are durable via portalAuthStore (initialized above)
  // sessionStore is module-level for authMiddleware access
  
  // Email verification and password-reset tokens are durable and hashed (server/portalAuthTokens.ts, #251).

  // MFA pending challenges — stores temporary MFA session tokens during login
  const mfaChallenges = new Map<string, PortalMfaChallenge>();
  const MFA_MAX_ATTEMPTS = 5;

  // MFA TOTP setup — temporary storage while user confirms setup
  const mfaPendingSetups = new Map<string, {
    userId: string;
    method: 'totp' | 'email';
    secret: string;
    createdAt: number;
  }>();

  // Passkey registration ceremonies live in portalPasskeyEnrollmentRoutes.ts (single use, 10 minutes).

  // Portal Register Endpoint — creates prospect client + durable user
  /** What a portal user's password may not contain (shared/passwordPolicy.ts). */
  const portalPasswordContext = (user: any): PasswordContext => ({
    email: user?.email,
    username: user?.username,
    fullName: user?.fullName,
    companyName: user?.clientId ? (portalClients.get(user.clientId) as any)?.companyName : null,
  });

  app.post("/api/portal/register", [formSubmissionRateLimiter, verifyTurnstile, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { email, username, password, companyName, fullName } = req.body;

      if (!email || !username || !password) {
        return res.status(400).json({ message: "Email, username, and password are required" });
      }

      // Check if user already exists
      if (portalUsers.has(email) || portalUsers.has(username)) {
        return res.status(400).json({ message: "Email or username already exists" });
      }

      // Shared policy (shared/passwordPolicy.ts) plus the breached-password check.
      const passwordError = await newPasswordError(password, { email, username, fullName, companyName });
      if (passwordError) return res.status(400).json({ message: passwordError });

      // Hash password with bcrypt
      const bcryptMod = await import('bcrypt');
      const hashedPassword = await bcryptMod.hash(password, 12);
      
      const newUser = {
        id: randomId(),
        email,
        username,
        password: hashedPassword,
        role: "user",
        storeRole: "prospect" as StoreRole,
        fullName: fullName || username,
        emailVerified: false,
        isActive: true,
        clientId: null as string | null,
        createdAt: new Date(),
      };

      await createProspectClientForUser(newUser, companyName);
      // Reload after client link
      const saved = portalUsers.get(email) || newUser;

      // Generate email verification token (durable, hashed). The account is already
      // committed; if the token cannot be stored the user can request a new link.
      let verificationToken: string | null = null;
      try {
        verificationToken = await issueAuthToken({
          purpose: "email_verification",
          userId: saved.id,
          email: saved.email,
          ttlMs: EMAIL_VERIFICATION_TTL_MS,
        });
      } catch (tokenError) {
        logger.warn("Could not store verification token at registration", { error: String((tokenError as Error)?.message || tokenError) });
      }

      // Send email verification
      const baseUrl = process.env.APP_URL || "https://digeratiexperts.com";
      if (verificationToken) {
        const verificationLink = `${baseUrl}/api/portal/verify-email?token=${verificationToken}`;
        notificationService.sendEmailVerification({
          email: saved.email,
          name: saved.fullName,
          verificationLink,
        }).catch(err => logger.warn("Failed to send verification email", err));
      }

      logSecurityEvent("PORTAL_USER_REGISTERED", req, {
        userId: saved.id,
        email,
        clientId: saved.clientId,
        storeRole: saved.storeRole,
        emailVerified: false,
      });

      return res.json({
        success: true,
        message: "Account created successfully. Please check your email to verify your account.",
        requiresVerification: true,
        user: {
          id: saved.id,
          email: saved.email,
          username: saved.username,
          fullName: saved.fullName,
          role: saved.role,
          storeRole: saved.storeRole || "prospect",
          clientId: saved.clientId || null,
          emailVerified: false,
        },
      });
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      console.error("[ERROR] Portal registration failed:", error);
      res.status(500).json({ message: "Registration failed" });
    }
  });

  // Email Verification Endpoint
  app.get("/api/portal/verify-email", async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { token } = req.query;

      if (!token || typeof token !== 'string') {
        return res.redirect('/portal/login?error=invalid_token&message=Invalid verification link');
      }

      // Single-use, atomic: a second click (or a replay) finds the token consumed.
      const consumed = await consumeAuthToken("email_verification", token);
      if (!consumed.ok) {
        return consumed.reason === "expired"
          ? res.redirect('/portal/login?error=expired_token&message=Verification link has expired. Please request a new one.')
          : res.redirect('/portal/login?error=invalid_token&message=Verification link is invalid or has already been used');
      }
      const tokenData = { email: consumed.email };

      // Find and update user
      const user = portalUsers.get(tokenData.email);
      if (!user) {
        return res.redirect('/portal/login?error=user_not_found&message=User not found');
      }

      // Mark user as verified. If the durable write fails the link is released so the user can retry it.
      user.emailVerified = true;
      try {
        await portalUsers.commit(user);
      } catch (commitError) {
        await releaseAuthToken(consumed.id).catch(() => undefined);
        throw commitError;
      }

      logSecurityEvent("EMAIL_VERIFIED", req, { userId: user.id, email: tokenData.email });

      // Redirect to portal login with success message
      return res.redirect('/portal/login?verified=true&message=Email verified successfully! You can now log in.');
    } catch (error: any) {
      if (error instanceof PortalPersistenceError) {
        // The link was released above, so the same email link works on a retry.
        logger.error("Email verification could not be saved", error);
        return res.redirect('/portal/login?error=verification_unavailable&message=We could not confirm your email just now. Your link still works; please try it again in a moment.');
      }
      console.error("[ERROR] Email verification failed:", error);
      return res.redirect('/portal/login?error=verification_failed&message=Email verification failed');
    }
  });

  // Resend Verification Email Endpoint
  app.post("/api/portal/resend-verification", [formSubmissionRateLimiter, verifyTurnstile, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    // The same answer for every case below, so this endpoint never reveals
    // whether an account exists or is already verified (issue #252).
    const genericOk = () =>
      res.json({
        success: true,
        message: "If an account exists with this email, a new verification link has been sent.",
      });
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      // A missing account, or one already verified, gets the same answer and no email.
      const user = portalUsers.get(email);
      if (!user || user.emailVerified) {
        return genericOk();
      }

      // Per-email cooldown: if a link was just sent, do not mint and send another,
      // so the inbox cannot be flooded by a caller rotating IPs past the rate limit.
      if (await hasFreshAuthToken("email_verification", user.email, RESEND_COOLDOWN_MS)) {
        return genericOk();
      }

      // Issuing revokes any older unused verification token for this user.
      const verificationToken = await issueAuthToken({
        purpose: "email_verification",
        userId: user.id,
        email: user.email,
        ttlMs: EMAIL_VERIFICATION_TTL_MS,
      });

      // Send verification email
      const baseUrl = process.env.APP_URL || "https://digeratiexperts.com";
      const verificationLink = `${baseUrl}/api/portal/verify-email?token=${verificationToken}`;
      notificationService.sendEmailVerification({
        email: user.email,
        name: user.fullName,
        verificationLink,
      }).catch(err => logger.warn("Failed to resend verification email", err));

      logSecurityEvent("VERIFICATION_EMAIL_RESENT", req, { email });

      return genericOk();
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      console.error("[ERROR] Resend verification failed:", error);
      res.status(500).json({ message: "Failed to resend verification email" });
    }
  });

  // Forgot Password — request reset link
  app.post("/api/portal/forgot-password", [formSubmissionRateLimiter, verifyTurnstile, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ message: "Email is required" });

      const SAFE_RESPONSE = { success: true, message: "If an account exists with this email, a password reset link has been sent." };

      const user = portalUsers.get(email);
      if (!user) return res.json(SAFE_RESPONSE);

      // Issuing revokes any older unused reset token for this user.
      const resetToken = await issueAuthToken({
        purpose: "password_reset",
        userId: user.id,
        email: user.email,
        ttlMs: PASSWORD_RESET_TTL_MS,
      });

      const baseUrl = process.env.APP_URL || "https://digeratiexperts.com";
      const resetLink = `${baseUrl}/portal/reset-password?token=${resetToken}`;
      notificationService.sendPasswordReset({ email: user.email, name: user.fullName, resetLink })
        .catch(err => logger.warn("Failed to send password reset email", err));

      logSecurityEvent("PASSWORD_RESET_REQUESTED", req, { email });
      return res.json(SAFE_RESPONSE);
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      logger.error("Forgot password failed", error);
      return res.status(500).json({ message: "Request failed" });
    }
  });

  // Reset Password — submit new password using token
  app.post("/api/portal/reset-password", [formSubmissionRateLimiter, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { token, password } = req.body;
      if (!token || !password) return res.status(400).json({ message: "Token and new password are required" });

      // Policy first, so a weak password does not burn the link. Personal-info
      // rules need the account, so they run again after the token resolves.
      const policyError = await newPasswordError(password);
      if (policyError) return res.status(400).json({ message: policyError });

      // Single-use, atomic consume; released again if the new password cannot be saved.
      const consumed = await consumeAuthToken("password_reset", token);
      if (!consumed.ok) {
        return res.status(400).json({ message: "Reset link is invalid or has expired. Please request a new one." });
      }
      const tokenData = { email: consumed.email };

      const user = portalUsers.get(tokenData.email);
      if (!user) return res.status(400).json({ message: "Account not found" });

      const personalError = passwordPolicyError(password, portalPasswordContext(user));
      if (personalError) {
        await releaseAuthToken(consumed.id).catch(() => undefined);
        return res.status(400).json({ message: personalError });
      }

      const bcrypt = await import('bcrypt');
      user.password = await bcrypt.hash(password, 12);
      // Sign the account out everywhere: every token issued before this instant is rejected (#242).
      (user as any).sessionsValidAfter = cutoffNow();
      try {
        await portalUsers.commit(user);
      } catch (commitError) {
        await releaseAuthToken(consumed.id).catch(() => undefined);
        throw commitError;
      }
      for (const [sid, session] of Array.from(sessionStore.entries())) {
        if (session.userId === user.id) sessionStore.delete(sid);
      }

      logSecurityEvent("PASSWORD_RESET_COMPLETED", req, { email: tokenData.email });
      return res.json({ success: true, message: "Password updated successfully. You can now log in." });
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      logger.error("Reset password failed", error);
      return res.status(500).json({ message: "Password reset failed" });
    }
  });

  // Portal Login Endpoint
  // Helper: complete login and return token + session
  //
  // Break-glass login alert (lane A, additive — lane-a-update-2.md §1, corrected
  // by lane-a-update-3.md §2): every successful login by the break-glass account
  // alerts PORTAL_BREAK_GLASS_ALERT_EMAIL. When that is unset nothing is sent and
  // a warning is logged — there is no invented default address. It is an alert,
  // never a second factor.
  function alertBreakGlassLogin(user: any, req: AuthenticatedRequest): void {
    if (user?.role !== "admin") return;
    sendBreakGlassAlert("Break-glass portal login", [
      `Account: ${user.email}`,
      `When: ${new Date().toISOString()}`,
      `IP: ${clientIpFromReq(req) || "unknown"}`,
      `Agent: ${typeof req.headers?.["user-agent"] === "string" ? req.headers["user-agent"] : "unknown"}`,
      "If this was not you, sign out everywhere and rotate the account.",
    ]);
  }

  function completeLogin(user: any, req: AuthenticatedRequest, res: Response) {
    const sessionId = randomId();
    const now = Date.now();
    sessionStore.set(sessionId, { userId: user.id, createdAt: now, lastRotated: now });

    let storeRole: StoreRole = 'prospect';
    if (user.storeRole) {
      storeRole = user.storeRole as StoreRole;
    } else if (user.role === 'admin') {
      storeRole = 'admin';
    } else if (user.clientId) {
      const client = portalClients.get(user.clientId);
      if (client?.serviceType === 'managed') storeRole = 'managed';
      else if (client?.serviceType === 'comanaged') storeRole = 'comanaged';
    }

    const token = jwt.sign(buildPortalJwtClaims(user, storeRole), jwtSecret(), { expiresIn: "24h" });

    res.cookie("sessionId", sessionId, portalCookieOptions());
    setPortalAuthCookie(res, token);

    logSecurityEvent("PORTAL_USER_LOGIN", req, { userId: user.id, email: user.email, role: user.role, storeRole, sessionId });
    alertBreakGlassLogin(user, req);

    return res.json({
      success: true,
      sessionId,
      user: publicPortalUser(user, storeRole),
    });
  }

  function issueMfaChallenge(user: any, mfaMethod: PortalMfaMethod): string {
    const challengeToken = randomId();
    const TEN_MINUTES = 10 * 60 * 1000;
    const now = Date.now();

    if (mfaMethod === 'email') {
      const code = String(randomInt(100000, 1000000));
      mfaChallenges.set(challengeToken, {
        userId: user.id,
        email: user.email,
        method: 'email',
        emailCode: code,
        createdAt: now,
        expiresAt: now + TEN_MINUTES,
        attempts: 0,
      });
      notificationService.sendMfaCode({
        email: user.email,
        name: user.fullName,
        code,
      }).catch(err => logger.warn("Failed to send MFA email code", err));
    } else {
      mfaChallenges.set(challengeToken, {
        userId: user.id,
        email: user.email,
        method: mfaMethod === 'passkey' ? 'passkey' : 'totp',
        createdAt: now,
        expiresAt: now + TEN_MINUTES,
        attempts: 0,
      });
    }
    return challengeToken;
  }

  function completeLoginRedirect(user: any, req: AuthenticatedRequest, res: Response, returnTo: string) {
    const sessionId = randomId();
    const now = Date.now();
    sessionStore.set(sessionId, { userId: user.id, createdAt: now, lastRotated: now });

    let storeRole: StoreRole = "prospect";
    if (user.storeRole) {
      storeRole = user.storeRole as StoreRole;
    } else if (user.role === "admin") {
      storeRole = "admin";
    } else if (user.clientId) {
      const client = portalClients.get(user.clientId);
      if (client?.serviceType === "managed") storeRole = "managed";
      else if (client?.serviceType === "comanaged") storeRole = "comanaged";
    }

    const token = jwt.sign(buildPortalJwtClaims(user, storeRole), jwtSecret(), { expiresIn: "24h" });

    res.cookie("sessionId", sessionId, portalCookieOptions());
    setPortalAuthCookie(res, token);

    logSecurityEvent("PORTAL_USER_LOGIN", req, {
      userId: user.id,
      email: user.email,
      role: user.role,
      storeRole,
      sessionId,
      method: "zoho_sso",
    });
    alertBreakGlassLogin(user, req);

    const params = new URLSearchParams({
      zoho_sso: "1",
      returnTo: marketplaceReturnTo(returnTo),
    });
    return res.redirect(`/portal/login?${params.toString()}`);
  }

  async function resolveOrProvisionZohoPortalUser(
    profile: { email: string; fullName: string },
    req: AuthenticatedRequest,
  ) {
    const email = profile.email.trim().toLowerCase();
    let user = portalUsers.get(email);

    if (!user) {
      if (!isEmailAllowedForPortalOAuth(email)) {
        return null;
      }
      const isMaster = isMasterPortalEmail(email);
      const usernameBase = email.split("@")[0].replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 24) || "zoho";
      let username = usernameBase;
      let n = 1;
      while (portalUsers.has(username)) {
        username = `${usernameBase}${n++}`;
      }
      const password = await bcrypt.hash(randomBytes(32).toString("hex"), SALT_ROUNDS);
      user = {
        id: randomId(),
        email,
        username,
        password,
        role: isMaster ? "admin" : "user",
        storeRole: isMaster ? "admin" : "prospect",
        fullName: profile.fullName || username,
        clientId: null,
        emailVerified: true,
        isActive: true,
      };
      if (!isMaster) {
        await createProspectClientForUser(user);
      } else {
        await portalUsers.commit(user);
      }
      logSecurityEvent("PORTAL_USER_PROVISIONED_ZOHO", req, {
        email,
        role: user.role,
      });
    } else if (isMasterPortalEmail(email) && user.role !== "admin") {
      user.role = "admin";
      user.storeRole = "admin";
      await portalUsers.commit(user);
    }

    return user;
  }

  async function handlePortalZohoCallback(req: AuthenticatedRequest, res: Response) {
    const cfg = getZohoPortalConfig();
    if (!cfg.configured) {
      return res.redirect(portalLoginErrorRedirect("zoho_not_configured", "Zoho sign-in is not configured"));
    }

    const err = typeof req.query.error === "string" ? req.query.error : "";
    if (err) {
      clearZohoPkceCookie(res);
      return res.redirect(portalLoginErrorRedirect("zoho_denied", err));
    }

    const code = typeof req.query.code === "string" ? req.query.code : "";
    const state = typeof req.query.state === "string" ? req.query.state : "";
    const verified = state ? verifyZohoOAuthState(state) : null;
    const codeVerifier = readZohoPkceCookie(req);
    clearZohoPkceCookie(res);

    if (!code || !verified || !codeVerifier) {
      return res.redirect(portalLoginErrorRedirect("zoho_invalid_state", "Zoho sign-in session expired. Please try again."));
    }

    try {
      const tokens = await exchangeZohoAuthCode({ code, codeVerifier });
      const profile = await fetchZohoUserInfo(tokens.accessToken);

      if (!isEmailAllowedForPortalOAuth(profile.email) && !portalUsers.get(profile.email)) {
        return res.redirect(
          portalLoginErrorRedirect(
            "zoho_not_allowed",
            "This Zoho account is not authorized for the Client Portal.",
          ),
        );
      }

      const user = await resolveOrProvisionZohoPortalUser(profile, req);
      if (!user) {
        return res.redirect(
          portalLoginErrorRedirect(
            "zoho_not_allowed",
            "This Zoho account is not authorized for the Client Portal.",
          ),
        );
      }

      if (user.isActive === false) {
        return res.redirect(portalLoginErrorRedirect("zoho_disabled", "This portal account is disabled."));
      }

      const signInStep = zohoCallbackSignInStep(user, process.env, new Date(), resolveRpId(req.hostname));
      if (signInStep.kind === "must_enroll") {
        logSecurityEvent("MFA_ENROLL_REQUIRED", req, { email: user.email, reason: signInStep.reason, method: "zoho_sso" });
        return res.redirect(portalLoginErrorRedirect(MFA_ENROLL_REQUIRED_CODE, MFA_ENROLL_REQUIRED_MESSAGE));
      }
      if (signInStep.kind === "challenge") {
        const challengeToken = issueMfaChallenge(user, signInStep.method);
        logSecurityEvent("MFA_CHALLENGE_ISSUED", req, {
          email: user.email,
          method: signInStep.method,
          enrollmentFallback: signInStep.enrollmentFallback,
          via: "zoho_sso",
        });
        return res.redirect(portalMfaChallengeRedirect({
          mfaToken: challengeToken,
          mfaMethod: signInStep.method,
          passkeyAvailable: (user.mfaPasskeys || []).some((p: any) => p.rpId === resolveRpId(req.hostname)),
          returnTo: verified.returnTo,
        }));
      }

      return completeLoginRedirect(user, req, res, verified.returnTo);
    } catch (error: any) {
      if (error instanceof PortalPersistenceError) {
        // The Zoho step worked; the portal account could not be saved. Nothing was created.
        logger.error("Zoho sign-in could not save the portal account", error);
        return res.redirect(
          portalLoginErrorRedirect("zoho_unavailable", "We could not finish signing you in just now. Please try again in a moment."),
        );
      }
      console.error("[ERROR] Portal Zoho SSO failed:", error?.message || error);
      return res.redirect(portalLoginErrorRedirect("zoho_failed", "Zoho sign-in failed. Please try again."));
    }
  }

  // Zoho Public Platform SSO for Client Portal (not Hub)
  // Hub sign-in (off unless PORTAL_HUB_IDP_ENABLED=1 and the issuer and client secret are set).
  configureHubIdp({
    findSiteUserByEmail: (email) => {
      const user = portalAuthGetUser(email);
      return user ? { id: user.id, email: user.email } : null;
    },
    clearLegacySession: clearPortalAuthCookies,
    logEvent: (event, req, details) => {
      logSecurityEvent(event, req, details);
    },
  }).register(app);

  app.get("/api/portal/auth/zoho/status", (_req: AuthenticatedRequest, res: Response) => {
    const cfg = getZohoPortalConfig();
    return res.json({
      configured: cfg.configured,
      provider: "zoho",
      // Public-safe hint only — never expose client secret
      redirectConfigured: Boolean(cfg.redirectUri),
    });
  });

  app.get("/api/portal/auth/zoho/start", (req: AuthenticatedRequest, res: Response) => {
    const cfg = getZohoPortalConfig();
    if (!cfg.configured) {
      void recordLoginKnock({
        kind: "zoho_failed",
        ip: clientIpFromReq(req),
        userAgent: typeof req.headers?.["user-agent"] === "string" ? req.headers["user-agent"] : null,
        path: "/api/portal/auth/zoho/start",
        meta: { reason: "not_configured" },
      });
      return res.redirect(portalLoginErrorRedirect("zoho_not_configured", "Zoho sign-in is not configured"));
    }
    void recordLoginKnock({
      kind: "zoho_start",
      ip: clientIpFromReq(req),
      userAgent: typeof req.headers?.["user-agent"] === "string" ? req.headers["user-agent"] : null,
      path: "/api/portal/auth/zoho/start",
    });
    const returnTo = marketplaceReturnTo(req.query.returnTo);
    const { authorizeUrl, codeVerifier } = createZohoStartPayload(returnTo);
    setZohoPkceCookie(res, codeVerifier);
    return res.redirect(authorizeUrl);
  });

  /** Public page beacon has its own strict budget, independent of login attempts. */
  app.post("/api/portal/login-knocks/ping", loginKnockRateLimiter, async (req: AuthenticatedRequest, res: Response) => {
    try {
      await recordLoginKnock({
        kind: "page_hit",
        ip: clientIpFromReq(req),
        userAgent: typeof req.headers?.["user-agent"] === "string" ? req.headers["user-agent"] : null,
        path: typeof req.body?.path === "string" ? req.body.path : "/portal/login",
        meta: { source: "login_page_beacon" },
      });
      return res.json({ ok: true });
    } catch {
      return res.json({ ok: true });
    }
  });

  app.get("/api/portal/admin/login-knocks", [authMiddleware, requireAdmin], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sinceHours = Math.min(Number(req.query.hours) || 24, 168);
      const [summary, knocks] = await Promise.all([
        summarizeLoginKnocks(sinceHours),
        listLoginKnocks({ limit: 200, sinceHours }),
      ]);
      return res.json({ summary, knocks });
    } catch (error: any) {
      console.error("[ERROR] login-knocks list:", error);
      return res.status(500).json({ message: "Failed to load login knocks" });
    }
  });

  app.get("/api/portal/admin/lifecycle/status", [authMiddleware, requireAdmin], async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const status = await lifecycleIntegrationStatus();
      const events = await listLifecycleEvents(40);
      return res.json({ status, events });
    } catch (error: any) {
      console.error("[ERROR] lifecycle status:", error);
      return res.status(500).json({ message: "Failed to load lifecycle status" });
    }
  });

  app.post("/api/portal/admin/lifecycle/onboard", [authMiddleware, requireAdmin, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { email, companyName, firstName, lastName } = req.body || {};
      if (!email || typeof email !== "string") {
        return res.status(400).json({ message: "email is required" });
      }
      const event = await runLifecycle({
        action: "onboard",
        email,
        companyName,
        firstName,
        lastName,
        requestedBy: req.user?.email || null,
      });
      return res.json({ success: event.success, event });
    } catch (error: any) {
      console.error("[ERROR] lifecycle onboard:", error);
      return res.status(500).json({ message: "Onboard failed" });
    }
  });

  app.post("/api/portal/admin/lifecycle/offboard", [authMiddleware, requireAdmin, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { email, companyName, deleteJumpCloudUser } = req.body || {};
      if (!email || typeof email !== "string") {
        return res.status(400).json({ message: "email is required" });
      }
      const event = await runLifecycle({
        action: "offboard",
        email,
        companyName,
        deleteJumpCloudUser: !!deleteJumpCloudUser,
        requestedBy: req.user?.email || null,
      });
      return res.json({ success: event.success, event });
    } catch (error: any) {
      console.error("[ERROR] lifecycle offboard:", error);
      return res.status(500).json({ message: "Offboard failed" });
    }
  });

  app.get("/api/portal/auth/zoho/callback", handlePortalZohoCallback);
  // Alias for VPS ZOHO_PORTAL_OIDC_REDIRECT_URI / Zoho console registration
  app.get("/api/zoho/oauth/callback", handlePortalZohoCallback);

  app.post("/api/portal/login", [loginRateLimiter, verifyTurnstile, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      const user = portalUsers.get(email);

      if (!user) {
        logSecurityEvent("PORTAL_LOGIN_FAILED", req, { email });
        return res.status(401).json({ message: "Invalid email or password" });
      }
      if (!user.password) {
        logSecurityEvent("PORTAL_LOGIN_FAILED", req, { email });
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const bcrypt = await import('bcrypt');
      const passwordValid = await bcrypt.compare(password, user.password);
      
      if (!passwordValid) {
        logSecurityEvent("PORTAL_LOGIN_FAILED", req, { email });
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Break-glass strong-MFA enforcement (lane A). Built but OFF by default:
      // waiting on Joe (docs/lanes/lane-a-roles-nav.md → "Waiting on Joe"). When
      // PORTAL_BREAK_GLASS_REQUIRE_STRONG_MFA is set, the break-glass account may
      // only sign in with an enrolled passkey / hardware key — no email or code
      // fallback counts as a second factor (lane-a-update-2.md §1).
      if (user.role === "admin" && requireStrongMfa()) {
        const passkeys = Array.isArray(user.mfaPasskeys) ? user.mfaPasskeys : [];
        const strong = Boolean(user.mfaEnabled && user.mfaMethod === "passkey" && passkeys.length > 0);
        if (!strong) {
          logSecurityEvent("PORTAL_LOGIN_FAILED", req, {
            email,
            reason: "break_glass_strong_mfa_required",
          });
          return res.status(403).json({
            code: "STRONG_MFA_REQUIRED",
            message:
              "This account needs a passkey or hardware security key. Enroll one from your profile before signing in.",
          });
        }
      }

      if (user.role !== 'admin' && user.emailVerified === false) {
        logSecurityEvent("PORTAL_LOGIN_UNVERIFIED", req, { email });
        return res.status(403).json({ 
          message: "Please verify your email before logging in. Check your inbox for the verification link.",
          code: "EMAIL_NOT_VERIFIED",
          email: user.email
        });
      }

      const signInStep = clientSignInStep(user, process.env, new Date(), resolveRpId(req.hostname));
      if (signInStep.kind === "must_enroll") {
        logSecurityEvent("MFA_ENROLL_REQUIRED", req, { email, reason: signInStep.reason });
        return res.status(403).json({ message: MFA_ENROLL_REQUIRED_MESSAGE, code: MFA_ENROLL_REQUIRED_CODE });
      }
      if (signInStep.kind === "challenge") {
        const mfaMethod = signInStep.method;
        const challengeToken = issueMfaChallenge(user, mfaMethod);
        const passkeyAvailable = (user.mfaPasskeys || []).some((p) => p.rpId === resolveRpId(req.hostname));
        logSecurityEvent("MFA_CHALLENGE_ISSUED", req, { email, method: mfaMethod, enrollmentFallback: signInStep.enrollmentFallback });

        return res.json({
          success: false,
          mfaRequired: true,
          mfaMethod: mfaMethod,
          mfaToken: challengeToken,
          passkeyAvailable,
          message: mfaMethod === 'email'
            ? "A verification code has been sent to your email."
            : mfaMethod === 'passkey'
              ? "Confirm it's you with your passkey, or enter a backup code."
              : "Enter the code from your authenticator app.",
        });
      }

      return completeLogin(user, req, res);
    } catch (error: any) {
      console.error("[ERROR] Portal login failed:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // MFA Verify — complete login after providing MFA code
  app.post("/api/portal/mfa/verify-login", [loginRateLimiter, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { mfaToken, code } = req.body;
      if (!mfaToken || !code) {
        return res.status(400).json({ message: "MFA token and code are required" });
      }

      const challenge = mfaChallenges.get(mfaToken);
      if (!challenge || Date.now() > challenge.expiresAt) {
        mfaChallenges.delete(mfaToken);
        return res.status(400).json({ message: "MFA session expired. Please log in again." });
      }

      if (challenge.attempts >= MFA_MAX_ATTEMPTS) {
        mfaChallenges.delete(mfaToken);
        logSecurityEvent("MFA_LOCKED_OUT", req, { email: challenge.email });
        return res.status(429).json({ message: "Too many attempts. Please log in again." });
      }

      challenge.attempts++;

      const user = portalUsers.get(challenge.email);
      if (!user) {
        mfaChallenges.delete(mfaToken);
        return res.status(400).json({ message: "User not found" });
      }

      let verified = false;

      if (challenge.method === 'email') {
        verified = timingSafeStrEqual(String(challenge.emailCode ?? ""), code.trim());
      } else if (challenge.method === 'totp' && user.mfaTotpSecret) {
        verified = verifyTotp(String(code), user.mfaTotpSecret);
      }

      const backupCodes = (user as any).mfaBackupCodes || [];
      if (!verified && backupCodes.length > 0) {
        const idx = findBackupCodeIndex(backupCodes, code);
        if (idx !== -1) {
          verified = true;
          backupCodes.splice(idx, 1);
          (user as any).mfaBackupCodes = backupCodes;
          await portalUsers.commit(user);
        }
      }

      if (!verified) {
        logSecurityEvent("MFA_VERIFICATION_FAILED", req, { email: challenge.email, method: challenge.method, attempt: challenge.attempts });
        const remaining = MFA_MAX_ATTEMPTS - challenge.attempts;
        return res.status(401).json({ message: `Invalid verification code. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.` });
      }

      mfaChallenges.delete(mfaToken);
      logSecurityEvent("MFA_VERIFICATION_SUCCESS", req, { email: challenge.email, method: challenge.method });

      return completeLogin(user, req, res);
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      console.error("[ERROR] MFA verify failed:", error);
      return res.status(500).json({ message: "Verification failed" });
    }
  });

  // Portal Logout Endpoint - Clears session + portalAuth cookies
  app.post("/api/portal/logout", [validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sessionId = req.cookies?.sessionId;
      
      if (sessionId) {
        // Remove session from session store
        sessionStore.delete(sessionId);
        logSecurityEvent("SESSION_TERMINATED", req, { sessionId });
      }

      // Revoke every token this request presents (cookie and Bearer) server-side (#242).
      // A copied token is dead after this, not just removed from this browser.
      const authHeader = req.headers.authorization;
      const presented = new Set<string>();
      if (typeof req.cookies?.[PORTAL_AUTH_COOKIE] === "string" && req.cookies[PORTAL_AUTH_COOKIE]) {
        presented.add(req.cookies[PORTAL_AUTH_COOKIE]);
      }
      if (authHeader && authHeader.startsWith("Bearer ")) {
        const bearer = authHeader.slice("Bearer ".length).trim();
        if (bearer) presented.add(bearer);
      }
      let revocationDurable = true;
      let revokedUserId: string | null = null;
      for (const token of presented) {
        // Only a validly signed, unexpired token is worth recording; anything else is already dead.
        let decoded: JWTPayload | null = null;
        try {
          decoded = jwt.verify(token, jwtSecret()) as JWTPayload;
        } catch {
          continue;
        }
        revokedUserId = decoded.userId || revokedUserId;
        try {
          await revokeToken(token, { userId: decoded.userId, expiresAtSec: decoded.exp });
        } catch {
          revocationDurable = false;
        }
      }

      clearPortalAuthCookies(res);

      logSecurityEvent("PORTAL_USER_LOGOUT", req, { userId: req.user?.id || revokedUserId || "unknown" });

      if (!revocationDurable) {
        // Signed out here and revoked in this process, but not recorded durably: say so.
        return res.status(503).json({
          code: "PERSISTENCE_UNAVAILABLE",
          message: "You were signed out on this device, but we could not confirm the session was revoked everywhere.",
        });
      }
      return res.json({ success: true, message: "Logged out successfully" });
    } catch (error: any) {
      console.error("[ERROR] Portal logout failed:", error);
      res.status(500).json({ message: "Logout failed" });
    }
  });

  // ===== MFA SETUP & MANAGEMENT =====

  // Get MFA status for the authenticated user
  app.get("/api/portal/mfa/status", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = portalUsers.get(req.user?.email || "");
      if (!user) return res.status(404).json({ message: "User not found" });

      return res.json({
        mfaEnabled: !!user.mfaEnabled,
        mfaMethod: user.mfaMethod || null,
        backupCodesRemaining: user.mfaBackupCodes?.length || 0,
        passkeys: (user.mfaPasskeys || []).map(publicPasskeyView),
      });
    } catch (error: any) {
      logger.error("Failed to get MFA status", error);
      return res.status(500).json({ message: "Failed to get MFA status" });
    }
  });

  // Begin MFA setup — generates TOTP secret + QR or triggers email flow
  app.post("/api/portal/mfa/setup", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { method } = req.body; // 'totp' or 'email'
      if (!method || !['totp', 'email'].includes(method)) {
        return res.status(400).json({ message: "Method must be 'totp' or 'email'" });
      }

      const user = portalUsers.get(req.user?.email || "");
      if (!user) return res.status(404).json({ message: "User not found" });

      if (user.mfaEnabled) {
        return res.status(400).json({ message: "MFA is already enabled. Disable it first to change methods." });
      }

      if (method === 'totp') {
        const QRCode = await import('qrcode');
        const secret = generateTotpSecret();
        const otpauthUrl = totpKeyUri(user.email, secret);
        const toDataURL = (QRCode as any).toDataURL ?? (QRCode as any).default?.toDataURL;
        const qrCodeDataUrl: string = await toDataURL(otpauthUrl, { margin: 2, width: 240 });

        const setupToken = randomId();
        mfaPendingSetups.set(setupToken, { userId: user.id, method: 'totp', secret, createdAt: Date.now() });

        return res.json({
          method: 'totp',
          setupToken,
          qrCode: qrCodeDataUrl,
          secret,
          otpauthUrl,
          message: "Scan the QR code with your authenticator app, then confirm with a code.",
        });
      } else {
        const code = String(randomInt(100000, 1000000));
        const setupToken = randomId();
        mfaPendingSetups.set(setupToken, { userId: user.id, method: 'email', secret: code, createdAt: Date.now() });

        notificationService.sendMfaCode({
          email: user.email,
          name: user.fullName,
          code,
        }).catch(err => logger.warn("Failed to send MFA setup code", err));

        return res.json({
          method: 'email',
          setupToken,
          message: "A verification code has been sent to your email. Enter it to confirm setup.",
        });
      }
    } catch (error: any) {
      logger.error("MFA setup failed", error);
      return res.status(500).json({ message: "MFA setup failed" });
    }
  });

  // Confirm MFA setup — verifies the code and enables MFA
  app.post("/api/portal/mfa/confirm", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { setupToken, code, method } = req.body;
      if (!setupToken || !code || !method) {
        return res.status(400).json({ message: "Setup token, code, and method are required" });
      }

      const setup = mfaPendingSetups.get(setupToken);
      const SETUP_EXPIRY = 10 * 60 * 1000;
      if (!setup || (Date.now() - setup.createdAt > SETUP_EXPIRY)) {
        if (setup) mfaPendingSetups.delete(setupToken);
        return res.status(400).json({ message: "Invalid or expired setup token" });
      }

      const user = portalUsers.get(req.user?.email || "");
      if (!user || user.id !== setup.userId) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      // The method is the one this setup token was issued for, never the client's claim.
      if (method !== setup.method) {
        return res.status(400).json({ message: "Setup method does not match. Please start again." });
      }

      let verified = false;

      if (method === 'totp') {
        verified = verifyTotp(String(code), setup.secret);
      } else if (method === 'email') {
        verified = setup.secret === code.trim();
      }

      if (!verified) {
        return res.status(400).json({ message: "Invalid verification code. Please try again." });
      }

      const backupCodes = generateBackupCodes(8);

      // Enable MFA on user
      user.mfaEnabled = true;
      user.mfaMethod = method;
      user.mfaBackupCodes = backupCodes;
      if (method === 'totp') {
        user.mfaTotpSecret = setup.secret;
      }
      await portalUsers.commit(user);

      mfaPendingSetups.delete(setupToken);
      logSecurityEvent("MFA_ENABLED", req, { email: user.email, method });

      return res.json({
        success: true,
        message: "MFA enabled successfully!",
        backupCodes,
      });
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      logger.error("MFA confirm failed", error);
      return res.status(500).json({ message: "MFA confirmation failed" });
    }
  });

  // Disable MFA
  app.post("/api/portal/mfa/disable", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { password } = req.body;
      if (!password) return res.status(400).json({ message: "Password is required to disable MFA" });

      const user = portalUsers.get(req.user?.email || "");
      if (!user) return res.status(404).json({ message: "User not found" });

      const bcrypt = await import('bcrypt');
      const valid = await bcrypt.compare(password, user.password);
      if (!valid) return res.status(401).json({ message: "Invalid password" });

      user.mfaEnabled = false;
      user.mfaMethod = null;
      user.mfaTotpSecret = null;
      user.mfaBackupCodes = [];
      user.mfaPasskeys = [];
      await portalUsers.commit(user);

      logSecurityEvent("MFA_DISABLED", req, { email: user.email });
      return res.json({ success: true, message: "MFA has been disabled" });
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      logger.error("MFA disable failed", error);
      return res.status(500).json({ message: "Failed to disable MFA" });
    }
  });

  // Regenerate backup codes
  app.post("/api/portal/mfa/regenerate-backup-codes", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { password } = req.body;
      if (!password) return res.status(400).json({ message: "Password is required" });

      const user = portalUsers.get(req.user?.email || "");
      if (!user || !user.mfaEnabled) return res.status(400).json({ message: "MFA is not enabled" });

      const bcrypt = await import('bcrypt');
      const valid = await bcrypt.compare(password, user.password);
      if (!valid) return res.status(401).json({ message: "Invalid password" });

      const backupCodes = generateBackupCodes(8);
      user.mfaBackupCodes = backupCodes;
      await portalUsers.commit(user);

      logSecurityEvent("MFA_BACKUP_CODES_REGENERATED", req, { email: user.email });
      return res.json({ success: true, backupCodes });
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      logger.error("Backup code regeneration failed", error);
      return res.status(500).json({ message: "Failed to regenerate backup codes" });
    }
  });

  // ===== PASSKEYS (WebAuthn) =====
  // Apple (iCloud Keychain), Android (Google Password Manager), Microsoft Authenticator
  // and JumpCloud. A passkey is a second factor after the password, alongside or instead
  // of an authenticator app, and can be added while another MFA method is on.

  // Enrollment (register/options + register/verify): an authenticated session is required,
  // and each challenge is single use, bound to the requesting user, and expires in 10 minutes.
  registerPortalPasskeyEnrollmentRoutes(app, {
    auth: authMiddleware,
    validateInput,
    users: portalUsers,
    generateBackupCodes,
    logSecurityEvent,
    sendPersistenceFailure,
    logger,
  });

  // Remove one passkey (password required). Removing the last passkey of a passkey-only
  // account turns MFA off, the same as "Disable MFA".
  app.post("/api/portal/mfa/passkey/remove", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, password } = req.body || {};
      if (!id || !password) return res.status(400).json({ message: "Passkey and password are required" });
      const user = portalUsers.get(req.user?.email || "");
      if (!user) return res.status(404).json({ message: "User not found" });
      const valid = await bcrypt.compare(String(password), user.password);
      if (!valid) return res.status(401).json({ message: "Invalid password" });

      const remaining = (user.mfaPasskeys || []).filter((p) => p.id !== id);
      if (remaining.length === (user.mfaPasskeys || []).length) {
        return res.status(404).json({ message: "Passkey not found" });
      }
      user.mfaPasskeys = remaining;
      if (remaining.length === 0 && user.mfaMethod === "passkey") {
        user.mfaEnabled = false;
        user.mfaMethod = null;
        user.mfaBackupCodes = [];
      }
      await portalUsers.commit(user);
      logSecurityEvent("PASSKEY_REMOVED", req, { email: user.email });
      return res.json({ success: true, mfaEnabled: !!user.mfaEnabled });
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      logger.error("Passkey removal failed", error);
      return res.status(500).json({ message: "Could not remove passkey" });
    }
  });

  registerPortalPasskeyLoginRoutes(app, {
    rateLimit: loginRateLimiter,
    validateInput,
    challenges: mfaChallenges,
    maxAttempts: MFA_MAX_ATTEMPTS,
    users: portalUsers,
    completeLogin,
    logSecurityEvent,
    sendPersistenceFailure,
    logger,
  });

  // ===== PORTAL SETTINGS =====
  app.get("/api/portal/profile", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = portalUsers.get(req.user?.email || "");
      if (!user) return res.status(404).json({ message: "User not found" });
      const mgr = managerSummaryForUser(user as OrgUserFields);
      const client = user.clientId ? portalAuthGetClient(user.clientId) : undefined;
      const { companyNameForPortal } = await import("./integrations/profileSync");
      const companyName = await companyNameForPortal(client?.hubAccountId, client?.companyName ?? null);
      return res.json({
        id: user.id,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        storeRole: user.storeRole,
        clientId: user.clientId || null,
        emailVerified: !!user.emailVerified,
        mfaEnabled: !!user.mfaEnabled,
        orgRole: user.orgRole || "staff",
        managerUserId: mgr.managerUserId,
        manager: mgr.manager,
        companyDomains: mgr.companyDomains,
        companyName,
      });
    } catch (error: any) {
      return res.status(500).json({ message: "Failed to load profile" });
    }
  });

  // The signed-in user's own provisioning: their latest lifecycle run plus the
  // Store orders DE is setting up for them. Polled by Settings for live status.
  app.get("/api/portal/profile/provisioning", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const email = String(req.user?.email || "").toLowerCase();
      if (!email) return res.status(401).json({ message: "Not signed in" });
      const runs = await latestLifecycleByEmail([email]);
      let orders: any[] = [];
      try {
        orders = await storage.getStoreOrdersForAccount({ userId: req.userId, clientId: null });
      } catch (e: any) {
        console.error("[provisioning] store orders unavailable:", e?.message || e);
      }
      const summary = buildProvisioningSummary({
        email,
        latestRun: runs.get(email) || null,
        orders: orders.map((o) => ({ id: o.id, orderNumber: o.orderNumber, status: o.status, createdAt: o.createdAt })),
        includeOrders: true,
      });
      return res.json({ ...summary, checkedAt: new Date().toISOString() });
    } catch (error: any) {
      console.error("[ERROR] profile provisioning:", error);
      return res.status(500).json({ message: "Failed to load provisioning status" });
    }
  });

  app.patch("/api/portal/profile", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = portalUsers.get(req.user?.email || "");
      if (!user) return res.status(404).json({ message: "User not found" });

      const { fullName, email } = req.body;
      let pendingRemovedEmail: string | null = null;
      if (fullName && typeof fullName === "string") {
        user.fullName = fullName.trim();
      }
      if (email && typeof email === "string" && email.toLowerCase() !== user.email.toLowerCase()) {
        const nextEmail = email.trim().toLowerCase();
        if (portalUsers.has(nextEmail)) {
          return res.status(400).json({ message: "Email already in use" });
        }
        const previousEmail = user.email;
        user.email = nextEmail;
        user.emailVerified = false;
        pendingRemovedEmail = previousEmail;
      }
      await portalUsers.commit(user);
      // Drop the old email from the index only after the new one is durable, so it can no longer authenticate.
      if (pendingRemovedEmail) portalAuthRemoveUserKeys(user.id, [pendingRemovedEmail]);

      logSecurityEvent("PORTAL_PROFILE_UPDATED", req, { userId: user.id });
      return res.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          fullName: user.fullName,
          role: user.role,
          storeRole: user.storeRole,
          clientId: user.clientId || null,
          emailVerified: !!user.emailVerified,
        },
      });
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      logger.error("Profile update failed", error);
      return res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.post("/api/portal/change-password", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Current and new password are required" });
      }
      const user = portalUsers.get(req.user?.email || "");
      if (!user) return res.status(404).json({ message: "User not found" });

      const passwordError = await newPasswordError(newPassword, portalPasswordContext(user));
      if (passwordError) return res.status(400).json({ message: passwordError });

      const bcryptMod = await import("bcrypt");
      const valid = await bcryptMod.compare(currentPassword, user.password);
      if (!valid) return res.status(401).json({ message: "Current password is incorrect" });

      user.password = await bcryptMod.hash(newPassword, 12);
      await portalUsers.commit(user);

      logSecurityEvent("PORTAL_PASSWORD_CHANGED", req, { userId: user.id });
      return res.json({ success: true, message: "Password updated successfully" });
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      logger.error("Change password failed", error);
      return res.status(500).json({ message: "Failed to change password" });
    }
  });

  app.post("/api/portal/order-form", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = portalUsers.get(req.user?.email || "");
      if (!user) return res.status(404).json({ message: "User not found" });

      const payload = req.body || {};
      const validated = validatePortalOrderSelection(payload.selectedServices);
      if (!validated.ok) {
        return res.status(400).json({ message: validated.error, code: validated.code });
      }
      payload.selectedServices = validated.lines;
      payload.pricing = {
        ...(payload.pricing && typeof payload.pricing === "object" ? payload.pricing : {}),
        monthlyTotal: validated.monthlyTotal,
        oneTimeTotal: validated.oneTimeTotal,
        hasCustom: validated.hasQuoteItems,
        payableCheckout: validated.payableCheckout,
      };

      const idempotencyKey = typeof payload.idempotencyKey === "string" ? payload.idempotencyKey : undefined;
      delete payload.idempotencyKey;
      const saved = await saveOrderForm({
        userId: user.id,
        clientId: user.clientId || null,
        payload,
        idempotencyKey,
      });

      const company = payload?.clientInfo?.legalName || user.fullName || user.email;
      logger.info("Portal order form submitted", { orderFormId: saved.id, email: user.email, company });

      // A retry of a submission that already committed must not fire a second quote.
      if (!saved.replayed) try {
        const { buildCommercialSnapshot } = await import("./integrations/commercialSnapshot");
        const { getStoreProductBySku } = await import("../client/src/data/storeCatalog");
        const client = user.clientId ? portalClients.get(user.clientId) : undefined;
        await eventBus.emit(EventTypes.QUOTE_REQUESTED, {
          id: saved.id,
          source: "portal_order_form",
          email: user.email,
          name: user.fullName || user.username,
          company,
          portalClientId: user.clientId || null,
          canonicalAccountId: client?.hubAccountId || null,
          commercial: buildCommercialSnapshot({
            reference: saved.id,
            status: "submitted",
            portalClientId: user.clientId || null,
            company,
            email: user.email,
            lineItems: validated.lines.map((line) => ({
              productId: line.hubSku || line.id,
              sku: line.hubSku || line.sku,
              name: line.name,
              quantity: line.quantity,
              unitPrice: line.unitPrice,
              pricingType: getStoreProductBySku(line.sku)?.pricingType || "one_time",
              total: line.lineTotal,
            })),
          }),
        }, "portal-order-form");
        await notificationService.sendNewLeadNotification({
          name: user.fullName || user.username || user.email,
          email: user.email,
          company,
          message: `Portal order form ${saved.id}`,
          source: "portal_order_form",
        });
      } catch {
        /* non-fatal */
      }

      if (!saved.replayed) logSecurityEvent("PORTAL_ORDER_FORM_SUBMITTED", req, { userId: user.id, orderFormId: saved.id });

      return res.json({
        success: true,
        message: "Order submitted successfully",
        packet: { id: saved.id, status: "submitted" },
        items: payload.selectedServices || [],
        orderFormId: saved.id,
      });
    } catch (error: any) {
      if (error instanceof PortalPersistenceError) {
        logger.error("Order form not persisted", error);
        return res.status(503).json({
          code: error.code,
          message: "We could not save your order just now. Your selections are still on this page; please try again in a moment.",
        });
      }
      logger.error("Order form submit failed", error);
      return res.status(500).json({ message: "Failed to submit order form" });
    }
  });

  // Portal Dashboard Stats - Enhanced with Zoho data (scoped to user)
  // W1 / journey 10: exact totals or null, never a zero for an unread source.
  {
    const { zohoDeskService } = await import("./zoho/zohoDesk");
    const { zohoBillingService } = await import("./zoho/zohoBilling");
    const { zohoClient } = await import("./zoho/zohoClient");
    registerPortalDashboardRoute(app, authMiddleware, {
      zohoConfigured: () => zohoClient.isConfigured(),
      desk: zohoDeskService,
      billing: zohoBillingService,
      localTickets: (userId) => storage.getPortalTickets(userId),
    });
  }

  // Portal Billing - Get subscription and invoices from Zoho Billing
  app.get("/api/portal/billing", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { zohoBillingService } = await import("./zoho/zohoBilling");
      const { zohoClient } = await import("./zoho/zohoClient");
      
      if (!zohoClient.isConfigured()) {
        const { isAutoRenewContractEnabled } = await import("./config/autoRenewContract");
        return res.json({
          subscription: null,
          invoices: [],
          zohoConnected: false,
          autoRenewContractEnabled: isAutoRenewContractEnabled(),
          message: "Billing integration not configured",
        });
      }
      
      let subscription = null;
      let invoices: any[] = [];
      let zohoConnected = false;
      
      try {
        const userEmail = req.user?.email;
        
        // Try to find customer by email first for proper data isolation
        let customer = null;
        if (userEmail) {
          customer = await zohoBillingService.getCustomerByEmail(userEmail);
        }
        
        if (customer) {
          // Get subscriptions for this specific customer
          const customerSubs = await zohoBillingService.getSubscriptionsByCustomer(customer.customer_id);
          subscription = customerSubs.find(s => s.status === "live") || customerSubs[0] || null;
          
          // Get invoices for this specific customer
          invoices = await zohoBillingService.getInvoicesByCustomer(customer.customer_id);
          zohoConnected = true;
        } else {
          // No customer found - return empty with message
          console.log(`No Zoho Billing customer found for: ${userEmail}`);
        }
      } catch (error) {
        console.warn("Could not fetch Zoho Billing data:", error);
      }
      
      // Add Zoho links to subscription and invoices
      const subscriptionWithLink = subscription ? {
        ...subscription,
        zohoLink: `https://billing.zoho.com/app#/subscriptions/${subscription.subscription_id}`,
      } : null;
      
      const invoicesWithLinks = invoices.map(inv => ({
        ...inv,
        zohoLink: `https://billing.zoho.com/app#/invoices/${inv.invoice_id}`,
      }));
      
      const { isAutoRenewContractEnabled } = await import("./config/autoRenewContract");
      res.json({
        subscription: subscriptionWithLink,
        invoices: invoicesWithLinks,
        zohoConnected,
        autoRenewContractEnabled: isAutoRenewContractEnabled(),
        message: !zohoConnected ? "Your billing account is being set up" : undefined,
      });
    } catch (error: any) {
      console.error("[ERROR] Billing fetch failed:", error);
      res.status(500).json({ message: "Failed to load billing data" });
    }
  });

  // Company profile is the authenticated tenant's durable Portal projection.
  // CRM contact-email joins are not an identity or company authority.
  app.get("/api/portal/company", [authMiddleware], (req: AuthenticatedRequest, res: Response) => {
    res.setHeader("Cache-Control", "private, no-store");
    res.json(portalCompanyProfile(req.user, id => portalClients.get(id), portalUsers.values()));
  });

  // Portal Learning Center — role-personalized curriculum (Hub taxonomy + docs)
  app.get("/api/portal/learning", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const live = req.user?.email ? portalUsers.get(req.user.email) : null;
      const audience = resolveLearningAudience({
        role: live?.role || req.user?.role,
        orgRole: live?.orgRole || req.user?.orgRole,
        isCompanyItContact: !!(live?.isCompanyItContact || req.user?.isCompanyItContact),
      });
      const payload = buildLearningPayload(audience);

      let hubResources: Array<{
        slug: string;
        title: string;
        category?: string;
        description?: string;
        version?: number | string;
      }> = [];
      let hubSource: "techsales" | "none" | "unconfigured" = "unconfigured";

      try {
        const learningCompany = portalCompanyContext(req);
        if (learningCompany.companyName || learningCompany.hubAccountId) {
          const hub = await fetchHubCompanyDocuments(
            learningCompany.companyName || "",
            learningCompany.hubAccountId,
            learningCompany.companyId,
          );
          if (hub?.library?.length) {
            hubSource = "techsales";
            hubResources = hub.library
              .filter((d: any) => d?.slug && LEARNING_HUB_DOC_SLUGS.has(String(d.slug)))
              .map((d: any) => ({
                slug: String(d.slug),
                title: String(d.title || d.slug),
                category: d.category,
                description: d.description,
                version: d.version,
              }));
          } else if (hub) {
            hubSource = "techsales";
          } else {
            hubSource = "none";
          }
        } else {
          hubSource = "none";
        }
      } catch {
        hubSource = "none";
      }

      // Fallback educational titles when Hub bridge has no match yet
      if (hubResources.length === 0) {
        const wanted = new Set(
          payload.lessons.flatMap((l) => l.hubDocSlugs || []),
        );
        hubResources = Array.from(wanted).map((slug) => {
          const title =
            slug
              .replace(/-/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase()) || slug;
          return {
            slug,
            title,
            category: "service_tier",
            description: "Referenced from TechSales document catalog — open Contracts when available.",
          };
        });
      }

      const recommendedMinutes = payload.lessons.reduce((n, l) => n + l.minutes, 0);

      return res.json({
        ...payload,
        recommendedMinutes,
        hub: {
          source: hubSource,
          resources: hubResources,
        },
        catalogVersion: "hub-core36-ecosystem-v1",
        lessonCountTotal: LEARNING_LESSONS.length,
      });
    } catch (error: any) {
      console.error("[ERROR] portal learning:", error);
      return res.status(500).json({ message: "Failed to load learning path" });
    }
  });

  // Portal Knowledge Base Articles
  // Knowledge base: server/kbRoutes.ts (the six articles listed here before are built-in seeds, kept word for word).

  // Portal Services List — Zoho subscriptions only (no invented catalog)
  app.get("/api/portal/services", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { zohoBillingService } = await import("./zoho/zohoBilling");
      const { zohoClient } = await import("./zoho/zohoClient");

      if (!zohoClient.isConfigured()) {
        return res.json([]);
      }

      const userEmail = req.user?.email;
      if (!userEmail) {
        return res.json([]);
      }

      try {
        const customer = await zohoBillingService.getCustomerByEmail(userEmail);
        if (!customer) {
          return res.json([]);
        }

        const subscriptions = await zohoBillingService.getSubscriptionsByCustomer(customer.customer_id);
        const services = subscriptions
          .filter((sub) => sub.status === "live" || sub.status === "active")
          .map((sub) => ({
            id: sub.subscription_id,
            serviceName: sub.plan?.name || sub.name || "Subscription",
            description: (sub.plan as any)?.description || "",
            status: sub.status === "live" ? "active" : sub.status,
            monthlyPrice: sub.amount != null ? String(sub.amount) : "",
            userCount: undefined,
            startDate: sub.current_term_starts_at || (sub as any).created_at || (sub as any).created_time || "",
          }));

        return res.json(services);
      } catch (zohoErr) {
        console.warn("[portal/services] Zoho fetch failed:", zohoErr);
        return res.json([]);
      }
    } catch (error: any) {
      res.status(500).json({ message: "Failed to load services" });
    }
  });

  // Portal Invoices List
  app.get("/api/portal/invoices", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { zohoBillingService } = await import("./zoho/zohoBilling");
      const { zohoClient } = await import("./zoho/zohoClient");
      
      let invoices: any[] = [];
      let zohoConnected = false;
      
      if (!zohoClient.isConfigured()) {
        return res.json({
          invoices: [],
          zohoConnected: false,
          message: "Billing integration not configured",
        });
      }
      
      try {
        const userEmail = req.user?.email;
        
        // Scope to authenticated user's customer account for data isolation
        if (userEmail) {
          const customer = await zohoBillingService.getCustomerByEmail(userEmail);
          
          if (customer) {
            const customerInvoices = await zohoBillingService.getInvoicesByCustomer(customer.customer_id);
            invoices = customerInvoices.map(inv => ({
              id: inv.invoice_id,
              invoiceNumber: inv.invoice_number,
              amount: inv.total.toString(),
              status: inv.status?.toLowerCase() || "pending",
              issueDate: inv.invoice_date,
              dueDate: inv.due_date,
              balance: inv.balance,
              currency: inv.currency_code,
            }));
            zohoConnected = true;
          } else {
            console.log(`No Zoho Billing customer found for invoices: ${userEmail}`);
          }
        }
      } catch (error) {
        console.warn("Could not fetch Zoho Billing invoices:", error);
      }
      
      res.json({
        invoices,
        zohoConnected,
        message: !zohoConnected ? "Your billing account is being set up" : undefined,
      });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to load invoices" });
    }
  });

  // Single invoice for payment page — scoped to authenticated customer's invoices
  app.get("/api/portal/invoices/:id", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      const { zohoBillingService } = await import("./zoho/zohoBilling");
      const { zohoClient } = await import("./zoho/zohoClient");

      if (!zohoClient.isConfigured()) {
        return res.status(503).json({ error: "Billing integration not configured" });
      }

      const userEmail = req.user?.email;
      if (!userEmail) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const customer = await zohoBillingService.getCustomerByEmail(userEmail);
      if (!customer) {
        return res.status(404).json({ error: "Invoice not found" });
      }

      const customerInvoices = await zohoBillingService.getInvoicesByCustomer(customer.customer_id);
      const inv = customerInvoices.find((i) => i.invoice_id === id || i.invoice_number === id);
      if (!inv) {
        return res.status(404).json({ error: "Invoice not found" });
      }

      res.json({
        id: inv.invoice_id,
        invoiceNumber: inv.invoice_number,
        amount: inv.total.toString(),
        balance: inv.balance,
        status: inv.status?.toLowerCase() || "pending",
        issueDate: inv.invoice_date,
        dueDate: inv.due_date,
        currency: inv.currency_code || "USD",
      });
    } catch (error: any) {
      console.error("[PORTAL INVOICE GET]", error);
      res.status(500).json({ error: "Failed to load invoice" });
    }
  });

  // Portal invoice payment via Zoho Payments
  app.post("/api/portal/payment/zoho", [paymentRateLimiter, authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { invoiceId, amount } = req.body || {};
      if (!invoiceId) {
        return res.status(400).json({ error: "invoiceId is required" });
      }

      const { zohoBillingService } = await import("./zoho/zohoBilling");
      const { zohoClient } = await import("./zoho/zohoClient");
      const { zohoPayments } = await import("./zohoPayments");

      if (!zohoPayments.isConfigured()) {
        return res.status(503).json({ error: `Online payments are not configured. Please contact ${COMPANY.billingEmail}.` });
      }
      if (!zohoClient.isConfigured()) {
        return res.status(503).json({ error: "Billing integration not configured" });
      }

      const userEmail = req.user?.email;
      if (!userEmail) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const customer = await zohoBillingService.getCustomerByEmail(userEmail);
      if (!customer) {
        return res.status(404).json({ error: "Billing account not found" });
      }

      const customerInvoices = await zohoBillingService.getInvoicesByCustomer(customer.customer_id);
      const inv = customerInvoices.find((i) => i.invoice_id === invoiceId || i.invoice_number === invoiceId);
      if (!inv) {
        return res.status(404).json({ error: "Invoice not found" });
      }

      // Server-authoritative amount: the balance due is the source of truth;
      // a client-supplied `amount` may only match it, never underpay.
      const { resolveInvoicePayAmount } = await import("./portalInvoicePayment");
      const amountResult = resolveInvoicePayAmount(inv.balance ?? inv.total, amount, COMPANY.billingEmail, inv.status);
      if (!amountResult.ok) {
        if (amountResult.reason === "amount_mismatch") {
          console.warn("[SECURITY] INVOICE_AMOUNT_MISMATCH", {
            invoiceId: inv.invoice_id,
            balanceDue: Number(inv.balance ?? inv.total),
            requestedCents: amount,
            portalUserId: req.userId,
          });
        }
        return res.status(amountResult.status).json({ error: amountResult.error });
      }
      const payAmount = amountResult.payAmount;

      const appUrl = process.env.APP_URL || "https://digeratiexperts.com";
      const session = await zohoPayments.createPaymentSession({
        orderNumber: `INV-${inv.invoice_number}`,
        customerEmail: userEmail,
        customerName: req.user?.fullName || customer.display_name || userEmail,
        lineItems: [{
          name: `Invoice ${inv.invoice_number}`,
          description: "Portal invoice payment",
          amount: payAmount,
          quantity: 1,
        }],
        totalAmount: payAmount,
        currency: inv.currency_code || "USD",
        successUrl: `${appUrl}/portal/invoices?paid=1`,
        cancelUrl: `${appUrl}/portal/invoices/${inv.invoice_id}/pay`,
        metadata: {
          invoiceId: inv.invoice_id,
          invoiceNumber: inv.invoice_number,
          portalUserId: req.userId || "",
        },
      });

      res.json({
        url: session.url,
        paymentSessionId: session.payment_session_id,
        invoiceNumber: inv.invoice_number,
        amount: payAmount,
      });
    } catch (error: any) {
      console.error("[PORTAL PAYMENT ZOHO]", error);
      res.status(500).json({ error: error.message || "Failed to start payment" });
    }
  });

  // ===== PORTAL ORDER ROUTES =====
  
  // List orders for authenticated client
  app.get("/api/portal/orders", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { status } = req.query;
      const userId = req.userId;
      const clientId = req.user?.clientId;
      const statusFilter = typeof status === "string" && status !== "all" ? status : null;

      // --- Store orders ---
      // The account scope is applied in the query. A failed read is reported as an
      // unavailable source, never as "ok" with zero orders (#233).
      let storeSource: "ok" | "unavailable" = "ok";
      let userOrders: any[] = [];
      try {
        userOrders = await storage.getStoreOrdersForAccount({ userId, clientId });
      } catch (e: any) {
        storeSource = "unavailable";
        console.error("[orders] store orders unavailable:", e?.message || e);
      }
      if (statusFilter) {
        userOrders = userOrders.filter((order) => order.status === statusFilter);
      }
      userOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const storeOrders = userOrders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        total: order.total != null ? String(order.total) : "0",
        totalMonthly: null as number | null,
        totalOneTime: null as number | null,
        createdAt: order.createdAt,
        itemCount: Array.isArray(order.lineItems) ? order.lineItems.length : 0,
        billingName: order.billingName,
        title: order.billingCompany || order.billingName || order.orderNumber,
        source: "store" as const,
        detailPath: `/portal/orders/${order.id}`,
        hubStatus: null as string | null,
      }));

      // --- Store quote requests (same account) ---
      let storeQuotes: typeof storeOrders = [];
      try {
        const { storeQuoteRequests } = await import("@shared/schema");
        const { db: portalDb, dbReady: portalDbReady } = await import("./db");
        if (portalDbReady && portalDb && (userId || clientId)) {
          const { eq: dEq, or: dOr } = await import("drizzle-orm");
          const clauses = [];
          if (userId) clauses.push(dEq(storeQuoteRequests.userId, userId));
          if (clientId) clauses.push(dEq(storeQuoteRequests.clientId, clientId));
          if (req.user?.email) {
            clauses.push(dEq(storeQuoteRequests.contactEmail, req.user.email));
          }
          if (clauses.length) {
            const rows = await portalDb.select().from(storeQuoteRequests).where(dOr(...clauses));
            storeQuotes = rows
              .filter((q: any) => !statusFilter || String(q.status) === statusFilter || statusFilter === "pending")
              .map((q: any) => {
                const items = Array.isArray(q.requestedItems) ? q.requestedItems : [];
                return {
                  id: `sq-${q.id}`,
                  orderNumber: q.quoteNumber,
                  status: q.status === "converted" ? "completed" : q.status === "declined" ? "cancelled" : "quote_requested",
                  total: "0",
                  totalMonthly: null as number | null,
                  totalOneTime: null as number | null,
                  createdAt: q.createdAt,
                  itemCount: items.length,
                  billingName: q.contactName,
                  title: q.companyName || `Quote request ${q.quoteNumber}`,
                  source: "store_quote" as const,
                  detailPath: "/store",
                  hubStatus: q.status,
                };
              });
          }
        }
      } catch (e: any) {
        console.warn("[orders] store quote requests skipped:", e?.message);
      }

      // --- TechSales Hub commercial items ---
      let hubOrders: Array<{
        id: string;
        orderNumber: string;
        status: string;
        total: string;
        totalMonthly: number | null;
        totalOneTime: number | null;
        createdAt: string | Date;
        itemCount: number;
        billingName?: string;
        title: string;
        source: string;
        detailPath: string;
        hubStatus: string | null;
      }> = [];
      let hubSource: "ok" | "unavailable" | "skipped" = "skipped";
      let companyName: string | null = null;
      let matchedDeals: any[] = [];

      try {
        const ctx = portalCompanyContext(req);
        companyName = ctx.companyName;
        if (companyName || ctx.hubAccountId) {
          const hub = await fetchHubCompanyOrders(companyName || "", ctx.hubAccountId, ctx.companyId);
          if (ctx.companyId && mayPersistHubAccount(hub?.identitySource) && hub?.accountId) {
            await persistHubAccountId(ctx.companyId, hub.accountId);
          }
          if (hub?.orders) {
            hubSource = "ok";
            matchedDeals = hub.matchedDeals || [];
            hubOrders = hub.orders
              .map((o) => {
                const monthly = typeof o.totalMonthly === "number" ? o.totalMonthly : null;
                const oneTime = typeof o.totalOneTime === "number" ? o.totalOneTime : null;
                const amount =
                  typeof o.amount === "number"
                    ? o.amount
                    : (monthly || 0) + (oneTime || 0);
                return {
                  id: o.id,
                  orderNumber: o.orderNumber,
                  status: o.status,
                  total: String(amount || 0),
                  totalMonthly: monthly,
                  totalOneTime: oneTime,
                  createdAt: o.createdAt || o.updatedAt || new Date().toISOString(),
                  itemCount: 1,
                  billingName: o.companyName,
                  title: o.title || o.orderNumber,
                  source: o.source || "hub",
                  detailPath: o.detailPath || "/portal/contracts",
                  hubStatus: o.hubStatus || o.stage || null,
                };
              })
              .filter((o) => !statusFilter || o.status === statusFilter);
          } else {
            hubSource = "unavailable";
          }
        }
      } catch (e: any) {
        hubSource = "unavailable";
        console.warn("[orders] hub bridge:", e?.message);
      }

      const orders = [...storeOrders, ...storeQuotes, ...hubOrders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );

      logSecurityEvent("ORDERS_LIST_VIEWED", req, {
        userId,
        clientId,
        orderCount: orders.length,
        storeCount: storeOrders.length,
        hubCount: hubOrders.length,
        statusFilter: statusFilter || "all",
      });

      res.json({
        orders,
        storeOrders,
        hubOrders,
        storeQuotes,
        companyName,
        matchedDeals,
        sources: { store: storeSource, hub: hubSource, storeQuotes: storeQuotes.length ? "ok" : "empty" },
      });
    } catch (error: any) {
      console.error("[ERROR] Failed to fetch orders:", error);
      res.status(500).json({ message: "Failed to load orders" });
    }
  });

  // Get single order detail for client
  app.get("/api/portal/orders/:id", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      const userId = req.userId;
      const clientId = req.user?.clientId;
      
      const order = await storage.getStoreOrder(id);
      
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      
      const isAdmin = req.user?.role === "admin";
      const ownsUser = Boolean(userId) && order.userId === userId;
      const ownsClient = Boolean(clientId) && order.clientId === clientId;
      if (!isAdmin && !ownsUser && !ownsClient) {
        return res.status(403).json({ error: "Access denied to this order" });
      }
      
      logSecurityEvent("ORDER_DETAIL_VIEWED", req, { 
        orderId: order.id,
        orderNumber: order.orderNumber,
        userId,
        clientId,
        orderStatus: order.status
      });
      
      res.json({
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          paymentMethod: order.paymentMethod,
          lineItems: order.lineItems || [],
          subtotal: order.subtotal,
          tax: order.tax,
          total: order.total,
          billingName: order.billingName,
          billingEmail: order.billingEmail,
          billingCompany: order.billingCompany,
          billingAddress: order.billingAddress,
          zohoPaymentId: order.zohoPaymentId,
          notes: order.notes,
          paidAt: order.paidAt,
          createdAt: order.createdAt,
          updatedAt: order.updatedAt,
        },
      });
    } catch (error: any) {
      if (sendStorageUnavailable(res, error)) return;
      console.error("[ERROR] Failed to fetch order:", error);
      res.status(500).json({ message: "Failed to load order" });
    }
  });

  // Branded order receipt (PDF). Falls back to the same branded document as
  // print-ready HTML while no PDF renderer is installed, so the portal's
  // Download button keeps working through the ops rollout.
  app.get("/api/portal/orders/:id/receipt", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      const userId = req.userId;
      const clientId = req.user?.clientId;

      const order = await storage.getStoreOrder(id);

      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }

      const isAdmin = req.user?.role === "admin";
      const ownsUser = Boolean(userId) && order.userId === userId;
      const ownsClient = Boolean(clientId) && order.clientId === clientId;
      if (!isAdmin && !ownsUser && !ownsClient) {
        return res.status(403).json({ error: "Access denied to this order" });
      }

      const { buildOrderPdfHtml, orderPdfFileBase } = await import("./pdf/storeOrderPdf");
      const { renderHtmlToPdf, PdfRendererUnavailableError } = await import("./pdf/renderHtmlToPdf");
      const html = buildOrderPdfHtml(order, { variant: "receipt", accountTeam: accountTeamForClient(order.clientId) });
      const fileBase = orderPdfFileBase(order, "receipt");

      logSecurityEvent("RECEIPT_GENERATED", req, {
        orderId: order.id,
        orderNumber: order.orderNumber,
        userId,
        clientId,
        total: order.total,
        orderStatus: order.status
      });

      res.setHeader("Cache-Control", "private, no-store");
      try {
        const pdf = await renderHtmlToPdf(html);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="${fileBase}.pdf"`);
        return res.send(pdf);
      } catch (err) {
        if (!(err instanceof PdfRendererUnavailableError)) throw err;
        console.error("[RECEIPT PDF] renderer unavailable, serving HTML:", err.message);
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="${fileBase}.html"`);
        return res.send(html);
      }
    } catch (error: any) {
      if (sendStorageUnavailable(res, error)) return;
      console.error("[ERROR] Failed to generate receipt:", error);
      res.status(500).json({ message: "Failed to generate receipt" });
    }
  });

  // ===== CONTRACTS (TechSales Hub document library + company-specific) =====

  function portalCompanyContext(req: AuthenticatedRequest) {
    const isAdmin = req.user?.role === "admin";
    const impersonatingCompanyId = isAdmin
      ? (req.user as any)?.impersonatingCompanyId || null
      : null;
    // A bearer token must not switch company context unless this session is an admin.
    let jwtImpersonation: string | null = null;
    if (isAdmin) {
      try {
        const authHeader = req.headers.authorization || "";
        const token = authHeader.split(" ")[1];
        if (token) {
          const decoded = jwt.verify(token, jwtSecret()) as any;
          jwtImpersonation = decoded.impersonatingCompanyId || null;
        }
      } catch {
        /* ignore */
      }
    }
    const companyId = jwtImpersonation || impersonatingCompanyId || req.user?.clientId || null;
    const companyName = resolvePortalCompanyName({
      clientId: companyId,
      impersonatingCompanyId: jwtImpersonation || impersonatingCompanyId,
      getClient: (id) => portalClients.get(id),
    });
    const hubAccountId = resolvePortalHubAccountId({
      clientId: companyId,
      impersonatingCompanyId: jwtImpersonation || impersonatingCompanyId,
      getClient: (id) => portalClients.get(id),
    });
    return { companyId, companyName, hubAccountId, impersonatingCompanyId: jwtImpersonation || impersonatingCompanyId };
  }

  app.get("/api/portal/contracts", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { companyId, companyName, hubAccountId } = portalCompanyContext(req);
      if (!companyName && !hubAccountId) {
        return res.json({
          contracts: [],
          library: [],
          companyName: null,
          matchedDeals: [],
          source: "none",
          message: "No company profile on this portal user. Contact your Company IT Contact or Digerati.",
        });
      }

      const hub = await fetchHubCompanyDocuments(companyName || "", hubAccountId, companyId);
      if (companyId && mayPersistHubAccount(hub?.identitySource) && hub?.accountId) {
        await persistHubAccountId(companyId, hub.accountId);
      }
      if (companyId && hub) {
        void import("./services/de-intelligence/techSalesIngestion")
          .then(({ ingestTechSalesCompanyKnowledge }) =>
            ingestTechSalesCompanyKnowledge({ clientId: companyId, hub }),
          )
          .catch((error: any) => {
            logger.warn("TechSales knowledge ingestion scheduling failed", {
              clientId: companyId,
              message: error?.message || String(error),
            });
          });
      }

      if (!hub) {
        return res.json({
          contracts: [],
          library: [],
          companyName,
          companyId,
          matchedDeals: [],
          source: "hub_unavailable",
          message:
            "Could not reach TechSales document library. Ensure TECHSALES_SYNC_URL/TOKEN are configured.",
        });
      }

      const contracts = (hub.contracts || []).map((c: any) => ({
        ...c,
        pdfUrl: c.hubSignatureId
          ? `/api/portal/contracts/${c.hubSignatureId}/download`
          : null,
        pdfContent: null,
      }));

      return res.json({
        contracts,
        library: hub.library || [],
        companyName: hub.companyName || companyName,
        companyId,
        matchedDeals: hub.matchedDeals || [],
        source: "techsales_hub",
      });
    } catch (error: any) {
      logger.error("Failed to load contracts", error);
      return res.status(500).json({ message: "Failed to load contracts" });
    }
  });

  app.get("/api/portal/contracts/:signatureId/download", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const signatureId = parseInt(req.params.signatureId, 10);
      if (Number.isNaN(signatureId)) {
        return res.status(400).json({ message: "Invalid contract id" });
      }
      const { companyId, companyName, hubAccountId } = portalCompanyContext(req);
      if (!companyName && !hubAccountId) {
        return res.status(400).json({ message: "No company profile loaded" });
      }
      const kind = typeof req.query.kind === "string" ? req.query.kind : "signed_pdf";
      const file = await fetchHubContractDownload(signatureId, companyName || "", kind, hubAccountId, companyId);
      if (!file) {
        return res.status(404).json({ message: "Document not available" });
      }
      res.setHeader("Content-Type", file.contentType);
      res.setHeader("Content-Disposition", `inline; filename="${file.fileName.replace(/"/g, "")}"`);
      return res.send(file.buffer);
    } catch (error: any) {
      logger.error("Failed to download contract", error);
      return res.status(500).json({ message: "Failed to download contract" });
    }
  });

  app.post("/api/portal/contracts/:id/acknowledge", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { companyId, companyName, hubAccountId } = portalCompanyContext(req);
      if (!companyName && !hubAccountId) {
        return res.status(400).json({ message: "No company profile loaded" });
      }
      const hub = await fetchHubCompanyDocuments(companyName || "", hubAccountId, companyId);
      const documentId = String(req.params.id);
      const owned = (hub?.contracts || []).some((contract: { id?: unknown; hubSignatureId?: unknown }) => {
        return String(contract.hubSignatureId ?? "") === documentId || String(contract.id ?? "") === documentId;
      });
      if (!owned) {
        return res.status(404).json({ message: "Document not available" });
      }
      const envelope = await enqueueOutbox({
        eventType: "document.acknowledged",
        source: "portal",
        destination: "hub",
        entityType: "document",
        entityId: String(req.params.id),
        canonicalAccountId: hubAccountId,
        payload: { portalClientId: companyId, kind: "acknowledge" },
      });
      return res.status(202).json({
        ok: true,
        eventId: envelope.eventId,
        message: "Acknowledgement queued for TechSales. This is not an e-signature.",
      });
    } catch (error: any) {
      logger.error("Failed to acknowledge contract", error);
      return res.status(500).json({ message: "Failed to acknowledge document" });
    }
  });

  // Signing remains Zoho Sign / TechSales-owned; portal does not counterfeit signatures locally.
  app.post("/api/portal/contracts/:id/sign", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      return res.status(501).json({
        message:
          "E-signature is completed through the Zoho Sign link sent for this document (managed in TechSales). Contact your Company IT Contact or Digerati if you need the signing link resent.",
      });
    } catch (error: any) {
      logger.error("Failed to sign contract", error);
      return res.status(500).json({ message: "Failed to sign contract" });
    }
  });

  app.post("/api/portal/contracts/:id/decline", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      return res.status(501).json({
        message:
          "To decline a pending agreement, use the Zoho Sign email link or ask Digerati / your Company IT Contact to recall the request in TechSales.",
      });
    } catch (error: any) {
      logger.error("Failed to decline contract", error);
      return res.status(500).json({ message: "Failed to decline contract" });
    }
  });

  // ===== ADMIN TENANT MANAGEMENT =====
  // Companies page (deOnly menu item): DE staff + break-glass via lane A
  // company.manage. Deleting a company stays break-glass only (company.delete).
  const companyParam = (req: { params: { id?: string } }) => req.params.id || null;

  // List all companies (DE staff + break-glass)
  app.get("/api/portal/admin/companies", [authMiddleware, requirePermission("company.manage")], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const companies = Array.from(portalClients.values()).map(client => ({
        id: client.id,
        companyName: client.companyName,
        contactEmail: client.contactEmail,
        status: client.status || "active",
        type: client.type || "client", // "msp" for Digerati, "client" for customers
        serviceType: client.serviceType || "prospect",
        accountManager: resolveAccountManager(client.accountManager).id,
        userCount: Array.from(portalUsers.values()).filter(u => u.clientId === client.id).length,
        createdAt: client.createdAt,
      }));
      
      res.json({ companies });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Account manager profiles (shared/accountManagers.ts) for the assignment picker
  app.get("/api/portal/admin/account-managers", [authMiddleware, requireAdmin], (_req: AuthenticatedRequest, res: Response) => {
    res.json({ accountManagers: ACCOUNT_MANAGERS, defaultId: DEFAULT_ACCOUNT_MANAGER_ID, sales: SALES_DEPARTMENT });
  });

  // Admin tenant selector - quick list for dropdown (DE staff + break-glass: company.switch)
  app.get("/api/portal/admin/tenants", [authMiddleware, requirePermission("company.switch")], async (req: AuthenticatedRequest, res: Response) => {
    try {
      // Get MSP company first, then clients sorted by name
      const allCompanies = Array.from(portalClients.values());
      const mspCompanies = allCompanies.filter(c => c.type === "msp").map(c => ({
        id: c.id,
        companyName: c.companyName,
        type: "msp",
      }));
      const clientCompanies = allCompanies
        .filter(c => c.type !== "msp")
        .sort((a, b) => a.companyName.localeCompare(b.companyName))
        .map(c => ({
          id: c.id,
          companyName: c.companyName,
          type: "client",
        }));
      
      res.json({ 
        tenants: [...mspCompanies, ...clientCompanies],
        mspCount: mspCompanies.length,
        clientCount: clientCompanies.length,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get company details with users (DE staff + break-glass)
  app.get("/api/portal/admin/companies/:id", [authMiddleware, requirePermission("company.manage", companyParam)], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const company = portalClients.get(req.params.id);
      if (!company) {
        return res.status(404).json({ error: "Company not found" });
      }
      
      const users = Array.from(portalUsers.values())
        .filter(u => u.clientId === req.params.id)
        .map(u => ({
          id: u.id,
          email: u.email,
          fullName: u.fullName,
          role: u.role,
          isActive: u.isActive,
        }));
      
      res.json({ company, users });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Create new company (DE staff + break-glass)
  app.post("/api/portal/admin/companies", [authMiddleware, requirePermission("company.manage"), validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { companyName, contactEmail, contactPhone, industry, primaryContact, accountManager } = req.body;
      
      if (!companyName || !contactEmail) {
        return res.status(400).json({ error: "Company name and contact email are required" });
      }
      if (accountManager && !isAccountManagerId(accountManager)) {
        return res.status(400).json({ error: "Unknown account manager" });
      }
      
      const newCompany = {
        id: randomId(),
        companyName,
        contactEmail,
        contactPhone: contactPhone || null,
        industry: industry || null,
        primaryContact: primaryContact || null,
        accountManager: accountManager || DEFAULT_ACCOUNT_MANAGER_ID,
        status: "active",
        type: "client", // New companies are always clients, not MSP
        createdAt: new Date(),
      };
      
      await portalClients.commit(newCompany);
      
      res.json({ success: true, company: newCompany });
      logSecurityEvent("COMPANY_CREATED", req, { companyId: newCompany.id, companyName });
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      res.status(500).json({ error: error.message });
    }
  });

  // Update company (DE staff + break-glass)
  app.put("/api/portal/admin/companies/:id", [authMiddleware, requirePermission("company.manage", companyParam), validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const company = portalClients.get(req.params.id);
      if (!company) {
        return res.status(404).json({ error: "Company not found" });
      }
      
      const { companyName, contactEmail, contactPhone, industry, primaryContact, status, accountManager } = req.body;
      if (accountManager && !isAccountManagerId(accountManager)) {
        return res.status(400).json({ error: "Unknown account manager" });
      }
      
      const updatedCompany = {
        ...company,
        companyName: companyName || company.companyName,
        contactEmail: contactEmail || company.contactEmail,
        contactPhone: contactPhone !== undefined ? contactPhone : company.contactPhone,
        industry: industry !== undefined ? industry : company.industry,
        primaryContact: primaryContact !== undefined ? primaryContact : company.primaryContact,
        status: status || company.status,
        accountManager: accountManager !== undefined ? accountManager || null : company.accountManager,
      };
      
      await portalClients.commit(updatedCompany);
      
      res.json({ success: true, company: updatedCompany });
      logSecurityEvent("COMPANY_UPDATED", req, { companyId: req.params.id });
    } catch (error: any) {
      if (sendPersistenceFailure(res, error)) return;
      res.status(500).json({ error: error.message });
    }
  });

  // Company switcher (impersonation) - DE staff + break-glass (lane A D8)
  app.post("/api/portal/admin/impersonate", [authMiddleware, requirePermission("company.switch"), validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { companyId } = req.body;
      
      if (!companyId) {
        return res.status(400).json({ error: "Company ID required" });
      }
      
      const company = portalClients.get(companyId);
      if (!company) {
        return res.status(404).json({ error: "Company not found" });
      }
      
      // Generate a special token that includes the impersonated company ID
      const impersonationToken = jwt.sign(
        { 
          userId: req.userId, 
          email: req.user?.email, 
          role: req.user?.role || "admin",
          impersonatingCompanyId: companyId,
          impersonatingCompanyName: company.companyName,
        }, 
        jwtSecret(), 
        { expiresIn: '4h' }
      );

      setPortalAuthCookie(res, impersonationToken, 4 * 60 * 60 * 1000);
      
      res.json({ 
        success: true, 
        company: {
          id: company.id,
          companyName: company.companyName,
        }
      });
      logSecurityEvent("ADMIN_IMPERSONATION_START", req, { companyId, companyName: company.companyName });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Stop impersonation - return to the unswitched view (DE staff + break-glass)
  app.post("/api/portal/admin/stop-impersonation", [authMiddleware, requirePermission("company.switch")], async (req: AuthenticatedRequest, res: Response) => {
    try {
      // Generate a regular token without impersonation
      const adminToken = jwt.sign(
        { 
          userId: req.userId, 
          email: req.user?.email, 
          role: req.user?.role || "admin",
        }, 
        jwtSecret(), 
        { expiresIn: '24h' }
      );

      setPortalAuthCookie(res, adminToken);
      
      res.json({ success: true });
      logSecurityEvent("ADMIN_IMPERSONATION_STOP", req, {});
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Tenant file list/upload/delete + my-files (server/portalTenantFileRoutes.ts, #259).
  registerPortalTenantFileRoutes(app, {
    auth: authMiddleware as any,
    admin: requirePermission("files.share", (req) => req.params.id || req.params.companyId || null) as any,
    validateInput: validateInput as any,
    storage,
    getCompany: (id) => portalClients.get(id),
    getUserByEmail: (email) => portalUsers.get(email),
    logSecurityEvent,
  });

  // Lane A: entitlements + client hats management (DE staff + break-glass).
  registerPortalAccessRoutes(app, {
    auth: authMiddleware as any,
    validateInput: validateInput as any,
    findUserById: (id) => findUserById(id),
    listClientUsers: (clientId) => Array.from(portalUsers.values()).filter((u) => u.clientId === clientId),
    commitUser: (user) => portalUsers.commit(user as any),
  });

  // Client vault: contracts, scripts, agent installers, PII (DE admin + MFA, never via View as)
  registerClientVaultRoutes(app, {
    auth: authMiddleware as any,
    admin: requireAdmin as any,
    getCompany: (id) => portalClients.get(id),
    hasMfa: ({ id, email }) => {
      const live = (email ? portalUsers.get(email) : null) as any;
      return Boolean(live && live.id === id && live.mfaEnabled);
    },
    meta: createDbVaultMetaStore,
    blobs: createConfiguredVaultBlobStore,
    logSecurityEvent,
    requirements: async (clientId) => (await import("./licenseBoardStore")).listVaultRequirements(clientId),
  });

  // Get company metrics/stats (DE staff + break-glass)
  app.get("/api/portal/admin/companies/:id/metrics", [authMiddleware, requirePermission("company.manage", companyParam)], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const companyId = req.params.id;
      const company = portalClients.get(companyId);
      if (!company) {
        return res.status(404).json({ error: "Company not found" });
      }
      
      // Only real portal data; service and billing figures are null/not_connected (#234).
      const allStoredTickets = await storage.getPortalTickets();
      const allTickets = allStoredTickets.filter((t: any) => t.clientId === companyId);
      const users = Array.from(portalUsers.values()).filter(u => u.clientId === companyId);
      const tenantFiles = await storage.getTenantFilesByClientId(companyId);

      const metrics = buildCompanyMetrics({ company, tickets: allTickets, users, files: tenantFiles });
      
      res.json(metrics);
    } catch (error: any) {
      if (sendStorageUnavailable(res, error)) return;
      res.status(500).json({ error: error.message });
    }
  });

  // ===== LEAD QUOTE FORM =====
  app.post("/api/lead-quote", [leadQuoteRateLimiter, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { seats, enterpriseToggle, connectivity, devices, recommendedPlan, firstName, lastName, company, email, consent, source, pageUrl, timestamp } = req.body;
      if (typeof email !== "string" || !email.includes("@")) {
        return res.status(400).json({ error: "A valid company email is required" });
      }
      const serviceState = readStateField(req.body, ["serviceState", "state", "region"]);
      if (rejectMissingOrBlockedStoreState(res, serviceState)) return;
      // Optional quiz answers that never change the match; only known ids survive (issue 419).
      const context = sanitizeQuoteContext(req.body.context);
      const contextLine = describeQuoteContext(context);
      // The quiz requires a phone (issue 449); older cached pages may still post without one.
      const phone = normalizeLeadPhone(req.body.phone);
      
      // Corporate email validation
      const domain = email.split('@')[1]?.toLowerCase();
      const blockedDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com', 'msn.com', 'live.com'];
      if (blockedDomains.includes(domain)) {
        return res.status(400).json({ error: "Please use your company email address" });
      }

      // Basic spam prevention - honeypot check
      const honeypot = req.body.website_url;
      if (honeypot) {
        logSecurityEvent("SPAM_DETECTED_HONEYPOT", req, { email });
        return res.status(400).json({ error: "Invalid request" });
      }

      // Store lead
      const leadData = {
        id: randomId(),
        seats,
        enterpriseToggle,
        connectivity,
        devices,
        recommendedPlan,
        context,
        firstName,
        lastName,
        company,
        email,
        phone,
        consent,
        source,
        pageUrl,
        timestamp,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        createdAt: new Date(),
      };

      // Log the lead capture
      logger.info("[LEAD] Quote form submitted", { email, company, recommendedPlan, timestamp });
      logSecurityEvent("LEAD_QUOTE_SUBMITTED", req, { email, company, recommendedPlan });

      // Who to call and by when (issue 449). The Zoho scheduled call is the one
      // record of it; the email and the Hub item carry the same deadline and
      // point at the Zoho lead rather than tracking the call themselves.
      const followUp = planLeadFollowUp({ plan: String(recommendedPlan), context });
      const name = `${firstName} ${lastName}`;
      const description = quoteLeadDescription({ recommendedPlan, seats, connectivity, devices, context });
      const taxonomy = websiteLeadTaxonomy("quote_wizard");
      const crm = await createQuoteLeadWithCall(zohoCRMService, {
        lead: {
          First_Name: firstName,
          Last_Name: lastName,
          Email: email,
          ...(phone ? { Phone: phone } : {}),
          Company: company || 'Not Specified',
          Lead_Source: taxonomy.leadSource,
          Lead_Status: taxonomy.leadStatus,
          Description: description,
        },
        name,
        company: company || "",
        phone,
        plan: String(recommendedPlan),
        description,
        followUp,
        assignmentRuleId: process.env.ZOHO_LEAD_ASSIGNMENT_RULE_ID || undefined,
      });
      const zohoLeadId = crm.zohoLeadId;
      const crmLink = zohoLeadId ? zohoLeadUrl(zohoLeadId) : null;
      if (zohoLeadId) console.log("[ZOHO] Quote wizard lead created:", zohoLeadId, "call:", crm.zohoCallId);

      // One email and one Hub item for this lead; reminders come from the Zoho call, never more email.
      eventBus.emit(EventTypes.LEAD_CREATED, {
        id: leadData.id,
        name,
        email,
        company,
        phone,
        source: source || "quote_wizard",
        message: [
          followUpHeadline(followUp, phone),
          crmLink ? `Zoho lead and scheduled call: ${crmLink}` : "Zoho lead not created; call from this email.",
          `Recommended Plan: ${recommendedPlan}, Seats: ${seats}${contextLine ? `. ${contextLine}` : ""}`,
        ].join("\n"),
        followUp: {
          ...followUp,
          zohoLeadId,
          zohoCallId: crm.zohoCallId,
          zohoLeadUrl: crmLink,
          ownerId: crm.ownerId,
        },
      }, "lead-quote");

      res.json({
        success: true,
        leadId: leadData.id,
        zohoLeadId,
        message: "Quote request received successfully",
      });
    } catch (error: any) {
      console.error("[ERROR] Lead quote submission failed:", error);
      res.status(500).json({ error: "Failed to process quote request" });
    }
  });

  // ===== PUBLIC VIRTUAL MSP ADVISOR (DE Desk) =====
  app.post("/api/public/advisor/chat", [advisorChatRateLimiter, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { handleAdvisorChat } = await import("./services/msp-advisor");
      const { sessionId, message, pageContext } = req.body || {};
      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "message is required" });
      }
      if (sendCardDataRejected(res, message)) return;
      const result = await handleAdvisorChat({
        sessionId: typeof sessionId === "string" ? sessionId : undefined,
        message,
        pageContext:
          pageContext && typeof pageContext === "object"
            ? {
                pathname: String(pageContext.pathname || "/").slice(0, 200),
                pageTitle: pageContext.pageTitle ? String(pageContext.pageTitle).slice(0, 200) : undefined,
                pageType: pageContext.pageType || "other",
                serviceContext: pageContext.serviceContext
                  ? String(pageContext.serviceContext).slice(0, 120)
                  : undefined,
                campaignSource: pageContext.campaignSource
                  ? String(pageContext.campaignSource).slice(0, 80)
                  : undefined,
              }
            : undefined,
      });
      res.json(result);
    } catch (error: any) {
      if (sendCardDataRejectedError(res, error)) return;
      const status = error?.status || 500;
      console.error("[msp-advisor] chat failed:", error?.message || error);
      res.status(status).json({ error: error?.message || "Advisor unavailable" });
    }
  });

  app.get("/api/public/advisor/session/:id", [advisorPollRateLimiter], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { getPublicSessionResponse } = await import("./services/msp-advisor");
      const result = getPublicSessionResponse(req.params.id);
      return res.status(result.status).json(result.body);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to load session" });
    }
  });

  // Public poll so the website widget receives portal agent replies
  app.get("/api/public/advisor/chat/:sessionId/messages", [advisorPollRateLimiter], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { getDeskMessagesSince } = await import("./services/msp-advisor");
      const sessionId = String(req.params.sessionId || "").trim();
      if (!sessionId) return res.status(400).json({ error: "sessionId is required" });
      const since = typeof req.query.since === "string" ? req.query.since : undefined;
      const result = await getDeskMessagesSince(sessionId, since);
      if (!result.session) return res.status(404).json({ error: "Session not found" });
      res.json({
        success: true,
        sessionId,
        messages: result.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          senderName: m.senderName,
          createdAt: m.createdAt,
        })),
        agentLive: result.agentLive,
        agentName: result.agentName,
        updatedAt: result.session.updatedAt,
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || "Failed to poll messages" });
    }
  });

  app.post("/api/public/advisor/action", [advisorActionRateLimiter, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        getSession,
        buildLeadSummary,
        isAllowedActionType,
        materializeAction,
        DE_COMPANY,
        upsertDeskSession,
      } = await import("./services/msp-advisor");
      const { sessionId, action, payload } = req.body || {};
      if (!sessionId || typeof sessionId !== "string") {
        return res.status(400).json({ error: "sessionId is required" });
      }
      if (!isAllowedActionType(action)) {
        return res.status(400).json({ error: "Invalid action" });
      }

      const session = getSession(sessionId);
      if (!session) return res.status(404).json({ error: "Session not found" });

      const honeypot = req.body?.website_url;
      if (honeypot) {
        logSecurityEvent("SPAM_DETECTED_HONEYPOT", req, { source: "advisor_action" });
        return res.status(400).json({ error: "Invalid request" });
      }

      if (
        action === "schedule_consultation" ||
        action === "open_portal" ||
        action === "existing_client_support" ||
        action === "contact_sales" ||
        action === "navigate"
      ) {
        const materialized = materializeAction(action, undefined, payload?.path);
        if (!materialized) return res.status(400).json({ error: "Action not allowed" });
        return res.json({ success: true, action: materialized });
      }

      const name = String(payload?.name || session.profile.contactName || "").trim();
      const email = String(payload?.email || session.profile.email || "").trim();
      const phone = String(payload?.phone || session.profile.phone || "").trim();
      const company = String(payload?.company || session.profile.companyName || "").trim();
      const visitorMessage = String(payload?.message || "").trim();
      if (sendCardDataRejected(res, visitorMessage, name, company)) return;

      if (email) {
        try {
          await upsertDeskSession({
            sessionId,
            email,
            contactName: name || null,
            companyName: company || null,
            pagePath: session.pageContext?.pathname || null,
          });
        } catch {}
      }

      if (action === "leave_message") {
        if (!email || !visitorMessage) {
          return res.status(400).json({ error: "email and message are required" });
        }
        const summary = buildLeadSummary(session.profile, session.messages);
        const deskSubject = `Advisor chat message from ${email}`;
        const deskDescription = `${visitorMessage}\n\n---\n${summary}`;
        let deskTicketId: string | undefined;
        try {
          if (zohoDeskService?.createTicket) {
            const created = await zohoDeskService.createTicket({
              source: "advisor-chat",
              subject: deskSubject,
              description: deskDescription,
              email,
              priority: "Medium",
            } as any);
            if (typeof created?.id === "string" && created.id) deskTicketId = created.id;
          }
        } catch (e: any) {
          console.error("[msp-advisor] desk ticket failed (non-blocking):", e?.message);
        }
        if (!deskTicketId) {
          // The visitor is told "Message received": when the Desk API did not
          // take it (refused token, outage), it goes through the same failover
          // as Get Support (spool, Desk's own address, replay). Never throws.
          const { fallbackTicket, saveTicketOutsideDesk } = await import("./deskTicketFallback");
          await saveTicketOutsideDesk(
            fallbackTicket({
              source: "website-widget",
              email,
              ...(name ? { name } : {}),
              subject: deskSubject,
              description: deskDescription,
              priority: "Medium",
              reason: "advisor_chat_desk_failed",
            }),
          );
        }
        await notificationService.sendNewLeadNotification({
          name: name || email,
          email,
          company: company || "Advisor chat",
          phone: phone || "",
          source: "Virtual MSP Advisor",
          message: `${visitorMessage}\n\n${summary}`,
        });
        logSecurityEvent("ADVISOR_LEAVE_MESSAGE", req, { email });
        return res.json({ success: true, message: "Message received" });
      }

      if (!email || !name) {
        return res.status(400).json({
          error: "name and email are required",
          needs: ["name", "email"],
        });
      }

      const summary = buildLeadSummary(session.profile, session.messages);
      const leadId = randomId();
      const sourceLabel =
        action === "request_assessment"
          ? "Virtual MSP Advisor — Assessment"
          : action === "request_callback"
            ? "Virtual MSP Advisor — Callback"
            : "Virtual MSP Advisor — Lead";

      eventBus.emit(
        EventTypes.LEAD_CREATED,
        {
          id: leadId,
          name,
          email,
          company: company || "",
          source: sourceLabel,
          message: summary,
        },
        "msp-advisor",
      );

      let zohoLeadId = null;
      try {
        const nameParts = name.trim().split(/\s+/);
        const firstName = nameParts[0] || "";
        const lastName = nameParts.slice(1).join(" ") || name;
        const taxonomy = websiteLeadTaxonomy(
          action === "request_assessment"
            ? "advisor_assessment"
            : action === "request_callback"
              ? "advisor_callback"
              : "advisor_lead",
        );
        const zohoLead = await zohoCRMService.createLead({
          First_Name: firstName,
          Last_Name: lastName,
          Email: email,
          Phone: phone || "",
          Company: company || "Not Specified",
          Lead_Source: taxonomy.leadSource,
          Lead_Status: taxonomy.leadStatus,
          Description: summary.slice(0, 32000),
        });
        zohoLeadId = (zohoLead as any)?.details?.id || zohoLead?.id;
      } catch (zohoError: any) {
        console.error("[msp-advisor] Zoho lead failed (non-blocking):", zohoError?.message);
      }

      await notificationService.sendNewLeadNotification({
        name,
        email,
        company: company || "Not Specified",
        phone: phone || "",
        source: sourceLabel,
        message: summary,
      });

      session.profile.contactName = name;
      session.profile.email = email;
      if (phone) session.profile.phone = phone;
      if (company) session.profile.companyName = company;

      logSecurityEvent("ADVISOR_LEAD_CREATED", req, { email, action, leadId });
      return res.json({
        success: true,
        leadId,
        zohoLeadId,
        ...(hasPublicPhone() ? { phone: DE_COMPANY.phoneDisplay } : {}),
        bookingUrl: DE_COMPANY.bookingUrl,
        message: "Thanks — our team will follow up with this conversation context.",
      });
    } catch (error: any) {
      console.error("[msp-advisor] action failed:", error?.message || error);
      res.status(500).json({ error: "Failed to execute action" });
    }
  });

  // ===== ASSESSMENT / LEAD CAPTURE FORM =====
  app.post("/api/assessment", [leadQuoteRateLimiter, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { fullName, email, phone, company, source } = req.body;
      const situation = parseAnonymousSituation(req.body?.situation);

      if (!fullName || !email) {
        return res.status(400).json({ error: "Name and email are required" });
      }

      const honeypot = req.body.website_url;
      if (honeypot) {
        logSecurityEvent("SPAM_DETECTED_HONEYPOT", req, { email });
        return res.status(400).json({ error: "Invalid request" });
      }

      // Optional homepage v2 fields; capped so a long paste can't bloat the lead record.
      const interest = typeof req.body?.interest === "string" ? req.body.interest.trim().slice(0, 120) : "";
      const visitorMessage = typeof req.body?.message === "string" ? req.body.message.trim().slice(0, 2000) : "";
      const visitorDetails = [
        interest ? `Interested in: ${interest}` : "",
        visitorMessage ? `Message: ${visitorMessage}` : "",
      ].filter(Boolean).join("\n");
      const withVisitorDetails = (base: string) => (visitorDetails ? `${base}\n${visitorDetails}` : base);

      const leadId = randomId();
      logger.info("[ASSESSMENT] Form submitted", { fullName, email, company, source, timestamp: new Date().toISOString() });
      logSecurityEvent("ASSESSMENT_SUBMITTED", req, { email, source: source || "hero_form" });

      const assessmentNote = appendSituationToDescription(
        withVisitorDetails(`Assessment request from ${source || "hero_form"}`),
        situation,
      );

      eventBus.emit(EventTypes.LEAD_CREATED, {
        id: leadId,
        name: fullName,
        email,
        company: company || "",
        source: source || "hero_assessment",
        message: assessmentNote,
      }, "assessment-form");

      let zohoLeadId = null;
      try {
        const nameParts = fullName.trim().split(' ');
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || fullName;
        const taxonomy = websiteLeadTaxonomy("assessment");

        const zohoLead = await zohoCRMService.createLead({
          First_Name: firstName,
          Last_Name: lastName,
          Email: email,
          Phone: phone || '',
          Company: company || 'Not Specified',
          Lead_Source: taxonomy.leadSource,
          Lead_Status: taxonomy.leadStatus,
          Description: appendSituationToDescription(
            withVisitorDetails(`Free assessment request submitted from ${source || "homepage hero"}`),
            situation,
          ),
        });
        zohoLeadId = (zohoLead as any)?.details?.id || zohoLead?.id;
        console.log("[ZOHO] Assessment lead created:", zohoLeadId);
      } catch (zohoError: any) {
        console.error("[ZOHO] Failed to create assessment lead (non-blocking):", zohoError.message);
      }

      res.json({
        success: true,
        leadId,
        zohoLeadId,
        message: "Assessment request received successfully",
      });
    } catch (error: any) {
      console.error("[ERROR] Assessment form submission failed:", error);
      res.status(500).json({ error: "Failed to process assessment request" });
    }
  });

  // ===== CONTACT FORM =====
  app.post("/api/contact", [leadQuoteRateLimiter, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { name, email, phone, company, service, message } = req.body;
      const situation = parseAnonymousSituation(req.body?.situation);
      
      // Basic validation
      if (!name || !email || !phone) {
        return res.status(400).json({ error: "Name, email, and phone are required" });
      }

      // Basic spam prevention - honeypot check
      const honeypot = req.body.website_url;
      if (honeypot) {
        logSecurityEvent("SPAM_DETECTED_HONEYPOT", req, { email });
        return res.status(400).json({ error: "Invalid request" });
      }

      // Store contact submission
      const contactData = {
        id: randomId(),
        name,
        email,
        phone,
        company: company || null,
        service: service || null,
        message: message || null,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        createdAt: new Date(),
      };

      // Log the contact form submission
      logger.info("[CONTACT] Form submitted", { name, email, company, service, timestamp: new Date().toISOString() });
      logSecurityEvent("CONTACT_FORM_SUBMITTED", req, { email, company, service });

      const contactDescription = appendSituationToDescription(
        [service ? `Service: ${service}` : "", message || ""].filter(Boolean).join("\n") || "Contact form",
        situation,
      );

      // Emit contact event for cross-service handling (email notifications)
      eventBus.emit(EventTypes.CONTACT_FORM_SUBMITTED, {
        id: contactData.id,
        name,
        email,
        company,
        phone,
        message: contactDescription,
        source: "contact_form",
      }, "contact-form");

      // Push lead to Zoho CRM
      let zohoLeadId = null;
      try {
        const nameParts = name.trim().split(' ');
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || name;
        const taxonomy = websiteLeadTaxonomy("contact");
        
        const zohoLead = await zohoCRMService.createLead({
          First_Name: firstName,
          Last_Name: lastName,
          Email: email,
          Phone: phone,
          Company: company || 'Not Specified',
          Lead_Source: taxonomy.leadSource,
          Description: contactDescription,
          Lead_Status: taxonomy.leadStatus,
        });
        zohoLeadId = (zohoLead as any)?.details?.id || (zohoLead as any)?.id;
        console.log("[ZOHO] Lead created:", zohoLeadId);
      } catch (zohoError: any) {
        console.error("[ZOHO] Failed to create lead (non-blocking):", zohoError.message);
        // Don't fail the request if Zoho fails - the form submission is still valid
      }

      res.json({
        success: true,
        contactId: contactData.id,
        zohoLeadId,
        message: "Message received successfully",
      });
    } catch (error: any) {
      console.error("[ERROR] Contact form submission failed:", error);
      res.status(500).json({ error: "Failed to process contact request" });
    }
  });

  // ===== NEWSLETTER SUBSCRIPTION =====
  app.post("/api/newsletter", [leadQuoteRateLimiter, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }

      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: "Please enter a valid email address" });
      }

      // Basic spam prevention - honeypot check
      const honeypot = req.body.website_url;
      if (honeypot) {
        logSecurityEvent("SPAM_DETECTED_HONEYPOT", req, { email });
        return res.status(400).json({ error: "Invalid request" });
      }

      // Store newsletter subscription
      const subscriptionData = {
        id: randomId(),
        email,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        subscribedAt: new Date(),
      };

      // Log the newsletter subscription
      console.log("[NEWSLETTER] Subscription:", { email, timestamp: new Date().toISOString() });
      logSecurityEvent("NEWSLETTER_SUBSCRIBED", req, { email });

      eventBus.emit(EventTypes.LEAD_CREATED, {
        id: subscriptionData.id,
        name: email.split("@")[0],
        email,
        company: "",
        source: "newsletter",
        message: "Newsletter signup",
      }, "newsletter-form");

      // Push to Zoho CRM as a lead with newsletter source
      let zohoLeadId = null;
      try {
        // Check if lead already exists
        const existingLead = await zohoCRMService.getLeadByEmail(email);
        if (!existingLead) {
          const taxonomy = websiteLeadTaxonomy("newsletter");
          const zohoLead = await zohoCRMService.createLead({
            Last_Name: email.split('@')[0], // Use email prefix as name
            Email: email,
            Lead_Source: taxonomy.leadSource,
            Lead_Status: taxonomy.leadStatus,
            Description: 'Subscribed to newsletter',
          });
          zohoLeadId = (zohoLead as any)?.details?.id || (zohoLead as any)?.id;
          console.log("[ZOHO] Newsletter lead created:", zohoLeadId);
        } else {
          console.log("[ZOHO] Lead already exists for:", email);
        }
      } catch (zohoError: any) {
        console.error("[ZOHO] Failed to create newsletter lead (non-blocking):", zohoError.message);
        // Don't fail the request if Zoho fails
      }

      // Confirmation / welcome email (ZeptoMail) — warms engagement + List-Unsubscribe
      notificationService.sendNewsletterWelcome({ email }).catch((err) => {
        console.warn("[NEWSLETTER] Welcome email failed (non-blocking):", err?.message || err);
      });

      res.json({
        success: true,
        subscriptionId: subscriptionData.id,
        zohoLeadId,
        message: "Successfully subscribed to newsletter",
      });
    } catch (error: any) {
      console.error("[ERROR] Newsletter subscription failed:", error);
      res.status(500).json({ error: "Failed to process subscription" });
    }
  });

  // ========== STORE CART ROUTES ==========
  
  // In-memory cart storage (per user session)
  const userCarts: Map<string, { productId: string; quantity: number; name: string; price: number; sku: string }[]> = new Map();
  
  // Add item to cart
  app.post("/api/store/cart/add", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { productId, quantity, name, price, sku } = req.body;
      
      if (!productId || !quantity || quantity < 1) {
        return res.status(400).json({ error: "Product ID and valid quantity are required" });
      }
      
      const userId = req.userId || "anonymous";
      const cart = userCarts.get(userId) || [];
      
      // Check if item already exists in cart
      const existingIndex = cart.findIndex(item => item.productId === productId);
      if (existingIndex >= 0) {
        cart[existingIndex].quantity += quantity;
      } else {
        cart.push({ productId, quantity, name: name || "Product", price: price || 0, sku: sku || "" });
      }
      
      userCarts.set(userId, cart);
      
      logSecurityEvent("CART_ITEM_ADDED", req, { 
        productId, 
        quantity, 
        userId,
        clientId: req.user?.clientId,
        cartItemCount: cart.length
      });
      
      res.json({ success: true, cart, itemCount: cart.length });
    } catch (error: any) {
      console.error("[CART ADD ERROR]", error);
      res.status(500).json({ error: "Failed to add item to cart" });
    }
  });
  
  // Remove item from cart
  app.post("/api/store/cart/remove", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { productId, quantity } = req.body;
      
      if (!productId) {
        return res.status(400).json({ error: "Product ID is required" });
      }
      
      const userId = req.userId || "anonymous";
      let cart = userCarts.get(userId) || [];
      
      const existingIndex = cart.findIndex(item => item.productId === productId);
      if (existingIndex >= 0) {
        if (quantity && quantity < cart[existingIndex].quantity) {
          cart[existingIndex].quantity -= quantity;
        } else {
          cart = cart.filter(item => item.productId !== productId);
        }
      }
      
      userCarts.set(userId, cart);
      
      logSecurityEvent("CART_ITEM_REMOVED", req, { 
        productId, 
        userId,
        clientId: req.user?.clientId,
        cartItemCount: cart.length
      });
      
      res.json({ success: true, cart, itemCount: cart.length });
    } catch (error: any) {
      console.error("[CART REMOVE ERROR]", error);
      res.status(500).json({ error: "Failed to remove item from cart" });
    }
  });
  
  // Clear cart
  app.post("/api/store/cart/clear", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.userId || "anonymous";
      const previousCart = userCarts.get(userId) || [];
      
      userCarts.delete(userId);
      
      logSecurityEvent("CART_CLEARED", req, { 
        userId,
        clientId: req.user?.clientId,
        clearedItemCount: previousCart.length
      });
      
      res.json({ success: true, cart: [], itemCount: 0 });
    } catch (error: any) {
      console.error("[CART CLEAR ERROR]", error);
      res.status(500).json({ error: "Failed to clear cart" });
    }
  });
  
  // Get cart contents
  app.get("/api/store/cart", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.userId || "anonymous";
      const cart = userCarts.get(userId) || [];
      res.json({ cart, itemCount: cart.length });
    } catch (error: any) {
      console.error("[CART GET ERROR]", error);
      res.status(500).json({ error: "Failed to get cart" });
    }
  });

  // ========== STORE CHECKOUT ROUTES ==========

  // Checkout and order creation are registered earlier via secureStoreCheckout.ts.
  // Keep only the read/confirmation routes here so there is one authoritative write path.

  // Get order by ID (auth) or payment session ID (post-checkout confirmation only)
  app.get("/api/store/orders/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { db } = await import("./db");
      const { storeOrders } = await import("@shared/schema");
      const { eq, or } = await import("drizzle-orm");
      
      const [order] = await db.select().from(storeOrders).where(
        or(
          eq(storeOrders.id, id),
          eq(storeOrders.zohoPaymentSessionId, id)
        )
      ).limit(1);
      
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }

      // Post-checkout confirmation requires proof of possession: the HMAC
      // confirmation token issued with the checkout session (`ct` query param).
      // Knowing an order id or payment session id alone (browser history,
      // Referer, logs) no longer returns customer billing details.
      const { isValidOrderConfirmationToken } = await import("./orderConfirmationToken");
      if (isValidOrderConfirmationToken(order.id, req.query.ct)) {
        // Redacted payload: exactly what the confirmation page renders.
        return res.json({
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          paymentMethod: order.paymentMethod,
          lineItems: order.lineItems,
          subtotal: order.subtotal,
          tax: order.tax,
          total: order.total,
          billingEmail: order.billingEmail,
          billingName: order.billingName,
          billingCompany: order.billingCompany,
          paidAt: order.paidAt,
          createdAt: order.createdAt,
          accountTeam: accountTeamForClient(order.clientId),
        });
      }

      // Full order record requires ownership
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
      if (!token) {
        return res.status(401).json({ error: "Authentication required" });
      }
      let decoded: JWTPayload;
      try {
        decoded = jwt.verify(token, jwtSecret()) as JWTPayload;
      } catch {
        return res.status(401).json({ error: "Invalid token" });
      }
      const isAdmin = decoded.role === "admin";
      const ownsOrder =
        (decoded.userId && order.userId === decoded.userId) ||
        (decoded.clientId && order.clientId === decoded.clientId);
      if (!isAdmin && !ownsOrder) {
        return res.status(403).json({ error: "Access denied" });
      }

      res.json({ ...order, accountTeam: accountTeamForClient(order.clientId) });
    } catch (error: any) {
      console.error("[GET ORDER ERROR]", error);
      res.status(500).json({ error: error.message || "Failed to get order" });
    }
  });

  // Branded order PDF for the post-checkout confirmation page. Same access rule
  // as GET /api/store/orders/:id: the confirmation token (?ct=) gets the
  // redacted view (no billing address); otherwise Bearer ownership or admin.
  app.get("/api/store/orders/:id/pdf", paymentRateLimiter, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { db } = await import("./db");
      const { storeOrders } = await import("@shared/schema");
      const { eq, or } = await import("drizzle-orm");

      const [order] = await db.select().from(storeOrders).where(
        or(
          eq(storeOrders.id, id),
          eq(storeOrders.zohoPaymentSessionId, id)
        )
      ).limit(1);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }

      const { isValidOrderConfirmationToken } = await import("./orderConfirmationToken");
      const viaConfirmationToken = isValidOrderConfirmationToken(order.id, req.query.ct);
      if (!viaConfirmationToken) {
        const authHeader = req.headers.authorization;
        const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
        if (!token) {
          return res.status(401).json({ error: "Authentication required" });
        }
        let decoded: JWTPayload;
        try {
          decoded = jwt.verify(token, jwtSecret()) as JWTPayload;
        } catch {
          return res.status(401).json({ error: "Invalid token" });
        }
        const isAdmin = decoded.role === "admin";
        const ownsOrder =
          (decoded.userId && order.userId === decoded.userId) ||
          (decoded.clientId && order.clientId === decoded.clientId);
        if (!isAdmin && !ownsOrder) {
          return res.status(403).json({ error: "Access denied" });
        }
      }

      const { renderOrderPdf, orderPdfFileBase } = await import("./pdf/storeOrderPdf");
      const { PdfRendererUnavailableError } = await import("./pdf/renderHtmlToPdf");
      try {
        const pdf = await renderOrderPdf(order, {
          variant: "confirmation",
          redactBillingAddress: viaConfirmationToken,
          accountTeam: accountTeamForClient(order.clientId),
        });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${orderPdfFileBase(order, "confirmation")}.pdf"`,
        );
        res.setHeader("Cache-Control", "private, no-store");
        return res.send(pdf);
      } catch (err) {
        if (err instanceof PdfRendererUnavailableError) {
          console.error("[ORDER PDF] renderer unavailable:", err.message);
          return res.status(503).json({ error: "PDF generation is temporarily unavailable." });
        }
        throw err;
      }
    } catch (error: any) {
      console.error("[ORDER PDF ERROR]", error);
      res.status(500).json({ error: "Failed to generate order PDF" });
    }
  });

  // ========== STORE QUOTE REQUESTS ==========

  // Create quote request - allows all authenticated users (any role can request a quote)
  app.post("/api/store/quote-requests", [authMiddleware, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { contactName, contactEmail, contactPhone, companyName, message, requestedItems } = req.body;
      
      if (!contactName || !contactEmail) {
        return res.status(400).json({ error: "Contact name and email are required" });
      }
      const serviceState = readStateField(req.body, ["serviceState", "state", "region"]);
      const billTo = readStateField(req.body, ["billTo", "billingState"]);
      const shipTo = readStateField(req.body, ["shipTo", "shippingState"]);
      if (billTo || shipTo) {
        if (rejectIfStoreStateBlocked(res, serviceState, billTo, shipTo)) return;
        if (!serviceState && rejectMissingOrBlockedStoreState(res, billTo || shipTo)) return;
      } else if (rejectMissingOrBlockedStoreState(res, serviceState)) {
        return;
      }

      const { canonicalizeQuoteItems } = await import("./storeQuoteCommerce");
      const { insertQuoteRequest } = await import("./storeQuoteStore");
      const { resolveClientPricingRows: resolveQuotePricing, toPriceOverrides: toQuoteOverrides } = await import("./storeClientPricing");
      const pricingRows = await resolveQuotePricing(req.user?.clientId);
      let canonicalItems;
      try {
        canonicalItems = canonicalizeQuoteItems(requestedItems, toQuoteOverrides(pricingRows));
      } catch (error: any) {
        return res.status(400).json({ error: error?.message || "Invalid quote items" });
      }

      const hubAccountId = req.user?.clientId ? portalClients.get(req.user.clientId)?.hubAccountId ?? null : null;
      const quoteContext = { canonicalAccountId: hubAccountId, portalClientId: req.user?.clientId || null };
      const { quoteRequestedEvent } = await import("./storeQuoteFallback");

      let quoteRequest;
      try {
        quoteRequest = await insertQuoteRequest({
          userId: req.userId || null,
          clientId: req.user?.clientId || null,
          contactName,
          contactEmail,
          contactPhone: contactPhone || null,
          companyName: companyName || null,
          message: message || null,
          requestedItems: canonicalItems,
        });
      } catch (error: any) {
        if (error?.code !== "DURABLE_DATABASE_REQUIRED") throw error;
        console.error("[SECURITY] QUOTE_DATABASE_UNAVAILABLE", {
          userId: req.userId,
          clientId: req.user?.clientId,
          reason: error?.message,
        });
        // Never lose a quote request (#240, owner rule from #243): try the disk
        // spool, the CRM and the sales email. Any one holding means accepted;
        // the replay worker writes the row and sends QUOTE_REQUESTED (the Hub
        // outbox needs the database) once Postgres is back.
        const { saveQuoteOutsideDatabase } = await import("./storeQuoteFallback");
        const { rememberQuoteRequest } = await import("./storeQuoteStore");
        const outcome = error.record
          ? await saveQuoteOutsideDatabase({ id: error.record.id, quote: error.record, ...quoteContext, crmRecorded: false })
          : null;
        if (!outcome?.durable) {
          // Every layer failed: no quote number and no success message. Mirrors
          // the DURABLE_DATABASE_REQUIRED contract of /api/store/checkout/zoho;
          // the client keeps the buyer's cart and contact draft for a retry.
          return res.status(503).json({
            code: "DURABLE_DATABASE_REQUIRED",
            error:
              "Quote requests are temporarily unavailable because durable storage is not connected. Your solution and contact details are intact; please try again shortly.",
          });
        }
        const saved = rememberQuoteRequest(error.record);
        console.error("[store-quote] saved outside the database", {
          quoteNumber: saved.quoteNumber,
          durable: outcome.durable,
          spooled: outcome.spooled,
          crmRecorded: outcome.crmRecorded,
          salesEmailed: outcome.salesEmailed,
        });
        logSecurityEvent("QUOTE_REQUESTED", req, {
          quoteId: saved.id,
          quoteNumber: saved.quoteNumber,
          clientId: req.user?.clientId,
          userId: req.userId,
          contactEmail,
          companyName,
          itemCount: canonicalItems.length,
          durable: outcome.durable,
        });
        return res.json({
          id: saved.id,
          quoteNumber: saved.quoteNumber,
          pdfUrl: `/api/store/quote-requests/${saved.id}/pdf`,
          message: "Quote request submitted successfully",
        });
      }

      console.log(`[QUOTE REQUEST] Created: ${quoteRequest.quoteNumber} for ${contactEmail}`);

      void eventBus.emit(EventTypes.QUOTE_REQUESTED, quoteRequestedEvent(quoteRequest, quoteContext));

      void import("./storeQuoteCrm")
        .then(({ syncStoreQuoteToCrm }) => syncStoreQuoteToCrm({
          ...quoteRequest,
          canonicalAccountId: hubAccountId,
        }))
        .catch((error: any) => {
          console.warn("[store-quote] CRM sync skipped:", error?.message || error);
        });
      
      logSecurityEvent("QUOTE_REQUESTED", req, { 
        quoteId: quoteRequest.id, 
        quoteNumber: quoteRequest.quoteNumber,
        clientId: req.user?.clientId,
        userId: req.userId,
        contactEmail,
        companyName,
        itemCount: canonicalItems.length,
        items: canonicalItems.map((item) => ({ id: item.productId, name: item.name, quantity: item.quantity })),
      });

      res.json({
        id: quoteRequest.id,
        quoteNumber: quoteRequest.quoteNumber,
        pdfUrl: `/api/store/quote-requests/${quoteRequest.id}/pdf`,
        message: "Quote request submitted successfully",
      });
    } catch (error: any) {
      console.error("[CREATE QUOTE REQUEST ERROR]", error);
      res.status(500).json({ error: error.message || "Failed to create quote request" });
    }
  });

  app.get("/api/store/quote-requests/:id/pdf", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { getQuoteRequest } = await import("./storeQuoteStore");
      const { buildQuotePdf } = await import("./storeQuotePdf");
      const quoteRequest = await getQuoteRequest(req.params.id);
      if (!quoteRequest) {
        return res.status(404).json({ error: "Quote request not found" });
      }
      const { ownsQuote } = canAccessQuote(req, quoteRequest);
      if (!ownsQuote) {
        return res.status(403).json({ error: "Access denied" });
      }

      res.setHeader("Cache-Control", "no-store");
      try {
        const pdf = await buildQuotePdf({ ...quoteRequest, accountTeam: accountTeamForClient(quoteRequest.clientId) });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="${quoteRequest.quoteNumber}.pdf"`);
        return res.send(pdf);
      } catch (err) {
        // The quote download worked before the HTML renderer existed. Until
        // WeasyPrint or Chromium is installed on the server, serve the same
        // branded document as print-ready HTML instead of failing the button.
        const { PdfRendererUnavailableError } = await import("./pdf/renderHtmlToPdf");
        if (!(err instanceof PdfRendererUnavailableError)) throw err;
        const { buildQuotePdfHtml } = await import("./storeQuotePdf");
        console.error("[QUOTE PDF] renderer unavailable, serving HTML:", err.message);
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="${quoteRequest.quoteNumber}.html"`);
        return res.send(buildQuotePdfHtml({ ...quoteRequest, accountTeam: accountTeamForClient(quoteRequest.clientId) }));
      }
    } catch (error: any) {
      console.error("[GET QUOTE PDF ERROR]", error);
      return res.status(500).json({ error: "Failed to generate quote PDF" });
    }
  });

  // Get quote request by ID — authenticated owner or admin only
  app.get("/api/store/quote-requests/:id", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { getQuoteRequest } = await import("./storeQuoteStore");
      const quoteRequest = await getQuoteRequest(req.params.id);
      
      if (!quoteRequest) {
        return res.status(404).json({ error: "Quote request not found" });
      }

      const { ownsQuote } = canAccessQuote(req, quoteRequest);
      if (!ownsQuote) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Client-safe projection only (issue #257); see toClientQuote.
      res.json(toClientQuote(quoteRequest, accountTeamForClient(quoteRequest.clientId)));
    } catch (error: any) {
      console.error("[GET QUOTE REQUEST ERROR]", error);
      res.status(500).json({ error: error.message || "Failed to get quote request" });
    }
  });

  // Zoho Payments status check (admin only — avoids public config probing)
  app.get("/api/store/payment-status", [authMiddleware, requireAdmin], async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const { zohoPayments } = await import("./zohoPayments");
      res.json({ 
        configured: zohoPayments.isConfigured(),
        provider: "zoho_payments"
      });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to check payment status" });
    }
  });

  // ========== ZOHO API ROUTES ==========

  // Zoho CRM connection status (public). One cheap CRM read at most every 10
  // minutes through the token manager, never a token request per hit; a
  // throttle or outage reads "degraded", never a reconnect (#418). Our own
  // wording only: no upstream text leaves the server.
  const ZOHO_STATUS_MESSAGES: Record<string, string> = {
    connected: "Zoho API connected",
    degraded: "Zoho is busy or unreachable; retrying automatically",
    needs_reconnect: "Zoho refused the CRM credential; reconnect Zoho",
    not_configured: "Zoho API not configured",
    unknown: "Zoho API status unknown",
  };
  app.get("/api/zoho/status", async (_req: Request, res: Response) => {
    res.set("Cache-Control", "no-store");
    try {
      if (!zohoClient.isConfigured()) {
        return res.json({ connected: false, state: "not_configured", message: ZOHO_STATUS_MESSAGES.not_configured });
      }
      const health = await zohoClient.crmAuth.check((access) =>
        fetch(`${access.apiDomain}/crm/v6/users?type=CurrentUser`, {
          headers: { Authorization: `Zoho-oauthtoken ${access.token}` },
          signal: AbortSignal.timeout(10_000),
        }),
      );
      res.json({ connected: health.state === "connected", state: health.state, message: ZOHO_STATUS_MESSAGES[health.state] });
    } catch {
      res.json({ connected: false, state: "unknown", message: ZOHO_STATUS_MESSAGES.unknown });
    }
  });

  // Zoho Connect (owner only, ZOHO_CONNECT_ENABLED): one consent for CRM,
  // Desk, Books and Payments. docs/ZOHO-OAUTH-INVENTORY.md.
  const zohoConnect = createZohoConnectHandlers({ productHealth: zohoProductHealth });
  app.get("/api/zoho/connect", [requireZohoConnectEnabled, authMiddleware, requireAdmin], zohoConnect.start);
  app.get("/api/zoho/connect/callback", [requireZohoConnectEnabled, authMiddleware, requireAdmin], zohoConnect.callback);
  // Readable with the flag off too (enabled: false), so admins always see each product's health.
  app.get("/api/zoho/connection", [authMiddleware, requireAdmin], zohoConnect.connection);
  app.post("/api/zoho/disconnect", [requireZohoConnectEnabled, authMiddleware, requireAdmin], zohoConnect.disconnect);

  // ========== ZOHO DESK ROUTES ==========

  // Get all tickets (admin)
  app.get("/api/zoho/desk/tickets", [authMiddleware, requireAdmin], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { status, limit, from } = req.query;
      const result = await zohoDeskService.getTickets({
        status: status as string,
        limit: limit ? parseInt(limit as string) : undefined,
        from: from ? parseInt(from as string) : undefined,
      });
      
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get ticket by ID
  app.get("/api/zoho/desk/tickets/:id", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const ticket = await zohoDeskService.getTicketById(req.params.id);
      if (!ticket) {
        return res.status(404).json({ error: "Ticket not found" });
      }
      if (req.user?.role !== "admin") {
        const contact = await zohoDeskService.getContactByEmail(req.user?.email || "");
        if (!contact || !ticket.contactId || ticket.contactId !== contact.id) {
          return res.status(403).json({ error: "Access denied" });
        }
      }
      res.json(ticket);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Create ticket
  app.post("/api/zoho/desk/tickets", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { subject, description, priority } = req.body;
      
      if (!subject || !description) {
        return res.status(400).json({ error: "Subject and description required" });
      }
      if (sendCardDataRejected(res, subject, description)) return;

      // Check for existing contact or create one if needed
      let contactId: string | undefined;
      const contact = await zohoDeskService.getContactByEmail(req.user?.email);
      if (contact) {
        contactId = contact.id;
      }
      
      const ticket = await zohoDeskService.createTicket({
        source: "client-portal",
        subject,
        description,
        contactId, // Use contactId if we found one
        email: req.user?.email,
        priority: priority || "Medium",
      });
      
      res.json(ticket);
    } catch (error: any) {
      console.error("[ZOHO TICKET ERROR]", error.response?.data || error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // Get my tickets (for logged in user)
  app.get("/api/zoho/desk/my-tickets", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const contact = await zohoDeskService.getContactByEmail(req.user?.email);
      if (!contact) {
        return res.json({ tickets: [], count: 0 });
      }
      
      const tickets = await zohoDeskService.getTicketsByContact(contact.id);
      res.json({ tickets, count: tickets.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get Desk departments
  app.get("/api/zoho/desk/departments", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const departments = await zohoDeskService.getDepartments();
      res.json({ departments });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ========== ZOHO CRM ROUTES ==========

  // Get CRM accounts (companies)
  app.get("/api/zoho/crm/accounts", [authMiddleware, requireAdmin], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { page, per_page } = req.query;
      const result = await zohoCRMService.getAccounts({
        page: page ? parseInt(page as string) : undefined,
        per_page: per_page ? parseInt(per_page as string) : undefined,
      });
      
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get CRM account by ID
  app.get("/api/zoho/crm/accounts/:id", [authMiddleware, requireAdmin], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const account = await zohoCRMService.getAccountById(req.params.id);
      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }
      res.json(account);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get CRM contacts
  app.get("/api/zoho/crm/contacts", [authMiddleware, requireAdmin], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { page, per_page } = req.query;
      const result = await zohoCRMService.getContacts({
        page: page ? parseInt(page as string) : undefined,
        per_page: per_page ? parseInt(per_page as string) : undefined,
      });
      
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get CRM deals
  app.get("/api/zoho/crm/deals", [authMiddleware, requireAdmin], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { page, per_page } = req.query;
      const result = await zohoCRMService.getDeals({
        page: page ? parseInt(page as string) : undefined,
        per_page: per_page ? parseInt(per_page as string) : undefined,
      });
      
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ========== ZOHO BILLING ROUTES ==========

  // Get subscriptions
  app.get("/api/zoho/billing/subscriptions", [authMiddleware, requireAdmin], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { status, page, per_page } = req.query;
      const result = await zohoBillingService.getSubscriptions({
        status: status as string,
        page: page ? parseInt(page as string) : undefined,
        per_page: per_page ? parseInt(per_page as string) : undefined,
      });
      
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get my subscription (for logged in user)
  app.get("/api/zoho/billing/my-subscription", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customer = await zohoBillingService.getCustomerByEmail(req.user?.email);
      if (!customer) {
        return res.json({ subscriptions: [], customer: null });
      }
      
      const subscriptions = await zohoBillingService.getSubscriptionsByCustomer(customer.customer_id);
      res.json({ subscriptions, customer });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get invoices
  app.get("/api/zoho/billing/invoices", [authMiddleware, requireAdmin], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { status, page, per_page } = req.query;
      const result = await zohoBillingService.getInvoices({
        status: status as string,
        page: page ? parseInt(page as string) : undefined,
        per_page: per_page ? parseInt(per_page as string) : undefined,
      });
      
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get my invoices (for logged in user)
  app.get("/api/zoho/billing/my-invoices", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customer = await zohoBillingService.getCustomerByEmail(req.user?.email);
      if (!customer) {
        return res.json({ invoices: [] });
      }
      
      const invoices = await zohoBillingService.getInvoicesByCustomer(customer.customer_id);
      res.json({ invoices });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get billing plans
  app.get("/api/zoho/billing/plans", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const plans = await zohoBillingService.getPlans();
      res.json({ plans });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ========== STORE CLIENT AUTH ROUTES ==========

  const {
    listDemoClientPricing,
    removeDemoClientPricing,
    resolveClientPricingRows,
    toPriceOverrides,
    upsertDemoClientPricing,
  } = await import("./storeClientPricing");

  // Get client info for store (returns client type)
  app.get("/api/store/client-info", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userEmail = req.user?.email;
      if (!userEmail) {
        return res.json({ clientType: "public", clientId: null });
      }

      const user = portalUsers.get(userEmail);
      if (!user || !user.clientId) {
        return res.json({ clientType: "public", clientId: null });
      }

      const client = portalClients.get(user.clientId);
      if (!client) {
        return res.json({ clientType: "public", clientId: null });
      }

      const serviceType = client.serviceType || "public";
      const clientType = serviceType === "managed" ? "managed" : 
                         serviceType === "comanaged" ? "comanaged" : "public";

      res.json({
        clientType,
        clientId: user.clientId,
        companyName: client.companyName,
      });
    } catch (error: any) {
      console.error("[ERROR] Failed to get client info:", error);
      res.status(500).json({ error: "Failed to get client info" });
    }
  });

  // Get client-specific pricing
  app.get("/api/store/client-pricing", [authMiddleware], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userEmail = req.user?.email;
      if (!userEmail) {
        return res.json({ pricing: [] });
      }

      const user = portalUsers.get(userEmail);
      if (!user || !user.clientId) {
        return res.json({ pricing: [] });
      }

      const pricing = await resolveClientPricingRows(user.clientId);
      res.json({ pricing });
    } catch (error: any) {
      console.error("[ERROR] Failed to get client pricing:", error);
      res.status(500).json({ error: "Failed to get client pricing" });
    }
  });

  // ========== ADMIN PRICING ROUTES ==========
  
  // In-memory product pricing store (productId -> basePrice)
  const productPricing: Map<string, number> = new Map();
  
  // Update product pricing (admin only)
  app.post("/api/admin/pricing/update", [authMiddleware, requireAdmin, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { productId, newPrice } = req.body;
      
      if (!productId || newPrice === undefined || newPrice < 0) {
        return res.status(400).json({ error: "Product ID and valid price are required" });
      }
      
      const oldPrice = productPricing.get(productId) || 0;
      productPricing.set(productId, newPrice);
      
      logSecurityEvent("PRICING_UPDATED", req, { 
        productId, 
        oldPrice, 
        newPrice, 
        adminId: req.userId,
        adminEmail: req.user?.email
      });
      
      res.json({ success: true, productId, oldPrice, newPrice });
    } catch (error: any) {
      console.error("[PRICING UPDATE ERROR]", error);
      res.status(500).json({ error: "Failed to update pricing" });
    }
  });
  
  // Set client-specific pricing (admin only)
  app.post("/api/admin/client-pricing/set", [authMiddleware, requireAdmin, validateInput], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { clientId, productId, customPrice, discountPercent } = req.body;
      
      if (!clientId || !productId) {
        return res.status(400).json({ error: "Client ID and Product ID are required" });
      }
      
      if (customPrice === undefined && discountPercent === undefined) {
        return res.status(400).json({ error: "Either custom price or discount percent is required" });
      }
      
      const existingPricing = listDemoClientPricing(clientId);
      const oldPricing = existingPricing.find((row) => row.productId === productId) || null;
      const newPricingEntry = upsertDemoClientPricing(clientId, {
        productId,
        customPrice: customPrice || oldPricing?.customPrice || 0,
        discountPercent: discountPercent !== undefined ? discountPercent : (oldPricing?.discountPercent || 0),
      });
      
      logSecurityEvent("CLIENT_PRICING_SET", req, { 
        clientId, 
        productId, 
        oldPrice: oldPricing?.customPrice,
        oldDiscount: oldPricing?.discountPercent,
        newPrice: newPricingEntry.customPrice,
        discount: newPricingEntry.discountPercent, 
        adminId: req.userId,
        adminEmail: req.user?.email
      });
      
      res.json({ success: true, clientId, productId, pricing: newPricingEntry });
    } catch (error: any) {
      console.error("[CLIENT PRICING SET ERROR]", error);
      res.status(500).json({ error: "Failed to set client pricing" });
    }
  });
  
  // Get all client pricing (admin only)
  app.get("/api/admin/client-pricing/:clientId", [authMiddleware, requireAdmin], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { clientId } = req.params;
      const pricing = await resolveClientPricingRows(clientId);
      
      res.json({ clientId, pricing });
    } catch (error: any) {
      console.error("[GET CLIENT PRICING ERROR]", error);
      res.status(500).json({ error: "Failed to get client pricing" });
    }
  });
  
  // Delete client-specific pricing (admin only)
  app.delete("/api/admin/client-pricing/:clientId/:productId", [authMiddleware, requireAdmin], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { clientId, productId } = req.params;
      
      const oldPricing = removeDemoClientPricing(clientId, productId);
      
      logSecurityEvent("CLIENT_PRICING_REMOVED", req, { 
        clientId, 
        productId, 
        oldPrice: oldPricing?.customPrice,
        oldDiscount: oldPricing?.discountPercent,
        adminId: req.userId,
        adminEmail: req.user?.email
      });
      
      res.json({ success: true, clientId, productId });
    } catch (error: any) {
      console.error("[DELETE CLIENT PRICING ERROR]", error);
      res.status(500).json({ error: "Failed to delete client pricing" });
    }
  });

  // ===== EMAIL TEST ENDPOINT (Admin only) =====
  app.post("/api/admin/test-email", [authMiddleware, requireAdmin], async (req: AuthenticatedRequest, res: Response) => {
    try {
      const result = await notificationService.testEmailConnection();
      logger.info("Email test requested", { 
        success: result.success, 
        adminEmail: req.user?.email 
      });
      res.json(result);
    } catch (error: any) {
      logger.error("Email test failed", error);
      res.status(500).json({ success: false, message: error.message });
    }
  });

  // Email status — admin only (do not advertise mail config publicly)
  app.get("/api/email-status", [authMiddleware, requireAdmin], async (_req: AuthenticatedRequest, res: Response) => {
    const hasToken = !!process.env.ZEPTOMAIL_API_TOKEN;
    res.json({
      configured: hasToken,
      provider: "ZeptoMail",
      sender: "noreply@digeratiexperts.com",
    });
  });

  registerAutoRenewRoutes(app, authMiddleware as any, requireRole as any, {
    ...defaultAutoRenewRouteDeps,
    storeGuards: [csrfOriginGuard, paymentRateLimiter as any, authMiddleware as any, requireRole("comanaged", "admin") as any],
    portalGuards: [authMiddleware as any],
    portalCancelGuards: [csrfOriginGuard, authMiddleware as any],
  });
  return app;
}
