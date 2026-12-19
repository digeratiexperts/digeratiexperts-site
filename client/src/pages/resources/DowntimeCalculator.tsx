import { estimateMonthly, pricing, type PricingTierKey } from "@/data/pricing";
import { ResourceFrame } from "./ResourceFrame";
import { Container } from "@/components/site/chapters";
import { CTA } from "@/lib/ctaCopy";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Plus, Minus, DollarSign, Clock } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";

const industryMultipliers: Record<string, { name: string; multiplier: number }> = {
  'general-office': { name: 'General Office', multiplier: 1.6 },
  'law-firm': { name: 'Law Firm', multiplier: 2.0 },
  'cpa-firm': { name: 'CPA / Accounting Firm', multiplier: 1.8 },
  'medical': { name: 'Medical / Healthcare', multiplier: 2.5 },
  'real-estate': { name: 'Real Estate', multiplier: 1.6 },
  'animal-hospital': { name: 'Animal Hospital / Vet', multiplier: 2.2 },
  'retail': { name: 'Retail / Sales', multiplier: 1.7 },
  'manufacturing': { name: 'Manufacturing', multiplier: 2.0 },
  'nonprofit': { name: 'Nonprofit', multiplier: 1.5 },
  'finance': { name: 'Financial Services', multiplier: 2.3 },
};

const servicePackages: Record<PricingTierKey, { name: string; key: PricingTierKey }> = {
  it: { name: pricing.it.label, key: "it" },
  office: { name: pricing.office.label, key: "office" },
  business: { name: pricing.business.label, key: "business" },
  enterprise: { name: pricing.enterprise.label, key: "enterprise" },
};

export default function DowntimeCalculator() {
  useSEO({
    title: 'Downtime Cost Calculator',
    description: 'Calculate how much IT downtime costs your business. Free downtime cost calculator shows the real impact of outages on your productivity and revenue.',
    canonical: '/resources/downtime-calculator',
  });

  const [activeTab, setActiveTab] = useState<'downtime' | 'service'>('downtime');
  
  // Downtime calculator state
  const [industry, setIndustry] = useState('general-office');
  const [employees, setEmployees] = useState('25');
  const [hourlyWage, setHourlyWage] = useState('35');
  const [downtimeHours, setDowntimeHours] = useState('4');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [rtoHours, setRtoHours] = useState('4');
  const [rpoHours, setRpoHours] = useState('1');
  const [incidentsPerYear, setIncidentsPerYear] = useState('4');
  const [showDowntimeResults, setShowDowntimeResults] = useState(false);
  const [downtimeResult, setDowntimeResult] = useState({ perIncident: 0, annual: 0, riskLevel: '' });

  // Service calculator state
  const [serviceEmployees, setServiceEmployees] = useState('10');
  const [servicePackage, setServicePackage] = useState<PricingTierKey>("business");
  const [showServiceResults, setShowServiceResults] = useState(false);
  const [serviceResult, setServiceResult] = useState({ monthly: 0, quarterly: 0, annual: 0 });

  useEffect(() => { setShowDowntimeResults(false); }, [employees, hourlyWage, downtimeHours, industry, incidentsPerYear, rpoHours, rtoHours]);
  useEffect(() => { setShowServiceResults(false); }, [servicePackage, serviceEmployees]);
  const payable = (...values: string[]) => values.every(v => v.trim() !== "" && Number.isFinite(+v) && +v >= 0);
  const validOutage = payable(employees, hourlyWage, downtimeHours, incidentsPerYear, rtoHours, rpoHours)
    && Number.isSafeInteger(+employees) && Number.isSafeInteger(+incidentsPerYear) && +employees > 0
    && Number.isFinite(+employees * +hourlyWage * +downtimeHours * 2.5 * Math.max(1, +incidentsPerYear));
  const validService = Number.isSafeInteger(+serviceEmployees) && +serviceEmployees > 0;

  const calculateDowntime = () => {
    const emp = parseFloat(employees) || 0;
    const wage = parseFloat(hourlyWage) || 0;
    const hours = parseFloat(downtimeHours) || 0;
    const multiplier = industryMultipliers[industry]?.multiplier || 1.6;
    const incidents = Number(incidentsPerYear);

    const perIncident = emp * wage * hours * multiplier;
    const annual = perIncident * incidents;

    let riskLevel = 'low';
    if (annual > 100000) riskLevel = 'critical';
    else if (annual > 50000) riskLevel = 'high';
    else if (annual > 20000) riskLevel = 'moderate';

    setDowntimeResult({ perIncident, annual, riskLevel });
    setShowDowntimeResults(true);
  };

  const calculateService = () => {
    const emp = parseFloat(serviceEmployees) || 0;
    const monthly = estimateMonthly(servicePackage, emp, 1);
    setServiceResult({ monthly, quarterly: monthly * 3, annual: monthly * 12 });
    setShowServiceResults(true);
  };

  const getRiskBadge = (level: string) => {
    const base = "inline-block px-4 py-2 rounded-md text-xs font-bold uppercase tracking-wide border text-white";
    switch (level) {
      case 'critical':
        return <span className={`${base} border-red-400/60 bg-red-500/20`}>Critical Risk - Immediate Action Required</span>;
      case 'high':
        return <span className={`${base} border-[#D3126A]/60 bg-[#D3126A]/20`}>High Risk - Protection Recommended</span>;
      case 'moderate':
        return <span className={`${base} border-[#D3126A]/60 bg-[#D3126A]/20`}>Moderate Risk - Consider Protection</span>;
      default:
        return <span className={`${base} border-emerald-400/60 bg-emerald-500/20`}>Low Risk - Maintain Vigilance</span>;
    }
  };

  const labelClass = "mb-2 block text-base font-semibold text-[#1A1228]";
  const fieldClass =
    "h-14 border border-[var(--de-paper-hairline)] bg-white text-[#1A1228] placeholder:text-[#6B6478] hover:border-[#A30E52] focus-visible:border-[#A30E52] focus-visible:ring-2 focus-visible:ring-[#ec4899] transition-colors";
  const smallFieldClass = fieldClass.replace("h-14", "h-12");
  const selectContentClass = "bg-white text-[#1A1228] border-[var(--de-paper-hairline)]";
  const selectItemClass = "text-[#1A1228] focus:bg-[#D3126A]/10 focus:text-[#1A1228]";
  const money = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const tabClass = (on: boolean) =>
    `flex min-h-14 flex-1 items-center justify-center gap-2 border-b-2 px-4 py-4 text-base font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ec4899] ${
      on
        ? 'border-b-[#A30E52] bg-[#D3126A]/[0.06] text-de-magenta-paper-ink'
        : 'border-b-transparent text-[#4A445A] hover:bg-black/[0.03] hover:text-[#1A1228]'
    }`;
  const resultPanel = "relative overflow-hidden rounded-xl border border-[#D3126A]/25 bg-[#151217] p-6 md:p-8";
  const resultLabel = "mb-2 text-xs font-bold uppercase tracking-wider text-white/65";
  const resultNum = "font-semibold text-de-magenta-ink";

  return (
    <ResourceFrame page="Cost calculators">
      <Container>
        <div className="resource-calc">
          <h1>IT cost calculators</h1>
              <div className="flex border-b border-[var(--de-paper-hairline)]">
                <button
                  type="button"
                  aria-pressed={activeTab === 'downtime'}
                  onClick={() => setActiveTab('downtime')}
                  className={tabClass(activeTab === 'downtime')}
                  data-testid="tab-downtime-cost"
                >
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  Downtime Cost
                </button>
                <button
                  type="button"
                  aria-pressed={activeTab === 'service'}
                  onClick={() => setActiveTab('service')}
                  className={tabClass(activeTab === 'service')}
                  data-testid="tab-service-cost"
                >
                  <DollarSign className="h-4 w-4" aria-hidden="true" />
                  Service Cost
                </button>
              </div>

              <div className="calc-workbench">
                {activeTab === 'downtime' && (
                  <div className="calc-steps">
                    <div className="calc-fields">
                    <h2 className="mb-3 font-heading text-2xl font-semibold text-[#1A1228] md:text-3xl">
                      Model an outage
                    </h2>
                    <p className="mb-8 max-w-[60ch] text-base leading-relaxed text-[#3A3448]">
                      Adjust the number of affected people and lost hours. Each industry uses a different cost multiplier.
                    </p>

                    <div className="mb-6">
                      <Label id="calc-industry-label" className={labelClass}>Industry</Label>
                      <Select value={industry} onValueChange={setIndustry}>
                        <SelectTrigger aria-labelledby="calc-industry-label" className={fieldClass} data-testid="select-calc-industry">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className={selectContentClass}>
                          {Object.entries(industryMultipliers).map(([key, { name, multiplier }]) => (
                            <SelectItem key={key} value={key} className={selectItemClass} data-testid={`option-calc-${key}`}>
                              {name} ({multiplier}×)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="mb-6 grid gap-6 md:grid-cols-2">
                      <div>
                        <Label htmlFor="calc-employees" className={labelClass}>Employees Affected</Label>
                        <Input id="calc-employees" type="number" inputMode="decimal" value={employees} onChange={(e) => setEmployees(e.target.value)} className={fieldClass} placeholder="25" data-testid="input-employees" />
                      </div>
                      <div>
                        <Label htmlFor="calc-wage" className={labelClass}>Avg Hourly Wage ($)</Label>
                        <Input id="calc-wage" type="number" inputMode="decimal" value={hourlyWage} onChange={(e) => setHourlyWage(e.target.value)} className={fieldClass} placeholder="35" data-testid="input-hourly-wage" />
                      </div>
                    </div>

                    <div className="mb-6">
                      <Label htmlFor="calc-hours" className={labelClass}>Expected Downtime (Hours)</Label>
                      <Input id="calc-hours" type="number" inputMode="decimal" value={downtimeHours} onChange={(e) => setDowntimeHours(e.target.value)} className={fieldClass} placeholder="4" data-testid="input-downtime-hours" />
                    </div>

                    <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
                      <CollapsibleTrigger className="mb-6 flex min-h-14 w-full items-center justify-between rounded-lg border border-[var(--de-paper-hairline)] bg-[var(--de-paper)] px-5 py-4 text-left text-base font-semibold text-[#1A1228] transition-colors hover:border-[#A30E52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899]" data-testid="toggle-advanced-options">
                        <span>Recovery targets and annual frequency</span>
                        {advancedOpen ? <Minus className="h-5 w-5 text-[#A30E52]" aria-hidden="true" /> : <Plus className="h-5 w-5 text-[#A30E52]" aria-hidden="true" />}
                      </CollapsibleTrigger>
                      <CollapsibleContent className="mb-6">
                        <p className="mb-3">The recovery targets are for planning. Only the number of incidents changes the annual estimate.</p>
                        <div className="space-y-4 rounded-lg border border-[var(--de-paper-hairline)] bg-[var(--de-paper)] p-5 md:p-6">
                          <div className="grid gap-4 md:grid-cols-2">
                            <div>
                              <Label htmlFor="calc-rto" className={labelClass}>RTO - Recovery Time Objective (Hours)</Label>
                              <Input id="calc-rto" type="number" inputMode="decimal" value={rtoHours} onChange={(e) => setRtoHours(e.target.value)} className={smallFieldClass} placeholder="4" data-testid="input-rto" />
                            </div>
                            <div>
                              <Label htmlFor="calc-rpo" className={labelClass}>RPO - Recovery Point Objective (Hours)</Label>
                              <Input id="calc-rpo" type="number" inputMode="decimal" value={rpoHours} onChange={(e) => setRpoHours(e.target.value)} className={smallFieldClass} placeholder="1" data-testid="input-rpo" />
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="calc-incidents" className={labelClass}>Expected Incidents Per Year</Label>
                            <Input id="calc-incidents" type="number" inputMode="decimal" value={incidentsPerYear} onChange={(e) => setIncidentsPerYear(e.target.value)} className={smallFieldClass} placeholder="4" data-testid="input-incidents" />
                          </div>
                        </div>
                      </CollapsibleContent>
                    </Collapsible>

                    <Button
                      disabled={!validOutage}
                      onClick={calculateDowntime}
                      className="h-14 w-full bg-[#D3126A] text-base font-bold text-white transition-colors hover:bg-[#b80f5c]"
                      data-testid="button-calculate-downtime"
                    >
                      Calculate cost
                    </Button>

                    {!validOutage && <p role="alert">Use at least one employee, whole incident counts and nonnegative amounts and hours.</p>}
                    </div>
                    <div aria-live="polite" className="calc-output">
                      {!showDowntimeResults && <div className="calc-assumptions">
                        <h3>Cost per incident</h3>
                        <p>People affected × hourly wage × hours lost × industry multiplier</p>
                        <dl>
                          <div><dt>Lost staff hours</dt><dd>{validOutage ? (+employees * +downtimeHours).toLocaleString("en-US") : "—"}</dd></div>
                          <div><dt>Cost multiplier</dt><dd>{industryMultipliers[industry].multiplier}×</dd></div>
                          <div><dt>Incidents per year</dt><dd>{validOutage ? incidentsPerYear : "—"}</dd></div>
                        </dl>
                        <p>Calculate cost to see both the incident estimate and the annual total.</p>
                      </div>}
                      {showDowntimeResults && (
                        <div className={`${resultPanel} animate-in slide-in-from-bottom-4 duration-500 motion-reduce:animate-none`}>
                          <div className="absolute inset-x-0 top-0 h-0.5 bg-[#D3126A]" aria-hidden="true" />
                          <div className="mb-6 grid gap-8">
                            <div>
                              <p className={resultLabel}>Per-Incident Cost</p>
                              <p className={`${resultNum} text-3xl md:text-4xl`} data-testid="result-per-incident">
                                ${money(downtimeResult.perIncident)}
                              </p>
                            </div>
                            <div>
                              <p className={resultLabel}>Annual Downtime Cost</p>
                              <p className={`${resultNum} text-4xl md:text-5xl`} data-testid="result-annual">
                                ${money(downtimeResult.annual)}
                              </p>
                            </div>
                          </div>
                          <div className="mb-4">{getRiskBadge(downtimeResult.riskLevel)}</div>
                          <p className="text-sm leading-relaxed text-white/70">
                            Based on <strong className="text-white">{employees}</strong> employees at <strong className="text-white">${hourlyWage}/hr</strong> with <strong className="text-white">{downtimeHours} hours</strong> downtime per incident. Industry multiplier: <strong className="text-white">{industryMultipliers[industry]?.multiplier}×</strong>
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'service' && (
                  <div className="calc-steps">
                    <div className="calc-fields">
                    <h2 className="mb-3 font-heading text-2xl font-semibold text-[#1A1228] md:text-3xl">
                      Estimate monthly service
                    </h2>
                    <p className="mb-8 max-w-[60ch] text-base leading-relaxed text-[#3A3448]">
                      Estimate from published per-user rates and monthly minimums. Final pricing is confirmed after assessment.
                    </p>

                    <div className="mb-6">
                      <Label id="calc-package-label" className={labelClass}>Service Package</Label>
                      <Select value={servicePackage} onValueChange={(value) => setServicePackage(value as PricingTierKey)}>
                        <SelectTrigger aria-labelledby="calc-package-label" className={fieldClass} data-testid="select-service-package">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className={selectContentClass}>
                          {Object.entries(servicePackages).map(([key, { name }]) => (
                            <SelectItem key={key} value={key} className={selectItemClass} data-testid={`option-package-${key}`}>
                              {name} (${pricing[key as PricingTierKey].user}/user/month · {pricing[key as PricingTierKey].monthlyMin.toLocaleString()}/mo minimum)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="mb-6">
                      <Label htmlFor="calc-service-employees" className={labelClass}>Number of Employees</Label>
                      <Input id="calc-service-employees" type="number" inputMode="decimal" value={serviceEmployees} onChange={(e) => setServiceEmployees(e.target.value)} className={fieldClass} placeholder="10" data-testid="input-service-employees" />
                    </div>

                    <p className="mb-6 max-w-[60ch] text-sm leading-relaxed text-[#4A445A]">
                      Backup, network, and compliance add-ons are scoped after assessment — not published as a per-user add-on rate here.
                    </p>

                    <Button
                      disabled={!validService}
                      onClick={calculateService}
                      className="h-14 w-full bg-[#D3126A] text-base font-bold text-white transition-colors hover:bg-[#b80f5c]"
                      data-testid="button-calculate-service"
                    >
                      Calculate cost
                    </Button>

                    {!validService && <p role="alert">Enter a whole number of employees greater than zero.</p>}
                    </div>
                    <div aria-live="polite" className="calc-output">
                      {!showServiceResults && <div className="calc-assumptions">
                        <h3>{servicePackages[servicePackage].name}</h3>
                        <p>Base rates for one site</p>
                        <dl>
                          <div><dt>Per user each month</dt><dd>${money(pricing[servicePackage].user)}</dd></div>
                          <div><dt>Monthly minimum</dt><dd>${money(pricing[servicePackage].monthlyMin)}</dd></div>
                        </dl>
                        <p>Calculate cost to compare monthly, quarterly and annual estimates.</p>
                      </div>}
                      {showServiceResults && (
                        <div className={`${resultPanel} animate-in slide-in-from-bottom-4 duration-500 motion-reduce:animate-none`}>
                          <div className="absolute inset-x-0 top-0 h-0.5 bg-[#D3126A]" aria-hidden="true" />
                          <div className="space-y-6">
                            <div>
                              <p className={resultLabel}>Monthly Investment</p>
                              <p className={`${resultNum} text-4xl md:text-5xl`} data-testid="result-monthly">
                                ${money(serviceResult.monthly)}
                              </p>
                            </div>
                            <div className="grid gap-6 border-t border-white/10 pt-6">
                              <div>
                                <p className={resultLabel}>Quarterly (3 × monthly)</p>
                                <p className="font-mono text-2xl font-bold text-emerald-300" data-testid="result-quarterly">
                                  ${money(serviceResult.quarterly)}
                                </p>
                              </div>
                              <div>
                                <p className={resultLabel}>Annual (12 × monthly)</p>
                                <p className="font-mono text-2xl font-bold text-emerald-300" data-testid="result-annual-service">
                                  ${money(serviceResult.annual)}
                                </p>
                              </div>
                            </div>
                          </div>
                          <p className="mt-6 text-sm leading-relaxed text-white/70">
                            <strong className="text-white">{servicePackages[servicePackage]?.name}</strong> for <strong className="text-white">{serviceEmployees}</strong> users, including the published monthly minimum.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
          <p className="resource-ask">An assessment confirms users, sites, backup and minimums. <a href="/book" data-testid="button-conversion-assessment">{CTA.primary}</a></p>
        </div>
      </Container>
    </ResourceFrame>
  );
}
