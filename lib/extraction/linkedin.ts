import type { ProfileIdentity } from "@/types/profile";
import { inferNameFromLinkedInSlug } from "@/lib/validation/linkedin";
import { runBraveWebSearch } from "@/lib/search/brave";

function parseProfileText(
  text: string,
  linkedinUrl: string,
  slug: string,
  method: ProfileIdentity["extractionMethod"]
): ProfileIdentity | null {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean || clean.toLowerCase().includes("authwall") || clean.toLowerCase().includes("join linkedin")) {
    return null;
  }

  // LinkedIn public titles commonly look like: "Jane Doe - Staff Engineer - Acme Corp | LinkedIn"
  const titlePart = clean.split("|")[0]?.trim() || "";
  const segments = titlePart.split(/\s+[-–—]\s+/).map((s) => s.trim()).filter(Boolean);

  const fullName = segments[0] && segments[0].length <= 60 ? segments[0] : inferNameFromLinkedInSlug(slug);
  const headline = segments[1] || "";
  const currentEmployer = segments[2] || extractEmployerFromHeadline(headline);

  const locationMatch = /(?:Location|Based in|Greater)\s*:?\s*([A-Z][A-Za-z\s,]+?)(?:\.|•|\||$)/i.exec(clean);
  const eduMatches = Array.from(
    clean.matchAll(/(?:University|Institute of Technology|College|ETH|MIT|Stanford|Oxford|Cambridge)[^.,;|]{0,45}/gi)
  )
    .map((m) => m[0].trim())
    .slice(0, 3);

  if (!fullName || fullName.split(" ").length < 2) {
    return null;
  }

  return {
    linkedinUrl,
    slug,
    fullName,
    headline: headline || "Public profile headline partially indexed",
    currentEmployer,
    location: locationMatch?.[1]?.trim() || "",
    education: Array.from(new Set(eduMatches)),
    previousEmployers: [],
    skills: [],
    publicSummary: clean.slice(0, 420),
    knownProjects: [],
    extractionMethod: method,
  };
}

function extractEmployerFromHeadline(headline: string): string {
  const atMatch = /\b(?:at|@)\s+([A-Z][A-Za-z0-9&.\-\s]{1,40})$/i.exec(headline);
  if (atMatch?.[1]) return atMatch[1].trim();
  return "";
}

export async function extractLinkedInIdentity(
  linkedinUrl: string,
  slug: string
): Promise<{
  identity: ProfileIdentity | null;
  needsManualIdentity: boolean;
  notes: string;
}> {
  // Use a single Brave Search public-index lookup to avoid wasting Firecrawl credits on gated LinkedIn pages
  if (process.env.BRAVE_SEARCH_API_KEY?.trim()) {
    const query = `site:linkedin.com/in/${slug}`;
    const { results } = await runBraveWebSearch(query, 3);

    const exact =
      results.find(
        (r) => r.url && r.url.toLowerCase().includes(`/in/${slug.toLowerCase()}`)
      ) || results[0];

    if (exact && exact.title) {
      const combined = `${exact.title} — ${exact.description || ""}`;
      const parsed = parseProfileText(
        combined,
        linkedinUrl,
        slug,
        "search_snippet"
      );
      if (parsed) {
        return {
          identity: parsed,
          needsManualIdentity: !parsed.currentEmployer && !parsed.headline,
          notes: "Extracted publicly indexed LinkedIn metadata via Brave Search.",
        };
      }
    }
  }

  // Try respectful unchallenged DuckDuckGo public index snippet when Brave key is absent
  try {
    const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(
      `site:linkedin.com/in/${slug}`
    )}`;
    const res = await fetch(ddgUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; FootprintResearch/1.0)",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok && res.status === 200) {
      const html = await res.text();
      const lower = html.slice(0, 3000).toLowerCase();
      if (
        !lower.includes("captcha") &&
        !lower.includes("anomaly") &&
        !lower.includes("challenge")
      ) {
        const match =
          /<a[^>]*class="result__a"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/i.exec(
            html
          );
        if (match) {
          const cleanText = `${match[1]} — ${match[2]}`
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          const parsed = parseProfileText(
            cleanText,
            linkedinUrl,
            slug,
            "search_snippet"
          );
          if (parsed) {
            return {
              identity: parsed,
              needsManualIdentity: !parsed.currentEmployer && !parsed.headline,
              notes: "Extracted publicly indexed LinkedIn metadata via open web index.",
            };
          }
        }
      }
    }
  } catch {
    // Fall through to manual identity confirmation
  }

  // Fallback partial draft from URL slug so user can confirm/fill manual identity
  const guessedName = inferNameFromLinkedInSlug(slug);
  return {
    identity: {
      linkedinUrl,
      slug,
      fullName: guessedName,
      headline: "",
      currentEmployer: "",
      location: "",
      education: [],
      previousEmployers: [],
      skills: [],
      publicSummary: "",
      knownProjects: [],
      extractionMethod: "partial",
      extractionNotes:
        "LinkedIn restricted direct public profile extraction. Confirm or enter identity details below to proceed.",
    },
    needsManualIdentity: true,
    notes:
      "Public profile metadata was gated or unavailable. Manual identity verification is required before launching web discovery.",
  };
}
