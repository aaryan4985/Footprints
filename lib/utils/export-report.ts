import { jsPDF } from "jspdf";
import type { FootprintReport } from "@/types/report";

export function formatReportSummaryText(report: FootprintReport): string {
  const lines: string[] = [];
  lines.push(`FOOTPRINT // DIGITAL FOOTPRINT INTELLIGENCE DOSSIER`);
  if (report.isDemo) {
    lines.push(`[MODE: SAMPLE DEMONSTRATION DOSSIER — NOT LIVE RESEARCH]`);
  }
  lines.push(`Subject: ${report.profileOverview.name}`);
  lines.push(`Headline: ${report.profileOverview.headline}`);
  lines.push(`Current Employer: ${report.profileOverview.currentEmployer}`);
  lines.push(`Location: ${report.profileOverview.broadLocation}`);
  lines.push(`Source Profile: ${report.profileOverview.profileSourceUrl}`);
  lines.push(`Generated: ${new Date(report.generatedAt).toUTCString()}`);
  lines.push("");
  lines.push(`EXECUTIVE ASSESSMENT`);
  lines.push(report.executiveAssessment);
  lines.push("");
  lines.push(`WHAT THEY ACTUALLY DO`);
  lines.push(report.whatTheyActuallyDo.summary);
  if (report.whatTheyActuallyDo.confirmedResponsibilities.length > 0) {
    lines.push("Confirmed Responsibilities:");
    for (const r of report.whatTheyActuallyDo.confirmedResponsibilities) {
      lines.push(`- [CONFIRMED] ${r.statement}`);
    }
  }
  if (report.whatTheyActuallyDo.inferredResponsibilities.length > 0) {
    lines.push("Inferred Responsibilities:");
    for (const r of report.whatTheyActuallyDo.inferredResponsibilities) {
      lines.push(`- [INFERRED] ${r.statement}`);
    }
  }
  lines.push("");
  if (report.digitalFootprint.length > 0) {
    lines.push(`VERIFIED DIGITAL FOOTPRINT`);
    for (const p of report.digitalFootprint) {
      lines.push(`- ${p.platform} (${p.confidence}): ${p.url}`);
    }
    lines.push("");
  }
  if (report.sources.length > 0) {
    lines.push(`SOURCES (${report.sources.length})`);
    for (const s of report.sources) {
      lines.push(`- [${s.confidence}] ${s.title} — ${s.url}`);
    }
  }
  return lines.join("\n");
}

export function exportReportToPdf(report: FootprintReport): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 50;
    }
  };

  const addHeading = (num: string, title: string) => {
    ensureSpace(34);
    y += 10;
    doc.setDrawColor(40, 44, 38);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;
    doc.setFont("courier", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(90, 120, 20);
    doc.text(`${num} // ${title.toUpperCase()}`, margin, y);
    y += 14;
    doc.setTextColor(22, 24, 22);
  };

  const addParagraph = (text: string, size = 9.5, isBold = false) => {
    if (!text) return;
    doc.setFont("helvetica", isBold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(35, 38, 35);
    const wrapped = doc.splitTextToSize(text, contentWidth);
    for (const line of wrapped) {
      ensureSpace(14);
      doc.text(line, margin, y);
      y += 13;
    }
    y += 4;
  };

  const addBullet = (label: string, text: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const full = `${label ? `[${label}] ` : "• "}${text}`;
    const wrapped = doc.splitTextToSize(full, contentWidth - 10);
    for (const line of wrapped) {
      ensureSpace(13);
      doc.text(line, margin + 8, y);
      y += 12.5;
    }
    y += 3;
  };

  // Document Banner
  doc.setFillColor(12, 13, 12);
  doc.rect(0, 0, pageWidth, 88, "F");
  doc.setFont("courier", "bold");
  doc.setFontSize(9);
  doc.setTextColor(197, 248, 42);
  doc.text(
    report.isDemo
      ? "FOOTPRINT // SAMPLE DEMONSTRATION DOSSIER"
      : "FOOTPRINT // DIGITAL FOOTPRINT INTELLIGENCE DOSSIER",
    margin,
    30
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.setTextColor(245, 245, 242);
  doc.text(report.profileOverview.name, margin, 54);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(180, 184, 178);
  doc.text(
    `${report.profileOverview.headline} • ${report.profileOverview.broadLocation}`,
    margin,
    72
  );

  y = 110;

  addParagraph(report.executiveAssessment, 10);

  // 01 Profile Overview
  addHeading("01", "Profile Overview");
  addParagraph(`Employer: ${report.profileOverview.currentEmployer}`);
  addParagraph(`Location: ${report.profileOverview.broadLocation}`);
  addParagraph(`Source URL: ${report.profileOverview.profileSourceUrl}`);
  addParagraph(report.profileOverview.experienceSummary);

  // 02 What They Actually Do
  addHeading("02", "What They Actually Do");
  addParagraph(report.whatTheyActuallyDo.summary);
  if (report.whatTheyActuallyDo.technicalDomains.length > 0) {
    addParagraph(
      `Technical Domains: ${report.whatTheyActuallyDo.technicalDomains.join(", ")}`,
      9
    );
  }
  for (const item of report.whatTheyActuallyDo.confirmedResponsibilities) {
    addBullet("CONFIRMED", item.statement);
  }
  for (const item of report.whatTheyActuallyDo.inferredResponsibilities) {
    addBullet("INFERRED", item.statement);
  }

  // 03 Career Timeline
  addHeading("03", "Career Timeline");
  if (report.careerTimeline.length === 0) {
    addParagraph("No verified timeline entries beyond seed identity.");
  } else {
    for (const role of report.careerTimeline) {
      addParagraph(
        `${role.title} — ${role.employer} (${role.timeframe}) [${role.confidence}]`,
        9.5,
        true
      );
      addParagraph(role.summary, 9);
    }
  }

  // 04 Digital Footprint
  addHeading("04", "Digital Footprint");
  for (const prof of report.digitalFootprint) {
    addBullet(
      prof.confidence,
      `${prof.platform} (${prof.handleOrLabel}) — ${prof.url}`
    );
  }

  // 05 Projects & Publications
  addHeading("05", "Projects & Publications");
  if (report.projectsAndPublications.length === 0) {
    addParagraph("No verified public projects or publications discovered.");
  } else {
    for (const pub of report.projectsAndPublications) {
      addBullet(
        pub.confidence,
        `${pub.title} (${pub.publisherOrHost}) — ${pub.summary} [${pub.url}]`
      );
    }
  }

  // 06 Certifications
  addHeading("06", "Certifications & Achievements");
  if (report.certificationsAndAchievements.length === 0) {
    addParagraph("No verified public certifications found.");
  } else {
    for (const cert of report.certificationsAndAchievements) {
      addBullet(
        cert.confidence,
        `${cert.title} — ${cert.issuer}${cert.date ? ` (${cert.date})` : ""} [${cert.url}]`
      );
    }
  }

  // 07 Public Mentions
  addHeading("07", "Public Mentions");
  if (report.publicMentions.length === 0) {
    addParagraph("No verified public mentions discovered.");
  } else {
    for (const mention of report.publicMentions) {
      addBullet(
        mention.confidence,
        `${mention.title} (${mention.outlet}) — ${mention.url}`
      );
    }
  }

  // 08 Research Gaps
  addHeading("08", "Research Gaps");
  for (const gap of report.researchGaps) {
    addBullet(gap.status.toUpperCase(), `${gap.categoryLabel}: ${gap.note}`);
  }

  // 09 Sources
  addHeading("09", "Sources");
  report.sources.forEach((src, index) => {
    addBullet(
      `${index + 1} · ${src.confidence}`,
      `${src.title} (${src.sourceDomain}) — ${src.url}`
    );
  });

  // Page footer numbering
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("courier", "normal");
    doc.setFontSize(8);
    doc.setTextColor(120, 124, 118);
    doc.text(
      `FOOTPRINT DOSSIER • PAGE ${i} OF ${totalPages}`,
      margin,
      pageHeight - 24
    );
  }

  const safeName = report.profileOverview.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`footprint-${safeName || "dossier"}.pdf`);
}
