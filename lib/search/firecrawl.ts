import type { ExtractedPageContent } from "@/types/evidence";

interface FirecrawlScrapeResponse {
  success?: boolean;
  data?: {
    markdown?: string;
    metadata?: {
      title?: string;
      description?: string;
      publishedTime?: string;
      sourceURL?: string;
    };
  };
  error?: string;
}

const RESTRICTED_DOMAINS = [
  "linkedin.com",
  "facebook.com",
  "instagram.com",
  "x.com",
  "twitter.com",
];

declare global {
  var __footprintScrapeCache:
    | Map<string, { ts: number; content: ExtractedPageContent }>
    | undefined;
}

const SCRAPE_CACHE_TTL_MS = 15 * 60 * 1000;

function isRestrictedDomain(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return RESTRICTED_DOMAINS.some(
      (d) => host === d || host.endsWith(`.${d}`)
    );
  } catch {
    return true;
  }
}

function cleanSnippetFromMarkdown(markdown: string, maxLen = 700): string {
  const cleaned = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*`~_-]{2,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen)}…` : cleaned;
}

function stripHtmlToText(html: string): { title?: string; text: string } {
  const titleMatch = /<title[^>]*>([^<]+)<\/title>/i.exec(html);
  const title = titleMatch ? titleMatch[1].trim() : undefined;

  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();

  return { title, text: withoutScripts };
}

export async function scrapePublicPageWithFirecrawl(
  url: string,
  fallbackExcerpt = ""
): Promise<ExtractedPageContent> {
  // Do not scrape restricted/auth-walled social domains directly without explicit permission
  if (isRestrictedDomain(url)) {
    return {
      url,
      excerpt: fallbackExcerpt,
      extractionSource: "search_snippet",
      error: "Skipped direct scrape to respect platform access restrictions.",
    };
  }

  if (!globalThis.__footprintScrapeCache) {
    globalThis.__footprintScrapeCache = new Map();
  }
  const cached = globalThis.__footprintScrapeCache.get(url);
  if (cached && Date.now() - cached.ts < SCRAPE_CACHE_TTL_MS) {
    return cached.content;
  }

  // 1. Try lightweight direct public HTML fetch first (0 Firecrawl API credits)
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent": "FootprintResearchBot/1.0 (+public-web-intelligence)",
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(7000),
    });

    if (res.ok) {
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("text/html") || contentType.includes("text/plain")) {
        const html = await res.text();
        const lower = html.slice(0, 4000).toLowerCase();
        if (
          lower.includes("captcha") ||
          lower.includes("verify you are human") ||
          lower.includes("cf-turnstile") ||
          lower.includes("sign in to view")
        ) {
          const gated: ExtractedPageContent = {
            url,
            excerpt: fallbackExcerpt,
            extractionSource: "search_snippet",
            error: "Access gated by authentication or bot protection.",
          };
          globalThis.__footprintScrapeCache.set(url, {
            ts: Date.now(),
            content: gated,
          });
          return gated;
        }

        const { title, text } = stripHtmlToText(html);
        if (text.length >= 220) {
          const extracted: ExtractedPageContent = {
            url,
            title,
            excerpt: text.length > 650 ? `${text.slice(0, 650)}…` : text,
            extractionSource: "public_fetch",
          };
          globalThis.__footprintScrapeCache.set(url, {
            ts: Date.now(),
            content: extracted,
          });
          return extracted;
        }
      }
    }
  } catch {
    // Fall through to Firecrawl only if direct public fetch did not succeed
  }

  // 2. Fallback to Firecrawl only for JS-rendered or thin public pages
  const firecrawlKey = process.env.FIRECRAWL_API_KEY?.trim();
  if (firecrawlKey) {
    try {
      const response = await fetch("https://api.firecrawl.dev/v1/scrape", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${firecrawlKey}`,
        },
        body: JSON.stringify({
          url,
          formats: ["markdown"],
          onlyMainContent: true,
          timeout: 12000,
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (response.ok) {
        const json = (await response.json()) as FirecrawlScrapeResponse;
        const markdown = json.data?.markdown || "";
        if (json.success && markdown.trim().length > 40) {
          const extracted: ExtractedPageContent = {
            url,
            title: json.data?.metadata?.title,
            markdown: markdown.slice(0, 4000),
            excerpt:
              cleanSnippetFromMarkdown(markdown) ||
              json.data?.metadata?.description ||
              fallbackExcerpt,
            publishedDate: json.data?.metadata?.publishedTime,
            extractionSource: "firecrawl",
          };
          globalThis.__footprintScrapeCache.set(url, {
            ts: Date.now(),
            content: extracted,
          });
          return extracted;
        }
      }
    } catch {
      // Fall back to search snippet cleanly
    }
  }

  return {
    url,
    excerpt: fallbackExcerpt,
    extractionSource: "search_snippet",
  };
}
