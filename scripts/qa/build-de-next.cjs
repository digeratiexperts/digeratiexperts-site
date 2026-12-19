// Keep links shared during the design review working without shipping a second site.
// The old preview lived in Express's public/ tree, separate from Vite's client/public/.
const fs = require('node:fs');
const path = require('node:path');

const destinations = {
  index: ['/', 'Digerati Experts'],
  'managed-it': ['/solutions/managed-it-support', 'Fully managed IT'],
  cybersecurity: ['/solutions/security-operations', 'Security operations'],
  recovery: ['/solutions/backup-disaster-recovery', 'Backup and disaster recovery'],
  'co-managed': ['/solutions/co-managed-it', 'Co-managed IT'],
  law: ['/industries/law-firms', 'Law firms'],
  accounting: ['/industries/accounting-finance', 'Accounting and finance'],
  healthcare: ['/industries/healthcare', 'Healthcare practices'],
  'real-estate': ['/industries/real-estate', 'Real estate firms'],
};

function redirectPage(target, label) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <meta http-equiv="refresh" content="0; url=${target}">
  <title>${label} | Page moved</title>
</head>
<body>
  <main><p>This page has moved. <a href="${target}">Continue to ${label}</a>.</p></main>
</body>
</html>
`;
}

if (require.main === module) {
  const dir = path.resolve(__dirname, '../../public/de-next');
  fs.mkdirSync(dir, { recursive: true });
  for (const [slug, [target, label]] of Object.entries(destinations)) {
    fs.writeFileSync(path.join(dir, slug + '.html'), redirectPage(target, label));
  }
}

module.exports = { destinations, redirectPage };
