/**
 * Shared smart form validation & cross-field intelligence for Digerati Experts
 * public forms (Store Step 5, Assessments, Contact, Portal inquiries).
 *
 * Each field validates live and clears immediately when fixed; the system-level
 * evaluator cross-checks email domain, personal vs. business track, live MX
 * lookup, and overall submission quality before anything hits Hub or Zoho.
 */

export type EmailKind = "business" | "personal" | "disposable" | "invalid";
export type AccountTrack = "business" | "personal";
export type PersonalEmailChoice = "undecided" | "business_email_setup" | "personal_track";
export type DetectedMailProvider = "microsoft_365" | "google_workspace" | "zoho_mail" | "other" | "none" | "unknown";

export interface DomainVerificationResult {
  domain: string;
  hasMx: boolean;
  provider: DetectedMailProvider;
}

export const PERSONAL_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "ymail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "cox.net",
  "comcast.net",
  "att.net",
  "verizon.net",
  "sbcglobal.net",
]);

export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "guerrillamail.net",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "yopmail.com",
  "sharklasers.com",
  "trashmail.com",
  "throwawaymail.com",
  "getnada.com",
  "maildrop.cc",
  "dispostable.com",
  "fakeinbox.com",
]);

const DOMAIN_TYPO_SUGGESTIONS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmail.co": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "hotmial.com": "hotmail.com",
  "iclod.com": "icloud.com",
};

const VOWEL_RE = /[aeiouy]/i;

/** Detect keyboard mash / gibberish tokens such as "klnlkn", "asdfgh", "saa", "zzzz". */
export function looksLikeGibberish(raw: string): boolean {
  const s = raw.trim().toLowerCase();
  if (!s) return false;
  const lettersOnly = s.replace(/[^a-z]/g, "");
  if (lettersOnly.length < 2) return true;
  if (/^(.)\1{2,}$/.test(lettersOnly)) return true;
  if (/(asdf|qwer|zxcv|hjkl|jkl|lkjh|poiuy|mnbv|test123|aaaa|xxxx)/.test(lettersOnly)) return true;
  // Tokens >= 4 letters with zero vowels (e.g. "klnlkn") are almost always keyboard mash
  const tokens = s.split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    const clean = tok.replace(/[^a-z]/g, "");
    if (clean.length >= 4 && !VOWEL_RE.test(clean)) return true;
    if (clean.length >= 5 && /[bcdfghjklmnpqrstvwxz]{5,}/i.test(clean)) return true;
  }
  return false;
}

export interface FieldValidation {
  valid: boolean;
  error?: string;
  warning?: string;
  suggestion?: string;
}

export function validateFullName(raw: string): FieldValidation {
  const name = raw.trim();
  if (!name) return { valid: false, error: "Enter your first and last name." };
  const parts = name.split(/\s+/).filter((p) => p.replace(/[^a-zA-Z'-]/g, "").length >= 1);
  if (parts.length < 2) {
    return { valid: false, error: "Enter both your first and last name." };
  }
  if (parts.some((p) => p.replace(/[^a-zA-Z]/g, "").length < 2) && name.length < 5) {
    return { valid: false, error: "Enter your full first and last name." };
  }
  if (looksLikeGibberish(name)) {
    return { valid: false, error: "That doesn't look like a real name — please enter your first and last name." };
  }
  return { valid: true };
}

export interface EmailValidation extends FieldValidation {
  kind: EmailKind;
  domain?: string;
  typoSuggestion?: string;
}

export function validateSmartEmail(raw: string): EmailValidation {
  const email = raw.trim().toLowerCase();
  if (!email) return { valid: false, kind: "invalid", error: "Enter your email address." };
  const match = /^([^\s@]+)@([^\s@]+\.[a-z]{2,})$/i.exec(email);
  if (!match) {
    return { valid: false, kind: "invalid", error: "Enter a valid email address (for example, name@yourcompany.com)." };
  }
  const [, local, domain] = match;
  if (DOMAIN_TYPO_SUGGESTIONS[domain]) {
    const fixed = `${local}@${DOMAIN_TYPO_SUGGESTIONS[domain]}`;
    return {
      valid: false,
      kind: "invalid",
      domain,
      typoSuggestion: fixed,
      error: `Did you mean ${fixed}?`,
    };
  }
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return {
      valid: false,
      kind: "disposable",
      domain,
      error: "Temporary or disposable email addresses aren't supported. Use your business or personal email.",
    };
  }
  if (PERSONAL_EMAIL_DOMAINS.has(domain)) {
    return {
      valid: true,
      kind: "personal",
      domain,
      warning: "Personal email detected — enter a business domain email, add Business Email Setup as a signup perk, or switch to Personal.",
    };
  }
  return { valid: true, kind: "business", domain };
}

export function suggestCompanyFromDomain(domain: string | undefined): string | undefined {
  if (!domain) return undefined;
  const lower = domain.toLowerCase();
  if (PERSONAL_EMAIL_DOMAINS.has(lower) || DISPOSABLE_EMAIL_DOMAINS.has(lower)) return undefined;
  const root = lower.split(".")[0] ?? "";
  if (root.length < 2) return undefined;
  return root
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function validateCompanyName(raw: string, track: AccountTrack): FieldValidation {
  const company = raw.trim();
  if (track === "personal") {
    return { valid: true };
  }
  if (!company) return { valid: false, error: "Enter your company name." };
  if (company.length < 2) return { valid: false, error: "Company name is too short." };
  if (looksLikeGibberish(company) && company.length < 6) {
    return { valid: false, error: "Enter your real business or organization name." };
  }
  return { valid: true };
}

export function formatUsPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "").slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function validateSmartPhone(raw: string): FieldValidation {
  const digits = raw.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (!digits) return { valid: false, error: "Enter a phone number so we can confirm your quote." };
  if (digits.length !== 10) {
    return { valid: false, error: "Enter a valid 10-digit US phone number." };
  }
  const area = digits.slice(0, 3);
  const exchange = digits.slice(3, 6);
  const line = digits.slice(6);
  if (area[0] === "0" || area[0] === "1" || exchange[0] === "0" || exchange[0] === "1") {
    return { valid: false, error: "That area code or exchange isn't a valid US phone number." };
  }
  if (exchange === "555" && /^01\d\d$/.test(line)) {
    return { valid: false, error: "Please enter your real phone number (555-01xx numbers are reserved placeholders)." };
  }
  if (/^(\d)\1{9}$/.test(digits) || digits === "1234567890" || digits === "0123456789") {
    return { valid: false, error: "Please enter a real phone number." };
  }
  return { valid: true };
}

export interface SmartQuoteInput {
  fullName: string;
  email: string;
  company: string;
  phone: string;
  serviceState: string;
  personalEmailChoice?: PersonalEmailChoice;
  domainCheck?: DomainVerificationResult | null;
}

export interface SmartFormEvaluation {
  canSubmit: boolean;
  accountTrack: AccountTrack;
  needsBusinessEmailSetup: boolean;
  requiresPersonalEmailDecision: boolean;
  suggestedCompany?: string;
  detectedProvider?: DetectedMailProvider;
  qualityScore: number;
  fields: {
    fullName: FieldValidation;
    email: EmailValidation;
    company: FieldValidation;
    phone: FieldValidation;
  };
  summaryError: string | null;
}

export function evaluateSmartQuoteForm(input: SmartQuoteInput): SmartFormEvaluation {
  const email = validateSmartEmail(input.email);
  const choice: PersonalEmailChoice = input.personalEmailChoice ?? "undecided";
  const isPersonalEmail = email.kind === "personal";
  const accountTrack: AccountTrack = isPersonalEmail && choice === "personal_track" ? "personal" : "business";
  const needsBusinessEmailSetup = isPersonalEmail && choice === "business_email_setup";
  const requiresPersonalEmailDecision = isPersonalEmail && choice === "undecided";

  const fullName = validateFullName(input.fullName);
  const company = validateCompanyName(input.company, accountTrack);
  const phone = validateSmartPhone(input.phone);

  // System-level live MX check for business domains
  let emailWithMx: EmailValidation = email;
  if (
    email.kind === "business" &&
    input.domainCheck &&
    input.domainCheck.domain === email.domain &&
    !input.domainCheck.hasMx
  ) {
    emailWithMx = {
      ...email,
      valid: false,
      error: `We couldn't find active mail servers (MX) for ${email.domain}. Double-check the spelling or use a working email.`,
    };
  }

  const suggestedCompany =
    !input.company.trim() && email.kind === "business" ? suggestCompanyFromDomain(email.domain) : undefined;

  let qualityScore = 100;
  if (!fullName.valid) qualityScore -= 25;
  if (!emailWithMx.valid) qualityScore -= 30;
  if (requiresPersonalEmailDecision) qualityScore -= 20;
  if (!company.valid) qualityScore -= 20;
  if (!phone.valid) qualityScore -= 25;
  qualityScore = Math.max(0, qualityScore);

  const summaryError =
    fullName.error ??
    emailWithMx.error ??
    (requiresPersonalEmailDecision
      ? "You entered a personal email — enter a business email, add Business Email Setup as a signup perk, or switch to Personal."
      : null) ??
    company.error ??
    phone.error ??
    (!input.serviceState.trim() ? "Select your primary state." : null);

  return {
    canSubmit: summaryError === null,
    accountTrack,
    needsBusinessEmailSetup,
    requiresPersonalEmailDecision,
    suggestedCompany,
    detectedProvider: input.domainCheck?.provider,
    qualityScore,
    fields: {
      fullName,
      email: emailWithMx,
      company,
      phone,
    },
    summaryError,
  };
}
