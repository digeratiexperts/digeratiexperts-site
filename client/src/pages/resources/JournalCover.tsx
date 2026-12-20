import "./JournalCover.css";

// Artwork is keyed to a permanent story slug. A new story keeps its own cover
// until an illustration is commissioned. All sixteen tiles share one request.
const artwork = [
  "arizona-smb-cybersecurity-checklist", "can-ransomware-encrypt-your-backups",
  "chatgpt-copilot-gemini-claude-business-data-security", "co-managed-it-vs-hiring-another-it-employee",
  "cyber-insurance-requirements-small-businesses", "email-security-more-than-spam-filtering",
  "first-24-hours-after-ransomware-attack", "hipaa-cmmc-nist-cyber-insurance-managed-it-discipline",
  "managed-it-pricing-phoenix-chandler", "managed-it-vs-break-fix-it",
  "multilayer-ransomware-defense-arizona-businesses", "questions-before-switching-it-providers",
  "shadow-ai-is-the-new-shadow-it", "standalone-it-services-vs-full-managed-it-ownership",
  "what-a-cyber-risk-assessment-finds-before-attackers-do", "why-mfa-alone-does-not-stop-ransomware",
];

export function JournalCover({slug, fallback}: {slug: string; fallback: string}) {
  const cell = artwork.indexOf(slug);
  if (cell === -1) return <img className="journal-fallback" src={fallback} alt="" loading="lazy" />;
  return <div className="journal-art" aria-hidden="true">
    <span style={{backgroundPosition: `${cell % 4 * 100 / 3}% ${Math.floor(cell / 4) * 100 / 3}%`}} />
  </div>;
}
