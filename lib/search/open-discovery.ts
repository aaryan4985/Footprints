import crypto from "crypto";
import type { DiscoveryCategory, RawSearchResult } from "@/types/evidence";
import type { IdentityContext } from "@/types/profile";
import type { CategoryDiagnostic } from "@/types/research";
import { CATEGORY_LABELS } from "@/lib/utils/session-store";
import { canonicalizeUrl } from "@/lib/search/brave";

function makeId(): string {
  return `res_${crypto.randomBytes(5).toString("hex")}`;
}

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "unknown";
  }
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchJsonSafe<T>(url: string, headers: Record<string, string> = {}): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "FootprintOpenResearch/1.0 (+public-web-intelligence)",
        Accept: "application/json",
        ...headers,
      },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

interface GitHubUserSearch {
  items?: {
    login: string;
    html_url: string;
  }[];
}

interface GitHubUserDetail {
  login: string;
  name?: string | null;
  html_url: string;
  company?: string | null;
  blog?: string | null;
  location?: string | null;
  bio?: string | null;
  public_repos?: number;
  followers?: number;
  twitter_username?: string | null;
}

interface GitHubRepo {
  name: string;
  html_url: string;
  description?: string | null;
  stargazers_count?: number;
  language?: string | null;
  updated_at?: string;
}

interface GitLabUser {
  id: number;
  username: string;
  name: string;
  web_url: string;
}

interface StackOverflowResponse {
  items?: {
    display_name: string;
    link: string;
    reputation: number;
    location?: string;
    website_url?: string;
  }[];
}

interface OpenAlexAuthorResponse {
  results?: {
    id: string;
    display_name: string;
    works_count?: number;
    cited_by_count?: number;
    last_known_institutions?: { display_name: string }[];
  }[];
}

interface OpenAlexWorksResponse {
  results?: {
    id: string;
    title?: string;
    publication_date?: string;
    doi?: string | null;
    primary_location?: {
      landing_page_url?: string | null;
      source?: { display_name?: string | null } | null;
    } | null;
    cited_by_count?: number;
  }[];
}

interface AlgoliaHnResponse {
  hits?: {
    objectID: string;
    title?: string | null;
    url?: string | null;
    author?: string;
    story_text?: string | null;
    comment_text?: string | null;
    created_at?: string;
  }[];
}

interface WikipediaSearchResponse {
  query?: {
    search?: {
      pageid: number;
      title: string;
      snippet: string;
      timestamp: string;
    }[];
  };
}

interface CrossrefWorksResponse {
  message?: {
    items?: {
      URL?: string;
      title?: string[];
      "container-title"?: string[];
      published?: { "date-parts"?: number[][] };
      author?: { given?: string; family?: string; affiliation?: { name?: string }[] }[];
    }[];
  };
}

// Per-name cache of GitHub enrichment so personal_websites and developer_presence share results without extra calls
declare global {
  var __footprintOpenGhCache:
    | Map<string, { ts: number; devResults: RawSearchResult[]; siteResults: RawSearchResult[] }>
    | undefined;
}

async function discoverGitHubAndPersonalSites(context: IdentityContext): Promise<{
  devResults: RawSearchResult[];
  siteResults: RawSearchResult[];
  queries: string[];
}> {
  if (!globalThis.__footprintOpenGhCache) {
    globalThis.__footprintOpenGhCache = new Map();
  }
  const cacheKey = context.fullName.toLowerCase();
  const cached = globalThis.__footprintOpenGhCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < 15 * 60 * 1000) {
    return {
      devResults: cached.devResults,
      siteResults: cached.siteResults,
      queries: [`github:users "${context.fullName}"`],
    };
  }

  const devResults: RawSearchResult[] = [];
  const siteResults: RawSearchResult[] = [];
  const q = encodeURIComponent(`${context.fullName} in:fullname`);
  const searchData = await fetchJsonSafe<GitHubUserSearch>(
    `https://api.github.com/search/users?q=${q}&per_page=3`
  );

  const candidates = searchData?.items ?? [];
  for (const item of candidates.slice(0, 2)) {
    const detail = await fetchJsonSafe<GitHubUserDetail>(
      `https://api.github.com/users/${encodeURIComponent(item.login)}`
    );
    if (!detail) continue;

    const repos =
      (await fetchJsonSafe<GitHubRepo[]>(
        `https://api.github.com/users/${encodeURIComponent(item.login)}/repos?sort=stars&per_page=3`
      )) ?? [];

    const repoSummary = repos
      .map(
        (r) =>
          `${r.name}${r.language ? ` (${r.language})` : ""}${
            r.stargazers_count ? ` [${r.stargazers_count}★]` : ""
          }`
      )
      .join(", ");

    const snippetParts = [
      detail.name ? `Name: ${detail.name}` : "",
      detail.company ? `Company: ${detail.company}` : "",
      detail.location ? `Location: ${detail.location}` : "",
      detail.bio ? `Bio: ${detail.bio}` : "",
      repoSummary ? `Top repositories: ${repoSummary}` : "",
    ].filter(Boolean);

    devResults.push({
      id: makeId(),
      title: `${detail.login}${detail.name ? ` (${detail.name})` : ""} — GitHub`,
      url: detail.html_url,
      sourceDomain: "github.com",
      snippet: snippetParts.join(" • ") || "Public GitHub developer profile.",
      category: "developer_presence",
      queryUsed: `api.github.com/search/users?q=${context.fullName}`,
    });

    for (const repo of repos.slice(0, 2)) {
      if (repo.description) {
        devResults.push({
          id: makeId(),
          title: `${detail.login}/${repo.name} — GitHub Repository`,
          url: repo.html_url,
          sourceDomain: "github.com",
          snippet: `${repo.description}${
            repo.language ? ` • Language: ${repo.language}` : ""
          }${repo.stargazers_count ? ` • ${repo.stargazers_count} stars` : ""}`,
          publishedDate: repo.updated_at?.slice(0, 10),
          category: "developer_presence",
          queryUsed: `api.github.com/users/${detail.login}/repos`,
        });
      }
    }

    if (detail.blog && detail.blog.trim()) {
      const blogUrl = detail.blog.startsWith("http")
        ? detail.blog.trim()
        : `https://${detail.blog.trim()}`;
      if (!blogUrl.includes("linkedin.com")) {
        siteResults.push({
          id: makeId(),
          title: `${detail.name || detail.login} — Listed Personal Website / Portfolio`,
          url: blogUrl,
          sourceDomain: extractDomain(blogUrl),
          snippet: `Linked directly from GitHub profile (${detail.html_url}).${
            detail.company ? ` Affiliation: ${detail.company}.` : ""
          }${detail.bio ? ` Bio: ${detail.bio}` : ""}`,
          category: "personal_websites",
          queryUsed: `github:${detail.login}:blog`,
        });
      }
    }
  }

  globalThis.__footprintOpenGhCache.set(cacheKey, {
    ts: Date.now(),
    devResults,
    siteResults,
  });

  return {
    devResults,
    siteResults,
    queries: [`api.github.com/search/users?q=${context.fullName}`],
  };
}

async function discoverDuckDuckGoWeb(
  query: string,
  category: DiscoveryCategory
): Promise<RawSearchResult[]> {
  try {
    const endpoint = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(endpoint, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; FootprintResearch/1.0)",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(7000),
    });

    // Respect rate limits and anti-bot challenges strictly; never bypass
    if (!res.ok || res.status === 202 || res.status === 403 || res.status === 429) {
      return [];
    }

    const html = await res.text();
    const lower = html.slice(0, 3000).toLowerCase();
    if (
      lower.includes("captcha") ||
      lower.includes("anomaly") ||
      lower.includes("challenge")
    ) {
      return [];
    }

    const results: RawSearchResult[] = [];
    const linkMatches = Array.from(
      html.matchAll(
        /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi
      )
    );

    for (const m of linkMatches.slice(0, 5)) {
      let href = m[1];
      if (href.includes("uddg=")) {
        try {
          const parsed = new URL(href, "https://html.duckduckgo.com");
          const real = parsed.searchParams.get("uddg");
          if (real) href = real;
        } catch {
          // keep href
        }
      }
      if (!href.startsWith("http") || href.includes("linkedin.com/in/")) continue;
      const title = stripTags(m[2]);
      const snippet = stripTags(m[3]);
      if (!title) continue;

      results.push({
        id: makeId(),
        title,
        url: href,
        sourceDomain: extractDomain(href),
        snippet,
        category,
        queryUsed: query,
      });
    }
    return results;
  } catch {
    return [];
  }
}

export async function searchCategoryWithOpenSources(
  category: DiscoveryCategory,
  context: IdentityContext
): Promise<{ results: RawSearchResult[]; diagnostic: CategoryDiagnostic }> {
  const results: RawSearchResult[] = [];
  const queriesExecuted: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (items: RawSearchResult[]) => {
    for (const item of items) {
      const canon = canonicalizeUrl(item.url);
      if (seen.has(canon)) continue;
      seen.add(canon);
      results.push(item);
    }
  };

  const anchor =
    context.currentEmployer || context.education[0] || context.primaryRole || "";

  if (category === "professional_presence") {
    const ddgQuery = `"${context.fullName}" ${anchor ? `"${anchor}"` : ""} -site:linkedin.com`.trim();
    queriesExecuted.push(ddgQuery, `wikipedia.org "${context.fullName}"`);

    const [ddg, wiki] = await Promise.all([
      discoverDuckDuckGoWeb(ddgQuery, category),
      fetchJsonSafe<WikipediaSearchResponse>(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          `"${context.fullName}" ${anchor}`
        )}&format=json&srlimit=3`
      ),
    ]);

    pushUnique(ddg);
    for (const w of wiki?.query?.search ?? []) {
      pushUnique([
        {
          id: makeId(),
          title: `${w.title} — Wikipedia`,
          url: `https://en.wikipedia.org/?curid=${w.pageid}`,
          sourceDomain: "en.wikipedia.org",
          snippet: stripTags(w.snippet),
          publishedDate: w.timestamp?.slice(0, 10),
          category,
          queryUsed: `en.wikipedia.org/w/api.php (${context.fullName})`,
        },
      ]);
    }
  } else if (category === "developer_presence") {
    queriesExecuted.push(
      `api.github.com/search/users?q=${context.fullName}`,
      `gitlab.com/api/v4/users?search=${context.fullName}`,
      `api.stackexchange.com/2.3/users?inname=${context.fullName}`
    );

    const [gh, gl, so] = await Promise.all([
      discoverGitHubAndPersonalSites(context),
      fetchJsonSafe<GitLabUser[]>(
        `https://gitlab.com/api/v4/users?search=${encodeURIComponent(context.fullName)}&per_page=3`
      ),
      fetchJsonSafe<StackOverflowResponse>(
        `https://api.stackexchange.com/2.3/users?order=desc&sort=reputation&inname=${encodeURIComponent(
          context.fullName
        )}&site=stackoverflow&pagesize=3`
      ),
    ]);

    pushUnique(gh.devResults);

    for (const u of gl ?? []) {
      pushUnique([
        {
          id: makeId(),
          title: `${u.name} (@${u.username}) — GitLab`,
          url: u.web_url,
          sourceDomain: "gitlab.com",
          snippet: `Public GitLab user account for ${u.name} (username: ${u.username}).`,
          category,
          queryUsed: `gitlab.com/api/v4/users?search=${context.fullName}`,
        },
      ]);
    }

    for (const u of so?.items ?? []) {
      pushUnique([
        {
          id: makeId(),
          title: `${u.display_name} — Stack Overflow (${u.reputation} rep)`,
          url: u.link,
          sourceDomain: "stackoverflow.com",
          snippet: `Stack Overflow profile with ${u.reputation} reputation.${
            u.location ? ` Location: ${u.location}.` : ""
          }`,
          category,
          queryUsed: `api.stackexchange.com/2.3/users?inname=${context.fullName}`,
        },
      ]);
    }
  } else if (category === "publications") {
    queriesExecuted.push(
      `api.openalex.org/authors?search=${context.fullName}`,
      `api.crossref.org/works?query.author=${context.fullName}`
    );

    const [oaAuthors, crossref] = await Promise.all([
      fetchJsonSafe<OpenAlexAuthorResponse>(
        `https://api.openalex.org/authors?search=${encodeURIComponent(context.fullName)}&per-page=2`
      ),
      fetchJsonSafe<CrossrefWorksResponse>(
        `https://api.crossref.org/works?query.author=${encodeURIComponent(
          context.fullName
        )}&rows=4`
      ),
    ]);

    for (const author of oaAuthors?.results ?? []) {
      const inst = author.last_known_institutions?.[0]?.display_name;
      const authorId = author.id.split("/").pop();
      if (!authorId) continue;

      const works = await fetchJsonSafe<OpenAlexWorksResponse>(
        `https://api.openalex.org/works?filter=author.id:${authorId}&sort=cited_by_count:desc&per-page=3`
      );
      for (const work of works?.results ?? []) {
        const workUrl =
          work.primary_location?.landing_page_url ||
          work.doi ||
          work.id;
        if (!workUrl || !work.title) continue;
        pushUnique([
          {
            id: makeId(),
            title: work.title,
            url: workUrl,
            sourceDomain: extractDomain(workUrl),
            snippet: `Authored by ${author.display_name}${
              inst ? ` (${inst})` : ""
            }. Venue: ${
              work.primary_location?.source?.display_name || "Scholarly Work"
            }. Citations: ${work.cited_by_count ?? 0}.`,
            publishedDate: work.publication_date,
            category,
            queryUsed: `api.openalex.org/works?author=${author.display_name}`,
          },
        ]);
      }
    }

    for (const item of crossref?.message?.items ?? []) {
      const title = item.title?.[0];
      if (!title || !item.URL) continue;
      const year = item.published?.["date-parts"]?.[0]?.[0];
      const matchedAuthor = item.author?.find((a) =>
        `${a.given || ""} ${a.family || ""}`
          .toLowerCase()
          .includes(context.fullName.toLowerCase().split(" ").pop() || "")
      );
      const aff = matchedAuthor?.affiliation?.[0]?.name;
      pushUnique([
        {
          id: makeId(),
          title,
          url: item.URL,
          sourceDomain: extractDomain(item.URL),
          snippet: `Published in ${
            item["container-title"]?.[0] || "academic proceedings"
          }.${aff ? ` Author affiliation: ${aff}.` : ""}`,
          publishedDate: year ? String(year) : undefined,
          category,
          queryUsed: `api.crossref.org/works?query.author=${context.fullName}`,
        },
      ]);
    }
  } else if (category === "certifications") {
    const certQuery = `(site:credly.com OR site:learn.microsoft.com OR site:aws.amazon.com) "${context.fullName}"`;
    queriesExecuted.push(certQuery);
    const ddg = await discoverDuckDuckGoWeb(certQuery, category);
    pushUnique(ddg);
  } else if (category === "public_mentions") {
    const hnQuery = `"${context.fullName}"${anchor ? ` ${anchor}` : ""}`;
    queriesExecuted.push(
      `hn.algolia.com/api/v1/search?query=${hnQuery}`,
      `ddg:"${context.fullName}" (conference OR interview OR podcast)`
    );

    const [hn, ddg] = await Promise.all([
      fetchJsonSafe<AlgoliaHnResponse>(
        `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(
          `"${context.fullName}"`
        )}&hitsPerPage=5`
      ),
      discoverDuckDuckGoWeb(
        `"${context.fullName}" (interview OR podcast OR speaker OR conference) ${anchor ? `"${anchor}"` : ""}`.trim(),
        category
      ),
    ]);

    pushUnique(ddg);
    for (const hit of hn?.hits ?? []) {
      const targetUrl =
        hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`;
      const title = hit.title || `Hacker News mention (${hit.author || "thread"})`;
      const excerpt = stripTags(hit.story_text || hit.comment_text || "");
      pushUnique([
        {
          id: makeId(),
          title,
          url: targetUrl,
          sourceDomain: extractDomain(targetUrl),
          snippet:
            excerpt.slice(0, 320) ||
            `Hacker News submission/discussion referencing ${context.fullName}.`,
          publishedDate: hit.created_at?.slice(0, 10),
          category,
          queryUsed: `hn.algolia.com/api/v1/search?query="${context.fullName}"`,
        },
      ]);
    }
  } else if (category === "personal_websites") {
    const ddgQuery = `"${context.fullName}" (blog OR portfolio) ${anchor ? `"${anchor}"` : ""} -site:linkedin.com`.trim();
    queriesExecuted.push(`github:${context.fullName}:blog`, ddgQuery);

    const [gh, ddg] = await Promise.all([
      discoverGitHubAndPersonalSites(context),
      discoverDuckDuckGoWeb(ddgQuery, category),
    ]);

    pushUnique(gh.siteResults);
    pushUnique(ddg);
  }

  return {
    results,
    diagnostic: {
      category,
      label: CATEGORY_LABELS[category],
      queriesExecuted,
      rawCount: results.length,
      deduplicatedCount: results.length,
      verifiedCount: 0,
      likelyCount: 0,
      unverifiedCount: 0,
      status: results.length === 0 ? "empty" : "completed",
    },
  };
}
