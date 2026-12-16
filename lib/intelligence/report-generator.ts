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
const optArray = <T extends z.ZodTypeAny>(item: T) =>
  z
    .array(item)
    .nullish()
    .transform((v) => v ?? []);

const aiReportSchema = z.object({
  executiveAssessment: z.string().default("Summary unavailable from collected evidence."),
  experienceSummary: z.string().default("Experience summary unavailable from collected evidence."),
  whatTheyActuallyDo: z
    .object({
      summary: z.string().default(""),
      technicalDomains: optArray(z.string()),
      leadershipAndManagement: optArray(z.string()),
      confirmedResponsibilities: optArray(
        z.object({
          statement: z.string(),
          domain: z.string().default("General"),
          evidenceIds: optArray(z.string()),
        })
      ),
      inferredResponsibilities: optArray(
        z.object({
          statement: z.string(),
          domain: z.string().default("General"),
          evidenceIds: optArray(z.string()),
        })
      ),
      documentedProjectsSummary: optArray(z.string()),
    })
    .default({
      summary: "",
      technicalDomains: [],
      leadershipAndManagement: [],
      confirmedResponsibilities: [],
      inferredResponsibilities: [],
      documentedProjectsSummary: [],
    }),
  careerTimeline: optArray(
    z.object({
      employer: z.string(),
      title: z.string(),
      timeframe: z.string().default("Dates not publicly specified"),
      location: z.string().nullish(),
      summary: z.string().default(""),
      confidence: confidenceEnum.default("LIKELY"),
      evidenceIds: optArray(z.string()),
    })
  ),
  digitalFootprint: optArray(
    z.object({
      platform: z.string(),
      handleOrLabel: z.string(),
      url: z.string(),
      confidence: confidenceEnum.default("LIKELY"),
      evidenceSummary: z.string().default(""),
    })
  ),
  projectsAndPublications: optArray(
    z.object({
      title: z.string(),
      type: z
        .enum(["project", "article", "research", "portfolio", "talk"])
        .default("project"),
      publisherOrHost: z.string().default("Public Web"),
      date: z.string().nullish(),
      summary: z.string().default(""),
      confidence: confidenceEnum.default("LIKELY"),
      url: z.string(),
    })
  ),
  certificationsAndAchievements: optArray(
    z.object({
      title: z.string(),
      issuer: z.string().default("Unknown Issuer"),
      date: z.string().nullish(),
      verificationSource: z.string().default("Public Registry"),
      url: z.string(),
      confidence: confidenceEnum.default("LIKELY"),
    })
  ),
  publicMentions: optArray(
    z.object({
      title: z.string(),
      medium: z
        .enum([
          "news",
          "interview",
          "conference",
          "announcement",
          "podcast",
          "event",
        ])
        .default("news"),
      outlet: z.string().default("Public Outlet"),
      date: z.string().nullish(),
      excerpt: z.string().default(""),
      url: z.string(),
      confidence: confidenceEnum.default("LIKELY"),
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
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (!groqKey && !openaiKey) {
    throw new Error(
      "No LLM API key configured. Set GROQ_API_KEY or OPENAI_API_KEY."
    );
  }

  const useGroq = Boolean(groqKey);
  const client = useGroq
    ? new OpenAI({
        apiKey: groqKey,
        baseURL: "https://api.groq.com/openai/v1",
      })
    : new OpenAI({ apiKey: openaiKey });

  const modelName = useGroq
    ? process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b"
    : process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  const groqFallbacks = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"];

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
7. Output a SINGLE flat JSON object containing ALL 8 top-level keys shown in requiredJsonShape (executiveAssessment, experienceSummary, whatTheyActuallyDo, careerTimeline, digitalFootprint, projectsAndPublications, certificationsAndAchievements, publicMentions). Never nest them inside a wrapper key and never omit any key.`;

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
        relevantExcerpt: e.relevantExcerpt.slice(0, 300),
        supportingSignals: e.supportingSignals.slice(0, 4),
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

  const candidateModels = useGroq
    ? Array.from(new Set([modelName, ...groqFallbacks]))
    : [modelName];

  let rawContent: string | null | undefined;
  let lastError: unknown;

  for (const candidate of candidateModels) {
    for (const useJsonMode of [true, false]) {
      try {
        const completion = await client.chat.completions.create({
          model: candidate,
          temperature: 0.15,
          max_tokens: 8192,
          ...(useJsonMode ? { response_format: { type: "json_object" } } : {}),
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        });
        rawContent = completion.choices[0]?.message?.content;
        if (rawContent) break;
      } catch (err) {
        lastError = err;
        const status = (err as { status?: number })?.status;
        if (useGroq && status === 400 && useJsonMode) {
          // Retry same model without strict server-side json_object validation
          continue;
        }
        if (useGroq && status === 404) {
          break;
        }
        throw err;
      }
    }
    if (rawContent) break;
  }

  if (!rawContent) {
    if (lastError instanceof Error) throw lastError;
    throw new Error("LLM returned an empty response during report synthesis.");
  }

  const stripped = rawContent
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const jsonMatch = /\{[\s\S]*\}/.exec(stripped);
  const cleanedJson = jsonMatch ? jsonMatch[0] : stripped;
  const parsedJson = JSON.parse(cleanedJson);
  const unwrappedJson =
    parsedJson &&
    typeof parsedJson === "object" &&
    !("whatTheyActuallyDo" in parsedJson) &&
    Object.keys(parsedJson).length === 1 &&
    typeof Object.values(parsedJson)[0] === "object"
      ? Object.values(parsedJson)[0]
      : parsedJson;
  const validated = aiReportSchema.parse(unwrappedJson);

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
      location: entry.location ?? undefined,
      summary: entry.summary,
      confidence: entry.confidence,
      citations: resolveCitations(entry.evidenceIds, evidenceMap),
    })),
    digitalFootprint: validated.digitalFootprint.filter((d) =>
      allowedUrls.has(d.url)
    ),
    projectsAndPublications: validated.projectsAndPublications
      .filter((p) => allowedUrls.has(p.url))
      .map((p) => ({ ...p, date: p.date ?? undefined })),
    certificationsAndAchievements: validated.certificationsAndAchievements
      .filter((c) => allowedUrls.has(c.url))
      .map((c) => ({ ...c, date: c.date ?? undefined })),
    publicMentions: validated.publicMentions
      .filter((m) => allowedUrls.has(m.url))
      .map((m) => ({ ...m, date: m.date ?? undefined })),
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
