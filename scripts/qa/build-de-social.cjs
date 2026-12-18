// Render the public link card from the same two brand assets used on the site.
// Run from the repository root with Inter Regular and Bold installed.
const sharp = require("sharp");
const path = require("node:path");
const root = path.resolve(__dirname, "../../client/public");
const source = file => sharp(path.join(root, "de-studio", file + ".webp"));

async function render() {
  const logo = await source("digerati-primary").resize({width:334}).png().toBuffer();
  const art = await source("managed").resize({width:576,height:384,fit:"cover"}).png().toBuffer();
  const page = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#f6f0ea"/>
    <rect y="535" width="1200" height="95" fill="#11111b"/>
    <rect x="56" y="439" width="86" height="6" rx="3" fill="#c7005d"/>
    <g font-family="Inter, sans-serif">
      <g fill="#11111b" font-size="50" font-weight="700" letter-spacing="-2.5">
        <text x="53" y="282">IT you can trust.</text>
        <text x="53" y="344">Security you can see.</text>
      </g>
      <text x="56" y="592" font-size="27" fill="white" font-weight="700" letter-spacing="-0.8">Managed IT and cybersecurity for Arizona businesses</text>
      <text x="1144" y="592" text-anchor="end" font-size="23" fill="#ff95c6">digeratiexperts.com</text>
    </g>
  </svg>`);
  const mask = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" height="384" width="576"><rect width="576" height="384" rx="20" fill="white"/></svg>');
  const figure = await sharp(art).composite([{input:mask,blend:"dest-in"}]).png().toBuffer();
  await sharp(page).composite([
    {input:logo,top:64,left:36},
    {input:figure,top:76,left:578},
  ]).png({palette:true,quality:95}).toFile(path.join(root,"og-image.png"));
}
render().catch(err => { console.error(err); process.exitCode = 1; });
