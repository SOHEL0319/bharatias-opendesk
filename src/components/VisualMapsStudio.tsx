import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  Compass,
  Crosshair,
  ExternalLink,
  Globe2,
  History,
  Layers,
  MapPin,
  Mountain,
  Search,
  Trees,
  Waves,
} from 'lucide-react';
import {
  ATLAS_LEADERS_LAST_UPDATED,
  INDIA_STATES_AND_UTS,
  IndiaStateInfo,
} from '../data/indiaStatesData';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { PARTNER_VIEW_TITLES } from '../utils/specialMode';
import {
  AtlasLeaderOverride,
  fetchAtlasLeaderOverrides,
  hasLiveOverrideForCountry,
  hasLiveOverrideForState,
  mergeIndiaStateWithOverride,
  mergeWorldCountryWithOverride,
  readCachedAtlasLeaders,
} from '../services/atlasLeadersService';
import osmProtectedAreasRaw from '../data/indiaProtectedAreas.json';
import {
  HISTORICAL_ERAS,
  HistoricalEraConfig,
  HistoricalSitePin,
  INDIA_MOUNTAINS_PASSES,
  INDIA_PROTECTED_AREAS,
  INDIA_RIVERS,
  MARITIME_CHOKEPOINTS,
  MaritimeChokepoint,
  PhysicalRiver,
  RiverTributary,
  WORLD_COUNTRIES,
  WorldCountryProfile,
} from '../data/mapsLayersData';
import {
  CURATED_PARK_COORDS,
  haversineDistanceKm,
  HISTORICAL_GEO_DATA,
  INDIA_PHYSIOGRAPHIC_REGIONS,
  INDIA_RIVER_COORDS,
  INDIA_STATE_CENTERS,
  MARITIME_CHOKEPOINT_COORDS,
  MOUNTAIN_GEO_COORDS,
  PhysiographicDivision,
  RIVER_TERMINALS,
  WORLD_COUNTRY_CENTERS,
  WORLD_GROUPING_FILTERS,
} from '../data/realGeoCoordinates';
import { MapLayerId } from '../types/curriculum';
import {
  KEY_PARTNER_IDS,
  SovereignNationEntry,
  WORLD_SOVEREIGN_DIRECTORY,
  WorldContinent,
} from '../data/worldGazetteer';
import { sanitizeHttpsUrl } from '../utils/security';
import { useOptionalAppHistory } from '../hooks/useAppHistory';
import {
  LeafletGisCanvas,
  MapBaseLayerId,
  OsmProtectedAreaPin,
  PhysicalSubMode,
  WorldGroupingFilterId,
} from './LeafletGisCanvas';

const OSM_PROTECTED_AREAS = osmProtectedAreasRaw as OsmProtectedAreaPin[];

interface VisualMapsStudioProps {
  initialLayer?: MapLayerId;
  activeTaskPrompt?: string;
  darkMode: boolean;
}

type StudioTab = 'india-political' | 'india-physical' | 'historical-eras' | 'world-geopolitics';

interface QuizTarget {
  label: string;
  hint: string;
  latLon: [number, number];
  thresholdKm: number;
}

function mapLayerIdToTab(layer?: MapLayerId): { tab: StudioTab; eraId?: HistoricalEraConfig['id'] } {
  if (!layer || layer === 'india-political') return { tab: 'india-political' };
  if (layer === 'india-physical') return { tab: 'india-physical' };
  if (layer === 'world-geopolitics') return { tab: 'world-geopolitics' };
  if (layer === 'india-historical-1947') return { tab: 'historical-eras', eraId: 'historical-freedom' };
  return { tab: 'historical-eras', eraId: layer as HistoricalEraConfig['id'] };
}

export function VisualMapsStudio({ initialLayer, activeTaskPrompt, darkMode }: VisualMapsStudioProps) {
  const partnerActive = useSpecialPartnerMode();
  const initialMapped = mapLayerIdToTab(initialLayer);
  const [activeTab, setActiveTab] = useState<StudioTab>(initialMapped.tab);
  const [baseLayer, setBaseLayer] = useState<MapBaseLayerId>('political');
  const [tileFallbackLayer, setTileFallbackLayer] = useState<string | null>(null);
  const appHistory = useOptionalAppHistory();

  useEffect(() => {
    if (!appHistory) return;
    const unsubTab = appHistory.registerTabHandler('maps', (nextTab) => {
      if (
        nextTab === 'india-political' ||
        nextTab === 'india-physical' ||
        nextTab === 'historical-eras' ||
        nextTab === 'world-geopolitics'
      ) {
        setActiveTab(nextTab);
      }
    });
    const unsubQuiz = appHistory.registerModalHandler('map_briefing', () => {
      setPinQuizActive(false);
    });
    return () => {
      unsubTab();
      unsubQuiz();
    };
  }, [appHistory]);

  const handleTileFallbackChange = useCallback(
    (active: boolean, layerLabel?: string | null) => {
      setTileFallbackLayer(active ? layerLabel || 'External Map Tiles' : null);
    },
    [],
  );

  // Live Firestore atlas_leaders overrides (cached 24h in localStorage)
  const [atlasOverrides, setAtlasOverrides] = useState<Record<string, AtlasLeaderOverride>>(() =>
    readCachedAtlasLeaders(),
  );

  useEffect(() => {
    let active = true;
    void fetchAtlasLeaderOverrides().then((overrides) => {
      if (active && Object.keys(overrides).length > 0) {
        setAtlasOverrides(overrides);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const enrichedStates = useMemo(
    () => INDIA_STATES_AND_UTS.map((st) => mergeIndiaStateWithOverride(st, atlasOverrides)),
    [atlasOverrides],
  );

  const enrichedWorldCountries = useMemo(
    () => WORLD_COUNTRIES.map((wc) => mergeWorldCountryWithOverride(wc, atlasOverrides)),
    [atlasOverrides],
  );

  // India Political state
  const [selectedStateId, setSelectedStateId] = useState<string>(INDIA_STATES_AND_UTS[0].id);
  const selectedState = useMemo(
    () => enrichedStates.find((st) => st.id === selectedStateId) ?? enrichedStates[0],
    [enrichedStates, selectedStateId],
  );
  const [stateSearch, setStateSearch] = useState('');
  const [flyToStateSeq, setFlyToStateSeq] = useState(0);

  // India Physical Exclusive Segmented Mode (Rivers | Mountains | Plateaus | Plains | Protected Areas)
  const [physicalSubMode, setPhysicalSubMode] = useState<PhysicalSubMode>('rivers');
  const [osmParkSearch, setOsmParkSearch] = useState('');
  const [flyToPhysicalSeq, setFlyToPhysicalSeq] = useState(0);
  const [selectedPhysicalKind, setSelectedPhysicalKind] = useState<'river' | 'osm-park' | 'physiography'>('river');
  const [selectedRiver, setSelectedRiver] = useState<PhysicalRiver>(INDIA_RIVERS[1]); // Ganga default
  const [selectedTributary, setSelectedTributary] = useState<RiverTributary | null>(null);
  const [flyToTributarySeq, setFlyToTributarySeq] = useState(0);
  const [selectedPhysio, setSelectedPhysio] = useState<PhysiographicDivision>(INDIA_PHYSIOGRAPHIC_REGIONS[0]);
  const [selectedOsmPark, setSelectedOsmPark] = useState<OsmProtectedAreaPin | null>(
    OSM_PROTECTED_AREAS[0] ?? null,
  );

  // World Geopolitics state
  const [worldGroupFilter, setWorldGroupFilter] = useState<WorldGroupingFilterId>('ALL');
  const [worldFocusType, setWorldFocusType] = useState<'country' | 'chokepoint'>('country');
  const [rawSelectedCountry, setRawSelectedCountry] = useState<WorldCountryProfile>(
    WORLD_COUNTRIES.find((c) => c.id === 'india') ?? WORLD_COUNTRIES[0],
  );
  const selectedCountry = useMemo(
    () => mergeWorldCountryWithOverride(rawSelectedCountry, atlasOverrides),
    [rawSelectedCountry, atlasOverrides],
  );
  const [countrySearch, setCountrySearch] = useState('');
  const [continentFilter, setContinentFilter] = useState<'ALL' | WorldContinent>('ALL');
  const [selectedChokepoint, setSelectedChokepoint] = useState<MaritimeChokepoint>(MARITIME_CHOKEPOINTS[4]);
  const [flyToWorldSeq, setFlyToWorldSeq] = useState(0);

  const keyPartnerNations = useMemo(
    () =>
      KEY_PARTNER_IDS.map((id) => WORLD_SOVEREIGN_DIRECTORY.find((entry) => entry.id === id)).filter(
        (entry): entry is SovereignNationEntry => Boolean(entry),
      ),
    [],
  );

  const filteredSovereignNations = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return WORLD_SOVEREIGN_DIRECTORY.filter((entry) => {
      if (continentFilter !== 'ALL' && entry.continent !== continentFilter) return false;
      if (!q) return true;
      return (
        entry.displayLabel.toLowerCase().includes(q) ||
        entry.name.toLowerCase().includes(q) ||
        entry.capital.toLowerCase().includes(q) ||
        entry.region.toLowerCase().includes(q) ||
        entry.continent.toLowerCase().includes(q) ||
        entry.profile.indiaBilateral.groupings.some((g) => g.toLowerCase().includes(q))
      );
    });
  }, [countrySearch, continentFilter]);

  // Historical Empires state
  const initialEra =
    HISTORICAL_ERAS.find((e) => e.id === initialMapped.eraId) ?? HISTORICAL_ERAS[1];
  const [activeEra, setActiveEra] = useState<HistoricalEraConfig>(initialEra);
  const [selectedHistoricalSite, setSelectedHistoricalSite] = useState<HistoricalSitePin>(initialEra.sites[0]);
  const [flyToHistoricalSeq, setFlyToHistoricalSeq] = useState(0);

  // Pin-Drop Quiz Mode (real geodesic Haversine distance)
  const [pinQuizActive, setPinQuizActive] = useState(false);
  const [quizTarget, setQuizTarget] = useState<QuizTarget | null>(null);
  const [quizGuess, setQuizGuess] = useState<[number, number] | null>(null);
  const [quizResult, setQuizResult] = useState<{
    correct: boolean;
    distanceKm: number;
    message: string;
  } | null>(null);
  const [quizScore, setQuizScore] = useState({ hits: 0, attempts: 0 });

  const filteredStates = useMemo(() => {
    const q = stateSearch.trim().toLowerCase();
    if (!q) return enrichedStates;
    return enrichedStates.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.capitals.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q),
    );
  }, [stateSearch, enrichedStates]);

  const filteredOsmParks = useMemo(() => {
    const q = osmParkSearch.trim().toLowerCase();
    if (!q) return OSM_PROTECTED_AREAS;
    return OSM_PROTECTED_AREAS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.state.toLowerCase().includes(q) ||
        p.designation.toLowerCase().includes(q),
    );
  }, [osmParkSearch]);

  function handleSelectStateFromSidebar(st: IndiaStateInfo) {
    setSelectedStateId(st.id);
    setFlyToStateSeq((n) => n + 1);
    appHistory?.openPanel('map_briefing', () => setSelectedTributary(null));
  }

  function handleSelectOsmPark(park: OsmProtectedAreaPin, fly = true) {
    setSelectedOsmPark(park);
    setSelectedPhysicalKind('osm-park');
    if (fly) {
      setFlyToPhysicalSeq((n) => n + 1);
      appHistory?.openPanel('map_briefing', () => setSelectedTributary(null));
    }
  }

  function handleSelectRiver(river: PhysicalRiver, fly = true) {
    setSelectedRiver(river);
    setSelectedTributary(null);
    setSelectedPhysicalKind('river');
    if (fly) {
      setFlyToPhysicalSeq((n) => n + 1);
      appHistory?.openPanel('map_briefing', () => setSelectedTributary(null));
    }
  }

  function handleSelectTributaryChip(trib: RiverTributary) {
    setSelectedPhysicalKind('river');
    setSelectedTributary(trib);
    setFlyToTributarySeq((n) => n + 1);
    appHistory?.openPanel('map_briefing', () => setSelectedTributary(null));
  }

  function handleSelectPhysio(region: PhysiographicDivision, fly = true) {
    setSelectedPhysio(region);
    setSelectedPhysicalKind('physiography');
    if (fly) {
      setFlyToPhysicalSeq((n) => n + 1);
      appHistory?.openPanel('map_briefing', () => setSelectedTributary(null));
    }
  }

  function handleSwitchPhysicalSubMode(mode: PhysicalSubMode) {
    setPhysicalSubMode(mode);
    if (mode === 'rivers') {
      setSelectedTributary(null);
      setSelectedPhysicalKind('river');
    } else if (mode === 'protected-areas') {
      setSelectedPhysicalKind('osm-park');
    } else {
      const cat = mode === 'mountains' ? 'mountain' : mode === 'plateaus' ? 'plateau' : 'plain';
      const firstMatch = INDIA_PHYSIOGRAPHIC_REGIONS.find((r) => r.category === cat);
      if (firstMatch) setSelectedPhysio(firstMatch);
      setSelectedPhysicalKind('physiography');
    }
  }

  function handleSelectCountry(country: WorldCountryProfile, fly = true) {
    setRawSelectedCountry(country);
    setWorldFocusType('country');
    if (fly) {
      setFlyToWorldSeq((n) => n + 1);
      appHistory?.openPanel('map_briefing', () => setSelectedTributary(null));
    }
  }

  function handleSelectChokepoint(cp: MaritimeChokepoint, fly = true) {
    setSelectedChokepoint(cp);
    setWorldFocusType('chokepoint');
    if (fly) {
      setFlyToWorldSeq((n) => n + 1);
      appHistory?.openPanel('map_briefing', () => setSelectedTributary(null));
    }
  }

  function pickNextQuizTarget(tab: StudioTab = activeTab): QuizTarget {
    if (tab === 'india-political') {
      const candidate = INDIA_STATES_AND_UTS[Math.floor(Math.random() * INDIA_STATES_AND_UTS.length)];
      const center = INDIA_STATE_CENTERS[candidate.id] ?? [22.4, 79.0];
      return {
        label: candidate.name,
        hint: `Capital: ${candidate.capitals} • ${candidate.type}`,
        latLon: center,
        thresholdKm: 260,
      };
    }

    if (tab === 'india-physical') {
      const roll = Math.random();
      if (roll < 0.35) {
        const park = INDIA_PROTECTED_AREAS[Math.floor(Math.random() * INDIA_PROTECTED_AREAS.length)];
        const coords = CURATED_PARK_COORDS[park.id] ?? [22.4, 79.0];
        return {
          label: park.name,
          hint: `${park.category} in ${park.state}`,
          latLon: coords,
          thresholdKm: 220,
        };
      }
      if (roll < 0.68) {
        const mtn = INDIA_MOUNTAINS_PASSES[Math.floor(Math.random() * INDIA_MOUNTAINS_PASSES.length)];
        const coords = MOUNTAIN_GEO_COORDS[mtn.id];
        return {
          label: mtn.name,
          hint: `${mtn.kind} — ${mtn.location}`,
          latLon: coords ? [coords.lat, coords.lon] : [34.2, 77.6],
          thresholdKm: 260,
        };
      }
      const riverPool = INDIA_RIVERS.filter((r) => INDIA_RIVER_COORDS[r.id]);
      const river = riverPool[Math.floor(Math.random() * riverPool.length)];
      const coords = INDIA_RIVER_COORDS[river.id];
      const mid = coords[Math.floor(coords.length / 2)];
      return {
        label: river.name,
        hint: `${river.basin} River • Origin: ${river.origin}`,
        latLon: mid,
        thresholdKm: 320,
      };
    }

    if (tab === 'world-geopolitics') {
      const pickCp = Math.random() > 0.5;
      if (pickCp) {
        const cp = MARITIME_CHOKEPOINTS[Math.floor(Math.random() * MARITIME_CHOKEPOINTS.length)];
        const coords = MARITIME_CHOKEPOINT_COORDS[cp.id];
        return {
          label: cp.name,
          hint: `${cp.kind} — ${cp.connects}`,
          latLon: coords ? [coords.lat, coords.lon] : [26.56, 56.25],
          thresholdKm: 750,
        };
      }
      const country = WORLD_COUNTRIES[Math.floor(Math.random() * WORLD_COUNTRIES.length)];
      const center = WORLD_COUNTRY_CENTERS[country.id] ?? [20, 78];
      return {
        label: country.name,
        hint: `Region: ${country.region} • Capital: ${country.capital}`,
        latLon: center,
        thresholdKm: 1100,
      };
    }

    const sites = activeEra.sites;
    const site = sites[Math.floor(Math.random() * sites.length)];
    const eraGeo = HISTORICAL_GEO_DATA[activeEra.id];
    const coords = eraGeo?.sites[site.id] ?? [26.0, 78.0];
    return {
      label: site.name,
      hint: `${activeEra.title} • ${site.role}`,
      latLon: coords,
      thresholdKm: 240,
    };
  }

  function startQuiz() {
    setPinQuizActive(true);
    setQuizGuess(null);
    setQuizResult(null);
    setQuizTarget(pickNextQuizTarget(activeTab));
    appHistory?.openModal('map_briefing', () => setPinQuizActive(false));
  }

  function handlePinQuizMapClick(lat: number, lon: number) {
    if (!pinQuizActive || !quizTarget) return;
    const guess: [number, number] = [lat, lon];
    const dist = Math.round(haversineDistanceKm(guess, quizTarget.latLon));
    const isHit = dist <= quizTarget.thresholdKm;

    setQuizGuess(guess);
    setQuizResult({
      correct: isHit,
      distanceKm: dist,
      message: isHit
        ? `Bullseye! Pin dropped ${dist} km from ${quizTarget.label}.`
        : `Off by ${dist} km. Green pin marks exact coordinates of ${quizTarget.label}.`,
    });
    setQuizScore((prev) => ({
      hits: prev.hits + (isHit ? 1 : 0),
      attempts: prev.attempts + 1,
    }));
  }

  function handleSwitchTab(tab: StudioTab) {
    setActiveTab(tab);
    appHistory?.pushTab(tab);
    if (tab === 'historical-eras') {
      setBaseLayer('political');
    }
    if (pinQuizActive) {
      setQuizGuess(null);
      setQuizResult(null);
      setQuizTarget(pickNextQuizTarget(tab));
    }
  }

  const cardBg = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200/80 text-slate-900';
  const subCardBg = darkMode
    ? 'bg-slate-800/80 border-slate-700/80 text-slate-200'
    : 'bg-slate-50/80 border-slate-200/80 text-slate-900';
  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-600';

  return (
    <div className="space-y-4">
      {/* Executive Atlas Command Header */}
      <div className={`border p-4 shadow-xs sm:p-5 ${partnerActive ? 'partner-glass-card rounded-3xl ' : 'rounded-2xl '}${cardBg}`}>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-mono-code font-semibold uppercase tracking-wider ${
                  partnerActive
                    ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-500/30'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30'
                }`}
              >
                {partnerActive ? 'FOR MRS NAZIYA' : 'LBSNAA GIS ATLAS'}
              </span>
              <h2 className="font-editorial text-lg font-bold tracking-tight">
                {partnerActive
                  ? `${PARTNER_VIEW_TITLES.maps} · Interactive Cartography Studio`
                  : 'Interactive GeoJSON Cartography & Prelims Mapping Studio'}
              </h2>
            </div>
            <p className={`text-xs mt-1 ${mutedText}`}>
              Real WGS-84 state &amp; national boundaries (28 States + 8 UTs with complete J&amp;K and Ladakh),
              9 major river basins, 107 OSM protected areas, historical empires &amp; global corridors.
            </p>
            {activeTaskPrompt && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                <Compass className="w-3.5 h-3.5 shrink-0" />
                Active Level Task: {activeTaskPrompt}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {pinQuizActive ? (
              <>
                <span className="font-mono-code text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  Score: {quizScore.hits}/{quizScore.attempts}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setQuizGuess(null);
                    setQuizResult(null);
                    setQuizTarget(pickNextQuizTarget(activeTab));
                  }}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-xs hover:bg-indigo-700 transition-colors"
                >
                  Next Target
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPinQuizActive(false);
                    appHistory?.closeModal('map_briefing');
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Exit Quiz
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={startQuiz}
                className={`inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors sm:w-auto ${
                  partnerActive
                    ? 'partner-hero-cta rounded-2xl'
                    : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                Pin-Drop Prelims Quiz
              </button>
            )}
          </div>
        </div>

        {/* 4 Studio Layer Tabs */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200/80 dark:border-slate-800 pt-3">
          {[
            { id: 'india-political' as StudioTab, label: 'India Political (36)', icon: MapPin },
            { id: 'india-physical' as StudioTab, label: 'India Physical & 107 Parks', icon: Mountain },
            { id: 'historical-eras' as StudioTab, label: 'Historical Empires', icon: History },
            { id: 'world-geopolitics' as StudioTab, label: 'World Geopolitics', icon: Globe2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSwitchTab(tab.id)}
                className={`inline-flex min-h-[42px] items-center gap-1.5 border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  partnerActive ? 'rounded-2xl' : 'rounded-xl'
                } ${
                  active
                    ? partnerActive
                      ? 'partner-hero-cta border-transparent text-white shadow-xs'
                      : 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : darkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:border-indigo-500/50'
                      : partnerActive
                        ? 'bg-white/90 border-rose-200/75 text-slate-700 hover:bg-rose-50/60 hover:border-rose-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 hover:border-indigo-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Exclusive 5-Button Segmented Physical Feature Selector */}
        {activeTab === 'india-physical' && (
          <div className="mt-3 inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 p-1">
            {[
              { id: 'rivers' as PhysicalSubMode, label: 'Rivers (9 Systems)', icon: Waves },
              { id: 'mountains' as PhysicalSubMode, label: 'Mountains & Hills (7)', icon: Mountain },
              { id: 'plateaus' as PhysicalSubMode, label: 'Plateaus (4)', icon: Compass },
              { id: 'plains' as PhysicalSubMode, label: 'Plains (4)', icon: Layers },
              { id: 'protected-areas' as PhysicalSubMode, label: 'Protected Areas (107)', icon: Trees },
            ].map((mode) => {
              const Icon = mode.icon;
              const active = physicalSubMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleSwitchPhysicalSubMode(mode.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-indigo-50/60 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {mode.label}
                </button>
              );
            })}
          </div>
        )}

        {activeTab === 'historical-eras' && (
          <div className="mt-3 flex flex-wrap gap-1.5 w-full">
            {HISTORICAL_ERAS.map((era) => {
              const active = activeEra.id === era.id;
              return (
                <button
                  key={era.id}
                  type="button"
                  onClick={() => {
                    setActiveEra(era);
                    setSelectedHistoricalSite(era.sites[0]);
                    setBaseLayer('political');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {era.title}
                </button>
              );
            })}
          </div>
        )}

        {activeTab === 'world-geopolitics' && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={`text-xs font-semibold ${mutedText}`}>Highlight Multilateral Bloc / Corridor:</span>
            {WORLD_GROUPING_FILTERS.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => setWorldGroupFilter(group.id)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold border transition-colors ${
                  worldGroupFilter === group.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {group.label}
              </button>
            ))}
          </div>
        )}

        {/* Active Pin-Drop Quiz Prompt */}
        {pinQuizActive && quizTarget && (
          <div className="mt-3 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-950/30 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                Pin-Drop Target: {quizTarget.label}
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                Click directly on the Leaflet map where this location lies. ({quizTarget.hint})
              </p>
            </div>
            {quizResult && (
              <div
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  quizResult.correct
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-700 dark:text-emerald-300'
                    : 'bg-red-50 border-red-300 text-red-800 dark:bg-red-950/40 dark:border-red-700 dark:text-red-300'
                }`}
              >
                {quizResult.message}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Split Workspace: Left Interactive Leaflet Map | Right Executive UPSC Dossier */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-7 space-y-2">
          <LeafletGisCanvas
            activeTab={activeTab}
            baseLayer={baseLayer}
            onBaseLayerChange={setBaseLayer}
            darkMode={darkMode}
            states={enrichedStates}
            selectedStateId={selectedState.id}
            flyToStateSeq={flyToStateSeq}
            onSelectState={(st) => setSelectedStateId(st.id)}
            physicalSubMode={physicalSubMode}
            rivers={INDIA_RIVERS}
            selectedRiverId={selectedRiver.id}
            onSelectRiver={(r) => handleSelectRiver(r, false)}
            selectedTributaryName={selectedTributary?.name ?? null}
            onSelectTributary={(trib) => setSelectedTributary(trib)}
            flyToTributarySeq={flyToTributarySeq}
            onResetSelection={() => setSelectedTributary(null)}
            osmParks={filteredOsmParks}
            selectedOsmParkId={selectedOsmPark?.id ?? ''}
            flyToPhysicalSeq={flyToPhysicalSeq}
            onSelectOsmPark={(p) => handleSelectOsmPark(p, false)}
            selectedPhysioId={selectedPhysio.id}
            selectedPhysicalKind={selectedPhysicalKind}
            onSelectPhysio={(region) => handleSelectPhysio(region, false)}
            activeEra={activeEra}
            selectedSiteId={selectedHistoricalSite.id}
            flyToHistoricalSeq={flyToHistoricalSeq}
            onSelectSite={(site) => setSelectedHistoricalSite(site)}
            worldCountries={enrichedWorldCountries}
            worldFocusType={worldFocusType}
            selectedCountryId={selectedCountry.id}
            worldGroupFilter={worldGroupFilter}
            onSelectCountry={(c) => handleSelectCountry(c, false)}
            chokepoints={MARITIME_CHOKEPOINTS}
            selectedChokepointId={selectedChokepoint.id}
            flyToWorldSeq={flyToWorldSeq}
            onSelectChokepoint={(cp) => handleSelectChokepoint(cp, false)}
            pinQuizActive={pinQuizActive}
            pinQuizShowAnswer={Boolean(quizResult)}
            pinQuizTargetLatLon={quizTarget?.latLon ?? null}
            pinQuizGuessLatLon={quizGuess}
            onPinQuizMapClick={handlePinQuizMapClick}
            onTileFallbackChange={handleTileFallbackChange}
          />
          {tileFallbackLayer && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              <span>
                <strong>{tileFallbackLayer}</strong> tiles could not be loaded (offline or blocked). Showing clean offline vector boundaries instead.
              </span>
              <button
                type="button"
                onClick={() => {
                  setBaseLayer('political');
                  setTileFallbackLayer(null);
                }}
                className="rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
              >
                Switch to Political Clean
              </button>
            </div>
          )}
          <div className={`flex flex-wrap items-center justify-between gap-2 text-[11px] px-1 ${mutedText}`}>
            <span>
              Interactive GIS: Drag to pan • Scroll or +/- to zoom • Click polygons or GPS markers to inspect &amp; fly.
            </span>
            <span className="font-mono-code">CRS: WGS-84 (EPSG:4326)</span>
          </div>
        </div>

        {/* Right Column: Contextual UPSC Dossier */}
        <div className={`xl:col-span-5 rounded-2xl border p-4 sm:p-5 shadow-xs space-y-4 max-h-[660px] overflow-y-auto ${cardBg}`}>
          {/* TAB 1: INDIA POLITICAL STATE DOSSIER */}
          {activeTab === 'india-political' && (
            <>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono-code text-[11px] uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30 font-semibold">
                      {selectedState.type} • {selectedState.code}
                    </span>
                    <span
                      title="Governance leadership verified date (live overrides merged from Firestore atlas_leaders when available)"
                      className="font-mono-code text-[10px] px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold"
                    >
                      Updated: {selectedState.lastUpdated || ATLAS_LEADERS_LAST_UPDATED}
                      {hasLiveOverrideForState(selectedState.id, atlasOverrides) ? ' · Live' : ''}
                    </span>
                  </div>
                  <span className={`font-mono-code text-xs ${mutedText}`}>
                    Est: {selectedState.formationDate}
                  </span>
                </div>
                <h3 className="font-editorial text-xl font-bold mt-2">{selectedState.name}</h3>
                <p className={`text-xs mt-0.5 ${mutedText}`}>Capital(s): {selectedState.capitals}</p>
              </div>

              {/* Quick State Search + Fly Chips */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={stateSearch}
                    onChange={(e) => setStateSearch(e.target.value)}
                    placeholder="Jump to any State / UT (e.g., Ladakh, Uttar Pradesh)..."
                    className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border outline-none transition ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700 text-white focus:border-indigo-500'
                        : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500'
                    }`}
                  />
                </div>
                <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                  {filteredStates.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleSelectStateFromSidebar(st)}
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-medium border transition-colors ${
                        selectedState.id === st.id
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-500'
                      }`}
                    >
                      {st.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Executive Governance Grid */}
              <div className={`rounded-lg border p-3 space-y-2 text-xs ${subCardBg}`}>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className={`block text-[10px] uppercase font-semibold ${mutedText}`}>
                      CM / Administrator
                    </span>
                    <span className="font-semibold">{selectedState.chiefMinisterOrAdmin}</span>
                  </div>
                  <div>
                    <span className={`block text-[10px] uppercase font-semibold ${mutedText}`}>
                      Governor / Lt. Governor
                    </span>
                    <span className="font-semibold">{selectedState.governorOrLg}</span>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 font-mono-code">
                  <div>
                    <span className={`block text-[10px] ${mutedText}`}>Districts</span>
                    <span className="font-bold">{selectedState.districts}</span>
                  </div>
                  <div>
                    <span className={`block text-[10px] ${mutedText}`}>Lok Sabha</span>
                    <span className="font-bold">{selectedState.lokSabhaSeats}</span>
                  </div>
                  <div>
                    <span className={`block text-[10px] ${mutedText}`}>Rajya Sabha</span>
                    <span className="font-bold">{selectedState.rajyaSabhaSeats}</span>
                  </div>
                  <div>
                    <span className={`block text-[10px] ${mutedText}`}>MLA</span>
                    <span className="font-bold">{selectedState.mlaSeats}</span>
                  </div>
                </div>
              </div>

              {/* Geography & Prelims Fact Tags */}
              <div className="space-y-2.5 text-xs">
                <div>
                  <span className={`font-semibold uppercase text-[10px] tracking-wider ${mutedText}`}>
                    Major Rivers
                  </span>
                  <p className="mt-0.5">{selectedState.majorRivers.join(', ')}</p>
                </div>
                <div>
                  <span className={`font-semibold uppercase text-[10px] tracking-wider ${mutedText}`}>
                    National Parks &amp; Tiger Reserves
                  </span>
                  <p className="mt-0.5">
                    {[...selectedState.nationalParks, ...selectedState.tigerReserves].join(', ') || 'None listed'}
                  </p>
                </div>
                <div>
                  <span className={`font-semibold uppercase text-[10px] tracking-wider ${mutedText}`}>
                    UNESCO World Heritage &amp; GI Tags
                  </span>
                  <p className="mt-0.5">
                    <span className="font-medium">UNESCO:</span> {selectedState.unescoSites.join(', ') || '—'}
                  </p>
                  <p className="mt-0.5">
                    <span className="font-medium">GI Tags:</span> {selectedState.giTags.join(', ') || '—'}
                  </p>
                </div>
                <div>
                  <span className={`font-semibold uppercase text-[10px] tracking-wider ${mutedText}`}>
                    Borders &amp; Official Languages
                  </span>
                  <p className="mt-0.5">{selectedState.borders}</p>
                  <p className={`mt-0.5 ${mutedText}`}>Languages: {selectedState.officialLanguages}</p>
                </div>
                {selectedState.constitutionalNote && (
                  <div className="rounded-lg border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-950/30 p-2.5 text-xs">
                    <span className="font-semibold text-indigo-700 dark:text-indigo-300">Constitutional Note: </span>
                    {selectedState.constitutionalNote}
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 2: INDIA PHYSICAL, RIVERS & 107 PROTECTED AREAS */}
          {activeTab === 'india-physical' && (
            <>
              {/* Active Feature Dossier */}
              {selectedPhysicalKind === 'river' && (() => {
                const leftTribs = selectedRiver.tributaries.filter((t) => t.bank === 'left');
                const rightTribs = selectedRiver.tributaries.filter((t) => t.bank === 'right');
                return (
                  <div className={`rounded-lg border p-3.5 space-y-2.5 ${subCardBg}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-mono-code uppercase font-semibold px-2 py-0.5 rounded bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                        {selectedRiver.basin} River Basin
                      </span>
                      {RIVER_TERMINALS[selectedRiver.id] && (
                        <span className="text-[10px] font-mono-code text-sky-700 dark:text-sky-300 font-semibold">
                          Source → Mouth Flow
                        </span>
                      )}
                    </div>
                    <h3 className="font-editorial text-lg font-bold">{selectedRiver.name}</h3>
                    {RIVER_TERMINALS[selectedRiver.id] && (
                      <p className="text-xs font-medium text-sky-800 dark:text-sky-300 bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 rounded px-2.5 py-1.5">
                        {RIVER_TERMINALS[selectedRiver.id].origin} → {RIVER_TERMINALS[selectedRiver.id].mouth}
                      </p>
                    )}
                    <p className="text-xs"><strong>Origin:</strong> {selectedRiver.origin}</p>
                    <p className="text-xs"><strong>Key Dams &amp; Projects:</strong> {selectedRiver.damsProjects}</p>

                    {/* Left & Right Bank Tributary Groups */}
                    <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                          Interactive Tributaries ({selectedRiver.tributaries.length})
                        </span>
                        {selectedTributary && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTributary(null);
                              setFlyToPhysicalSeq((n) => n + 1);
                            }}
                            className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            Show Full Basin
                          </button>
                        )}
                      </div>

                      {leftTribs.length > 0 && (
                        <div>
                          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                            <span className="inline-block h-2 w-2 rounded-full bg-emerald-600" />
                            <span>Left Bank Tributaries ({leftTribs.length})</span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {leftTribs.map((trib) => {
                              const active = selectedTributary?.name === trib.name;
                              return (
                                <button
                                  key={`left-${trib.name}`}
                                  type="button"
                                  onClick={() => handleSelectTributaryChip(trib)}
                                  className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                                    active
                                      ? 'bg-emerald-700 text-white border-emerald-700'
                                      : 'border-emerald-300/80 bg-emerald-50/60 text-emerald-900 hover:border-emerald-600 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                                  }`}
                                >
                                  {trib.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {rightTribs.length > 0 && (
                        <div>
                          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-rose-700 dark:text-rose-400 mb-1">
                            <span className="inline-block h-2 w-2 rounded-full bg-rose-600" />
                            <span>Right Bank Tributaries ({rightTribs.length})</span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {rightTribs.map((trib) => {
                              const active = selectedTributary?.name === trib.name;
                              return (
                                <button
                                  key={`right-${trib.name}`}
                                  type="button"
                                  onClick={() => handleSelectTributaryChip(trib)}
                                  className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                                    active
                                      ? 'bg-rose-700 text-white border-rose-700'
                                      : 'border-rose-300/80 bg-rose-50/60 text-rose-900 hover:border-rose-600 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-200'
                                  }`}
                                >
                                  {trib.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {selectedTributary && (
                        <div className="rounded-lg border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-950/35 p-2.5 space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-indigo-200">
                              {selectedTributary.name} Tributary
                            </span>
                            <span
                              className={`font-mono-code text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                selectedTributary.bank === 'left'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                              }`}
                            >
                              {selectedTributary.bank === 'left' ? 'Left Bank' : 'Right Bank'}
                            </span>
                          </div>
                          <p><strong>Origin:</strong> {selectedTributary.origin}</p>
                          <p><strong>Confluence:</strong> {selectedTributary.confluence}</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {selectedPhysicalKind === 'physiography' && (
                <div className={`rounded-lg border p-3.5 space-y-2 ${subCardBg}`}>
                  <span
                    className={`text-[10px] font-mono-code uppercase font-semibold px-2 py-0.5 rounded ${
                      selectedPhysio.category === 'plain'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : selectedPhysio.category === 'plateau'
                          ? 'bg-amber-100 text-[#B45309] dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                    }`}
                  >
                    UPSC Physiography • {selectedPhysio.categoryLabel}
                  </span>
                  <h3 className="font-editorial text-lg font-bold">{selectedPhysio.name}</h3>
                  <p className="text-xs"><strong>Geological Formation:</strong> {selectedPhysio.formation}</p>
                  <p className="text-xs"><strong>Soil Type:</strong> {selectedPhysio.soilType}</p>
                  <p className="text-xs"><strong>Crops &amp; Minerals:</strong> {selectedPhysio.cropsOrMinerals}</p>
                  <p className="text-xs"><strong>Key Peaks / Passes / Features:</strong> {selectedPhysio.peaksOrPasses}</p>
                  <p className="text-xs"><strong>Major Rivers:</strong> {selectedPhysio.rivers}</p>
                  <div className="rounded-lg border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-950/30 p-2.5 text-xs">
                    <strong className="text-indigo-700 dark:text-indigo-300">Prelims Key Fact: </strong>
                    {selectedPhysio.upscNote}
                  </div>
                </div>
              )}

              {selectedPhysicalKind === 'osm-park' && selectedOsmPark && (
                <div className={`rounded-lg border p-3.5 space-y-2 ${subCardBg}`}>
                  <span className="text-[10px] font-mono-code uppercase font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    OSM GPS Pin • {selectedOsmPark.designation}
                  </span>
                  <h3 className="font-editorial text-lg font-bold">{selectedOsmPark.name}</h3>
                  <p className="text-xs"><strong>State / UT:</strong> {selectedOsmPark.state}</p>
                  <p className="text-xs font-mono-code">
                    Coordinates: {selectedOsmPark.lat.toFixed(4)}° N, {selectedOsmPark.lon.toFixed(4)}° E
                  </p>
                  {selectedOsmPark.wikidata && sanitizeHttpsUrl(`https://www.wikidata.org/wiki/${encodeURIComponent(selectedOsmPark.wikidata)}`) && (
                    <a
                      href={sanitizeHttpsUrl(`https://www.wikidata.org/wiki/${encodeURIComponent(selectedOsmPark.wikidata)}`) ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Wikidata Entry ({selectedOsmPark.wikidata}) <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              {/* Exclusive Context-Specific Quick Selector */}
              <div className="space-y-3">
                {physicalSubMode === 'rivers' && (
                  <div>
                    <h4 className={`text-[11px] font-semibold uppercase tracking-wider mb-1.5 ${mutedText}`}>
                      {INDIA_RIVERS.length} Major River Systems (Click to Fly &amp; Highlight Basin)
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {INDIA_RIVERS.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => handleSelectRiver(r, true)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                            selectedPhysicalKind === 'river' && selectedRiver.id === r.id
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-500'
                          }`}
                        >
                          {r.name.split(' (')[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {(physicalSubMode === 'mountains' ||
                  physicalSubMode === 'plateaus' ||
                  physicalSubMode === 'plains') && (
                  <div>
                    <h4 className={`text-[11px] font-semibold uppercase tracking-wider mb-1.5 ${mutedText}`}>
                      {physicalSubMode === 'mountains'
                        ? '7 Mountain & Hilly Ranges (Click to Fly)'
                        : physicalSubMode === 'plateaus'
                          ? '4 Peninsular Plateaus (Click to Fly)'
                          : '4 Alluvial & Coastal Plains (Click to Fly)'}
                    </h4>
                    <div className="space-y-1.5">
                      {INDIA_PHYSIOGRAPHIC_REGIONS.filter(
                        (r) =>
                          r.category ===
                          (physicalSubMode === 'mountains'
                            ? 'mountain'
                            : physicalSubMode === 'plateaus'
                              ? 'plateau'
                              : 'plain'),
                      ).map((reg) => {
                        const active = selectedPhysicalKind === 'physiography' && selectedPhysio.id === reg.id;
                        return (
                          <button
                            key={reg.id}
                            type="button"
                            onClick={() => handleSelectPhysio(reg, true)}
                            className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-500'
                            }`}
                          >
                            <div className="font-semibold">{reg.name}</div>
                            <div className="text-[11px] opacity-80 truncate">{reg.peaksOrPasses}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {physicalSubMode === 'protected-areas' && (
                  <div>
                    <h4 className={`text-[11px] font-semibold uppercase tracking-wider mb-1.5 ${mutedText}`}>
                      Search All {OSM_PROTECTED_AREAS.length} Protected Areas (OSM GPS)
                    </h4>
                    <div className="relative mb-2">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        value={osmParkSearch}
                        onChange={(e) => setOsmParkSearch(e.target.value)}
                        placeholder="Filter by reserve name, state, Tiger Reserve, National Park..."
                        className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border outline-none transition ${
                          darkMode
                            ? 'bg-slate-800 border-slate-700 text-white focus:border-indigo-500'
                            : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500'
                        }`}
                      />
                    </div>
                    <div className="max-h-72 overflow-y-auto space-y-1 pr-1">
                      {filteredOsmParks.slice(0, 60).map((pin) => (
                        <button
                          key={pin.id}
                          type="button"
                          onClick={() => handleSelectOsmPark(pin, true)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors ${
                            selectedPhysicalKind === 'osm-park' && selectedOsmPark?.id === pin.id
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-500'
                          }`}
                        >
                          <span className="truncate font-medium">{pin.name}</span>
                          <span className="text-[10px] opacity-80 shrink-0">{pin.state}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 3: HISTORICAL EMPIRES */}
          {activeTab === 'historical-eras' && (
            <>
              <div>
                <span className="font-mono-code text-[11px] uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30 font-semibold">
                  Plate {activeEra.eraNumber} • {activeEra.period}
                </span>
                <h3 className="font-editorial text-xl font-bold mt-2">{activeEra.title}</h3>
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-1">
                  Imperial Capital: {activeEra.capital}
                </p>
                <p className={`text-xs mt-1.5 leading-relaxed ${mutedText}`}>{activeEra.summary}</p>
              </div>

              <div className={`rounded-lg border p-3.5 space-y-1.5 ${subCardBg}`}>
                <span className="text-[10px] font-mono-code uppercase font-semibold text-indigo-600 dark:text-indigo-400">
                  Selected Site Dossier
                </span>
                <h4 className="font-editorial text-base font-bold">{selectedHistoricalSite.name}</h4>
                <p className="text-xs font-medium">{selectedHistoricalSite.role}</p>
                <p className={`text-xs leading-relaxed ${mutedText}`}>
                  {selectedHistoricalSite.archaeologyOrEvent}
                </p>
              </div>

              <div>
                <h4 className={`text-[11px] font-semibold uppercase tracking-wider mb-2 ${mutedText}`}>
                  Key Historical Sites ({activeEra.sites.length})
                </h4>
                <div className="space-y-1.5">
                  {activeEra.sites.map((site) => {
                    const isCap = HISTORICAL_GEO_DATA[activeEra.id]?.imperialCapitals.includes(site.id);
                    return (
                      <button
                        key={site.id}
                        type="button"
                        onClick={() => {
                          setSelectedHistoricalSite(site);
                          setFlyToHistoricalSeq((n) => n + 1);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                          selectedHistoricalSite.id === site.id
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-500'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">{site.name}</span>
                          {isCap && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono-code font-bold shrink-0 ${
                                selectedHistoricalSite.id === site.id
                                  ? 'bg-white/20 text-white'
                                  : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                              }`}
                            >
                              ★ Capital
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] opacity-80">{site.role}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* TAB 4: WORLD GEOPOLITICS & CORRIDORS */}
          {activeTab === 'world-geopolitics' && (
            <>
              {worldFocusType === 'country' ? (
                <div className="space-y-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-code text-[11px] uppercase tracking-wider px-2 py-0.5 rounded bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 font-semibold">
                        {selectedCountry.region}
                      </span>
                      {selectedCountry.id.startsWith('geo-') && (
                        <span className="font-mono-code text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 font-semibold">
                          World Atlas Selection
                        </span>
                      )}
                      <span
                        title="Leadership verified date (live overrides merged from Firestore atlas_leaders when available)"
                        className="font-mono-code text-[10px] px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold"
                      >
                        Updated: {selectedCountry.lastUpdated || ATLAS_LEADERS_LAST_UPDATED}
                        {hasLiveOverrideForCountry(selectedCountry.id, atlasOverrides) ? ' · Live' : ''}
                      </span>
                    </div>
                    <h3 className="font-editorial text-xl font-bold mt-2">{selectedCountry.name}</h3>
                    <p className={`text-xs mt-0.5 ${mutedText}`}>
                      Capital: {selectedCountry.capital} • Currency: {selectedCountry.currency}
                    </p>
                    <p className="text-xs mt-1">
                      <strong>Head of State / PM:</strong> {selectedCountry.headOfStateOrPM}
                    </p>
                  </div>

                  <div className={`rounded-lg border p-3 space-y-2 text-xs ${subCardBg}`}>
                    <p><strong>India Bilateral Trade:</strong> {selectedCountry.indiaBilateral.tradeAndEconomy}</p>
                    <p><strong>Defense Exercises:</strong> {selectedCountry.indiaBilateral.defenseExercises}</p>
                    <p><strong>Multilateral Groupings:</strong> {selectedCountry.indiaBilateral.groupings.join(', ')}</p>
                    <p><strong>Strategic Note:</strong> {selectedCountry.indiaBilateral.strategicNote}</p>
                  </div>
                </div>
              ) : (
                <div className={`rounded-lg border p-3.5 space-y-2 ${subCardBg}`}>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono-code uppercase font-semibold px-2 py-0.5 rounded bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300">
                    <Anchor className="w-3 h-3" /> {selectedChokepoint.kind}
                  </span>
                  <h3 className="font-editorial text-lg font-bold">{selectedChokepoint.name}</h3>
                  <p className="text-xs"><strong>Connects:</strong> {selectedChokepoint.connects}</p>
                  <p className="text-xs"><strong>Strategic Importance:</strong> {selectedChokepoint.strategicImportance}</p>
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className={`text-[11px] font-semibold uppercase tracking-wider ${mutedText}`}>
                    All Sovereign Nations ({WORLD_SOVEREIGN_DIRECTORY.length})
                  </h4>
                  <span className="font-mono-code text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {filteredSovereignNations.length} shown
                  </span>
                </div>

                {/* Search Country */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={countrySearch}
                    onChange={(e) => setCountrySearch(e.target.value)}
                    placeholder="Search country, capital, or region..."
                    className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border outline-none transition ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700 text-white focus:border-indigo-500'
                        : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500'
                    }`}
                  />
                </div>

                {/* Continent Filter Pills */}
                <div className="flex flex-wrap gap-1">
                  {(['ALL', 'Asia', 'Europe', 'Africa', 'Americas', 'Oceania'] as const).map((cont) => (
                    <button
                      key={cont}
                      type="button"
                      onClick={() => setContinentFilter(cont)}
                      className={`px-2.5 py-0.5 rounded-md text-[10px] font-semibold border transition-colors ${
                        continentFilter === cont
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-500'
                      }`}
                    >
                      {cont === 'ALL' ? 'All' : cont}
                    </button>
                  ))}
                </div>

                {/* Pinned Key Partner Nations when unfiltered */}
                {!countrySearch.trim() && continentFilter === 'ALL' && (
                  <div className="space-y-1">
                    <span className={`block text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                      Key Partner Nations
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {keyPartnerNations.map((entry) => {
                        const active = worldFocusType === 'country' && selectedCountry.id === entry.id;
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => handleSelectCountry(entry.profile, true)}
                            className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-500'
                            }`}
                          >
                            {entry.displayLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Scrollable Full Sovereign Directory */}
                <div className="max-h-64 overflow-y-auto space-y-1 pr-1 rounded-lg border border-slate-200/70 dark:border-slate-800 p-1.5">
                  {filteredSovereignNations.length === 0 ? (
                    <p className={`text-xs py-4 text-center ${mutedText}`}>
                      No countries match "{countrySearch}".
                    </p>
                  ) : (
                    filteredSovereignNations.map((entry) => {
                      const active = worldFocusType === 'country' && selectedCountry.id === entry.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => handleSelectCountry(entry.profile, true)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-md border text-xs transition-colors flex items-center justify-between gap-2 ${
                            active
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                              : 'border-transparent hover:border-indigo-200 hover:bg-indigo-50/50 dark:hover:border-indigo-500/40 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold truncate flex items-center gap-1.5">
                              <span>{entry.displayLabel}</span>
                              {entry.isKeyPartner && (
                                <span
                                  className={`text-[9px] font-mono-code px-1 py-0.2 rounded uppercase ${
                                    active
                                      ? 'bg-white/20 text-white'
                                      : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                                  }`}
                                >
                                  Partner
                                </span>
                              )}
                            </div>
                            <div className={`text-[10px] truncate ${active ? 'text-indigo-100' : mutedText}`}>
                              {entry.capital} • {entry.continent}
                            </div>
                          </div>
                          <MapPin className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div>
                <h4 className={`text-[11px] font-semibold uppercase tracking-wider mb-1.5 ${mutedText}`}>
                  Maritime Chokepoints &amp; Trade Corridors
                </h4>
                <div className="flex flex-wrap gap-1">
                  {MARITIME_CHOKEPOINTS.map((cp) => (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => handleSelectChokepoint(cp, true)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                        worldFocusType === 'chokepoint' && selectedChokepoint.id === cp.id
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-500'
                      }`}
                    >
                      {cp.name}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
