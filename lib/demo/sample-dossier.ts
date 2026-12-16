import type { EvidenceItem, DiscoveryCategory } from "@/types/evidence";
import type { IdentityContext, ProfileIdentity } from "@/types/profile";
import type { FootprintReport } from "@/types/report";
import type { CategoryDiagnostic } from "@/types/research";

export const DEMO_LINKEDIN_URL = "https://www.linkedin.com/in/elena-rostova-systems";

export const DEMO_IDENTITY: ProfileIdentity = {
  linkedinUrl: DEMO_LINKEDIN_URL,
  slug: "elena-rostova-systems",
  fullName: "Dr. Elena Rostova",
  headline: "Principal Distributed Systems Architect at Meridian Cloud",
  currentEmployer: "Meridian Cloud",
  location: "Zurich Metropolitan Area, Switzerland",
  education: ["ETH Zurich — Ph.D. Computer Science", "TU Delft — M.Sc. Software Engineering"],
  previousEmployers: ["Helvetia Compute Labs", "CERN openlab"],
  skills: [
    "Consensus Protocols",
    "Rust",
    "Distributed Storage",
    "Kubernetes Control Planes",
    "Formal Verification (TLA+)",
  ],
  publicSummary:
    "Sample demonstration profile representing a distributed systems architect whose public footprint spans open-source repositories, peer-reviewed workshop papers, technical essays, and conference keynotes.",
  knownProjects: ["RaftLite", "QuorumCheck"],
  extractionMethod: "demo",
  extractionNotes:
    "Demonstration dataset loaded. No external APIs were queried for this sample profile.",
};

export const DEMO_IDENTITY_CONTEXT: IdentityContext = {
  fullName: DEMO_IDENTITY.fullName,
  primaryRole: "Principal Distributed Systems Architect",
  currentEmployer: DEMO_IDENTITY.currentEmployer,
  location: DEMO_IDENTITY.location,
  education: DEMO_IDENTITY.education,
  previousEmployers: DEMO_IDENTITY.previousEmployers,
  knownProjects: DEMO_IDENTITY.knownProjects,
  skills: DEMO_IDENTITY.skills,
  contextQueries: [
    '"Elena Rostova" "Meridian Cloud"',
    '"Elena Rostova" "ETH Zurich"',
    '"Elena Rostova" "RaftLite"',
    '"Elena Rostova" distributed systems',
  ],
};

export const DEMO_EVIDENCE: EvidenceItem[] = [
  {
    id: "demo-ev-1",
    title: "Leadership & Architecture Team — Meridian Cloud Engineering",
    url: "https://meridiancloud.example.org/engineering/leadership",
    sourceDomain: "meridiancloud.example.org",
    relevantExcerpt:
      "Dr. Elena Rostova serves as Principal Distributed Systems Architect, leading the Core Storage & Consensus Reliability group in Zurich after joining from Helvetia Compute Labs.",
    publishedDate: "2025-11-12",
    category: "professional_presence",
    confidence: "CONFIRMED",
    confidenceScore: 0.96,
    supportingSignals: [
      "Exact full name match",
      "Matches current employer (Meridian Cloud)",
      "Matches Zurich location and previous employer",
    ],
    evidenceReasoning:
      "Official company engineering directory explicitly corroborates current title, employer, and prior tenure.",
    extractedVia: "demo",
  },
  {
    id: "demo-ev-2",
    title: "erostova-sys (Elena Rostova) — GitHub Public Repositories",
    url: "https://github.com/erostova-sys",
    sourceDomain: "github.com",
    relevantExcerpt:
      "Maintainer of RaftLite (1.4k stars), a deterministic simulation harness for Raft consensus in Rust, and QuorumCheck TLA+ specifications. Bio references Meridian Cloud & ETH Zurich.",
    publishedDate: "2026-02-04",
    category: "developer_presence",
    confidence: "CONFIRMED",
    confidenceScore: 0.95,
    supportingSignals: [
      "Profile bio cites Meridian Cloud",
      "References ETH Zurich doctoral work",
      "Maintains RaftLite & QuorumCheck",
    ],
    evidenceReasoning:
      "GitHub profile bio and commit history align directly with employer, academic background, and project portfolio.",
    extractedVia: "demo",
  },
  {
    id: "demo-ev-3",
    title: "Deterministic Simulation for Geo-Replicated State Machines — EuroSys Workshop",
    url: "https://dl.acm.example.org/doi/10.1145/demo-eurosys-2024",
    sourceDomain: "dl.acm.example.org",
    relevantExcerpt:
      "Co-authored by Elena Rostova (Meridian Cloud / ETH Zurich Systems Group). Presents fault-injection verification patterns reducing tail split-brain windows in multi-region clusters.",
    publishedDate: "2024-04-22",
    category: "publications",
    confidence: "CONFIRMED",
    confidenceScore: 0.94,
    supportingSignals: [
      "Author affiliation matches Meridian Cloud & ETH Zurich",
      "Topic directly matches consensus & TLA+ domain",
    ],
    evidenceReasoning:
      "Peer-reviewed publication metadata explicitly lists target's employer and alma mater.",
    extractedVia: "demo",
  },
  {
    id: "demo-ev-4",
    title: "CNCF Certified Kubernetes Security Specialist (CKS) — Public Badge",
    url: "https://www.credly.com/badges/demo-elena-rostova-cks",
    sourceDomain: "credly.com",
    relevantExcerpt:
      "Issued by The Linux Foundation / Cloud Native Computing Foundation to Elena Rostova. Active credential focused on cluster hardening and control-plane isolation.",
    publishedDate: "2024-09-10",
    category: "certifications",
    confidence: "LIKELY",
    confidenceScore: 0.78,
    supportingSignals: [
      "Exact full name match",
      "Domain aligns with Kubernetes Control Planes skill",
    ],
    evidenceReasoning:
      "Badge holder name and technical domain match, though Credly page does not display employer affiliation.",
    extractedVia: "demo",
  },
  {
    id: "demo-ev-5",
    title: "KubeCon Europe Speaker Bio: Why Simulation Beats Chaos Testing",
    url: "https://events.linuxfoundation.example.org/kubecon-eu/speakers/elena-rostova",
    sourceDomain: "events.linuxfoundation.example.org",
    relevantExcerpt:
      "Elena Rostova, Principal Architect at Meridian Cloud, shares lessons from verifying storage engines with RaftLite before deploying across production regions.",
    publishedDate: "2025-03-19",
    category: "public_mentions",
    confidence: "CONFIRMED",
    confidenceScore: 0.93,
    supportingSignals: [
      "Speaker affiliation matches Meridian Cloud",
      "References RaftLite project",
    ],
    evidenceReasoning:
      "Conference speaker profile confirms role, employer, and open-source project authorship.",
    extractedVia: "demo",
  },
  {
    id: "demo-ev-6",
    title: "Notes on Consensus & Storage — elenarostova.dev",
    url: "https://elenarostova.dev/writing/linearizability-in-practice",
    sourceDomain: "elenarostova.dev",
    relevantExcerpt:
      "Personal technical notebook covering linearizability testing, Rust async runtimes, and post-mortems from CERN openlab storage benchmarks.",
    publishedDate: "2025-08-03",
    category: "personal_websites",
    confidence: "CONFIRMED",
    confidenceScore: 0.92,
    supportingSignals: [
      "Links back to LinkedIn and GitHub handle erostova-sys",
      "References CERN openlab prior role",
    ],
    evidenceReasoning:
      "Personal domain cross-links directly to verified GitHub and LinkedIn identities.",
    extractedVia: "demo",
  },
  {
    id: "demo-ev-7",
    title: "Elena Rostova — Regional Rowing Regatta Results 2022",
    url: "https://zurich-regatta.example.org/results/2022",
    sourceDomain: "zurich-regatta.example.org",
    relevantExcerpt:
      "Participant named Elena Rostova listed in community amateur sports results.",
    publishedDate: "2022-07-09",
    category: "public_mentions",
    confidence: "UNVERIFIED",
    confidenceScore: 0.28,
    supportingSignals: ["Name match only", "Same broad city (Zurich)"],
    evidenceReasoning:
      "Name and city overlap, but no professional, employer, or technical corroboration links this entry to the target.",
    extractedVia: "demo",
  },
];

export const DEMO_DIAGNOSTICS: Record<DiscoveryCategory, CategoryDiagnostic> = {
  professional_presence: {
    category: "professional_presence",
    label: "Professional Presence",
    queriesExecuted: [
      '"Elena Rostova" "Meridian Cloud"',
      '"Elena Rostova" "Helvetia Compute Labs"',
    ],
    rawCount: 4,
    deduplicatedCount: 2,
    verifiedCount: 1,
    likelyCount: 0,
    unverifiedCount: 0,
    status: "completed",
  },
  developer_presence: {
    category: "developer_presence",
    label: "Developer Presence",
    queriesExecuted: [
      'site:github.com "Elena Rostova"',
      '"Elena Rostova" "RaftLite"',
    ],
    rawCount: 5,
    deduplicatedCount: 2,
    verifiedCount: 1,
    likelyCount: 0,
    unverifiedCount: 0,
    status: "completed",
  },
  publications: {
    category: "publications",
    label: "Publications & Research",
    queriesExecuted: [
      'site:scholar.google.com "Elena Rostova"',
      '"Elena Rostova" "ETH Zurich" consensus',
    ],
    rawCount: 3,
    deduplicatedCount: 1,
    verifiedCount: 1,
    likelyCount: 0,
    unverifiedCount: 0,
    status: "completed",
  },
  certifications: {
    category: "certifications",
    label: "Certifications & Credentials",
    queriesExecuted: [
      'site:credly.com "Elena Rostova"',
      '"Elena Rostova" certification Kubernetes',
    ],
    rawCount: 2,
    deduplicatedCount: 1,
    verifiedCount: 0,
    likelyCount: 1,
    unverifiedCount: 0,
    status: "completed",
  },
  public_mentions: {
    category: "public_mentions",
    label: "Public Mentions & Talks",
    queriesExecuted: [
      '"Elena Rostova" conference OR speaker OR interview',
      '"Elena Rostova" "KubeCon"',
    ],
    rawCount: 4,
    deduplicatedCount: 2,
    verifiedCount: 1,
    likelyCount: 0,
    unverifiedCount: 1,
    status: "completed",
  },
  personal_websites: {
    category: "personal_websites",
    label: "Personal Websites & Blogs",
    queriesExecuted: [
      '"Elena Rostova" blog OR portfolio',
      '"elenarostova.dev"',
    ],
    rawCount: 2,
    deduplicatedCount: 1,
    verifiedCount: 1,
    likelyCount: 0,
    unverifiedCount: 0,
    status: "completed",
  },
};

export const DEMO_REPORT: FootprintReport = {
  sessionId: "demo-sample",
  generatedAt: "2026-12-16T07:00:00.000Z",
  isDemo: true,
  executiveAssessment:
    "Sample Dossier: Publicly observable evidence across corporate directories, open-source repositories, conference schedules, and academic proceedings establishes a consistent technical footprint in distributed storage and consensus verification across Zurich and European systems research.",
  profileOverview: {
    name: DEMO_IDENTITY.fullName,
    headline: DEMO_IDENTITY.headline,
    currentEmployer: DEMO_IDENTITY.currentEmployer,
    broadLocation: DEMO_IDENTITY.location,
    experienceSummary:
      "Principal systems architect focusing on consensus protocols, deterministic simulation, and Kubernetes control-plane reliability, with prior roles at Helvetia Compute Labs and CERN openlab following doctoral research at ETH Zurich.",
    profileSourceUrl: DEMO_LINKEDIN_URL,
    extractionMethod: "Demo Sample Dossier (No Live Scrape)",
  },
  whatTheyActuallyDo: {
    summary:
      "Designs fault-tolerant distributed storage layers and deterministic verification harnesses in Rust and TLA+, bridging formal protocol modeling with production cloud infrastructure.",
    technicalDomains: [
      "Distributed Consensus (Raft / Paxos)",
      "Deterministic Simulation Testing",
      "Rust Systems Programming",
      "Formal Specification (TLA+)",
      "Kubernetes Control Plane Isolation",
    ],
    leadershipAndManagement: [
      "Leads the Core Storage & Consensus Reliability engineering group at Meridian Cloud.",
      "Represents Meridian Cloud engineering in public architectural talks and standards workshops.",
    ],
    confirmedResponsibilities: [
      {
        statement:
          "Leads architecture and reliability engineering for Meridian Cloud's Core Storage & Consensus group in Zurich.",
        kind: "confirmed",
        domain: "Distributed Infrastructure",
        citations: [
          {
            evidenceId: "demo-ev-1",
            title: "Leadership & Architecture Team — Meridian Cloud Engineering",
            url: "https://meridiancloud.example.org/engineering/leadership",
            sourceDomain: "meridiancloud.example.org",
            confidence: "CONFIRMED",
          },
        ],
      },
      {
        statement:
          "Maintains the open-source RaftLite deterministic simulation harness and QuorumCheck TLA+ specifications.",
        kind: "confirmed",
        domain: "Open-Source Systems",
        citations: [
          {
            evidenceId: "demo-ev-2",
            title: "erostova-sys (Elena Rostova) — GitHub Public Repositories",
            url: "https://github.com/erostova-sys",
            sourceDomain: "github.com",
            confidence: "CONFIRMED",
          },
        ],
      },
    ],
    inferredResponsibilities: [
      {
        statement:
          "Likely oversees production cluster security hardening and multi-region failover validation pipelines based on CKS credentialing and KubeCon fault-injection talks.",
        kind: "inferred",
        domain: "Platform Security & Reliability",
        citations: [
          {
            evidenceId: "demo-ev-4",
            title: "CNCF Certified Kubernetes Security Specialist (CKS) — Public Badge",
            url: "https://www.credly.com/badges/demo-elena-rostova-cks",
            sourceDomain: "credly.com",
            confidence: "LIKELY",
          },
          {
            evidenceId: "demo-ev-5",
            title: "KubeCon Europe Speaker Bio: Why Simulation Beats Chaos Testing",
            url: "https://events.linuxfoundation.example.org/kubecon-eu/speakers/elena-rostova",
            sourceDomain: "events.linuxfoundation.example.org",
            confidence: "CONFIRMED",
          },
        ],
      },
    ],
    documentedProjectsSummary: [
      "RaftLite — Deterministic simulation testbed for Raft state machines in Rust (1.4k GitHub stars).",
      "QuorumCheck — Machine-checked TLA+ safety invariants for geo-replicated storage clusters.",
    ],
  },
  careerTimeline: [
    {
      employer: "Meridian Cloud",
      title: "Principal Distributed Systems Architect",
      timeframe: "2023 — Present (corroborated 2024–2026)",
      location: "Zurich, Switzerland",
      summary:
        "Leads Core Storage & Consensus Reliability; documented speaker and EuroSys workshop co-author under Meridian Cloud affiliation.",
      confidence: "CONFIRMED",
      citations: [
        {
          evidenceId: "demo-ev-1",
          title: "Leadership & Architecture Team — Meridian Cloud Engineering",
          url: "https://meridiancloud.example.org/engineering/leadership",
          sourceDomain: "meridiancloud.example.org",
          confidence: "CONFIRMED",
        },
      ],
    },
    {
      employer: "Helvetia Compute Labs",
      title: "Senior Systems Engineer",
      timeframe: "Prior tenure (exact start/end dates unverified publicly)",
      summary:
        "Cited in Meridian Cloud leadership biography as immediate prior employer before joining Meridian Cloud.",
      confidence: "CONFIRMED",
      citations: [
        {
          evidenceId: "demo-ev-1",
          title: "Leadership & Architecture Team — Meridian Cloud Engineering",
          url: "https://meridiancloud.example.org/engineering/leadership",
          sourceDomain: "meridiancloud.example.org",
          confidence: "CONFIRMED",
        },
      ],
    },
    {
      employer: "CERN openlab",
      title: "Storage Benchmarking Fellow / Contributor",
      timeframe: "Early career (referenced in technical essays)",
      summary:
        "Personal engineering essays reference storage benchmark experiments conducted during tenure at CERN openlab.",
      confidence: "CONFIRMED",
      citations: [
        {
          evidenceId: "demo-ev-6",
          title: "Notes on Consensus & Storage — elenarostova.dev",
          url: "https://elenarostova.dev/writing/linearizability-in-practice",
          sourceDomain: "elenarostova.dev",
          confidence: "CONFIRMED",
        },
      ],
    },
  ],
  digitalFootprint: [
    {
      platform: "LinkedIn",
      handleOrLabel: "in/elena-rostova-systems",
      url: DEMO_LINKEDIN_URL,
      confidence: "CONFIRMED",
      evidenceSummary: "Primary seed profile for this demonstration dossier.",
    },
    {
      platform: "GitHub",
      handleOrLabel: "@erostova-sys",
      url: "https://github.com/erostova-sys",
      confidence: "CONFIRMED",
      evidenceSummary:
        "Bio links directly to Meridian Cloud and ETH Zurich; maintains RaftLite and QuorumCheck.",
    },
    {
      platform: "Personal Website",
      handleOrLabel: "elenarostova.dev",
      url: "https://elenarostova.dev/writing/linearizability-in-practice",
      confidence: "CONFIRMED",
      evidenceSummary:
        "Technical notebook cross-linking LinkedIn and GitHub profiles.",
    },
    {
      platform: "Credly",
      handleOrLabel: "CKS Public Credential",
      url: "https://www.credly.com/badges/demo-elena-rostova-cks",
      confidence: "LIKELY",
      evidenceSummary:
        "Matches full name and Kubernetes domain, though employer metadata is omitted.",
    },
  ],
  projectsAndPublications: [
    {
      title: "RaftLite — Deterministic Simulation Harness",
      type: "project",
      publisherOrHost: "GitHub (erostova-sys)",
      date: "2026-02-04",
      summary:
        "Open-source Rust framework for deterministic fault-injection testing of Raft consensus implementations.",
      confidence: "CONFIRMED",
      url: "https://github.com/erostova-sys",
    },
    {
      title: "Deterministic Simulation for Geo-Replicated State Machines",
      type: "research",
      publisherOrHost: "ACM EuroSys Workshop",
      date: "2024-04-22",
      summary:
        "Workshop paper co-authored under Meridian Cloud and ETH Zurich affiliations analyzing split-brain mitigation.",
      confidence: "CONFIRMED",
      url: "https://dl.acm.example.org/doi/10.1145/demo-eurosys-2024",
    },
    {
      title: "Linearizability in Practice: Notes on Consensus & Storage",
      type: "article",
      publisherOrHost: "elenarostova.dev",
      date: "2025-08-03",
      summary:
        "Long-form technical essay documenting linearizability verification and storage engine post-mortems.",
      confidence: "CONFIRMED",
      url: "https://elenarostova.dev/writing/linearizability-in-practice",
    },
  ],
  certificationsAndAchievements: [
    {
      title: "Certified Kubernetes Security Specialist (CKS)",
      issuer: "Cloud Native Computing Foundation (CNCF)",
      date: "2024-09-10",
      verificationSource: "Credly Public Badge Registry",
      url: "https://www.credly.com/badges/demo-elena-rostova-cks",
      confidence: "LIKELY",
    },
  ],
  publicMentions: [
    {
      title: "KubeCon Europe: Why Simulation Beats Chaos Testing",
      medium: "conference",
      outlet: "Linux Foundation Events",
      date: "2025-03-19",
      excerpt:
        "Keynote case study detailing Meridian Cloud's pre-deployment simulation methodology.",
      url: "https://events.linuxfoundation.example.org/kubecon-eu/speakers/elena-rostova",
      confidence: "CONFIRMED",
    },
    {
      title: "Zurich Regional Regatta Results (Excluded — Unverified Name Match)",
      medium: "event",
      outlet: "zurich-regatta.example.org",
      date: "2022-07-09",
      excerpt:
        "Flagged as UNVERIFIED because only name and broad city match; omitted from career conclusions.",
      url: "https://zurich-regatta.example.org/results/2022",
      confidence: "UNVERIFIED",
    },
  ],
  researchGaps: [
    {
      category: "professional_presence",
      categoryLabel: "Professional Presence",
      queriesChecked: 2,
      status: "verified_found",
      note: "Company leadership directory confirmed current role and immediate prior employer.",
    },
    {
      category: "developer_presence",
      categoryLabel: "Developer Presence",
      queriesChecked: 2,
      status: "verified_found",
      note: "GitHub profile verified; Stack Overflow and GitLab returned no additional confirmed accounts.",
    },
    {
      category: "publications",
      categoryLabel: "Publications & Research",
      queriesChecked: 2,
      status: "verified_found",
      note: "Peer-reviewed workshop paper corroborated; Substack and Medium returned no matches.",
    },
    {
      category: "certifications",
      categoryLabel: "Certifications & Credentials",
      queriesChecked: 2,
      status: "verified_found",
      note: "Credly CKS badge classified as LIKELY pending employer cross-reference.",
    },
    {
      category: "public_mentions",
      categoryLabel: "Public Mentions & Talks",
      queriesChecked: 2,
      status: "verified_found",
      note: "Conference talk confirmed; unrelated regional name match isolated as UNVERIFIED.",
    },
    {
      category: "personal_websites",
      categoryLabel: "Personal Websites & Blogs",
      queriesChecked: 2,
      status: "verified_found",
      note: "Personal engineering blog verified via mutual cross-links.",
    },
  ],
  sources: DEMO_EVIDENCE.map((ev) => ({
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
    "DEMO MODE: Sample data shown to illustrate FOOTPRINT's evidence grading, identity resolution rules, and 9-section intelligence dossier format.",
};
