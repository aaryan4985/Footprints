export type DiscoveryCategory =
  | "professional_presence"
  | "developer_presence"
  | "publications"
  | "certifications"
  | "public_mentions"
  | "personal_websites";

export type IdentityConfidence = "CONFIRMED" | "LIKELY" | "UNVERIFIED";

export interface RawSearchResult {
  id: string;
  title: string;
  url: string;
  sourceDomain: string;
  snippet: string;
  publishedDate?: string;
  category: DiscoveryCategory;
  queryUsed: string;
}

export interface ExtractedPageContent {
  url: string;
  title?: string;
  markdown?: string;
  excerpt: string;
  publishedDate?: string;
  extractionSource: "firecrawl" | "public_fetch" | "search_snippet";
  error?: string;
}

export interface EvidenceItem {
  id: string;
  title: string;
  url: string;
  sourceDomain: string;
  relevantExcerpt: string;
  publishedDate?: string;
  category: DiscoveryCategory;
  confidence: IdentityConfidence;
  confidenceScore: number;
  supportingSignals: string[];
  evidenceReasoning: string;
  extractedVia: "firecrawl" | "public_fetch" | "search_snippet" | "demo";
}
