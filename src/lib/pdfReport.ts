import { jsPDF } from 'jspdf';
import type { PdfReportScope, Poll } from '../types';
import { getLocationDisplayLabel } from '../data/geography';
import { getCountryByCode } from '../data/countries';
import {
  applyCombinedPrivacyThreshold,
  applyGeoPrivacyThreshold,
  computePollResults,
  filterAggregateDemographicRows,
  filterCityStats,
  filterStateStats,
  getPollGeoTarget,
} from '../utils/rules';

export type PdfSectionScope = PdfReportScope;

export interface PdfReportOptions {
  poll: Poll;
  orientation: 'portrait' | 'landscape';
  scope: PdfSectionScope;
  minGeoThreshold: number;
  crossSegmentMultiplier?: number;
  confidentialLabel?: string;
}

/**
 * Branded multi-page WEOPINION Research PDF generator covering:
 * - Geographic targeting config (Country -> State -> City)
 * - Verified results vs engagement separation
 * - Country, State/Province, and City tables (privacy thresholded)
 * - Voluntary Age-Group bar chart & table + Gender table
 * - Combined City × Age × Gender cross-segment matrix (stronger threshold)
 * - Sample-size, undisclosed-count, and non-representativeness disclosures
 */
export function generateWeOpinionPdfReport(options: PdfReportOptions): string {
  const {
    poll,
    orientation,
    scope,
    minGeoThreshold,
    crossSegmentMultiplier = 2,
    confidentialLabel = 'Authorized Research Copy',
  } = options;

  const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const reportId = `WEO-RPT-${poll.id.slice(0, 6).toUpperCase()}-${Date.now().toString().slice(-5)}`;
  const generatedDate = new Date().toUTCString();
  const results = computePollResults(poll);
  const geoTarget = getPollGeoTarget(poll);
  const geo = applyGeoPrivacyThreshold(poll.geoStats, minGeoThreshold);
  const states = filterStateStats(poll.stateStats, minGeoThreshold);
  const cities = filterCityStats(poll.cityStats, minGeoThreshold);
  const ages = filterAggregateDemographicRows(poll.ageStats, minGeoThreshold);
  const genders = filterAggregateDemographicRows(poll.genderStats, minGeoThreshold);
  const combined = applyCombinedPrivacyThreshold(
    poll.combinedStats ?? [],
    minGeoThreshold,
    crossSegmentMultiplier
  );

  // =========================
  // COVER PAGE
  // =========================
  doc.setFillColor(6, 14, 31);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  doc.setFillColor(6, 182, 212);
  doc.rect(margin, 28, 36, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('WEOPINION', margin, 42);

  doc.setTextColor(125, 211, 252);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Real People. Verified Opinions. Live Insights.', margin, 50);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  const titleLines = doc.splitTextToSize(poll.title, contentWidth);
  doc.text(titleLines, margin, 80);

  const afterTitleY = 80 + titleLines.length * 9.5 + 4;
  doc.setTextColor(191, 219, 254);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  const qLines = doc.splitTextToSize(poll.question, contentWidth);
  doc.text(qLines, margin, afterTitleY);

  const boxY = Math.max(134, afterTitleY + qLines.length * 6.5 + 14);
  doc.setFillColor(17, 34, 71);
  doc.roundedRect(margin, boxY, contentWidth, 62, 3, 3, 'F');

  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  const col2 = margin + contentWidth / 2;
  doc.text('REPORT ID', margin + 8, boxY + 12);
  doc.text('TARGET AUDIENCE', col2, boxY + 12);
  doc.text('CREATOR', margin + 8, boxY + 30);
  doc.text('SAMPLE SIZE (VERIFIED)', col2, boxY + 30);
  doc.text('REPORT SCOPE', margin + 8, boxY + 48);
  doc.text('CONFIDENTIALITY', col2, boxY + 48);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(reportId, margin + 8, boxY + 18);
  doc.text(
    getLocationDisplayLabel(geoTarget).replace(/[\u{1F1E6}-\u{1F1FF}]/gu, '').trim().slice(0, 44),
    col2,
    boxY + 18
  );
  doc.text(`${poll.creatorName} (${poll.creatorRole})`, margin + 8, boxY + 36);
  doc.text(`${results.totalVotes.toLocaleString()} verified votes`, col2, boxY + 36);
  doc.text(scope.replace(/_/g, ' ').toUpperCase(), margin + 8, boxY + 54);
  doc.text(confidentialLabel, col2, boxY + 54);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated: ${generatedDate}`, margin, pageHeight - 20);
  doc.text('OUR VOICES. OUR OPINIONS. OUR WORLD.', pageWidth - margin, pageHeight - 20, { align: 'right' });

  let y = 26;
  const startNewPage = (heading: string) => {
    doc.addPage();
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, pageWidth, 18, 'F');
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('WEOPINION', margin, 11);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(heading, pageWidth - margin, 11, { align: 'right' });
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, 18, pageWidth - margin, 18);
    y = 28;
  };

  // =========================
  // EXECUTIVE SUMMARY & RESULTS
  // =========================
  if (scope === 'complete' || scope === 'executive' || scope === 'results' || scope === 'engagement') {
    startNewPage('Executive Summary & Verified Results');
    doc.setTextColor(6, 14, 31);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('Verified Opinion Snapshot', margin, y);
    y += 9;

    const kpiW = (contentWidth - 9) / 4;
    const kpis = [
      { label: 'Verified Votes', value: results.totalVotes.toLocaleString() },
      { label: 'Poll Views', value: poll.views.toLocaleString() },
      { label: 'Likes & Shares', value: `${poll.likes + poll.shares}` },
      { label: 'Comments', value: `${poll.comments.length}` },
    ];
    kpis.forEach((k, idx) => {
      const kx = margin + idx * (kpiW + 3);
      doc.setFillColor(241, 245, 249);
      doc.roundedRect(kx, y, kpiW, 20, 2, 2, 'F');
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(k.label, kx + 4, y + 7);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12.5);
      doc.text(k.value, kx + 4, y + 15);
    });
    y += 28;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(6, 14, 31);
    doc.text('Option Breakdown & Percentage Share', margin, y);
    y += 8;

    results.rows.forEach((row) => {
      if (y > pageHeight - 30) startNewPage('Verified Results (cont.)');
      doc.setFont('helvetica', row.isLeading ? 'bold' : 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(row.isLeading ? `${row.label} (Leading)` : row.label, margin, y);
      doc.text(`${row.votes.toLocaleString()} votes · ${row.percentage}%`, pageWidth - margin, y, {
        align: 'right',
      });
      y += 3.5;
      doc.setFillColor(226, 232, 240);
      doc.roundedRect(margin, y, contentWidth, 5, 1.5, 1.5, 'F');
      if (row.percentage > 0) {
        doc.setFillColor(row.isLeading ? 29 : 6, row.isLeading ? 78 : 182, row.isLeading ? 216 : 212);
        doc.roundedRect(margin, y, Math.max(2, (contentWidth * row.percentage) / 100), 5, 1.5, 1.5, 'F');
      }
      y += 11;
    });
  }

  // =========================
  // GEOGRAPHIC ANALYSIS (Country / State / City)
  // =========================
  if (scope === 'complete' || scope === 'geographic') {
    startNewPage('Geographic Research Analysis');
    doc.setTextColor(6, 14, 31);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('Hierarchical Geographic Breakdown', margin, y);
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Targeting rule: ${getLocationDisplayLabel(geoTarget).replace(/[\u{1F1E6}-\u{1F1FF}]/gu, '').trim()}. Minimum privacy floor: ${minGeoThreshold} votes.`,
      margin,
      y,
      { maxWidth: contentWidth }
    );
    y += 11;

    const drawSimpleTable = (
      title: string,
      headers: [string, string, string],
      rows: Array<[string, string, string]>,
      suppressedNote?: string
    ) => {
      if (y > pageHeight - 48) startNewPage('Geographic Analysis (cont.)');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(title, margin, y);
      y += 5;

      doc.setFillColor(15, 23, 42);
      doc.rect(margin, y, contentWidth, 7, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8.5);
      doc.text(headers[0], margin + 3, y + 4.8);
      doc.text(headers[1], margin + contentWidth * 0.55, y + 4.8);
      doc.text(headers[2], pageWidth - margin - 3, y + 4.8, { align: 'right' });
      y += 7;

      if (rows.length === 0) {
        doc.setTextColor(100, 116, 139);
        doc.setFont('helvetica', 'normal');
        doc.text('No segments meet the anonymity reporting threshold.', margin + 3, y + 6);
        y += 12;
      } else {
        rows.forEach((r, idx) => {
          if (y > pageHeight - 24) startNewPage(`${title} (cont.)`);
          if (idx % 2 === 0) {
            doc.setFillColor(248, 250, 252);
            doc.rect(margin, y, contentWidth, 6.8, 'F');
          }
          doc.setTextColor(15, 23, 42);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.8);
          doc.text(r[0], margin + 3, y + 4.8);
          doc.text(r[1], margin + contentWidth * 0.55, y + 4.8);
          doc.text(r[2], pageWidth - margin - 3, y + 4.8, { align: 'right' });
          y += 6.8;
        });
      }

      if (suppressedNote) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(suppressedNote, margin, y + 4.5);
        y += 9;
      } else {
        y += 6;
      }
    };

    drawSimpleTable(
      'Country-Wise Participation',
      ['Country', 'ISO', 'Verified Votes'],
      geo.visible.map((g) => [getCountryByCode(g.countryCode).name, g.countryCode, g.votes.toLocaleString()]),
      geo.suppressedCount > 0 ? `${geo.suppressedCount} country bucket(s) totaling ${geo.suppressedVotes} vote(s) suppressed.` : undefined
    );

    if (states.visible.length > 0 || states.suppressedCount > 0) {
      drawSimpleTable(
        'State / Province Breakdown',
        ['State / Province', 'Country', 'Verified Votes'],
        states.visible.map((s) => [s.stateName, s.countryCode, s.votes.toLocaleString()]),
        states.suppressedCount > 0 ? `${states.suppressedCount} state bucket(s) totaling ${states.suppressedVotes} vote(s) suppressed.` : undefined
      );
    }

    if (cities.visible.length > 0 || cities.suppressedCount > 0) {
      drawSimpleTable(
        'City-Wise Breakdown',
        ['City', 'State / Province', 'Verified Votes'],
        cities.visible.map((c) => [c.cityName, c.stateName, c.votes.toLocaleString()]),
        cities.suppressedCount > 0 ? `${cities.suppressedCount} city bucket(s) totaling ${cities.suppressedVotes} vote(s) suppressed.` : undefined
      );
    }
  }

  // =========================
  // DEMOGRAPHIC & CROSS-SEGMENT ANALYSIS
  // =========================
  if (scope === 'complete' || scope === 'demographic') {
    startNewPage('Aggregate Demographic Research (Consent-Gated)');
    doc.setTextColor(6, 14, 31);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('Voluntary Demographic Insights', margin, y);
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const disclosed = poll.demographicDisclosedCount ?? 0;
    const undisclosed = poll.demographicUndisclosedCount ?? Math.max(0, results.totalVotes - disclosed);
    doc.text(
      `Disclosed sample: ${disclosed.toLocaleString()} · Undisclosed / opted out: ${undisclosed.toLocaleString()}. Single-dimension privacy floor: ${minGeoThreshold} votes. Combined City × Age × Gender floor: ${combined.effectiveThreshold} votes. Never inferred or attributed to individuals.`,
      margin,
      y,
      { maxWidth: contentWidth }
    );
    y += 14;

    // Age group vector bars
    if (ages.visible.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text('Age-Group Distribution', margin, y);
      y += 6;
      const maxAge = Math.max(1, ...ages.visible.map((a) => a.votes));
      ages.visible.forEach((a) => {
        if (y > pageHeight - 28) startNewPage('Demographic Insights (cont.)');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.setTextColor(15, 23, 42);
        doc.text(a.label, margin, y + 3.5);
        doc.setFillColor(226, 232, 240);
        doc.rect(margin + 24, y, contentWidth - 70, 4.2, 'F');
        doc.setFillColor(29, 78, 216);
        doc.rect(margin + 24, y, Math.max(2, ((contentWidth - 70) * a.votes) / maxAge), 4.2, 'F');
        doc.text(`${a.votes.toLocaleString()} votes`, pageWidth - margin, y + 3.5, { align: 'right' });
        y += 8;
      });
      y += 4;
    }

    // Gender table
    if (genders.visible.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text('Self-Selected Gender Breakdown', margin, y);
      y += 5;
      doc.setFillColor(15, 23, 42);
      doc.rect(margin, y, contentWidth, 7, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8.5);
      doc.text('Group', margin + 3, y + 4.8);
      doc.text('Leading Option', margin + contentWidth * 0.34, y + 4.8);
      doc.text('Votes', pageWidth - margin - 3, y + 4.8, { align: 'right' });
      y += 7;
      genders.visible.forEach((g, idx) => {
        if (idx % 2 === 0) {
          doc.setFillColor(248, 250, 252);
          doc.rect(margin, y, contentWidth, 6.8, 'F');
        }
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.text(g.label, margin + 3, y + 4.8);
        doc.text((g.leadingOption || '—').slice(0, 42), margin + contentWidth * 0.34, y + 4.8);
        doc.text(g.votes.toLocaleString(), pageWidth - margin - 3, y + 4.8, { align: 'right' });
        y += 6.8;
      });
      y += 8;
    }

    // Combined Cross-Segment Matrix
    if ((poll.combinedStats ?? []).length > 0) {
      if (y > pageHeight - 48) startNewPage('Combined Cross-Segment Matrix');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `Combined Cross-Segment Matrix (City × Age × Gender · floor ${combined.effectiveThreshold})`,
        margin,
        y
      );
      y += 5;
      doc.setFillColor(15, 23, 42);
      doc.rect(margin, y, contentWidth, 7, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8);
      doc.text('Location', margin + 3, y + 4.8);
      doc.text('Age · Gender', margin + contentWidth * 0.36, y + 4.8);
      doc.text('Leading Option', margin + contentWidth * 0.58, y + 4.8);
      doc.text('Votes', pageWidth - margin - 3, y + 4.8, { align: 'right' });
      y += 7;
      combined.visible.forEach((row, idx) => {
        if (idx % 2 === 0) {
          doc.setFillColor(248, 250, 252);
          doc.rect(margin, y, contentWidth, 6.8, 'F');
        }
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.text(`${row.cityName}, ${row.stateName}`.slice(0, 28), margin + 3, y + 4.8);
        doc.text(`${row.ageGroup} · ${row.gender}`, margin + contentWidth * 0.36, y + 4.8);
        doc.text(row.leadingOption.slice(0, 30), margin + contentWidth * 0.58, y + 4.8);
        doc.text(row.votes.toLocaleString(), pageWidth - margin - 3, y + 4.8, { align: 'right' });
        y += 6.8;
      });
      if (combined.suppressedCount > 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(
          `${combined.suppressedCount} small cross-segment(s) totaling ${combined.suppressedVotes} vote(s) suppressed under stronger anonymity floor.`,
          margin,
          y + 4.5
        );
      }
    }
  }

  // =========================
  // AI INSIGHTS & METHODOLOGY
  // =========================
  if (scope === 'complete' || scope === 'ai_insights' || scope === 'executive') {
    startNewPage('AI Insights, Privacy Disclosures & Methodology');

    if (poll.aiInsightSummary) {
      doc.setTextColor(6, 14, 31);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13.5);
      doc.text('AI Opinion Intelligence Summary', margin, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      const aiLines = doc.splitTextToSize(poll.aiInsightSummary, contentWidth);
      doc.text(aiLines, margin, y);
      y += aiLines.length * 5 + 10;
    }

    doc.setTextColor(6, 14, 31);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.text('Methodology, Privacy & Non-Representativeness Disclosures', margin, y);
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(71, 85, 105);
    const methodology = [
      '• Strict Geographic Eligibility: Only verified accounts matching the poll’s Country → State/Province → City rule may discover or vote in this poll.',
      '• Aggregate Demographics Only: Age group and gender are strictly optional, consent-gated, never inferred, and never exposed at an individual voter level.',
      `• Small-Sample Suppression: Geographic and single demographic buckets under ${minGeoThreshold} votes are withheld. Combined City × Age × Gender cells under ${combined.effectiveThreshold} votes are suppressed.`,
      '• Signal Separation: Impressions, views, likes, shares, clicks, and comments are reported separately from verified vote totals.',
      '• Non-Representativeness Notice: Online polls represent participating WEOPINION users within the target region and do not constitute a statistically representative census unless paired with external stratified sampling.',
    ];
    methodology.forEach((line) => {
      const wrapped = doc.splitTextToSize(line, contentWidth);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 4.8 + 3;
    });
  }

  // Page numbering
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Report ID: ${reportId}`, margin, pageHeight - 10);
    doc.text(`Page ${p - 1} of ${totalPages - 1}`, pageWidth - margin, pageHeight - 10, {
      align: 'right',
    });
  }

  const safeSlug = poll.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  const fileName = `WEOPINION-${safeSlug}-${reportId}.pdf`;
  doc.save(fileName);
  return fileName;
}
