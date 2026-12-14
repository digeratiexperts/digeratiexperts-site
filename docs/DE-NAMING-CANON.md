# DE naming canon — network services and communications

**Current network lineup (Joseph, 2026-12-02).** These names apply across the
website, the store, the portal, DE Desk, proposals, and public documentation.
Public copy uses only the DE names. Vendor delivery platforms stay internal.

| Public name | What it is | Internal delivery (not public) |
| --- | --- | --- |
| **DE ZeroTrust Connect SASE** | Cloud-delivered secure access, zero-trust connectivity, and related SASE functions for users, devices, and apps. The portal action is **Connect to office**. Do not call this a VPN in public copy. | Cytracom ControlOne |
| **DE CoreStack Network** | DE-managed site networking: gateway/firewall, switching, Wi-Fi, VLANs, segmentation, IDS/IPS, monitoring, configuration, and lifecycle management. Tiers already in the store (Core, Advanced, Multi-Site Add-on) keep that structure under this name. | Uplevel Systems |
| **DE SecureSite Pro** | The combined offering of DE ZeroTrust Connect SASE and DE CoreStack Network: site networking together with SASE and zero-trust access, including site-to-site connectivity, SD-WAN, segmentation, and internet failover across one or more locations. | Both of the above |

**Co-managed delivery** is a responsibility model, not a fourth product. When DE
shares CoreStack scope with the customer's IT team, the public name is
**DE Co-Managed CoreStack Network**.

Retired public labels (do not use them on served pages): CloudShield,
Cloud Edge / SASE, Managed Physical Site Network, Managed Network,
Managed Network Services, DE Managed Network, Hybrid / Multi-Site (as a product
name), Merged package, VPN Access.

The DE CoreStack Network Multi-Site Add-on is additional site coverage under an
existing CoreStack plan. It is not DE SecureSite Pro.

### Capability labels used beneath those services, where applicable

- Secure Edge
- SASE / Zero Trust
- Site-to-Site
- SD-WAN / secure remote access
- Wireless & Switching
- Segmentation / NAC
- Internet & Failover
- Monitoring & Alerting

Never use "VPN" as a product or action name in public copy. The end-user action
is exactly "Connect to office".

## Communications (existing canonical naming, preserved)

| Name | Definition |
| --- | --- |
| **Threadline** | The customer-facing intelligent communications continuity service family. |
| **Threadline Migration** | Threadline service. |
| **Threadline Inbox** | Threadline service. |
| **Threadline Continuity** | Threadline service. |
| **Threadline Recovery** | Threadline service. |
| **Switchboard** | The provider-agnostic orchestration/control engine powering Threadline across Google, Microsoft and Zoho, including personal and business environments. |

## How this canon relates to the service model

`docs/DE-SERVICE-MODEL-2026.md` names the 12 public capability lanes and the
eight cybersecurity blocks. The network services above are the canonical
*service names* inside the network lane; "Network" remains the name of
cybersecurity block 05. Keys such as `networking_managed` stay unchanged.
