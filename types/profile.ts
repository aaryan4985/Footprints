export type ExtractionMethod =
  | "firecrawl"
  | "search_snippet"
  | "manual"
  | "partial"
  | "demo";

export interface ProfileIdentity {
  linkedinUrl: string;
  slug: string;
  fullName: string;
  headline: string;
  currentEmployer: string;
  location: string;
  education: string[];
  previousEmployers: string[];
  skills: string[];
  publicSummary: string;
  knownProjects: string[];
  extractionMethod: ExtractionMethod;
  extractionNotes?: string;
}

export interface IdentityContext {
  fullName: string;
  primaryRole: string;
  currentEmployer: string;
  location: string;
  education: string[];
  previousEmployers: string[];
  knownProjects: string[];
  skills: string[];
  contextQueries: string[];
}
