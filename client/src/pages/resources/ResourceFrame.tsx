import type { ReactNode } from "react";
import { MegaMenu } from "@/components/MegaMenu";
import { DigeratiEnhancedFooterSection } from "@/pages/sections/DigeratiEnhancedFooterSection";
import { Breadcrumbs, Container } from "@/components/site/chapters";

/** Only the navigation is shared. Each resource moves its own task up to the title. */
export function ResourceFrame({ page, children }: { page: string; children: ReactNode }) {
  return <>
    <MegaMenu />
    <main id="main-content" tabIndex={-1} className="resource-frame de-nav-clear">
      <Container>
        <Breadcrumbs tone="paper" items={page === "Resources" ? [{label: page}] : [{label: "Resources", href: "/resources"}, {label: page}]} />
      </Container>
      {children}
    </main>
    <DigeratiEnhancedFooterSection />
  </>;
}
