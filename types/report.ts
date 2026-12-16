import type { DiscoveryCategory, IdentityConfidence } from "./evidence";

export interface CitationRef {
  evidenceId: string;
  title: string;
  url: string;
  sourceDomain: string;
  confidence: IdentityConfidence;
}

export interface ResponsibilityItem {
  statement: string;
  kind: "confirmed" | "inferred";
  domain: string;
  citations: CitationRef[];
}

export interface CareerTimelineEntry {
  employer: string;
  title: string;
  timeframe: string;
  location?: string;
  summary: string;
  confidence: IdentityConfidence;
  citations: CitationRef[];
}

export interface DigitalProfileEntry {
  platform: string;
  handleOrLabel: string;
  url: string;
  confidence: IdentityConfidence;
  evidenceSummary: string;
}

export interface ProjectPublicationEntry {
  title: string;
  type: "project" | "article" | "research" | "portfolio" | "talk";
  publisherOrHost: string;
  date?: string;
  summary: string;
  confidence: IdentityConfidence;
  url: string;
}

export interface CertificationAchievementEntry {
  title: string;
  issuer: string;
  date?: string;
  verificationSource: string;
  url: string;
  confidence: IdentityConfidence;
}

export interface PublicMentionEntry {
  title: string;
  medium: "news" | "interview" | "conference" | "announcement" | "podcast" | "event";
  outlet: string;
  date?: string;
  excerpt: string;
  url: string;
  confidence: IdentityConfidence;
}

export interface ResearchGapEntry {
  category: DiscoveryCategory;
  categoryLabel: string;
  queriesChecked: number;
  status: "no_verified_results" | "empty" | "api_limited" | "verified_found";
  note: string;
}

export interface FootprintReport {
  sessionId: string;
  generatedAt: string;
  isDemo: boolean;
  executiveAssessment: string;
  profileOverview: {
    name: string;
    headline: string;
    currentEmployer: string;
    broadLocation: string;
    experienceSummary: string;
    profileSourceUrl: string;
    extractionMethod: string;
  };
  whatTheyActuallyDo: {
    summary: string;
    technicalDomains: string[];
    leadershipAndManagement: string[];
    confirmedResponsibilities: ResponsibilityItem[];
    inferredResponsibilities: ResponsibilityItem[];
    documentedProjectsSummary: string[];
  };
  careerTimeline: CareerTimelineEntry[];
  digitalFootprint: DigitalProfileEntry[];
  projectsAndPublications: ProjectPublicationEntry[];
  certificationsAndAchievements: CertificationAchievementEntry[];
  publicMentions: PublicMentionEntry[];
  researchGaps: ResearchGapEntry[];
  sources: {
    id: string;
    title: string;
    url: string;
    sourceDomain: string;
    category: DiscoveryCategory;
    confidence: IdentityConfidence;
    publishedDate?: string;
    relevantExcerpt: string;
    evidenceReasoning: string;
  }[];
  methodologyNote: string;
}
