import type { SavedMainsSubmission } from '../components/DailyMainsExamDesk';
import { LibraryBookEntry } from '../data/libraryBooks';
import type { LibraryBookThreeTierPackage } from '../data/libraryCorePillars';
import type { DayCurriculum } from '../types/curriculum';
import { AcademyUnitEnrichment, AppUserState, RotationSubjectUnit } from '../types/curriculum';
import { getCachedAcademyEnrichment } from './academyEnrichmentLoader';
import { buildDeepUpscNotes } from './deepUpscNotes';
import type { NotesExportTab, InterviewCoachingReportHtmlInput } from './downloadNotes';
import { exportDocumentPdf, PdfSection } from './pdfExporter';
import { computeSyllabusProgress } from './syllabusProgress';
import {
  extractKeyEntitiesAndTerms,
  isDirectEnglishArticleUrl,
  type VerifiedCurrentAffairsArticle,
} from './currentAffairsEngine';
import { buildDeterministicExamAngle, type StructuredExamAngle } from './examAngleEngine';

function slugify(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'notes'
  );
}

function formatTodayDate(): string {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date());
}

export async function exportLevelUnitPdf(
  levelNum: number,
  unit: RotationSubjectUnit,
  activeTab: NotesExportTab = 'full-textbook',
  enrichmentOverride?: AcademyUnitEnrichment,
): Promise<void> {
  const enrichment = enrichmentOverride ?? getCachedAcademyEnrichment(unit.unitId);
  const deep = buildDeepUpscNotes(unit, enrichment);
  const { fullTextbook, detailedNotes, shortNotes } = deep.academyThreeTiers;
  const paddedLevel = String(levelNum).padStart(3, '0');
  const tabLabel =
    activeTab === 'short-notes'
      ? 'Short_Notes'
      : activeTab === 'detailed-notes'
        ? 'Detailed_Notes'
        : 'Full_Textbook';

  const sections: PdfSection[] = [];

  if (unit.subheadings.length > 0 && activeTab !== 'short-notes') {
    sections.push({
      kind: 'bullets',
      heading: `Subheading Checklist (${unit.minutesAllocated} Min Target)`,
      items: unit.subheadings.map((sub) => ({ text: sub })),
    });
  }

  if (activeTab === 'short-notes') {
    sections.push(
      {
        kind: 'bullets',
        heading: '1-Minute High-Yield Takeaways',
        items: shortNotes.keyTakeaways.map((t) => ({ text: t })),
      },
      {
        kind: 'bullets',
        heading: 'Must-Remember Facts, Articles & Terms',
        items: shortNotes.mustRememberFacts.map((f) => ({ text: f })),
      },
      {
        kind: 'callout',
        title: '1-Line Memory Hook',
        body: shortNotes.memoryHook,
        tone: 'indigo',
      },
      {
        kind: 'callout',
        title: 'Quick Self-Check',
        body: `${shortNotes.quickSelfCheck.question}\nOptions: ${shortNotes.quickSelfCheck.options
          .map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`)
          .join('  |  ')}\nAnswer: ${String.fromCharCode(65 + shortNotes.quickSelfCheck.correctIndex)} — ${shortNotes.quickSelfCheck.explanation}`,
        tone: 'emerald',
      },
    );
  } else if (activeTab === 'detailed-notes') {
    const detailedGroups: Array<[string, string[]]> = [
      ['01 · Definitions & Conceptual Scope', detailedNotes.definitions],
      ['02 · Causes, Historical & Institutional Drivers', detailedNotes.causesOrDrivers],
      ['03 · Core Features & Mechanics', detailedNotes.coreFeatures],
      ['04 · Significance for India & Governance', detailedNotes.significance],
      ['05 · Key Challenges & Limitations', detailedNotes.challenges],
      ['06 · Reforms & Way Forward', detailedNotes.reformsAndWayForward],
      ['07 · Key Facts, Articles, Acts & Dates', detailedNotes.keyFactsArticlesDates],
    ];
    for (const [heading, items] of detailedGroups) {
      if (items.length > 0) {
        sections.push({
          kind: 'bullets',
          heading,
          items: items.map((text) => ({ text })),
        });
      }
    }
    sections.push({
      kind: 'callout',
      title: 'Prelims Trap Alert',
      body: fullTextbook.prelimsTrapAlerts.primaryTrap,
      tone: 'rose',
    });
  } else {
    sections.push({
      kind: 'paragraph',
      heading: '01 · Core Concept & Context',
      paragraphs: [
        fullTextbook.coreConceptAndContext.definition,
        `Origin & Context: ${fullTextbook.coreConceptAndContext.background}`,
      ],
    });
    sections.push({
      kind: 'callout',
      title: 'Why UPSC Asks This',
      body: `${fullTextbook.coreConceptAndContext.whyItMatters}\nMental Model: ${fullTextbook.coreConceptAndContext.analogy}`,
      tone: 'emerald',
    });

    fullTextbook.structuredSubTopics.forEach((sub, sIdx) => {
      sections.push({
        kind: 'paragraph',
        heading: `02.${sIdx + 1} · ${sub.heading}`,
        paragraphs: [sub.overview],
      });
      if (sub.keyPoints.length > 0) {
        sections.push({
          kind: 'bullets',
          items: sub.keyPoints.map((kp) => ({ lead: kp.lead, text: kp.detail })),
        });
      }
    });

    if (fullTextbook.comparisonTable.rows.length > 0) {
      sections.push({
        kind: 'table',
        heading: `Comparison Matrix — ${fullTextbook.comparisonTable.caption}`,
        columns: fullTextbook.comparisonTable.columns,
        rows: fullTextbook.comparisonTable.rows,
      });
    }

    fullTextbook.realWorldExamples.forEach((ex) => {
      sections.push({
        kind: 'callout',
        title: `${ex.contextTag} · ${ex.title}`,
        body: `${ex.narrative}\nExam Takeaway: ${ex.takeaway}`,
        tone: 'indigo',
      });
    });

    sections.push({
      kind: 'callout',
      title: 'Prelims Trap Alert',
      body: fullTextbook.prelimsTrapAlerts.primaryTrap,
      tone: 'rose',
    });

    sections.push({
      kind: 'callout',
      title: `Mains Angle (${fullTextbook.mainsAngle.paperTag} · ${fullTextbook.mainsAngle.marksLabel})`,
      body: `Prompt: ${fullTextbook.mainsAngle.questionPrompt}\nIntro Hook: ${fullTextbook.mainsAngle.introHook}\nDimensions: ${fullTextbook.mainsAngle.bodyDimensions.join(' | ')}\nWay Forward: ${fullTextbook.mainsAngle.wayForward}`,
      tone: 'amber',
    });
  }

  await exportDocumentPdf({
    filename: `BharatIAS_Level_${paddedLevel}_${slugify(unit.subject)}_${tabLabel}.pdf`,
    eyebrow: `LEVEL ${paddedLevel} · ${unit.gsPaper} · ${unit.subject.toUpperCase()}`,
    title: unit.topicFocus,
    subtitle: `Assigned Reference: ${unit.freeBookChapter} (${unit.chapterProgressNote})`,
    meta: [
      { label: 'Study Mode', value: tabLabel.replace('_', ' ') },
      { label: 'Reading Cap', value: unit.pageRange },
      { label: 'Time Allocation', value: `${unit.minutesAllocated} Minutes` },
      { label: 'Exported On', value: formatTodayDate() },
    ],
    sections,
  });
}

export async function exportMicroNotePdf(
  dayData: DayCurriculum,
  microNoteText: string,
): Promise<void> {
  const paddedLevel = String(dayData.day).padStart(3, '0');
  const body = microNoteText.trim() || 'No written study micro-note recorded for this level yet.';
  await exportDocumentPdf({
    filename: `BharatIAS_Level_${paddedLevel}_Study_Note.pdf`,
    eyebrow: `LEVEL ${paddedLevel} · ${dayData.gsPaper} · STUDY MICRO-NOTE`,
    title: dayData.topicTitle,
    subtitle: `Source: ${dayData.slots.staticBook90m.bookTitle} (${dayData.slots.staticBook90m.chapterAndPages})`,
    meta: [
      { label: 'Subject', value: dayData.subject },
      { label: 'Exported On', value: formatTodayDate() },
    ],
    sections: [
      {
        kind: 'paragraph',
        heading: '1-Page Candidate Study Note',
        paragraphs: body.split(/\n{2,}/),
      },
    ],
  });
}

export async function exportLibraryBookPdf(
  book: LibraryBookEntry,
  activeTab: NotesExportTab = 'full-textbook',
  pillarPack?: LibraryBookThreeTierPackage,
): Promise<void> {
  const tabLabel =
    activeTab === 'short-notes'
      ? 'Short_Notes'
      : activeTab === 'detailed-notes'
        ? 'Detailed_Notes'
        : 'Full_Textbook';

  const sections: PdfSection[] = [
    {
      kind: 'callout',
      title: 'UPSC Examination Relevance & Access',
      body: `${book.upscRelevance}\nFree Official Access: ${book.freeAlternative}`,
      tone: 'indigo',
    },
  ];

  if (pillarPack) {
    if (activeTab === 'short-notes') {
      sections.push(
        {
          kind: 'bullets',
          heading: '1-Minute High-Yield Takeaways',
          items: pillarPack.shortNotes.keyTakeaways.map((k) => ({ text: k })),
        },
        {
          kind: 'bullets',
          heading: 'Must-Remember Articles & Facts',
          items: pillarPack.shortNotes.mustRememberArticlesOrFacts.map((f) => ({ text: f })),
        },
        {
          kind: 'callout',
          title: '1-Line Memory Hook',
          body: pillarPack.shortNotes.memoryHook,
          tone: 'indigo',
        },
        {
          kind: 'callout',
          title: 'Quick Self-Check',
          body: `${pillarPack.shortNotes.quickSelfCheck.question}\nOptions: ${pillarPack.shortNotes.quickSelfCheck.options
            .map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`)
            .join('  |  ')}\nAnswer: ${String.fromCharCode(65 + pillarPack.shortNotes.quickSelfCheck.correctIndex)} — ${pillarPack.shortNotes.quickSelfCheck.explanation}`,
          tone: 'emerald',
        },
      );
    } else if (activeTab === 'detailed-notes') {
      sections.push(
        {
          kind: 'bullets',
          heading: '01 · Definitions & Scope',
          items: pillarPack.detailedNotes.definitionsAndScope.map((d) => ({ text: d })),
        },
        {
          kind: 'bullets',
          heading: '02 · Key Provisions & Mechanisms',
          items: pillarPack.detailedNotes.keyProvisionsAndMechanisms.map((d) => ({ text: d })),
        },
        {
          kind: 'bullets',
          heading: '03 · Significance & Governance Impact',
          items: pillarPack.detailedNotes.significanceAndImpact.map((d) => ({ text: d })),
        },
        {
          kind: 'bullets',
          heading: '04 · Challenges & Way Forward',
          items: pillarPack.detailedNotes.challengesAndWayForward.map((d) => ({ text: d })),
        },
      );
    } else {
      sections.push(
        {
          kind: 'paragraph',
          heading: 'Core Conceptual Foundation',
          paragraphs: [pillarPack.fullTextbook.coreConcept],
        },
        {
          kind: 'bullets',
          heading: 'Constitutional & Legal Anchors',
          items: pillarPack.fullTextbook.constitutionalOrLegalAnchors.map((a) => ({ text: a })),
        },
        {
          kind: 'callout',
          title: 'Real-World Indian Case Study',
          body: pillarPack.fullTextbook.realWorldIndianCase,
          tone: 'emerald',
        },
      );
      pillarPack.fullTextbook.structuredModules.forEach((mod, idx) => {
        sections.push({
          kind: 'paragraph',
          heading: `${idx + 1}. ${mod.heading}`,
          paragraphs: [mod.explanation],
        });
        if (mod.keyPoints.length > 0) {
          sections.push({
            kind: 'bullets',
            items: mod.keyPoints.map((kp) => ({ text: kp })),
          });
        }
      });
    }
  } else {
    sections.push({
      kind: 'bullets',
      heading:
        activeTab === 'short-notes'
          ? `1-Minute Takeaways (${book.chapters.length} Units)`
          : 'Unit-Wise Syllabus Breakdown',
      items: book.chapters.map((ch, idx) => ({
        lead: `Unit ${String(idx + 1).padStart(2, '0')} — ${ch.title}`,
        text: activeTab === 'short-notes' ? ch.summary.split('.')[0] || ch.summary : ch.summary,
      })),
    });
  }

  await exportDocumentPdf({
    filename: `BharatIAS_${slugify(book.gsPaper)}_${slugify(book.bookTitle)}_${tabLabel}.pdf`,
    eyebrow: `OPEN LIBRARY · ${book.gsPaper} · ${book.subject.toUpperCase()}`,
    title: book.bookTitle,
    subtitle: book.editionAndAuthor,
    meta: [
      { label: 'Level Range', value: book.levelRange },
      { label: 'Study Mode', value: tabLabel.replace('_', ' ') },
      { label: 'Exported On', value: formatTodayDate() },
    ],
    sections,
  });
}

export async function exportCaseStudyPdf(params: {
  index: number;
  title: string;
  roleAssigned: string;
  districtContext: string;
  incidentWindow?: string;
  ladderTier?: string;
  urgencyLevel?: string;
  domain: string;
  difficulty: string;
  mysteryBrief: string;
  incidentTimeline?: Array<{ time: string; event: string }>;
  witnessStatements?: Array<{ speaker: string; role: string; statement: string }>;
  evidenceClues?: Array<{
    label: string;
    category: string;
    detail: string;
    isRedHerring?: boolean;
    redHerringExplanation?: string;
  }>;
  hiddenClue?: string;
  stakeholders: string[];
  constraints: string[];
  legalFramework?: string[];
  competingPressures?: string[];
  options?: string[];
  optimalOptionIndex?: number;
  resolutionVerdict: string;
  upscEthicalPrinciple: string;
  selectedOptionIndex?: number;
  candidateNote?: string;
  uploadedFileName?: string;
  uploadedFileSize?: string;
  isSolved?: boolean;
  mentorReview?: {
    evaluationSummary: string;
    caughtCoreCrime?: boolean;
    coreCrimeFeedback?: string;
    avoidedRedHerring?: boolean;
    redHerringFeedback?: string;
    strengths: string[];
    missedAngles: string[];
    readinessScores: {
      analyticalDepth: number;
      statutoryGrounding: number;
      stakeholderBalance: number;
    };
    stepByStepSolution: string[];
  };
  realWorldReveal?: {
    realWorldTitle: string;
    solvedBy: string;
    whatActuallyHappened: string;
    newsArticle: {
      headline: string;
      source: string;
      date: string;
      url: string;
      excerpt: string;
    };
  };
}): Promise<void> {
  const sections: PdfSection[] = [
    {
      kind: 'paragraph',
      heading: 'Incident Briefing',
      paragraphs: [params.mysteryBrief],
    },
  ];

  if (params.incidentTimeline && params.incidentTimeline.length > 0) {
    sections.push({
      kind: 'bullets',
      heading: 'Chronological Timeline',
      items: params.incidentTimeline.map((item) => ({
        lead: item.time,
        text: item.event,
      })),
    });
  }

  if (params.witnessStatements && params.witnessStatements.length > 0) {
    sections.push({
      kind: 'bullets',
      heading: 'Recorded Witness Statements',
      items: params.witnessStatements.map((w) => ({
        lead: `${w.speaker} (${w.role})`,
        text: `"${w.statement}"`,
      })),
    });
  }

  sections.push({
    kind: 'bullets',
    heading: 'Key Stakeholders',
    items: params.stakeholders.map((s) => ({ text: s })),
  });

  sections.push({
    kind: 'bullets',
    heading: 'Mandate, Statutory Framework & Constraints',
    items: [
      ...params.constraints.map((c) => ({ lead: 'Constraint', text: c })),
      ...(params.legalFramework ?? []).map((l) => ({ lead: 'Legal / Rule', text: l })),
      ...(params.competingPressures ?? []).map((p) => ({ lead: 'Pressure', text: p })),
    ],
  });

  const hasSubmittedResponse =
    Boolean(params.isSolved) ||
    Boolean(params.candidateNote?.trim()) ||
    Boolean(params.uploadedFileName?.trim()) ||
    Boolean(params.mentorReview) ||
    typeof params.selectedOptionIndex === 'number';

  if (params.evidenceClues && params.evidenceClues.length > 0) {
    sections.push({
      kind: 'bullets',
      heading: 'Layered Field Evidence Dossier',
      items: [
        ...params.evidenceClues.map((clue) => ({
          lead:
            hasSubmittedResponse && clue.isRedHerring
              ? `${clue.label} (${clue.category} · RED HERRING)`
              : `${clue.label} (${clue.category})`,
          text:
            hasSubmittedResponse && clue.isRedHerring && clue.redHerringExplanation
              ? `${clue.detail} [Why decoy: ${clue.redHerringExplanation}]`
              : clue.detail,
        })),
        ...(hasSubmittedResponse && params.hiddenClue
          ? [{ lead: 'Core Officer Deduction', text: params.hiddenClue }]
          : []),
      ],
    });
  }

  if (hasSubmittedResponse) {
    const submissionLines: string[] = [];
    if (params.candidateNote?.trim()) {
      submissionLines.push(`Written Officer Memo:\n${params.candidateNote.trim()}`);
    }
    if (params.uploadedFileName?.trim()) {
      submissionLines.push(
        `Uploaded Handwritten Sheet: ${params.uploadedFileName.trim()}${
          params.uploadedFileSize ? ` (${params.uploadedFileSize})` : ''
        }`,
      );
    }
    if (submissionLines.length > 0) {
      sections.push({
        kind: 'callout',
        title: 'Your Officer Resolution & Action Plan',
        body: submissionLines.join('\n\n'),
        tone: 'indigo',
      });
    }

    if (params.mentorReview) {
      const reviewLines = [
        params.mentorReview.evaluationSummary,
        ...(params.mentorReview.coreCrimeFeedback
          ? [
              `Core Crime Check (${params.mentorReview.caughtCoreCrime ? 'Spotted' : 'Sharpen'}): ${params.mentorReview.coreCrimeFeedback}`,
            ]
          : []),
        ...(params.mentorReview.redHerringFeedback
          ? [
              `Red Herring Check (${params.mentorReview.avoidedRedHerring ? 'Avoided' : 'Caution'}): ${params.mentorReview.redHerringFeedback}`,
            ]
          : []),
        `Readiness Indicators — Analytical Depth: ${params.mentorReview.readinessScores.analyticalDepth}% | Statutory Grounding: ${params.mentorReview.readinessScores.statutoryGrounding}% | Stakeholder Balance: ${params.mentorReview.readinessScores.stakeholderBalance}%`,
        `Strengths: ${params.mentorReview.strengths.join(' • ')}`,
        `Angles to Strengthen: ${params.mentorReview.missedAngles.join(' • ')}`,
      ];
      sections.push({
        kind: 'callout',
        title: 'AI Officer Mentor Review',
        body: reviewLines.join('\n\n'),
        tone: 'emerald',
      });

      if (params.mentorReview.stepByStepSolution.length > 0) {
        sections.push({
          kind: 'bullets',
          heading: '5-Phase Officer Action Plan (Model Sequence)',
          items: params.mentorReview.stepByStepSolution.map((step, idx) => ({
            lead: `Phase ${idx + 1}`,
            text: step,
          })),
        });
      }
    }

    if (params.realWorldReveal) {
      const { realWorldTitle, solvedBy, whatActuallyHappened, newsArticle } =
        params.realWorldReveal;
      sections.push({
        kind: 'callout',
        title: `Real-World Case Outcome: ${realWorldTitle}`,
        body: [
          `Handled / Solved By: ${solvedBy}`,
          `What Actually Happened: ${whatActuallyHappened}`,
          `News Reference: "${newsArticle.headline}" — ${newsArticle.source} (${newsArticle.date})`,
          `Source URL: ${newsArticle.url}`,
          `UPSC Ethical Principle: ${params.upscEthicalPrinciple}`,
        ].join('\n\n'),
        tone: 'emerald',
      });
    } else {
      sections.push({
        kind: 'callout',
        title: 'Administrative Verdict & UPSC Principle',
        body: `${params.resolutionVerdict}\nEthical Principle: ${params.upscEthicalPrinciple}`,
        tone: 'emerald',
      });
    }
  }

  await exportDocumentPdf({
    filename: `BharatIAS_Case_File_${params.index}.pdf`,
    eyebrow: `CASE FILE #${params.index} · ${(params.ladderTier ?? params.difficulty).toUpperCase()} · ${params.domain.toUpperCase()}`,
    title: params.title,
    subtitle: `${params.roleAssigned} · ${params.districtContext}`,
    meta: [
      { label: 'Tier / Difficulty', value: `${params.ladderTier ?? params.difficulty}` },
      ...(params.urgencyLevel ? [{ label: 'Urgency', value: params.urgencyLevel }] : []),
      ...(params.incidentWindow ? [{ label: 'Timeline Window', value: params.incidentWindow }] : []),
      { label: 'Exported On', value: formatTodayDate() },
    ],
    sections,
  });
}

function buildSummaryTakeawaySentences(summary: string, headline: string): string[] {
  const cleaned = summary.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [headline];
  const sentences = cleaned
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 10);
  return sentences.length > 0 ? sentences.slice(0, 5) : [cleaned];
}

export async function exportCurrentAffairsBriefPdf(
  article: VerifiedCurrentAffairsArticle,
  publishedDisplay: string,
  angle?: Partial<StructuredExamAngle> & {
    whatHappened: string;
    whyImportant: string;
    possibleQuestions: { prelimsPossibility: string; mainsPossibility: string };
    administrativePerspective: string;
  },
): Promise<void> {
  const fallbackAngle = buildDeterministicExamAngle(article);
  const resolvedAngle: StructuredExamAngle = {
    ...fallbackAngle,
    ...angle,
    upscSyllabusMapping: angle?.upscSyllabusMapping ?? fallbackAngle.upscSyllabusMapping,
    otherExamRelevance: angle?.otherExamRelevance ?? fallbackAngle.otherExamRelevance,
    staticSubjectConnection:
      angle?.staticSubjectConnection ?? fallbackAngle.staticSubjectConnection,
    possibleQuestions: angle?.possibleQuestions ?? fallbackAngle.possibleQuestions,
    prelimsTrapAlerts:
      angle?.prelimsTrapAlerts && angle.prelimsTrapAlerts.length > 0
        ? angle.prelimsTrapAlerts
        : fallbackAngle.prelimsTrapAlerts,
    mainsAnswerStarter: angle?.mainsAnswerStarter ?? fallbackAngle.mainsAnswerStarter,
  };

  const summaryParagraphs = article.summary
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (summaryParagraphs.length === 0) {
    summaryParagraphs.push(resolvedAngle.whatHappened || article.headline);
  } else if (
    resolvedAngle.whatHappened &&
    resolvedAngle.whatHappened.trim() !== article.summary.trim() &&
    article.summary.trim().length < 180
  ) {
    summaryParagraphs.push(resolvedAngle.whatHappened.trim());
  }

  const takeawaySentences = buildSummaryTakeawaySentences(article.summary, article.headline);
  const keyTerms = extractKeyEntitiesAndTerms(
    article.headline,
    article.summary,
    article.primaryCategory,
  );
  const directRefUrl =
    article.articleUrl ??
    (article.canonicalUrl && isDirectEnglishArticleUrl(article.canonicalUrl)
      ? article.canonicalUrl
      : null);

  const keyFactsItems: Array<{ lead?: string; text: string }> = takeawaySentences.map(
    (sentence, idx) => ({
      lead: takeawaySentences.length > 1 ? `Fact ${idx + 1}` : 'Core Development',
      text: sentence,
    }),
  );
  if (keyTerms.length > 0) {
    keyFactsItems.push({
      lead: 'Key Terms & Bodies',
      text: keyTerms.join(' · '),
    });
  }
  keyFactsItems.push({
    lead: 'Verification & Attribution',
    text: `${article.publisher} (${publishedDisplay}) · Status: ${article.verificationStatus.replace(/_/g, ' ')}`,
  });

  const gsPapersText =
    resolvedAngle.upscSyllabusMapping.gsPapers.join(', ') || article.upscPapers.join(', ');
  const prelimsSubjectsText =
    resolvedAngle.upscSyllabusMapping.prelimsSubjects.join(', ') || article.primaryCategory;
  const staticProvisions =
    resolvedAngle.staticSubjectConnection.provisionsAndActs.join('; ') ||
    'Review linked statutory and constitutional provisions';
  const staticBodies =
    resolvedAngle.staticSubjectConnection.institutions.join(', ') || article.publisher;

  const mentorPromptBody = [
    `Key AI Mentor Takeaways: ${resolvedAngle.whatHappened}`,
    ...(resolvedAngle.prelimsTrapAlerts.length > 0
      ? [`Prelims Trap Alerts:\n• ${resolvedAngle.prelimsTrapAlerts.join('\n• ')}`]
      : []),
    `150-Word Mains Answer Starter:\n• Intro: ${resolvedAngle.mainsAnswerStarter.intro}\n• Key Points: ${resolvedAngle.mainsAnswerStarter.keyPoints.join(' ; ')}\n• Way Forward: ${resolvedAngle.mainsAnswerStarter.wayForward}`,
    `Quick Self-Check / Mains Practice Question:\n${resolvedAngle.possibleQuestions.mainsPossibility}`,
    `Administrative Perspective: ${resolvedAngle.administrativePerspective}`,
  ].join('\n\n');

  const sections: PdfSection[] = [
    {
      kind: 'paragraph',
      heading: 'Editorial Summary',
      paragraphs: summaryParagraphs,
    },
    {
      kind: 'bullets',
      heading: 'Key Facts & Takeaways',
      items: keyFactsItems,
    },
    {
      kind: 'bullets',
      heading: 'UPSC Exam Relevance (Prelims & Mains Angle)',
      items: [
        {
          lead: 'Syllabus Linkage',
          text: `${gsPapersText} · Prelims Focus: ${prelimsSubjectsText} — ${resolvedAngle.upscSyllabusMapping.essayRelevance}`,
        },
        {
          lead: 'Prelims Focus Areas',
          text: `${resolvedAngle.possibleQuestions.prelimsPossibility} | Static Anchors: ${staticProvisions} (${staticBodies})`,
        },
        {
          lead: 'Mains Analytical Angle',
          text: resolvedAngle.whyImportant,
        },
      ],
    },
    {
      kind: 'callout',
      title: 'AI Mentor & Revision Practice Prompt',
      body: mentorPromptBody,
      tone: 'indigo',
    },
    {
      kind: 'notes_box',
      heading: 'My Offline Notes',
      subtitle:
        'Use this space for handwritten key points, constitutional articles, or revision triggers.',
      lineCount: 5,
    },
  ];

  await exportDocumentPdf({
    filename: `BharatIAS_CurrentAffairs_${slugify(article.id)}.pdf`,
    eyebrow: `DAILY CURRENT AFFAIRS · ${article.primaryCategory.toUpperCase()}`,
    title: article.headline,
    subtitle: `Source: ${article.publisher}`,
    meta: [
      { label: 'Published', value: publishedDisplay },
      { label: 'Exported On', value: formatTodayDate() },
      {
        label: 'Syllabus & Exams',
        value: [...article.upscPapers, ...article.targetExams].slice(0, 5).join(', '),
      },
      ...(directRefUrl ? [{ label: 'Reference URL', value: directRefUrl }] : []),
    ],
    sections,
  });
}

export async function exportMainsEvalPdf(report: SavedMainsSubmission): Promise<void> {
  const padded = String(report.dayNumber).padStart(3, '0');
  await exportDocumentPdf({
    filename: `BharatIAS_Level_${padded}_Mains_Evaluation.pdf`,
    eyebrow: `LEVEL ${padded} · ${report.format} · MAINS EVALUATION`,
    title: 'UPSC Mains Question & Examiner Evaluation',
    meta: [
      { label: 'Marks Awarded', value: `${report.evaluation.marksAwarded} / ${report.evaluation.maxMarks}` },
      { label: 'Exported On', value: formatTodayDate() },
    ],
    sections: [
      {
        kind: 'callout',
        title: 'Question Prompt',
        body: report.questionPrompt,
        tone: 'indigo',
      },
      {
        kind: 'paragraph',
        heading: 'Examiner Verdict & Transcription Summary',
        paragraphs: [
          report.evaluation.examinerVerdict,
          `Submission Summary: ${report.evaluation.ocrTranscriptionSummary}`,
        ],
      },
      {
        kind: 'bullets',
        heading: 'Strengths — What Went Well',
        items: report.evaluation.whatWentWell.map((x: string) => ({ text: x })),
      },
      {
        kind: 'bullets',
        heading: 'Missing Points, Constitutional Articles & Empirical Data',
        items: report.evaluation.missingPointsArticlesData.map((x: string) => ({ text: x })),
      },
      {
        kind: 'paragraph',
        heading: 'Model Topper Answer Framework',
        paragraphs: [
          `Introduction: ${report.evaluation.modelTopperFramework.intro}`,
        ],
      },
      {
        kind: 'bullets',
        items: report.evaluation.modelTopperFramework.bodyPoints.map((x: string) => ({ text: x })),
      },
      {
        kind: 'callout',
        title: 'Way Forward & Conclusion',
        body: report.evaluation.modelTopperFramework.wayForward,
        tone: 'emerald',
      },
    ],
  });
}

export async function exportMainsDraftPdf(params: {
  dayNumber: number;
  gsPaper: string;
  questionPrompt: string;
  wordCount: number;
  wordLimit: number;
  answerText: string;
}): Promise<void> {
  const padded = String(params.dayNumber).padStart(3, '0');
  await exportDocumentPdf({
    filename: `BharatIAS_Level_${padded}_Mains_Answer.pdf`,
    eyebrow: `LEVEL ${padded} · ${params.gsPaper} · MAINS DRAFT`,
    title: params.questionPrompt,
    meta: [
      { label: 'Word Count', value: `${params.wordCount} / ${params.wordLimit} words` },
      { label: 'Exported On', value: formatTodayDate() },
    ],
    sections: [
      {
        kind: 'paragraph',
        heading: 'Candidate Response',
        paragraphs: [params.answerText.trim() || 'Written on physical A4 UPSC answer sheet.'],
      },
    ],
  });
}

export async function exportInterviewReportPdf(
  input: InterviewCoachingReportHtmlInput,
): Promise<void> {
  const safeRoll = slugify(input.rollId);
  const sections: PdfSection[] = [
    {
      kind: 'paragraph',
      heading: 'Board Executive Assessment',
      paragraphs: [input.executiveSummary],
    },
    {
      kind: 'table',
      heading: '4-Pillar Evaluation Breakdown',
      columns: ['Assessment Pillar', 'Score (/100)'],
      rows: [
        ['1. Clarity & Delivery', `${input.pillars.pronunciationClarity} / 100`],
        ['2. Content Depth', `${input.pillars.contentDepth} / 100`],
        ['3. Administrative Maturity', `${input.pillars.dafAlignment} / 100`],
        ['4. Communication Pace & Composure', `${input.pillars.confidenceStructure} / 100`],
      ],
      columnWidths: [3, 1],
    },
  ];

  if (input.flaggedWords.length > 0) {
    sections.push({
      kind: 'table',
      heading: 'Speech Pronunciation & Clarity Observations',
      columns: ['Term', 'Syllables', 'Detected Delivery', 'Confidence'],
      rows: input.flaggedWords.map((fw) => [
        fw.word,
        fw.syllables,
        fw.heardAs,
        `${fw.confidencePercent}%`,
      ]),
    });
  }

  for (const turn of input.turnBreakdowns) {
    sections.push({
      kind: 'callout',
      title: `Turn ${turn.turnNumber} · ${turn.questioner} (${turn.wpm} WPM)`,
      body: `Question: ${turn.question}\nYour Response: ${turn.whatYouSaid}${
        turn.whatWentWell ? `\nWhat Worked: ${turn.whatWentWell}` : ''
      }\nGap Observed: ${turn.whatWentWrong}\nHow to Improve: ${turn.howToImproveNextTime}\nModel Answer: ${turn.modelAnswer}`,
      tone: 'indigo',
    });
  }

  await exportDocumentPdf({
    filename: `BharatIAS_Interview_Report_${safeRoll}.pdf`,
    eyebrow: `PERSONALITY TEST COACHING REPORT · ${input.trackTitle.toUpperCase()}`,
    title: `UPSC Interview Board Evaluation — ${input.candidateName}`,
    meta: [
      { label: 'Roll ID', value: input.rollId },
      { label: 'Home State', value: input.homeState },
      { label: 'Optional Subject', value: input.optionalSubject },
      { label: 'Session Duration', value: `${input.sessionTimeFormatted} (${input.avgWpm} WPM)` },
    ],
    kpis: [
      { label: 'UPSC Score (275)', value: `${input.upscMarks275} / 275`, tone: 'indigo' },
      { label: '10-Point Rating', value: `${input.upscScale10} / 10`, tone: 'slate' },
      { label: 'Composite Score', value: `${input.overallScore100}%`, tone: input.passed ? 'emerald' : 'slate' },
      { label: 'Verdict', value: input.passed ? 'Board Recommended' : 'Needs Polish', tone: input.passed ? 'emerald' : 'slate' },
    ],
    sections,
  });
}

export async function exportProgressReportPdf(params: {
  studentName: string;
  rollId: string;
  userState: AppUserState;
}): Promise<void> {
  const { studentName, rollId, userState } = params;
  const syl = computeSyllabusProgress(userState);
  const safeRoll = rollId.replace(/[^a-zA-Z0-9_-]/g, '') || 'ASPIRANT';

  const recentExams = Object.entries(userState.dayProgress || {})
    .filter(([, rec]) => (rec?.attempts ?? 0) > 0)
    .map(([lvl, rec]) => ({ lvl: Number(lvl), rec }))
    .filter((x) => Number.isFinite(x.lvl))
    .sort((a, b) => b.lvl - a.lvl)
    .slice(0, 12);

  const slotEntries = Object.values(userState.dayProgress || {}).reduce((acc, rec) => {
    const sc = rec?.slotChecks;
    if (!sc) return acc;
    return (
      acc +
      (sc.slot1 ? 1 : 0) +
      (sc.slot2 ? 1 : 0) +
      (sc.slot3 ? 1 : 0) +
      (sc.slot4 ? 1 : 0)
    );
  }, 0);

  const mainsDraftCount = Object.values(userState.mainsAnswers || {}).filter(
    (txt) => typeof txt === 'string' && txt.trim().length > 0,
  ).length;

  let evaluatedMainsCount = 0;
  if (typeof window !== 'undefined') {
    try {
      const rawMains = window.localStorage.getItem('bharatias_mains_submissions_v1');
      if (rawMains) {
        const parsed = JSON.parse(rawMains);
        if (Array.isArray(parsed)) evaluatedMainsCount = parsed.length;
      }
    } catch {
      // ignore local storage errors
    }
  }
  const mainsCount = Math.max(mainsDraftCount, evaluatedMainsCount);

  const microNotesCount = Object.values(userState.microNotes || {}).filter(
    (txt) => typeof txt === 'string' && txt.trim().length > 0,
  ).length;

  const sections: PdfSection[] = [
    {
      kind: 'table',
      heading: 'Subject Mastery Breakdown',
      columns: ['Core Subject', 'Completed Units', 'Total Units', 'Completion %'],
      rows: syl.subjects.map((s) => [
        s.label,
        String(s.completedUnits),
        String(s.totalUnits),
        `${Math.round(s.exactPercentage)}%`,
      ]),
      columnWidths: [3, 1.3, 1.2, 1.2],
    },
    {
      kind: 'table',
      heading: 'Study Checklist & Mains Activity Summary',
      columns: ['Preparation Metric', 'Recorded Progress'],
      rows: [
        ['Unlocked Level', `Level ${userState.unlockedUpToDay} of 730`],
        ['Master Rank Status', userState.unlockedMasterLevel > 0 ? `Master Level ${userState.unlockedMasterLevel} / 5` : 'Unlocks after Level 730'],
        ['Reading Checklist Items Completed', `${slotEntries} reading slots checked`],
        ['1-Page Study Micro-Notes Saved', `${microNotesCount} level notes saved`],
        ['UPSC Mains Evaluations Submitted', `${mainsCount} evaluated submission(s)`],
        ['Total Study Time Logged', `${Math.floor((userState.totalMinutesLogged || 0) / 60)}h ${(userState.totalMinutesLogged || 0) % 60}m`],
      ],
      columnWidths: [2.4, 2.2],
    },
  ];

  if (recentExams.length > 0) {
    sections.push({
      kind: 'table',
      heading: 'Recent Level Prelims Gate Scores',
      columns: ['Level', 'Best Score', 'Attempts', 'Status'],
      rows: recentExams.map(({ lvl, rec }) => [
        `Level ${lvl}`,
        `${rec.bestScorePercent}%`,
        String(rec.attempts),
        rec.completed ? 'Cleared (65%+)' : 'In Progress',
      ]),
      columnWidths: [1.3, 1.2, 1, 1.6],
    });
  } else {
    sections.push({
      kind: 'callout',
      title: 'Exam History',
      body: 'No Prelims Gate exams attempted yet. Clear Level 1 Prelims Gate (65%+) to record your first official exam score.',
      tone: 'indigo',
    });
  }

  await exportDocumentPdf({
    filename: `BharatIAS_Progress_Report_${safeRoll}.pdf`,
    eyebrow: 'BHARATIAS OPENDESK · CANDIDATE PROGRESS REPORT',
    title: '730-Level UPSC Mastery & Progress Report',
    meta: [
      { label: 'Candidate Name', value: studentName || 'Aspirant' },
      { label: 'Aspirant Roll ID', value: rollId || 'LOCAL' },
      { label: 'Current Rank', value: syl.currentRankLabel },
      { label: 'Export Date', value: formatTodayDate() },
    ],
    kpis: [
      { label: 'Unlocked Level', value: `Level ${userState.unlockedUpToDay}`, tone: 'indigo' },
      { label: 'Levels Cleared', value: `${syl.completedLevels} / 730`, tone: 'emerald' },
      { label: 'Overall Mastery', value: syl.displayPercentage, tone: 'indigo' },
      { label: 'Active Streak', value: `${userState.studyStreakDays || 0} Days`, tone: 'slate' },
    ],
    sections,
  });
}

export async function exportAnalyticsSummaryPdf(params: {
  displayName: string;
  rollId: string;
  rankName: string;
  levelNumber: number;
  clearedLevels: number;
  totalLevels: number;
  overallPct: string;
  avgAccuracy: string;
  streakDays: number;
  timeLabel: string;
  masterStatus: string;
  subjects: Array<{
    label: string;
    completedUnits: number;
    totalUnits: number;
    exactPercentage: number;
  }>;
}): Promise<void> {
  const safeRoll = params.rollId.replace(/[^a-zA-Z0-9_-]/g, '') || 'ASPIRANT';
  await exportDocumentPdf({
    filename: `BharatIAS_Analytics_Summary_${safeRoll}.pdf`,
    eyebrow: 'BHARATIAS OPENDESK · STUDY ANALYTICS SUMMARY',
    title: 'Weekly Study & Subject Mastery Summary',
    meta: [
      { label: 'Aspirant', value: `${params.displayName} (${params.rollId})` },
      { label: 'Current Standing', value: `${params.rankName} · Level ${params.levelNumber}` },
      { label: 'Master Track', value: params.masterStatus },
      { label: 'Generated On', value: formatTodayDate() },
    ],
    kpis: [
      { label: 'Levels Cleared', value: `${params.clearedLevels} / ${params.totalLevels}`, tone: 'indigo' },
      { label: 'Overall Mastery', value: params.overallPct, tone: 'indigo' },
      { label: 'Gate Accuracy', value: `${params.avgAccuracy}%`, tone: 'emerald' },
      { label: 'Streak & Time', value: `${params.streakDays}d · ${params.timeLabel}`, tone: 'slate' },
    ],
    sections: [
      {
        kind: 'table',
        heading: 'Subject Mastery Breakdown',
        columns: ['Subject', 'Units Completed', 'Target Units', 'Completion %'],
        rows: params.subjects.map((s) => [
          s.label,
          String(s.completedUnits),
          String(s.totalUnits),
          `${Math.round(s.exactPercentage)}%`,
        ]),
        columnWidths: [3, 1.3, 1.3, 1.2],
      },
    ],
  });
}
