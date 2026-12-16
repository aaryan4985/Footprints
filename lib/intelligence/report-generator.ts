import OpenAI from "openai";
import { z } from "zod";
import type { DiscoveryCategory, EvidenceItem } from "@/types/evidence";
import type { ProfileIdentity } from "@/types/profile";
import type {
  CitationRef,
  FootprintReport,
  ResearchGapEntry,
} from "@/types/report";
import type { CategoryDiagnostic } from "@/types/research";
import { CATEGORY_LABELS } from "@/lib/utils/session-store";

const confidenceEnum = z.enum(["CONFIRMED", "LIKELY", "UNVERIFIED"]);

const aiReportSchema = z.object({
  executiveAssessment: z.string(),
  experienceSummary: z.string(),
  whatTheyActuallyDo: z.object({
    summary: z.string(),
    technicalDomains: z.array(z.string()),
    leadershipAndManagement: z.array(z.string()),
    confirmedResponsibilities: z.array(
      z.object({
        statement: z.string(),
        domain: z.string(),
        evidenceIds: z.array(z.string()),
      })
    ),
    inferredResponsibilities: z.array(
      z.object({
        statement: z.string(),
        domain: z.string(),
        evidenceIds: z.array(z.string()),
      })
    ),
    documentedProjectsSummary: z.array(z.string()),
  }),
  careerTimeline: z.array(
    z.object({
      employer: z.string(),
      title: z.string(),
      timeframe: z.string(),
      location: z.string().optional(),
      summary: z.string(),
      confidence: confidenceEnum,
      evidenceIds: z.array(z.string()),
    })
  ),
  digitalFootprint: z.array(
    z.object({
      platform: z.string(),
      handleOrLabel: z.string(),
      url: z.string(),
      confidence: confidenceEnum,
      evidenceSummary: z.string(),
    })
  ),
  projectsAndPublications: z.array(
    z.object({
      title: z.string(),
      type: z.enum(["project", "article", "research", "portfolio", "talk"]),
      publisherOrHost: z.string(),
      date: z.string().optional(),
      summary: z.string(),
      confidence: confidenceEnum,
      url: z.string(),
    })
  ),
  certificationsAndAchievements: z.array(
    z.object({
      title: z.string(),
      issuer: z.string(),
      date: z.string().optional(),
      verificationSource: z.string(),
      url: z.string(),
      confidence: confidenceEnum,
    })
  ),
  publicMentions: z.array(
    z.object({
      title: z.string(),
      medium: z.enum([
        "news",
        "interview",
        "conference",
        "announcement",
        "podcast",
        "event",
      ]),
      outlet: z.string(),
      date: z.string().optional(),
      excerpt: z.string(),
      url: z.string(),
      confidence: confidenceEnum,
    })
  ),
});

function resolveCitations(
  evidenceIds: string[],
  evidenceMap: Map<string, EvidenceItem>
): CitationRef[] {
  const refs: CitationRef[] = [];
  for (const id of evidenceIds) {
    const item = evidenceMap.get(id);
    if (item) {
      refs.push({
        evidenceId: item.id,
        title: item.title,
        url: item.url,
        sourceDomain: item.sourceDomain,
        confidence: item.confidence,
      });
    }
  }
  return refs;
}

function buildResearchGaps(
  diagnostics: Record<DiscoveryCategory, CategoryDiagnostic>
): ResearchGapEntry[] {
  return (Object.keys(diagnostics) as DiscoveryCategory[]).map((cat) => {
    const diag = diagnostics[cat];
    let status: ResearchGapEntry["status"] = "empty";
    let note = "";

    if (diag.status === "failed") {
      status = "api_limited";
      note = diag.error || "Search provider failed or timed out for this category.";
    } else if (diag.verifiedCount > 0 || diag.likelyCount > 0) {
      status = "verified_found";
      note = `Found ${diag.verifiedCount} confirmed and ${diag.likelyCount} likely matches across ${diag.deduplicatedCount} unique URLs.`;
    } else if (diag.deduplicatedCount > 0) {
      status = "no_verified_results";
      note = `Reviewed ${diag.deduplicatedCount} search leads, but none passed identity verification beyond name overlap.`;
    } else {
      status = "empty";
      note = "No publicly indexed results matched the identity context queries.";
    }

    return {
      category: cat,
      categoryLabel: CATEGORY_LABELS[cat],
      queriesChecked: diag.queriesExecuted.length,
      status,
      note,
    };
  });
}

export async function generateStructuredReport(params: {
  sessionId: string;
  identity: ProfileIdentity;
  evidence: EvidenceItem[];
  diagnostics: Record<DiscoveryCategory, CategoryDiagnostic>;
}): Promise<FootprintReport> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const openai = new OpenAI({ apiKey });
  const evidenceMap = new Map(params.evidence.map((e) => [e.id, e]));

  // Cap payload to top 16 highest-signal items with concise excerpts to minimize OpenAI token usage
  const usableEvidence = [
    ...params.evidence.filter((e) => e.confidence !== "UNVERIFIED"),
    ...params.evidence.filter((e) => e.confidence === "UNVERIFIED").slice(0, 3),
  ].slice(0, 16);

  const systemPrompt = `You are FOOTPRINT, an investigative digital footprint intelligence analyst.
Your task is to synthesize a strict, evidence-backed JSON report about a professional's public web footprint using ONLY the provided ProfileIdentity and EvidenceItem list.

CRITICAL EPISTEMIC RULES:
1. NEVER invent job titles, employers, technologies, social accounts, achievements, career dates, or relationships not explicitly stated in the provided identity or evidence.
2. NEVER treat UNVERIFIED evidence as confirmed fact about the person. If you mention an UNVERIFIED item at all, explicitly keep its confidence as "UNVERIFIED".
3. Separate facts directly supported by CONFIRMED sources (confirmedResponsibilities) from reasonable professional inferences (inferredResponsibilities).
4. Every responsibility MUST reference real "evidenceIds" from the provided EvidenceItem list.
5. Every URL in digitalFootprint, projectsAndPublications, certificationsAndAchievements, and publicMentions MUST come verbatim from the provided EvidenceItem list or the seed linkedinUrl.
6. If a section has no supporting evidence (e.g., no certifications found), return an empty array [] rather than guessing or padding.
7. Output valid JSON matching the exact schema requested.`;

  const userPrompt = JSON.stringify(
    {
      seedProfile: params.identity,
      collectedEvidence: usableEvidence.map((e) => ({
        id: e.id,
        title: e.title,
        url: e.url,
        sourceDomain: e.sourceDomain,
        category: e.category,
        confidence: e.confidence,
        publishedDate: e.publishedDate,
        relevantExcerpt: e.relevantExcerpt,
        supportingSignals: e.supportingSignals,
      })),
      requiredJsonShape: {
        executiveAssessment: "string (2-3 crisp analytical sentences grounded in collected evidence)",
        experienceSummary: "string (concise career arc summary)",
        whatTheyActuallyDo: {
          summary: "string",
          technicalDomains: ["string"],
          leadershipAndManagement: ["string"],
          confirmedResponsibilities: [
            { statement: "string", domain: "string", evidenceIds: ["id"] },
          ],
          inferredResponsibilities: [
            { statement: "string", domain: "string", evidenceIds: ["id"] },
          ],
          documentedProjectsSummary: ["string"],
        },
        careerTimeline: [
          {
            employer: "string",
            title: "string",
            timeframe: "string (or 'Dates not publicly specified')",
            location: "string optional",
            summary: "string",
            confidence: "CONFIRMED | LIKELY | UNVERIFIED",
            evidenceIds: ["id"],
          },
        ],
        digitalFootprint: [
          {
            platform: "string",
            handleOrLabel: "string",
            url: "string",
            confidence: "CONFIRMED | LIKELY | UNVERIFIED",
            evidenceSummary: "string",
          },
        ],
        projectsAndPublications: [
          {
            title: "string",
            type: "project | article | research | portfolio | talk",
            publisherOrHost: "string",
            date: "string optional",
            summary: "string",
            confidence: "CONFIRMED | LIKELY | UNVERIFIED",
            url: "string",
          },
        ],
        certificationsAndAchievements: [
          {
            title: "string",
            issuer: "string",
            date: "string optional",
            verificationSource: "string",
            url: "string",
            confidence: "CONFIRMED | LIKELY | UNVERIFIED",
          },
        ],
        publicMentions: [
          {
            title: "string",
            medium: "news | interview | conference | announcement | podcast | event",
            outlet: "string",
            date: "string optional",
            excerpt: "string",
            url: "string",
            confidence: "CONFIRMED | LIKELY | UNVERIFIED",
          },
        ],
      },
    },
    null,
    2
  );

  const completion = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    temperature: 0.15,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const rawContent = completion.choices[0]?.message?.content;
  if (!rawContent) {
    throw new Error("OpenAI returned an empty response during report synthesis.");
  }

  const parsedJson = JSON.parse(rawContent);
  const validated = aiReportSchema.parse(parsedJson);

  // Filter URLs to ensure strictly grounded citations
  const allowedUrls = new Set<string>([
    params.identity.linkedinUrl,
    ...params.evidence.map((e) => e.url),
  ]);

  return {
    sessionId: params.sessionId,
    generatedAt: new Date().toISOString(),
    isDemo: false,
    executiveAssessment: validated.executiveAssessment,
    profileOverview: {
      name: params.identity.fullName,
      headline: params.identity.headline || "Headline not publicly listed",
      currentEmployer: params.identity.currentEmployer || "Not publicly confirmed",
      broadLocation: params.identity.location || "Broad location unlisted",
      experienceSummary: validated.experienceSummary,
      profileSourceUrl: params.identity.linkedinUrl,
      extractionMethod:
        params.identity.extractionMethod === "manual"
          ? "Manual Identity Context + Open Web Discovery"
          : `Public Index (${params.identity.extractionMethod}) + Open Web Discovery`,
    },
    whatTheyActuallyDo: {
      summary: validated.whatTheyActuallyDo.summary,
      technicalDomains: validated.whatTheyActuallyDo.technicalDomains,
      leadershipAndManagement:
        validated.whatTheyActuallyDo.leadershipAndManagement,
      confirmedResponsibilities:
        validated.whatTheyActuallyDo.confirmedResponsibilities.map((item) => ({
          statement: item.statement,
          kind: "confirmed" as const,
          domain: item.domain,
          citations: resolveCitations(item.evidenceIds, evidenceMap),
        })),
      inferredResponsibilities:
        validated.whatTheyActuallyDo.inferredResponsibilities.map((item) => ({
          statement: item.statement,
          kind: "inferred" as const,
          domain: item.domain,
          citations: resolveCitations(item.evidenceIds, evidenceMap),
        })),
      documentedProjectsSummary:
        validated.whatTheyActuallyDo.documentedProjectsSummary,
    },
    careerTimeline: validated.careerTimeline.map((entry) => ({
      employer: entry.employer,
      title: entry.title,
      timeframe: entry.timeframe,
      location: entry.location,
      summary: entry.summary,
      confidence: entry.confidence,
      citations: resolveCitations(entry.evidenceIds, evidenceMap),
    })),
    digitalFootprint: validated.digitalFootprint.filter((d) =>
      allowedUrls.has(d.url)
    ),
    projectsAndPublications: validated.projectsAndPublications.filter((p) =>
      allowedUrls.has(p.url)
    ),
    certificationsAndAchievements:
      validated.certificationsAndAchievements.filter((c) =>
        allowedUrls.has(c.url)
      ),
    publicMentions: validated.publicMentions.filter((m) =>
      allowedUrls.has(m.url)
    ),
    researchGaps: buildResearchGaps(params.diagnostics),
    sources: params.evidence.map((ev) => ({
      id: ev.id,
      title: ev.title,
      url: ev.url,
      sourceDomain: ev.sourceDomain,
      category: ev.category,
      confidence: ev.confidence,
      publishedDate: ev.publishedDate,
      relevantExcerpt: ev.relevantExcerpt,
      evidenceReasoning: ev.evidenceReasoning,
    })),
    methodologyNote:
      "Generated dynamically from verified public web evidence collected during this session. No persistent records are stored.",
  };
}
