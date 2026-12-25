export interface DirectYouTubeLink {
  youtubeVideoId: string;
  startSeconds: number;
  endSeconds: number;
  youtubeUrl: string;
  youtubeEmbedUrl: string;
}

const VALID_YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

export function buildSingleVideoLinks(
  videoId: string,
  startSeconds = 0,
  endSeconds = 1200
): DirectYouTubeLink {
  const safeId = VALID_YOUTUBE_ID_RE.test(videoId) ? videoId : '0U9KDQnIsNk';
  const safeStart = Math.max(0, Math.floor(startSeconds));
  const safeEnd = Math.max(safeStart + 30, Math.floor(endSeconds));
  return {
    youtubeVideoId: safeId,
    startSeconds: safeStart,
    endSeconds: safeEnd,
    youtubeUrl:
      safeStart > 0
        ? `https://www.youtube.com/watch?v=${safeId}&t=${safeStart}s`
        : `https://www.youtube.com/watch?v=${safeId}`,
    youtubeEmbedUrl: `https://www.youtube-nocookie.com/embed/${safeId}?rel=0&start=${safeStart}&end=${safeEnd}`,
  };
}

export function resolveDirectYouTubeLink(channelOrTitle: string): DirectYouTubeLink {
  const s = channelOrTitle.toLowerCase();

  // Polity — Sansad TV Samvidhaan & Drishti IAS / Khan GS Research Centre NCERT lectures
  if (s.includes('samvidhaan') && (s.includes('10') || s.includes('finale') || s.includes('enactment'))) {
    return buildSingleVideoLinks('9MYY4SXEGCE', 120, 2900);
  }
  if (s.includes('samvidhaan') && s.includes('3')) {
    return buildSingleVideoLinks('hQB-yXb4NN4', 45, 760);
  }
  if (s.includes('samvidhaan') && s.includes('4')) {
    return buildSingleVideoLinks('JCgyzXe1cbU', 120, 2800);
  }
  if (s.includes('samvidhaan') && s.includes('2')) {
    return buildSingleVideoLinks('TVz6qKbYBmE', 180, 2700);
  }
  if (s.includes('samvidhaan')) {
    return buildSingleVideoLinks('0U9KDQnIsNk', 120, 2820);
  }
  if (s.includes('writ') || s.includes('32')) {
    return buildSingleVideoLinks('HPK76h1eESs', 60, 1120);
  }
  if (s.includes('19') || s.includes('21') || s.includes('privacy')) {
    return buildSingleVideoLinks('fxr1Rr5wGBM', 120, 2650);
  }
  if (s.includes('14') || s.includes('16') || s.includes('fundamental rights')) {
    return buildSingleVideoLinks('QNddM8fHGe0', 675, 2300);
  }
  if (s.includes('dpsp') || s.includes('directive') || s.includes('51a') || s.includes('368')) {
    return buildSingleVideoLinks('rN_Ljxjgbhk', 246, 1020);
  }
  if (s.includes('election') || s.includes('324')) {
    return buildSingleVideoLinks('fGxKgm21f1I', 197, 2500);
  }
  if (s.includes('president') || s.includes('veto') || s.includes('ordinance')) {
    return buildSingleVideoLinks('DKFEAD295_E', 500, 2250);
  }
  if (s.includes('money bill') || s.includes('110')) {
    return buildSingleVideoLinks('fIYXfBv28RI', 60, 820);
  }
  if (s.includes('parliament') || s.includes('committee') || s.includes('anti-defection')) {
    return buildSingleVideoLinks('UU4_dtXFGic', 300, 4200);
  }
  if (s.includes('supreme court') || s.includes('judiciary') || s.includes('collegium')) {
    return buildSingleVideoLinks('sl7oQ8w4v_0', 120, 2600);
  }
  if (s.includes('73rd') || s.includes('74th') || s.includes('panchayat') || s.includes('pesa')) {
    return buildSingleVideoLinks('861zdM4QUek', 2026, 2820);
  }
  if (s.includes('federal')) {
    return buildSingleVideoLinks('oGQu5nOqHZM', 1351, 2700);
  }
  if (s.includes('khan')) {
    return buildSingleVideoLinks('fxr1Rr5wGBM', 120, 2650);
  }

  // History & Culture — Pratik Nayak & Drishti IAS pure classroom lectures with exact chapters
  if (s.includes('1857') || s.includes('reform')) {
    return buildSingleVideoLinks('IPP9Au0bOu0', 3255, 5250);
  }
  if (s.includes('temple') || s.includes('nagara') || s.includes('dravida') || s.includes('art')) {
    return buildSingleVideoLinks('D1V3v68gKTY', 90, 2800);
  }
  if (s.includes('gandhi') || s.includes('freedom') || s.includes('modern') || s.includes('swadeshi')) {
    return buildSingleVideoLinks('YtCeMJBTI_g', 13129, 15000);
  }
  if (s.includes('chola') || s.includes('vijayanagara') || s.includes('mughal') || s.includes('sultanate')) {
    return buildSingleVideoLinks('p2W0NULQPM8', 6641, 7919);
  }
  if (s.includes('pratik nayak') || s.includes('history') || s.includes('ivc') || s.includes('maurya')) {
    return buildSingleVideoLinks('p2W0NULQPM8', 1132, 3323);
  }

  // Geography — Amit Sengupta NCERT Ch. & Sudarshan Gurjar Mapping lectures
  if (s.includes('interior') || s.includes('seismic')) {
    return buildSingleVideoLinks('OWTWXRbf0w4', 40, 740);
  }
  if (s.includes('plate') || s.includes('continental') || s.includes('ocean')) {
    return buildSingleVideoLinks('DYXtMu-qYs0', 45, 1500);
  }
  if (s.includes('atmosphere') || s.includes('climatology') || s.includes('inversion')) {
    return buildSingleVideoLinks('yIlF8DjXH88', 30, 730);
  }
  if (s.includes('cyclone') || s.includes('circulation') || s.includes('el nino')) {
    return buildSingleVideoLinks('7Z5a0THr8O8', 60, 1650);
  }
  if (s.includes('monsoon')) {
    return buildSingleVideoLinks('c8VxTNwfmzM', 20, 430);
  }
  if (s.includes('pass') || s.includes('himalaya')) {
    return buildSingleVideoLinks('7FDHTZvB2OE', 180, 3600);
  }
  if (s.includes('river') || s.includes('drainage')) {
    return buildSingleVideoLinks('XW9olxf6o_o', 120, 2280);
  }
  if (s.includes('hazard') || s.includes('disaster') || s.includes('ndma') || s.includes('biosphere')) {
    return buildSingleVideoLinks('H-g3uKomf8k', 30, 960);
  }
  if (s.includes('amit sengupta')) {
    return buildSingleVideoLinks('OWTWXRbf0w4', 40, 740);
  }

  // Environment — Sudarshan Gurjar, PMF IAS & Pure Concept Lectures
  if (s.includes('ramsar') || s.includes('wetland')) {
    return buildSingleVideoLinks('P37wUb_dfUk', 120, 3200);
  }
  if (s.includes('forest') || s.includes('fra') || s.includes('gadgil') || s.includes('western ghats')) {
    return buildSingleVideoLinks('PI8_-OhX3Jk', 347, 1524);
  }
  if (s.includes('montreal') || s.includes('kigali') || s.includes('climate') || s.includes('cop')) {
    return buildSingleVideoLinks('cu-an7IXj1I', 168, 1900);
  }
  if (s.includes('wildlife') || s.includes('park') || s.includes('environment') || s.includes('sudarshan')) {
    return buildSingleVideoLinks('hPKwHMdnJz4', 180, 2600);
  }

  // Economy — NCERT Official & Dr. Mrunal Patel (skipping intros & promo segments)
  if (s.includes('1991') || s.includes('lpg') || s.includes('planning')) {
    return buildSingleVideoLinks('40XR0PJwtLE', 180, 3200);
  }
  if (s.includes('gdp') || s.includes('gva') || s.includes('cpi') || s.includes('wpi') || s.includes('inflation')) {
    return buildSingleVideoLinks('cGhUK0lOzrw', 2153, 4100);
  }
  if (s.includes('budget') || s.includes('deficit') || s.includes('frbm')) {
    return buildSingleVideoLinks('q4vBzffGack', 927, 1850);
  }
  if (s.includes('bop') || s.includes('balance of payment')) {
    return buildSingleVideoLinks('oEq9VxPKLqI', 90, 3100);
  }
  if (s.includes('mrunal') || s.includes('monetary') || s.includes('rbi') || s.includes('economy')) {
    return buildSingleVideoLinks('W-fi-w7FADo', 193, 916);
  }

  // Science, IR & Ethics — ISRO Official, NCERT Official / Drishti IAS, Sansad TV, Harvard Justice
  if (s.includes('isro') || s.includes('aditya') || s.includes('pslv') || s.includes('quantum')) {
    return buildSingleVideoLinks('_IcgGYZTXQw', 1900, 3100);
  }
  if (s.includes('crispr') || s.includes('biotech') || s.includes('science')) {
    return buildSingleVideoLinks('pZktkPwM0cU', 1087, 2040);
  }
  if (s.includes('quad') || s.includes('foreign') || s.includes('bimstec') || s.includes('ir')) {
    return buildSingleVideoLinks('epARRdbQaFE', 43, 1260);
  }
  if (s.includes('harvard') || s.includes('sandel') || s.includes('justice') || s.includes('ethics')) {
    return buildSingleVideoLinks('kBdfcR-8hEY', 807, 3010);
  }

  if (s.includes('geography') || s.includes('climate') || s.includes('soil') || s.includes('landform')) {
    return buildSingleVideoLinks('OWTWXRbf0w4', 40, 740);
  }
  if (s.includes('ecology') || s.includes('biodiversity') || s.includes('conservation')) {
    return buildSingleVideoLinks('hPKwHMdnJz4', 180, 2600);
  }
  if (s.includes('fiscal') || s.includes('bank') || s.includes('trade') || s.includes('agri')) {
    return buildSingleVideoLinks('W-fi-w7FADo', 193, 916);
  }
  if (s.includes('ethics') || s.includes('integrity') || s.includes('society')) {
    return buildSingleVideoLinks('kBdfcR-8hEY', 807, 3010);
  }
  if (s.includes('tech') || s.includes('cyber') || s.includes('security') || s.includes('defense')) {
    return buildSingleVideoLinks('_IcgGYZTXQw', 1900, 3100);
  }

  return buildSingleVideoLinks('0U9KDQnIsNk', 120, 2820);
}
