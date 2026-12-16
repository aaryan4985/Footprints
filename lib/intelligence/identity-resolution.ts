import type {
  EvidenceItem,
  ExtractedPageContent,
  IdentityConfidence,
  RawSearchResult,
} from "@/types/evidence";
import type { IdentityContext, ProfileIdentity } from "@/types/profile";

export function buildIdentityContext(identity: ProfileIdentity): IdentityContext {
  const fullName = identity.fullName.trim();
  const primaryRole = identity.headline.split(/\s+at\s+/i)[0]?.trim() || identity.headline.trim();
  const queries: string[] = [];

  if (fullName) {
    queries.push(`"${fullName}"`);
    if (identity.currentEmployer) {
      queries.push(`"${fullName}" "${identity.currentEmployer}"`);
    }
    if (identity.education[0]) {
      queries.push(`"${fullName}" "${identity.education[0]}"`);
    }
    if (primaryRole) {
      queries.push(`"${fullName}" "${primaryRole}"`);
    }
    if (identity.knownProjects[0]) {
      queries.push(`"${fullName}" "${identity.knownProjects[0]}"`);
    }
  }

  return {
    fullName,
    primaryRole,
    currentEmployer: identity.currentEmployer.trim(),
    location: identity.location.trim(),
    education: identity.education.filter(Boolean),
    previousEmployers: identity.previousEmployers.filter(Boolean),
    knownProjects: identity.knownProjects.filter(Boolean),
    skills: identity.skills.filter(Boolean),
    contextQueries: queries,
  };
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function extractMeaningfulTokens(value: string): string[] {
  const stopWords = new Set([
    "senior",
    "staff",
    "lead",
    "principal",
    "engineer",
    "manager",
    "director",
    "head",
    "and",
    "the",
    "for",
    "with",
    "inc",
    "llc",
    "corp",
    "ltd",
    "gmbh",
  ]);
  return normalizeText(value)
    .split(/[^a-z0-9+.#]+/)
    .filter((token) => token.length >= 3 && !stopWords.has(token));
}

export function resolveIdentityMatch(
  result: RawSearchResult,
  extracted: ExtractedPageContent,
  identity: ProfileIdentity
): EvidenceItem {
  const combined = normalizeText(
    `${result.title} ${result.url} ${result.snippet} ${extracted.title || ""} ${extracted.excerpt} ${extracted.markdown || ""}`
  );

  const supportingSignals: string[] = [];
  let score = 0;

  const fullNameNorm = normalizeText(identity.fullName);
  const nameParts = fullNameNorm.split(" ").filter((p) => p.length >= 2);
  const hasFullName =
    fullNameNorm.length >= 4 && combined.includes(fullNameNorm);
  const hasAllNameParts =
    nameParts.length >= 2 && nameParts.every((part) => combined.includes(part));

  if (hasFullName) {
    supportingSignals.push(`Exact full name match ("${identity.fullName}")`);
    score += 0.25;
  } else if (hasAllNameParts) {
    supportingSignals.push("All name components present");
    score += 0.15;
  }

  // Strongest cross-reference: direct link back to target's LinkedIn URL/slug
  const slugNorm = identity.slug.toLowerCase();
  const hasLinkedInCrossLink =
    combined.includes(`linkedin.com/in/${slugNorm}`) ||
    (slugNorm.length >= 5 && combined.includes(slugNorm));

  if (hasLinkedInCrossLink) {
    supportingSignals.push(`References LinkedIn handle (${identity.slug})`);
    score += 0.55;
  }

  // Employer corroboration
  const employers = [
    identity.currentEmployer,
    ...identity.previousEmployers,
  ].filter((e) => e.trim().length >= 2);

  let employerMatches = 0;
  for (const employer of employers) {
    const empNorm = normalizeText(employer);
    if (empNorm && combined.includes(empNorm)) {
      supportingSignals.push(`Corroborates employer: ${employer}`);
      employerMatches += 1;
      score += 0.32;
      break;
    }
  }

  // Education corroboration
  let educationMatch = false;
  for (const school of identity.education) {
    const schoolNorm = normalizeText(school);
    if (schoolNorm.length >= 3 && combined.includes(schoolNorm)) {
      supportingSignals.push(`Corroborates education: ${school}`);
      educationMatch = true;
      score += 0.26;
      break;
    }
  }

  // Known project corroboration
  let projectMatch = false;
  for (const project of identity.knownProjects) {
    const projNorm = normalizeText(project);
    if (projNorm.length >= 3 && combined.includes(projNorm)) {
      supportingSignals.push(`References known project: ${project}`);
      projectMatch = true;
      score += 0.3;
      break;
    }
  }

  // Location corroboration (city/region level)
  let locationMatch = false;
  if (identity.location.trim().length >= 3) {
    const cityToken = normalizeText(identity.location.split(",")[0] || "");
    if (cityToken.length >= 3 && combined.includes(cityToken)) {
      supportingSignals.push(`Matches broad location (${cityToken})`);
      locationMatch = true;
      score += 0.14;
    }
  }

  // Role & technical domain overlap
  const domainTokens = Array.from(
    new Set([
      ...extractMeaningfulTokens(identity.headline),
      ...identity.skills.flatMap((s) => extractMeaningfulTokens(s)),
    ])
  );
  const matchedDomainTokens = domainTokens.filter((t) => combined.includes(t));
  if (matchedDomainTokens.length >= 2) {
    supportingSignals.push(
      `Matches role/domain terms (${matchedDomainTokens.slice(0, 3).join(", ")})`
    );
    score += 0.2;
  } else if (matchedDomainTokens.length === 1) {
    supportingSignals.push(`Partial domain keyword (${matchedDomainTokens[0]})`);
    score += 0.08;
  }

  // Strict classification rule: Name match alone is NEVER CONFIRMED or LIKELY
  let confidence: IdentityConfidence = "UNVERIFIED";
  const strongIndependentSignals =
    (hasLinkedInCrossLink ? 2 : 0) +
    employerMatches +
    (educationMatch ? 1 : 0) +
    (projectMatch ? 1 : 0);

  if (
    hasLinkedInCrossLink ||
    ((hasFullName || hasAllNameParts) &&
      (strongIndependentSignals >= 2 ||
        (employerMatches >= 1 && (matchedDomainTokens.length >= 1 || locationMatch))))
  ) {
    confidence = "CONFIRMED";
  } else if (
    (hasFullName || hasAllNameParts) &&
    (strongIndependentSignals >= 1 || matchedDomainTokens.length >= 2 || (matchedDomainTokens.length >= 1 && locationMatch))
  ) {
    confidence = "LIKELY";
  } else {
    confidence = "UNVERIFIED";
  }

  const clampedScore = Math.min(0.99, Math.max(0.1, Number(score.toFixed(2))));

  const evidenceReasoning =
    confidence === "CONFIRMED"
      ? `Confirmed via multiple independent identity anchors (${supportingSignals.slice(0, 3).join("; ")}).`
      : confidence === "LIKELY"
      ? `Consistent secondary signals observed (${supportingSignals.slice(0, 2).join("; ")}), though definitive employer or profile cross-link was not explicit.`
      : supportingSignals.length > 0
      ? `Name or weak signal overlap only (${supportingSignals.join("; ")}); insufficient independent proof to attribute to target.`
      : "No corroborating employer, education, project, or domain signals detected beyond query association.";

  return {
    id: result.id,
    title: extracted.title || result.title,
    url: result.url,
    sourceDomain: result.sourceDomain,
    relevantExcerpt: extracted.excerpt || result.snippet || "No excerpt available.",
    publishedDate: extracted.publishedDate || result.publishedDate,
    category: result.category,
    confidence,
    confidenceScore: clampedScore,
    supportingSignals,
    evidenceReasoning,
    extractedVia: extracted.extractionSource,
  };
}
