import { useState } from "react";
import { Link } from "wouter";
import { MapPin } from "lucide-react";
import { MegaMenu } from "@/components/MegaMenu";
import { DigeratiEnhancedFooterSection } from "@/pages/sections/DigeratiEnhancedFooterSection";
import { useSEO } from "@/hooks/useSEO";
import { GREATER_PHOENIX_CITIES } from "@/data/greaterPhoenixCities";
import { ValleyGuide, cityGuide } from "./ValleyGuide";

export default function LocationsIndex() {
  useSEO({title: "IT service areas in Greater Phoenix", description: "Explore managed IT and security services for Chandler, Phoenix, Mesa, Gilbert, Tempe and Scottsdale businesses.", canonical: "/locations"});
  const [focus, setFocus] = useState("chandler-az");
  return <>
    <MegaMenu />
    <main id="main-content" className="area-index" tabIndex={-1}>
      <div className="area-intro">
        <div>
          <p>Arizona service areas</p>
          <h1>IT support across Greater Phoenix.</h1>
        </div>
        <p>We’re based in Chandler. Choose your city to see how we help local businesses, or <Link href="/contact">ask about another address</Link>. On-site visits depend on your service agreement.</p>
      </div>
      <div className="area-lookup">
        <div className="area-directory">
          {GREATER_PHOENIX_CITIES.map(({slug,name,href})=><Link href={href} key={slug}
            data-highlight={focus===slug} onFocus={()=>setFocus(slug)} onMouseEnter={()=>setFocus(slug)}>
            <span>{name}</span><span>{cityGuide[slug].topic}</span></Link>)}
        </div>
        <div>
          <ValleyGuide slug="" highlight={focus} />
          <p><MapPin size={18} aria-hidden/> Chandler is our home base. The map shows service areas.</p>
        </div>
      </div>
    </main>
    <DigeratiEnhancedFooterSection />
  </>;
}
