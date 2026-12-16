import type { DiscoveryCategory, EvidenceItem, RawSearchResult } from "./evidence";
import type { IdentityContext, ProfileIdentity } from "./profile";
import type { FootprintReport } from "./report";

export type ResearchStepKey =
  | "extract_profile"
  | "build_context"
  | "search_professional"
  | "search_developer"
  | "search_publications"
  | "search_certifications"
  | "search_mentions"
  | "search_websites"
  | "resolve_identity"
  | "analyse_evidence"
  | "prepare_report";

export type ResearchStepStatus =
  | "pending"
  | "running"
  | "completed"
  | "warning"
  | "failed"
  | "skipped";

export interface CategoryDiagnostic {
  category: DiscoveryCategory;
  label: string;
  queriesExecuted: string[];
  rawCount: number;
  deduplicatedCount: number;
  verifiedCount: number;
  likelyCount: number;
  unverifiedCount: number;
  status: "completed" | "empty" | "partial" | "failed";
  error?: string;
}

export interface ApiKeyStatus {
  braveConfigured: boolean;
  firecrawlConfigured: boolean;
  openaiConfigured: boolean;
  groqConfigured: boolean;
  searchProvider: "brave" | "open_discovery";
  llmProvider: "groq" | "openai" | "none";
  missingRequired: string[];
  canRunLive: boolean;
}

export interface ResearchSession {
  id: string;
  createdAt: string;
  updatedAt: string;
  mode: "live" | "demo";
  linkedinUrl: string;
  status:
    | "initialized"
    | "needs_config"
    | "needs_manual_identity"
    | "searching"
    | "extracting"
    | "generating_report"
    | "completed"
    | "error";
  apiKeyStatus: ApiKeyStatus;
  identity?: ProfileIdentity;
  identityContext?: IdentityContext;
  rawResults: RawSearchResult[];
  evidence: EvidenceItem[];
  categoryDiagnostics: Record<DiscoveryCategory, CategoryDiagnostic>;
  report?: FootprintReport;
  warnings: string[];
  error?: string;
}
