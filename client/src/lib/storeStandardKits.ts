/**
 * Standard drop-ship kits: preconfigured hardware kits that ship straight to
 * the client. Display-only on the build page. Every kit is quoted by DE after
 * review from distributor pricing, so a kit never adds a priced line, changes
 * the estimate or reaches checkout. Names are proposed and may change.
 *
 * Components name real catalog items where one exists; the rest are described
 * by what they are. Delivery vendors are never named here.
 */

export type StandardKit = {
  code: "DE-KIT-WS1" | "DE-KIT-LT1" | "DE-KIT-NS1" | "DE-KIT-PW1";
  name: string;
  blurb: string;
  includes: string[];
  /** Catalog SKUs behind the kit, for DE review. Not priced on the store. */
  skus: string[];
};

export const STANDARD_KITS: StandardKit[] = [
  {
    code: "DE-KIT-WS1",
    name: "DE Workstation Kit",
    blurb: "A desk ready to work on arrival: business computer, monitor, keyboard and mouse, set up before it ships.",
    includes: [
      "Business desktop or mini PC with Windows 11 Pro, 16 GB memory and a 512 GB SSD",
      "24-inch full HD monitor",
      "Keyboard, mouse and cables",
      "Pre-delivery configuration and enrollment in DE management",
    ],
    skus: ["DE-HW-ENDPOINT-PC-BASE-OT", "DE-HW-PROV-ENDPOINT-OT"],
  },
  {
    code: "DE-KIT-LT1",
    name: "DE Laptop Kit",
    blurb: "A business laptop set up before it ships, with a dock so it works as a desk too.",
    includes: [
      "Business laptop with Windows 11 Pro, 16 GB memory and a 512 GB SSD",
      "USB-C dock, power adapter and sleeve",
      "Optional 24-inch monitor or headset",
      "Pre-delivery configuration and enrollment in DE management",
    ],
    skus: ["DE-HW-ENDPOINT-LT-BASE-OT", "DE-HW-PROV-ENDPOINT-OT"],
  },
  {
    code: "DE-KIT-NS1",
    name: "DE Network Site Kit",
    blurb: "The network for one office, delivered under DE CoreStack Network or DE SecureSite Pro.",
    includes: [
      "Business firewall, sized to the number of users",
      "Managed 24-port PoE+ switch",
      "Business Wi-Fi access points",
      "Mounts, patch cables and network configuration",
    ],
    skus: ["DE-HW-NET-FW-SMB-OT", "DE-HW-NET-SW-24-OT", "DE-HW-NET-AP-BIZ-OT", "DE-HW-PROV-NET-OT"],
  },
  {
    code: "DE-KIT-PW1",
    name: "DE Power Protection Kit",
    blurb: "Battery backup that keeps a workstation or network closet running through short outages.",
    includes: ["Line-interactive UPS sized to the equipment", "USB management connection"],
    skus: ["DE-HW-INFRA-UPS-1500-OT"],
  },
];

export const STANDARD_KIT_PRICE_LABEL = "Quoted after review";

export const STANDARD_KITS_NOTE =
  "Standard kits ship preconfigured to your office. Michigan and Connecticut are the first shipping states. Each kit is quoted by DE after review.";
