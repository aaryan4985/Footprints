const WORKFLOW_STEPS = [
  {
    index: "01",
    title: "Identity Extraction",
    description:
      "Retrieves publicly visible profile attributes—name, headline, employer, broad region, education, and skills—or accepts manual identity context when public scraping is restricted.",
  },
  {
    index: "02",
    title: "Context Formulation",
    description:
      "Constructs disambiguating search vectors combining full name with employer, alma mater, technical domain, and known public projects.",
  },
  {
    index: "03",
    title: "Six-Vector Web Discovery",
    description:
      "Queries Brave Search in parallel across corporate directories, code repositories, academic & technical publications, credential registries, public mentions, and personal domains.",
  },
  {
    index: "04",
    title: "Permitted Page Extraction",
    description:
      "Extracts clean public-page excerpts and timestamps via Firecrawl while honouring robots directives, rate limits, and access boundaries.",
  },
  {
    index: "05",
    title: "Identity Resolution",
    description:
      "Grades every lead as CONFIRMED, LIKELY, or UNVERIFIED based on corroborating signals. Name similarity alone is never promoted to a confirmed attribution.",
  },
  {
    index: "06",
    title: "Evidence-Bound Synthesis",
    description:
      "Generates a structured 9-section dossier strictly from collected sources, separating verified facts from transparent professional inferences.",
  },
];

export function MethodologySection() {
  return (
    <>
      <section
        id="how-it-works"
        className="mt-28 border-t border-[#1D201C] pt-16"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-4">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#C5F82A]">
              METHODOLOGY // 002
            </div>
            <h2 className="font-editorial text-4xl text-[#F1F2EE] leading-[1.08]">
              Six-stage open-source verification.
            </h2>
            <p className="text-sm text-[#898D87] leading-relaxed">
              Every investigation executes dynamically per session. Each step updates
              only upon completion of its underlying search, extraction, or resolution
              task.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-px bg-[#222521] border border-[#222521]">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.index}
                className="bg-[#0B0C0B] p-6 space-y-3 hover:bg-[#101210] transition-colors"
              >
                <div className="font-mono text-[11px] text-[#C5F82A] tracking-widest">
                  STEP {step.index}
                </div>
                <h3 className="text-sm font-semibold text-[#F1F2EE] tracking-tight">
                  {step.title}
                </h3>
                <p className="text-xs text-[#898D87] leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="about"
        className="mt-28 border-t border-[#1D201C] pt-16 pb-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-4">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#898D87]">
              GOVERNANCE & SCOPE // 003
            </div>
            <h2 className="font-editorial text-4xl text-[#F1F2EE] leading-[1.08]">
              Professional intelligence, never surveillance.
            </h2>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="border border-[#222521] bg-[#0E100E] p-5 space-y-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#C5F82A]">
                Zero Persistence
              </div>
              <p className="text-xs text-[#B5B9B2] leading-relaxed">
                No database, no user accounts, and no archived dossiers. Research exists
                exclusively in volatile session memory until cleared or expired.
              </p>
            </div>

            <div className="border border-[#222521] bg-[#0E100E] p-5 space-y-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#C5F82A]">
                Public Boundaries
              </div>
              <p className="text-xs text-[#B5B9B2] leading-relaxed">
                FOOTPRINT never bypasses login walls, CAPTCHAs, or private profiles. It
                indexes only publicly discoverable professional artifacts.
              </p>
            </div>

            <div className="border border-[#222521] bg-[#0E100E] p-5 space-y-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#C5F82A]">
                No Hallucinations
              </div>
              <p className="text-xs text-[#B5B9B2] leading-relaxed">
                Employers, roles, dates, and credentials are never fabricated. Missing
                data is reported openly in the Research Gaps ledger.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
