// Generate the static review pages from the homepage shell.
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(process.argv[2] || 'public/de-next');
const homepage = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const header = homepage.match(/<header class="header">[\s\S]*?<\/header>/)[0]
  .replace('href="/"', 'href="./index.html"')
  .replace(/href="#(services|industries|approach)"/g, 'href="./index.html#$1"');
const footer = homepage.match(/<footer>[\s\S]*?<\/footer>/)[0];
const pages = [
  ['managed-it', 'Managed IT', 'Day-to-day technology, with clear ownership.', 'We manage the systems your people rely on, from identity and devices to email and infrastructure.', ['User support and device management', 'Identity, email and workplace administration', 'Infrastructure planning and documented ownership'], '/solutions/managed-it-support'],
  ['cybersecurity', 'Cybersecurity', 'Understand your risk. Build your protection.', 'Start with a review of your environment and prioritize controls around the risks that matter to your business.', ['Identity and access protection', 'Endpoint and email security', 'Detection and response planning'], '/solutions'],
  ['recovery', 'Backup &amp; recovery', 'Prepare for the day systems go down.', 'Define what needs to be recovered, who owns each step and how restore practices will be reviewed.', ['Backup scope and retention planning', 'Recovery priorities and ownership', 'Restore testing and documentation'], '/solutions/backup-disaster-recovery'],
  ['co-managed', 'Co-managed IT', 'Extend the capabilities of your internal team.', 'Agree on responsibilities with your existing IT team and bring in specialized security or operational coverage where needed.', ['Shared responsibilities', 'Specialized security support', 'Documented escalation and review'], '/solutions/co-managed-it'],
  ['law', 'Law firms', 'Protect the information clients trust you with.', 'Shape access, endpoint and recovery controls around confidential matters and the way your firm works.', ['Client information and access', 'Email and document protection', 'Business continuity planning'], '/industries/law-firms'],
  ['accounting', 'Accounting &amp; finance', 'Protect sensitive financial information.', 'Plan around tax-season workloads, secure access and the need to keep financial documents available.', ['Identity and access controls', 'Secure document workflows', 'Recovery planning'], '/industries/accounting-finance'],
  ['healthcare', 'Healthcare practices', 'Support care with resilient technology.', 'Align the technical scope with patient information, practice workflows and applicable compliance requirements.', ['Patient data access controls', 'Endpoint and email protection', 'Risk and recovery planning'], '/industries/healthcare'],
  ['real-estate', 'Real estate', 'Secure transactions and client information.', 'Focus on the accounts, communications and devices that support time-sensitive property transactions.', ['Email and account protection', 'Wire fraud awareness', 'Secure access for distributed teams'], '/industries/real-estate']
];
for (const [slug, name, headline, description, items, canonical] of pages) {
  const main = `<main id="main">
    <section class="section shell detail-hero">
      <a class="text-link" href="./index.html">← Back to home</a>
      <p class="label detail-label">${name}</p>
      <h1>${headline}</h1><p class="detail-intro">${description}</p>
      <div class="hero-actions"><a class="button primary large" href="/contact">Get an assessment ↗</a>
      <a class="text-link" href="${canonical}">Full service details →</a></div>
    </section>
    <section class="industry-section"><div class="section shell">
      <p class="label">WHAT WE REVIEW</p><h2>Areas of focus.</h2>
      <div class="service-grid detail-grid">${items.map((item, i) => `<div class="service"><span class="number">0${i+1}</span><h3>${item}</h3></div>`).join('')}</div>
    </div></section>
    <section class="contact-band"><div class="shell contact-inner"><div><h2>Start with clarity.</h2><p>Request a Cyber Risk Assessment to define your scope.</p></div>
    <a class="button primary large" href="/contact">Request an assessment ↗</a></div></section>
  </main>`;
  const html = homepage.replace(/<title>[\s\S]*?<\/title>/, `<title>${name} | Digerati Experts</title>`)
    .replace('</head>', '<link rel="stylesheet" href="./detail.css">\n</head>')
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${description}">`)
    .replace(/<main id="main">[\s\S]*?<\/main>/, main)
    .replace(/<header class="header">[\s\S]*?<\/header>/, header)
    .replace(/<footer>[\s\S]*?<\/footer>/, footer);
  fs.writeFileSync(path.join(dir, slug + '.html'), html);
}
