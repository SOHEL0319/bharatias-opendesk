import { CanonicalLevelRecord, MapLayerId, RotationSubjectUnit } from '../types/curriculum';
import { selectQuestionsForMicroUnits } from './quizzes/questionSelector';
import { getRankForLevel } from './rankSystem';
import { getWeeklyRotationForDay } from './weeklyRotationEngine';

function getPhaseMetadata(day: number): { phase: 1 | 2 | 3 | 4; phaseName: string } {
  if (day <= 180) return { phase: 1, phaseName: 'Phase 1: NCERT & Visual Foundation' };
  if (day <= 420) return { phase: 2, phaseName: 'Phase 2: Standard Books & Optional Core' };
  if (day <= 570) return { phase: 3, phaseName: 'Phase 3: Mains Mastery, Ethics, IR & Policy Reports' };
  return { phase: 4, phaseName: 'Phase 4: Prelims Intensive Mocks, CSAT & 3x Revision' };
}

function resolveMapTargetForUnit(unit: RotationSubjectUnit): {
  mapLayer: MapLayerId;
  mapTask: string;
} {
  const tf = unit.topicFocus.toLowerCase();
  if (unit.subject === 'History & Culture') {
    if (tf.includes('ivc') || tf.includes('vedic') || tf.includes('jainism') || tf.includes('mahajanapadas')) {
      return {
        mapLayer: tf.includes('mahajanapadas') ? 'historical-maurya' : 'historical-ivc',
        mapTask: `Trace key archaeological & historical centres for "${unit.topicFocus}" on the Historical Atlas.`,
      };
    }
    if (tf.includes('gupta') || tf.includes('temple') || tf.includes('chola')) {
      return {
        mapLayer: 'historical-gupta',
        mapTask: `Locate temple architecture hubs, ports & classical centres for "${unit.topicFocus}".`,
      };
    }
    if (tf.includes('1857') || tf.includes('swadeshi')) {
      return {
        mapLayer: 'historical-freedom',
        mapTask: `Trace nationalist & 1857 centres for "${unit.topicFocus}" on the Freedom Struggle Map.`,
      };
    }
    return {
      mapLayer: 'historical-mughal',
      mapTask: `Explore regional territorial developments linked to "${unit.topicFocus}".`,
    };
  }

  if (unit.subject === 'Geography') {
    if (tf.includes('cyclones') || tf.includes('interior') || tf.includes('plate') || tf.includes('atmosphere')) {
      return {
        mapLayer: 'world-geopolitics',
        mapTask: `Inspect global tectonic belts, ocean currents & straits linked to "${unit.topicFocus}".`,
      };
    }
    return {
      mapLayer: 'india-physical',
      mapTask: `Examine Himalayan ranges, drainage basins, soils & Biosphere Reserves for "${unit.topicFocus}".`,
    };
  }

  if (unit.subject === 'Environment & Ecology') {
    return {
      mapLayer: 'india-physical',
      mapTask: `Locate National Parks, Ramsar Wetlands, Western Ghats & Biodiversity Hotspots for "${unit.topicFocus}".`,
    };
  }

  if (unit.subject === 'Science, IR & Ethics') {
    if (
      tf.includes('foreign policy') ||
      tf.includes('chabahar') ||
      tf.includes('imec') ||
      tf.includes('quad') ||
      tf.includes('brics') ||
      tf.includes('sco') ||
      tf.includes('india-us') ||
      tf.includes('nuclear doctrine') ||
      tf.includes('diaspora') ||
      tf.includes('unsc') ||
      tf.includes('g20') ||
      tf.includes('indo-pacific')
    ) {
      return {
        mapLayer: 'world-geopolitics',
        mapTask: `Trace Chabahar, INSTC, IMEC corridors & Indo-Pacific groupings for "${unit.topicFocus}".`,
      };
    }
    return {
      mapLayer: 'india-political',
      mapTask: `Review national governance, border architecture & statutory coverage for "${unit.topicFocus}".`,
    };
  }

  return {
    mapLayer: 'india-political',
    mapTask: `Inspect Indian States, Parliamentary representation & fiscal/federal zones linked to "${unit.topicFocus}".`,
  };
}

function resolveResearchPaperId(unit: RotationSubjectUnit): string | undefined {
  const tf = unit.topicFocus.toLowerCase();
  if (tf.includes('federalism') || tf.includes('sarkaria')) return 'sarkaria-commission';
  if (tf.includes('ethics') || tf.includes('2nd arc') || tf.includes('pesa')) return 'second-arc-ethics';
  if (tf.includes('gadgil') || tf.includes('kasturirangan')) return 'gadgil-kasturirangan';
  if (tf.includes('panchamrit') || tf.includes('montreal')) return 'ipcc-panchamrit';
  if (tf.includes('dpdp') || tf.includes('bns') || tf.includes('law comm')) return 'malimath-srikrishna';
  if (tf.includes('msp') || tf.includes('swaminathan')) return 'swaminathan';
  if (tf.includes('budget') || tf.includes('frbm')) return 'economic-survey';
  if (tf.includes('niti aayog') || tf.includes('mpi')) return 'niti-aayog';
  return undefined;
}

/**
 * Single Source of Truth Level Projector:
 * Derives Level header, GS Paper, Slots 1-4, 3 reading cards, and 30 topic-locked MCQs
 * deterministically from the Level's canonical 3 assigned units.
 */
export function buildCanonicalDayCurriculum(dayNumber: number): CanonicalLevelRecord {
  const day = Math.max(1, Math.min(730, Math.floor(dayNumber)));
  const rotation = getWeeklyRotationForDay(day);
  const { phase, phaseName } = getPhaseMetadata(day);
  const rank = getRankForLevel(day);

  const units = rotation.rotationSubjects;
  // Rotate anchor cleanly across [0, 1, 2] within Group A & Group B cycles so every subject leads evenly
  const anchorIdx = Math.floor((day - 1) / 2) % Math.max(1, units.length);
  const anchorUnit = units[anchorIdx] ?? units[0];
  const companions = units.filter((_, i) => i !== anchorIdx);
  const assignedUnitIds: [string, string, string] = [
    units[0]?.unitId ?? `u_${day}_1`,
    units[1]?.unitId ?? `u_${day}_2`,
    units[2]?.unitId ?? `u_${day}_3`,
  ];

  const { mapLayer, mapTask } = resolveMapTargetForUnit(anchorUnit);
  const researchPaperLinkId = resolveResearchPaperId(anchorUnit);
  const companionNames = companions.map((u) => u.subject).join(' & ');

  return {
    day,
    weekNumber: rotation.weekNumber,
    rankTierId: rank.id as 'gold' | 'platinum' | 'diamond' | 'heroic',
    rotationGroup: rotation.rotationGroup,
    assignedUnitIds,
    anchorUnitId: anchorUnit.unitId,
    rotationSubjects: units,
    totalDailyPages: rotation.totalDailyPages,
    phase,
    phaseName,
    gsPaper: anchorUnit.gsPaper,
    subject: `${anchorUnit.subject} (+ ${companionNames})`,
    topicTitle: `${anchorUnit.topicFocus} — ${companionNames}`,
    isSundayConsolidation: false,
    targetMinutes: 180,
    slots: {
      editorial45m: {
        headline: `${anchorUnit.subject} Policy Brief: ${anchorUnit.topicFocus}`,
        brief: `${anchorUnit.shortNotes.plainEnglishSummary} Integrated daily rotation also covers ${companions
          .map((c) => `${c.subject} (${c.topicFocus})`)
          .join(' and ')}.`,
        pibPrsNote: `${rank.name} • ${phaseName} • Aligned GS Focus: ${anchorUnit.gsPaper}. Anchor Trap: ${anchorUnit.shortNotes.prelimsTrapNote}`,
        mainsTakeaways: [
          anchorUnit.shortNotes.crispRevisionBullets[0] ?? `Master statutory anchors of ${anchorUnit.topicFocus}.`,
          anchorUnit.shortNotes.crispRevisionBullets[1] ?? `Integrate empirical examples across ${anchorUnit.freeBookChapter}.`,
          `Analogy Hook: ${anchorUnit.shortNotes.everydayAnalogy}`,
        ],
      },
      staticBook90m: {
        bookTitle: units.map((u) => u.freeBookChapter).join(' • '),
        chapterAndPages: `${units
          .map((u) => `${u.subject} (${u.pageRange}, ${u.pageCount}p)`)
          .join(' + ')} — Total: ${rotation.totalDailyPages} Pages`,
        freeSourceLabel: `${anchorUnit.freeBookChapter} + Integrated NCERT / Official Portals`,
        freeSourceUrl: anchorUnit.freeSourceUrl,
        keyConcepts: units.flatMap((u) => u.subheadings.map((sh) => `${u.subject}: ${sh}`)),
        researchPaperLinkId,
      },
      visualVideoAndMap30m: {
        youtubeTitle: anchorUnit.youtubeTitle,
        channel: anchorUnit.youtubeChannel,
        youtubeVideoId: anchorUnit.youtubeVideoId,
        startSeconds: anchorUnit.startSeconds,
        endSeconds: anchorUnit.endSeconds,
        youtubeUrl: anchorUnit.youtubeUrl,
        youtubeEmbedUrl: anchorUnit.youtubeEmbedUrl,
        whyVisual: anchorUnit.shortNotes.everydayAnalogy,
        checkpoints: [
          { time: '04:00', label: anchorUnit.subheadings[0] ?? anchorUnit.topicFocus },
          {
            time: '12:00',
            label: anchorUnit.subheadings[1] ?? anchorUnit.shortNotes.keyTermsGlossary[0]?.term ?? 'Core Mechanisms',
          },
          { time: '22:00', label: `Prelims Trap Check: ${anchorUnit.shortNotes.keyTermsGlossary[0]?.term ?? anchorUnit.gsPaper}` },
        ],
        mapLayer,
        mapTask,
      },
      quizAndMains15m: {
        passThresholdPercent: 65,
        mainsPrompt: `Analyze the institutional significance and Prelims-to-Mains policy linkages of "${anchorUnit.topicFocus}" (${anchorUnit.gsPaper}) with concrete examples from ${anchorUnit.freeBookChapter}. (150 words)`,
        mainsApproachHints: [
          `Introduction: Define the core scope of ${anchorUnit.topicFocus} and name its primary constitutional/conceptual anchor.`,
          `Body: Synthesize "${anchorUnit.subheadings[0]}" and "${anchorUnit.subheadings[1] ?? anchorUnit.topicFocus}" with verified facts.`,
          `Conclusion: Connect to balanced UPSC governance, ecological, or administrative Way Forward.`,
        ],
      },
    },
    quizQuestions: selectQuestionsForMicroUnits(day, units),
  };
}
