export interface LinkedInValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  slug?: string;
  inferredNameFromSlug?: string;
  error?: string;
}

const LINKEDIN_HOST_RE = /^(?:[a-z]{2,3}\.)?(?:www\.)?linkedin\.com$/i;
const PROFILE_PATH_RE = /^\/in\/([a-zA-Z0-9\-%_]+)\/?$/;

export function validateLinkedInUrl(rawInput: string): LinkedInValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: "Enter a public LinkedIn profile URL to begin.",
    };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return {
      valid: false,
      error: "The entered value is not a valid web URL.",
    };
  }

  if (!LINKEDIN_HOST_RE.test(parsed.hostname)) {
    return {
      valid: false,
      error:
        "URL must point to a linkedin.com/in/ public profile (e.g. https://www.linkedin.com/in/username).",
    };
  }

  const cleanPath = parsed.pathname.replace(/\/+$/, "") || "/";
  if (cleanPath.startsWith("/company/") || cleanPath.startsWith("/school/")) {
    return {
      valid: false,
      error:
        "Company or school pages are not supported. Provide an individual /in/ profile URL.",
    };
  }

  const match = PROFILE_PATH_RE.exec(cleanPath);
  if (!match || !match[1]) {
    return {
      valid: false,
      error:
        "Expected a LinkedIn profile path matching linkedin.com/in/<profile-handle>.",
    };
  }

  const slug = decodeURIComponent(match[1]).trim();
  if (slug.length < 2) {
    return {
      valid: false,
      error: "LinkedIn profile handle appears too short.",
    };
  }

  const normalizedUrl = `https://www.linkedin.com/in/${encodeURIComponent(slug)}`;
  const inferredNameFromSlug = inferNameFromLinkedInSlug(slug);

  return {
    valid: true,
    normalizedUrl,
    slug,
    inferredNameFromSlug,
  };
}

export function inferNameFromLinkedInSlug(slug: string): string {
  // Strip trailing numeric/hex disambiguators commonly appended by LinkedIn (e.g., jane-doe-4b92a118)
  const parts = slug
    .split(/[-_]+/)
    .filter(Boolean)
    .filter((segment, index, arr) => {
      if (index >= 2 && /^[0-9a-f]{4,}$/i.test(segment)) return false;
      if (index === arr.length - 1 && /^\d{2,}$/.test(segment)) return false;
      return true;
    });

  if (parts.length === 0) return "";
  return parts
    .slice(0, 4)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(" ");
}
