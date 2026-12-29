import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowLeft, Layers, Loader2, LocateFixed, Tag, ZoomIn, ZoomOut } from 'lucide-react';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { PartnerHeartbeatLoader } from './PartnerHeartbeatLoader';
import { IndiaStateInfo } from '../data/indiaStatesData';
import {
  getSovereignEntryById,
  resolveCountryProfile,
  WORLD_SOVEREIGN_DIRECTORY,
} from '../data/worldGazetteer';
import {
  HistoricalEraConfig,
  HistoricalSitePin,
  MaritimeChokepoint,
  PhysicalRiver,
  RiverTributary,
  WorldCountryProfile,
} from '../data/mapsLayersData';
import {
  HISTORICAL_GEO_DATA,
  INDIA_PHYSIOGRAPHIC_REGIONS,
  INDIA_RIVER_COORDS,
  INDIA_STATE_CENTERS,
  MARITIME_CHOKEPOINT_COORDS,
  normalizeIndiaGeoName,
  PhysiographicDivision,
  RIVER_TERMINALS,
  WORLD_COUNTRY_GEO_NAME,
  WORLD_GROUPING_FILTERS,
} from '../data/realGeoCoordinates';

export type MapBaseLayerId = 'political' | 'physical' | 'satellite';
export type WorldGroupingFilterId = 'ALL' | 'QUAD' | 'BRICS' | 'INSTC' | 'IMEC';
export type PhysicalSubMode = 'rivers' | 'mountains' | 'plateaus' | 'plains' | 'protected-areas';

export interface OsmProtectedAreaPin {
  id: string;
  name: string;
  state: string;
  designation: string;
  lat: number;
  lon: number;
  wikidata: string | null;
}

export interface LeafletGisCanvasProps {
  activeTab: 'india-political' | 'india-physical' | 'world-geopolitics' | 'historical-eras';
  baseLayer: MapBaseLayerId;
  onBaseLayerChange: (layer: MapBaseLayerId) => void;
  darkMode: boolean;

  // India Political
  states: IndiaStateInfo[];
  selectedStateId: string;
  flyToStateSeq: number;
  onSelectState: (state: IndiaStateInfo) => void;

  // India Physical Exclusive Sub-Mode
  physicalSubMode: PhysicalSubMode;
  rivers: PhysicalRiver[];
  selectedRiverId: string;
  onSelectRiver: (river: PhysicalRiver) => void;
  selectedTributaryName?: string | null;
  onSelectTributary?: (tributary: RiverTributary | null) => void;
  flyToTributarySeq?: number;
  onResetSelection?: () => void;

  osmParks: OsmProtectedAreaPin[];
  selectedOsmParkId: string;
  flyToPhysicalSeq: number;
  onSelectOsmPark: (park: OsmProtectedAreaPin) => void;

  selectedPhysioId: string;
  selectedPhysicalKind: 'river' | 'osm-park' | 'physiography';
  onSelectPhysio: (region: PhysiographicDivision) => void;

  // Historical Empires
  activeEra: HistoricalEraConfig;
  selectedSiteId: string;
  flyToHistoricalSeq: number;
  onSelectSite: (site: HistoricalSitePin) => void;

  // World Geopolitics
  worldCountries: WorldCountryProfile[];
  worldFocusType: 'country' | 'chokepoint';
  selectedCountryId: string;
  worldGroupFilter: WorldGroupingFilterId;
  onSelectCountry: (country: WorldCountryProfile) => void;

  chokepoints: MaritimeChokepoint[];
  selectedChokepointId: string;
  flyToWorldSeq: number;
  onSelectChokepoint: (cp: MaritimeChokepoint) => void;

  // Pin-Drop Quiz Mode
  pinQuizActive: boolean;
  pinQuizShowAnswer: boolean;
  pinQuizTargetLatLon: [number, number] | null;
  pinQuizGuessLatLon: [number, number] | null;
  onPinQuizMapClick: (lat: number, lon: number) => void;
  onTileFallbackChange?: (active: boolean, layerLabel?: string | null) => void;
}

type GeoJsonCollection = GeoJSON.FeatureCollection<GeoJSON.Geometry, Record<string, unknown>>;

let cachedIndiaGeoJson: GeoJsonCollection | null = null;
let cachedWorldGeoJson: GeoJsonCollection | null = null;

const MIN_ZOOM = 1.5;
const MAX_ZOOM = 16;

const INDIA_BOUNDS: L.LatLngBoundsExpression = [
  [6.4, 67.8],
  [37.4, 97.6],
];

const WORLD_BOUNDS: L.LatLngBoundsExpression = [
  [-56, -168],
  [74, 178],
];

const WORLD_MAX_BOUNDS: L.LatLngBoundsExpression = [
  [-85, -180],
  [85, 180],
];

const FLY_BOUNDS_OPTS: L.FitBoundsOptions = {
  padding: [48, 48],
  maxZoom: 7.2,
  duration: 0.85,
  easeLinearity: 0.22,
};

const FLY_POINT_OPTS: L.ZoomPanOptions = {
  duration: 0.85,
};

const TILE_CONFIGS: Record<
  Exclude<MapBaseLayerId, 'political'>,
  { label: string; url: string; attribution: string; maxZoom: number }
> = {
  physical: {
    label: 'Physical Terrain',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Topo / Relief',
    maxZoom: 17,
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; World Imagery',
    maxZoom: 17,
  },
};

const BASE_LAYER_BUTTONS: { id: MapBaseLayerId; label: string }[] = [
  { id: 'political', label: 'Political Clean' },
  { id: 'physical', label: 'Physical Terrain' },
  { id: 'satellite', label: 'Satellite' },
];

const SVG_NS = 'http://www.w3.org/2000/svg';
const SUBCONTINENT_CLIP_COUNTRIES = new Set([
  'india',
  'pakistan',
  'afghanistan',
  'nepal',
  'bhutan',
  'bangladesh',
  'iran',
]);

/**
 * 2-pass closed-loop Chaikin subdivision turning sharp boundary corners into smooth
 * historical atlas contours without losing overall geographic silhouette.
 */
function smoothClosedPolygon(
  coords: [number, number][],
  iterations = 2,
): [number, number][] {
  if (coords.length < 3) return coords;
  let current = coords;
  for (let pass = 0; pass < iterations; pass++) {
    const next: [number, number][] = [];
    for (let i = 0; i < current.length; i++) {
      const p0 = current[i];
      const p1 = current[(i + 1) % current.length];
      next.push([p0[0] * 0.75 + p1[0] * 0.25, p0[1] * 0.75 + p1[1] * 0.25]);
      next.push([p0[0] * 0.25 + p1[0] * 0.75, p0[1] * 0.25 + p1[1] * 0.75]);
    }
    current = next;
  }
  return current;
}

function appendGeoJsonRingsToSvgPath(
  geometry: GeoJSON.Geometry | null | undefined,
  map: L.Map,
  parts: string[],
): void {
  if (!geometry) return;
  const projectRing = (ring: number[][]) => {
    if (!Array.isArray(ring) || ring.length < 3) return;
    let sub = '';
    for (let i = 0; i < ring.length; i++) {
      const [lon, lat] = ring[i];
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const pt = map.latLngToLayerPoint([lat, lon]);
      sub += `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    }
    if (sub) parts.push(`${sub}Z`);
  };

  if (geometry.type === 'Polygon') {
    geometry.coordinates.forEach(projectRing);
  } else if (geometry.type === 'MultiPolygon') {
    geometry.coordinates.forEach((poly) => poly.forEach(projectRing));
  }
}

function createImperialCapitalIcon(color: string, isSelected: boolean): L.DivIcon {
  const size = isSelected ? 24 : 20;
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="display:block; filter: drop-shadow(0 2px 4px rgba(15,23,42,0.45));">
      <circle cx="12" cy="12" r="10" fill="#0F172A" stroke="${isSelected ? '#FBBF24' : '#D97706'}" stroke-width="2.4" />
      <polygon points="12,5 14.1,9.4 19,10.1 15.5,13.5 16.3,18.3 12,16 7.7,18.3 8.5,13.5 5,10.1 9.9,9.4" fill="${isSelected ? '#FDE68A' : color === '#92400E' ? '#FBBF24' : '#FCD34D'}" />
    </svg>`,
  });
}

function createArrowHeadIcon(
  from: [number, number],
  to: [number, number],
  color: string,
  size = 14,
): L.DivIcon {
  // Calculate visual screen-space bearing angle in degrees (north up: dLat = -dy, dLon = dx)
  const rad = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const deg = (rad * 180) / Math.PI;
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 16 16" style="transform: rotate(${deg}deg); display:block; overflow:visible;">
      <polygon points="8,1 14,14 8,11 2,14" fill="${color}" stroke="#FFFFFF" stroke-width="1.3" stroke-linejoin="round" />
    </svg>`,
  });
}

// ---------------------------------------------------------------------------
// Oxford/UPSC 6-Shade Political Atlas Palette & Zoom-Aware World Labels
// ---------------------------------------------------------------------------
const POLITICAL_PALETTE_LIGHT = [
  '#DCEAD7', // Soft Sage
  '#F2E5C6', // Warm Sand
  '#F5DCCB', // Muted Apricot
  '#D9E8F5', // Pale Sky
  '#E4E0EE', // Soft Lavender-Gray
  '#F5F1DF', // Warm Cream
] as const;

const POLITICAL_PALETTE_DARK = [
  '#232E45', // Muted Slate-Indigo
  '#1C343D', // Deep Teal-Slate
  '#2D2A32', // Warm Charcoal
  '#1D293B', // Dusk Navy
  '#26332D', // Muted Olive-Slate
  '#2B2538', // Deep Plum-Slate
] as const;

const COUNTRY_SHADE_OVERRIDE: Record<string, number> = {
  India: 1, // Warm Sand
  China: 0, // Soft Sage
  Pakistan: 2, // Muted Apricot
  Afghanistan: 4, // Lavender-Gray
  Iran: 0, // Soft Sage
  Iraq: 3, // Pale Sky
  'Saudi Arabia': 5, // Warm Cream
  Egypt: 1, // Warm Sand
  Algeria: 3, // Pale Sky
  Libya: 2, // Muted Apricot
  Nigeria: 0, // Soft Sage
  Ethiopia: 4, // Lavender-Gray
  Kenya: 1, // Warm Sand
  Sudan: 3, // Pale Sky
  'Democratic Republic of the Congo': 2, // Muted Apricot
  'South Africa': 5, // Warm Cream
  Nepal: 3, // Pale Sky
  Bhutan: 4, // Lavender-Gray
  Bangladesh: 5, // Warm Cream
  Myanmar: 2, // Muted Apricot
  Thailand: 0, // Soft Sage
  Vietnam: 3, // Pale Sky
  Indonesia: 1, // Warm Sand
  Japan: 2, // Muted Apricot
  Australia: 4, // Lavender-Gray
  Russia: 3, // Pale Sky
  Kazakhstan: 1, // Warm Sand
  Mongolia: 2, // Muted Apricot
  Ukraine: 0, // Soft Sage
  Turkey: 5, // Warm Cream
  Poland: 2, // Muted Apricot
  Germany: 1, // Warm Sand
  France: 4, // Lavender-Gray
  Spain: 0, // Soft Sage
  Italy: 3, // Pale Sky
  'United Kingdom': 2, // Muted Apricot
  Norway: 5, // Warm Cream
  Sweden: 3, // Pale Sky
  'United States of America': 3, // Pale Sky
  Canada: 2, // Muted Apricot
  Mexico: 0, // Soft Sage
  Brazil: 0, // Soft Sage
  Argentina: 1, // Warm Sand
  Chile: 4, // Lavender-Gray
  Peru: 2, // Muted Apricot
  Colombia: 5, // Warm Cream
  Greenland: 5, // Warm Cream
};

function getPoliticalShadeColor(geoName: string, darkMode: boolean): string {
  if (geoName === 'Antarctica') {
    return darkMode ? '#1A2436' : '#F8FAFC';
  }
  const palette = darkMode ? POLITICAL_PALETTE_DARK : POLITICAL_PALETTE_LIGHT;
  const fixed = COUNTRY_SHADE_OVERRIDE[geoName];
  if (fixed !== undefined) return palette[fixed % palette.length];
  let hash = 2166136261;
  for (let i = 0; i < geoName.length; i++) {
    hash ^= geoName.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return palette[(hash >>> 0) % palette.length];
}

const WORLD_LABEL_TIER_1 = new Set([
  'India',
  'China',
  'Russia',
  'United States of America',
  'Canada',
  'Brazil',
  'Australia',
  'Kazakhstan',
  'Saudi Arabia',
  'Iran',
  'Egypt',
  'Algeria',
  'South Africa',
  'Indonesia',
  'Japan',
  'France',
  'United Kingdom',
  'Germany',
  'Argentina',
  'Mexico',
  'Greenland',
]);

const WORLD_LABEL_TIER_2 = new Set([
  'Pakistan',
  'Afghanistan',
  'Turkey',
  'Ukraine',
  'Spain',
  'Italy',
  'Poland',
  'Norway',
  'Sweden',
  'Nigeria',
  'Ethiopia',
  'Kenya',
  'Democratic Republic of the Congo',
  'Sudan',
  'Thailand',
  'Vietnam',
  'Myanmar',
  'South Korea',
  'Mongolia',
  'Colombia',
  'Peru',
  'Chile',
]);

const WORLD_SHORT_DISPLAY_NAME: Record<string, string> = {
  'United States of America': 'UNITED STATES',
  'Democratic Republic of the Congo': 'DR CONGO',
  'United Republic of Tanzania': 'TANZANIA',
  'Central African Republic': 'C.A.R.',
  'Bosnia and Herzegovina': 'BOSNIA',
  'Republic of the Congo': 'REP. CONGO',
  'Republic of Serbia': 'SERBIA',
  'Trinidad and Tobago': 'TRINIDAD',
  'Dominican Republic': 'DOM. REP.',
  'French Southern and Antarctic Lands': 'FRENCH SOUTH. LANDS',
};

const WORLD_LABEL_ANCHORS: Record<string, [number, number]> = {
  India: [22.4, 79.2],
  Canada: [57.5, -106.5],
  'United States of America': [39.6, -98.5],
  Russia: [61.5, 92.0],
  France: [46.6, 2.2],
  Germany: [51.3, 10.6],
  'United Kingdom': [54.4, -2.8],
  Norway: [61.6, 9.6],
  Sweden: [62.2, 16.0],
  Indonesia: [-1.5, 113.8],
  Japan: [36.2, 138.2],
  Malaysia: [4.2, 109.5],
  Vietnam: [16.2, 107.6],
  Chile: [-35.5, -71.3],
  'Saudi Arabia': [24.0, 44.8],
  Iran: [32.6, 53.8],
  Egypt: [26.6, 29.8],
  Algeria: [28.0, 2.4],
  Pakistan: [29.8, 69.4],
};

interface WorldLabelEntry {
  geoName: string;
  displayText: string;
  tier: 1 | 2 | 3;
  anchor: [number, number];
  area: number;
}

function getLargestRingInfo(
  geometry: GeoJSON.Geometry | null | undefined,
): { anchor: [number, number]; area: number; mainlandBounds: L.LatLngBounds | null } {
  const fallback: { anchor: [number, number]; area: number; mainlandBounds: L.LatLngBounds | null } = {
    anchor: [0, 0],
    area: 0,
    mainlandBounds: null,
  };
  if (!geometry) return fallback;

  const polygons: number[][][][] =
    geometry.type === 'Polygon'
      ? [geometry.coordinates]
      : geometry.type === 'MultiPolygon'
        ? geometry.coordinates
        : [];
  if (polygons.length === 0) return fallback;

  let bestRing: number[][] | null = null;
  let bestArea = -1;

  for (const poly of polygons) {
    const outer = poly[0];
    if (!outer || outer.length < 3) continue;
    let sum = 0;
    for (let i = 0; i < outer.length - 1; i++) {
      sum += outer[i][0] * outer[i + 1][1] - outer[i + 1][0] * outer[i][1];
    }
    const area = Math.abs(sum / 2);
    if (area > bestArea) {
      bestArea = area;
      bestRing = outer;
    }
  }

  if (!bestRing || bestRing.length === 0) return fallback;

  let sumLon = 0;
  let sumLat = 0;
  let minLat = 90;
  let maxLat = -90;
  let minLon = 180;
  let maxLon = -180;
  for (const [lon, lat] of bestRing) {
    sumLon += lon;
    sumLat += lat;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
  }

  return {
    anchor: [sumLat / bestRing.length, sumLon / bestRing.length],
    area: bestArea,
    mainlandBounds: L.latLngBounds([minLat, minLon], [maxLat, maxLon]),
  };
}

export function LeafletGisCanvas({
  activeTab,
  baseLayer,
  onBaseLayerChange,
  darkMode,
  states,
  selectedStateId,
  flyToStateSeq,
  onSelectState,
  physicalSubMode,
  rivers,
  selectedRiverId,
  onSelectRiver,
  selectedTributaryName = null,
  onSelectTributary,
  flyToTributarySeq = 0,
  onResetSelection,
  osmParks,
  selectedOsmParkId,
  flyToPhysicalSeq,
  onSelectOsmPark,
  selectedPhysioId,
  selectedPhysicalKind,
  onSelectPhysio,
  activeEra,
  selectedSiteId,
  flyToHistoricalSeq,
  onSelectSite,
  worldCountries,
  worldFocusType,
  selectedCountryId,
  worldGroupFilter,
  onSelectCountry,
  chokepoints,
  selectedChokepointId,
  flyToWorldSeq,
  onSelectChokepoint,
  pinQuizActive,
  pinQuizShowAnswer,
  pinQuizTargetLatLon,
  pinQuizGuessLatLon,
  onPinQuizMapClick,
  onTileFallbackChange,
}: LeafletGisCanvasProps) {
  const partnerActive = useSpecialPartnerMode();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const vectorBackdropGroupRef = useRef<L.LayerGroup | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const worldLabelsGroupRef = useRef<L.LayerGroup | null>(null);
  const quizGroupRef = useRef<L.LayerGroup | null>(null);
  const historicalRendererRef = useRef<L.SVG | null>(null);
  const statePolygonLayersRef = useRef<Map<string, L.GeoJSON>>(new Map());
  const worldPolygonLayersRef = useRef<Map<string, { layer: L.GeoJSON; bounds: L.LatLngBounds | null }>>(
    new Map(),
  );
  const worldLabelEntriesRef = useRef<WorldLabelEntry[]>([]);

  const [indiaGeoJson, setIndiaGeoJson] = useState<GeoJsonCollection | null>(cachedIndiaGeoJson);
  const [worldGeoJson, setWorldGeoJson] = useState<GeoJsonCollection | null>(cachedWorldGeoJson);
  const [geoLoading, setGeoLoading] = useState(!cachedIndiaGeoJson || !cachedWorldGeoJson);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(4.5);
  const [isFocusedSelection, setIsFocusedSelection] = useState<boolean>(false);
  const [showWorldLabels, setShowWorldLabels] = useState<boolean>(true);
  const [zoomPulse, setZoomPulse] = useState<'in' | 'out' | 'reset' | null>(null);
  const [tileFallbackNotice, setTileFallbackNotice] = useState<boolean>(false);
  const tileErrorCountRef = useRef<number>(0);

  // Latest callbacks kept in refs so Leaflet event bindings never go stale
  const callbacksRef = useRef({
    onSelectState,
    onSelectRiver,
    onSelectTributary,
    onResetSelection,
    onSelectOsmPark,
    onSelectPhysio,
    onSelectSite,
    onSelectCountry,
    onSelectChokepoint,
    onPinQuizMapClick,
    pinQuizActive,
  });
  callbacksRef.current = {
    onSelectState,
    onSelectRiver,
    onSelectTributary,
    onResetSelection,
    onSelectOsmPark,
    onSelectPhysio,
    onSelectSite,
    onSelectCountry,
    onSelectChokepoint,
    onPinQuizMapClick,
    pinQuizActive,
  };

  // Load real GeoJSON datasets from /public/geojson
  useEffect(() => {
    let cancelled = false;
    async function loadGeo() {
      try {
        setGeoError(null);
        const [ind, wrld] = await Promise.all([
          cachedIndiaGeoJson
            ? Promise.resolve(cachedIndiaGeoJson)
            : fetch('/geojson/india-states.geojson').then((r) => {
                if (!r.ok) throw new Error(`India GeoJSON HTTP ${r.status}`);
                return r.json() as Promise<GeoJsonCollection>;
              }),
          cachedWorldGeoJson
            ? Promise.resolve(cachedWorldGeoJson)
            : fetch('/geojson/world-countries.geojson').then((r) => {
                if (!r.ok) throw new Error(`World GeoJSON HTTP ${r.status}`);
                return r.json() as Promise<GeoJsonCollection>;
              }),
        ]);
        cachedIndiaGeoJson = ind;
        cachedWorldGeoJson = wrld;
        if (!cancelled) {
          setIndiaGeoJson(ind);
          setWorldGeoJson(wrld);
          setGeoLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setGeoError(err instanceof Error ? err.message : 'Failed to load GIS boundaries');
          setGeoLoading(false);
        }
      }
    }
    void loadGeo();
    return () => {
      cancelled = true;
    };
  }, []);

  // Initialize Leaflet map instance once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [22.4, 82.4],
      zoom: 4.5,
      zoomAnimation: true,
      fadeAnimation: true,
      markerZoomAnimation: true,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 90,
      inertia: true,
      inertiaDeceleration: 2600,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      maxBounds: WORLD_MAX_BOUNDS,
      maxBoundsViscosity: 1.0,
      zoomControl: false,
      worldCopyJump: false,
    });

    const historicalPane = map.createPane('historicalClipPane');
    historicalPane.style.zIndex = '415';
    historicalPane.style.pointerEvents = 'auto';
    const historicalRenderer = L.svg({ pane: 'historicalClipPane', padding: 0.35 });

    const worldLabelsPane = map.createPane('worldLabelsPane');
    worldLabelsPane.style.zIndex = '430';
    worldLabelsPane.style.pointerEvents = 'none';

    const vectorBackdropGroup = L.layerGroup().addTo(map);
    const overlayGroup = L.layerGroup().addTo(map);
    const worldLabelsGroup = L.layerGroup().addTo(map);
    const quizGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    vectorBackdropGroupRef.current = vectorBackdropGroup;
    overlayGroupRef.current = overlayGroup;
    worldLabelsGroupRef.current = worldLabelsGroup;
    quizGroupRef.current = quizGroup;
    historicalRendererRef.current = historicalRenderer;

    map.fitBounds(INDIA_BOUNDS, { padding: [16, 16] });

    const syncZoomClasses = () => {
      const z = map.getZoom();
      setCurrentZoom(z);
      el.classList.toggle('ias-zoom-far', z < 4.2);
      el.classList.toggle('ias-zoom-close', z >= 5.2);
    };
    syncZoomClasses();
    map.on('zoom', syncZoomClasses);
    map.on('zoomend', syncZoomClasses);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (callbacksRef.current.pinQuizActive) {
        callbacksRef.current.onPinQuizMapClick(e.latlng.lat, e.latlng.lng);
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      vectorBackdropGroupRef.current = null;
      overlayGroupRef.current = null;
      worldLabelsGroupRef.current = null;
      quizGroupRef.current = null;
      historicalRendererRef.current = null;
    };
  }, []);

  const onTileFallbackChangeRef = useRef(onTileFallbackChange);
  useEffect(() => {
    onTileFallbackChangeRef.current = onTileFallbackChange;
  }, [onTileFallbackChange]);

  // Update base tile layer dynamically when baseLayer changes (100% plain vector for 'political')
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    tileErrorCountRef.current = 0;
    setTileFallbackNotice(false);
    onTileFallbackChangeRef.current?.(false, null);

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    if (baseLayer === 'political') {
      return;
    }

    let detached = false;
    const cfg = TILE_CONFIGS[baseLayer];
    const tile = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      crossOrigin: true,
      noWrap: true,
    });

    tile.on('tileload', () => {
      if (detached) return;
      tileErrorCountRef.current = 0;
      setTileFallbackNotice(false);
      onTileFallbackChangeRef.current?.(false, null);
    });

    tile.on('tileerror', () => {
      if (detached) return;
      tileErrorCountRef.current += 1;
      if (tileErrorCountRef.current >= 3) {
        setTileFallbackNotice(true);
        onTileFallbackChangeRef.current?.(true, cfg.label);
        if (tileLayerRef.current === tile) {
          map.removeLayer(tile);
          tileLayerRef.current = null;
        }
      }
    });

    tile.addTo(map);
    tile.bringToBack();
    tileLayerRef.current = tile;

    return () => {
      detached = true;
    };
  }, [baseLayer]);

  // Adjust map viewport cleanly when switching main studio tabs or physical sub-modes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.invalidateSize();
    setIsFocusedSelection(false);
    if (activeTab === 'world-geopolitics') {
      map.fitBounds(WORLD_BOUNDS, { padding: [12, 12] });
    } else {
      map.flyToBounds(INDIA_BOUNDS, { padding: [18, 18], duration: 0.75, easeLinearity: 0.22 });
    }
  }, [activeTab, physicalSubMode]);

  // Render active tab layers
  useEffect(() => {
    const map = mapRef.current;
    const backdropGroup = vectorBackdropGroupRef.current;
    const group = overlayGroupRef.current;
    if (!map || !backdropGroup || !group) return;

    backdropGroup.clearLayers();
    group.clearLayers();
    statePolygonLayersRef.current.clear();
    worldPolygonLayersRef.current.clear();

    const isPlainVector = baseLayer === 'political';
    const isParchment = activeTab === 'historical-eras';

    // Plain Vector Cartographic Land Backdrop (replaces Carto tiles for Political Clean)
    if (isPlainVector && worldGeoJson && activeTab !== 'world-geopolitics') {
      worldGeoJson.features.forEach((feature) => {
        const name = String(feature.properties?.name ?? '');
        if (name.toLowerCase() === 'india') return;
        L.geoJSON(feature as GeoJSON.GeoJsonObject, {
          interactive: false,
          style: {
            color: isParchment
              ? darkMode
                ? '#574838'
                : '#B8A992'
              : darkMode
                ? '#334155'
                : '#CBD5E1',
            weight: 0.85,
            opacity: 1,
            fillColor: isParchment
              ? darkMode
                ? '#1C1610'
                : '#EAE0CD'
              : darkMode
                ? '#1E293B'
                : '#F8FAFC',
            fillOpacity: 1,
          },
        }).addTo(backdropGroup);
      });
    }

    // 1) INDIA POLITICAL (Real 36 States + UTs GeoJSON with complete J&K & Ladakh)
    if (activeTab === 'india-political' && indiaGeoJson) {
      const stateByName = new Map<string, IndiaStateInfo>();
      states.forEach((s) => stateByName.set(s.name.toLowerCase(), s));

      indiaGeoJson.features.forEach((feature) => {
        const rawName = String(feature.properties?.ST_NM ?? '');
        const normalizedName = normalizeIndiaGeoName(rawName);
        const stateInfo = stateByName.get(normalizedName.toLowerCase());
        const isSelected = Boolean(
          isFocusedSelection && stateInfo && stateInfo.id === selectedStateId && !pinQuizActive,
        );
        const isUT = stateInfo?.type === 'Union Territory';

        const defaultStroke = isPlainVector
          ? darkMode
            ? '#475569'
            : '#64748B'
          : darkMode
            ? '#475569'
            : '#1E293B';
        const defaultFill = isPlainVector
          ? darkMode
            ? isUT
              ? '#263349'
              : '#1E293B'
            : isUT
              ? '#F8FAFC'
              : '#FFFFFF'
          : isUT
            ? '#334155'
            : '#0F172A';
        const defaultFillOpacity = isPlainVector
          ? 1
          : baseLayer === 'satellite'
            ? 0.18
            : darkMode
              ? 0.25
              : 0.08;

        const layer = L.geoJSON(feature as GeoJSON.GeoJsonObject, {
          style: {
            color: isSelected ? '#B45309' : defaultStroke,
            weight: isSelected ? 2.6 : 1.05,
            opacity: 1,
            fillColor: isSelected ? (isPlainVector ? '#0F172A' : '#B45309') : defaultFill,
            fillOpacity: isSelected ? (isPlainVector ? 0.88 : 0.38) : defaultFillOpacity,
          },
        });

        layer.bindTooltip(
          stateInfo ? `${stateInfo.name} (${stateInfo.code})` : normalizedName,
          { sticky: true, className: 'ias-map-tooltip', direction: 'top', offset: [0, -6] },
        );

        layer.on({
          mouseover: () => {
            if (!isSelected) {
              layer.setStyle({
                weight: 2,
                color: '#B45309',
                fillColor: '#B45309',
                fillOpacity: isPlainVector ? 0.28 : 0.22,
              });
            }
          },
          mouseout: () => {
            if (!isSelected) {
              layer.setStyle({
                color: defaultStroke,
                weight: 1.05,
                fillColor: defaultFill,
                fillOpacity: defaultFillOpacity,
              });
            }
          },
          click: (e: L.LeafletMouseEvent) => {
            if (callbacksRef.current.pinQuizActive) {
              L.DomEvent.stopPropagation(e);
              callbacksRef.current.onPinQuizMapClick(e.latlng.lat, e.latlng.lng);
              return;
            }
            if (stateInfo) {
              setIsFocusedSelection(true);
              callbacksRef.current.onSelectState(stateInfo);
              map.flyToBounds(layer.getBounds(), FLY_BOUNDS_OPTS);
            }
          },
        });

        if (stateInfo) {
          statePolygonLayersRef.current.set(stateInfo.id, layer);
        }
        layer.addTo(group);

        // Clean vector code labels for Political Clean view
        if (isPlainVector && stateInfo && !pinQuizActive) {
          const center = INDIA_STATE_CENTERS[stateInfo.id];
          if (center) {
            L.marker(center, {
              interactive: false,
              icon: L.divIcon({
                className: 'ias-state-label',
                html: `<span style="${isSelected ? 'color:#FBBF24;text-shadow:none;' : ''}">${stateInfo.code}</span>`,
                iconSize: [26, 14],
                iconAnchor: [13, 7],
              }),
            }).addTo(group);
          }
        }
      });
    }

    // 2) INDIA PHYSICAL EXCLUSIVE SINGLE-FEATURE MODE
    if (activeTab === 'india-physical') {
      if (indiaGeoJson) {
        L.geoJSON(indiaGeoJson as GeoJSON.GeoJsonObject, {
          interactive: false,
          style: {
            color: darkMode ? '#475569' : '#64748B',
            weight: 0.95,
            opacity: isPlainVector ? 0.9 : 0.55,
            fillColor: isPlainVector ? (darkMode ? '#1E293B' : '#FFFFFF') : '#0F172A',
            fillOpacity: isPlainVector ? 1 : 0,
          },
        }).addTo(group);
      }

      // 2a) EXCLUSIVE PHYSIOLOGICAL POLYGONS: Mountains (7), Plateaus (4), OR Plains (4)
      if (
        physicalSubMode === 'mountains' ||
        physicalSubMode === 'plateaus' ||
        physicalSubMode === 'plains'
      ) {
        const targetCategory =
          physicalSubMode === 'mountains'
            ? 'mountain'
            : physicalSubMode === 'plateaus'
              ? 'plateau'
              : 'plain';

        INDIA_PHYSIOGRAPHIC_REGIONS.filter((r) => r.category === targetCategory).forEach((region) => {
          const isSelected =
            region.id === selectedPhysioId && selectedPhysicalKind === 'physiography' && !pinQuizActive;
          const palette =
            region.category === 'plain'
              ? { stroke: '#059669', fill: '#10B981' }
              : region.category === 'plateau'
                ? { stroke: '#C2410C', fill: '#F59E0B' }
                : { stroke: '#4338CA', fill: '#6366F1' };

          const poly = L.polygon(region.polygon, {
            color: isSelected ? '#B45309' : palette.stroke,
            weight: isSelected ? 2.8 : 1.6,
            dashArray: region.category === 'plateau' ? '5 4' : undefined,
            fillColor: isSelected ? '#F59E0B' : palette.fill,
            fillOpacity: isSelected ? 0.44 : 0.27,
            smoothFactor: 2.5,
            lineCap: 'round',
            lineJoin: 'round',
            className: isSelected ? undefined : 'ias-zone-pulse',
          });

          poly.bindTooltip(`${region.name} (${region.categoryLabel})`, {
            sticky: true,
            className: 'ias-map-tooltip',
          });

          poly.on('click', (e: L.LeafletMouseEvent) => {
            if (callbacksRef.current.pinQuizActive) {
              L.DomEvent.stopPropagation(e);
              callbacksRef.current.onPinQuizMapClick(e.latlng.lat, e.latlng.lng);
              return;
            }
            callbacksRef.current.onSelectPhysio(region);
            setIsFocusedSelection(true);
            map.flyToBounds(poly.getBounds(), FLY_BOUNDS_OPTS);
          });

          poly.addTo(group);

          if (region.ridgeLine) {
            L.polyline(region.ridgeLine, {
              color: isSelected ? '#B45309' : '#312E81',
              weight: isSelected ? 4 : 2.6,
              dashArray: '8 8',
              opacity: 0.92,
              smoothFactor: 2.5,
              lineCap: 'round',
              lineJoin: 'round',
              className: 'ias-river-flow',
              interactive: false,
            }).addTo(group);
          }

          if (!pinQuizActive) {
            L.tooltip({
              permanent: true,
              direction: 'center',
              className: 'ias-region-label',
            })
              .setLatLng(region.labelPoint)
              .setContent(region.shortLabel)
              .addTo(group);
          }
        });
      }

      // 2b) EXCLUSIVE RIVERS (Major Systems + Interactive Left/Right Bank Tributaries)
      if (physicalSubMode === 'rivers') {
        rivers.forEach((river) => {
          const coords = INDIA_RIVER_COORDS[river.id];
          if (!coords || coords.length < 2) return;
          const isSelected = river.id === selectedRiverId && selectedPhysicalKind === 'river' && !pinQuizActive;
          const isHighlighted = isSelected && isFocusedSelection;
          const baseColor = isHighlighted
            ? '#1E3A8A'
            : isSelected
              ? '#B45309'
              : river.basin === 'Himalayan'
                ? '#0369A1'
                : '#0F766E';
          const flowColor = isHighlighted || isSelected
            ? '#FBBF24'
            : river.basin === 'Himalayan'
              ? '#38BDF8'
              : '#2DD4BF';
          const terminals = RIVER_TERMINALS[river.id];

          const baseChannel = L.polyline(coords, {
            color: baseColor,
            weight: isHighlighted ? 8.5 : isSelected ? 7.5 : 4.8,
            opacity: isHighlighted ? 0.94 : isSelected ? 0.88 : 0.42,
            smoothFactor: 2.5,
            lineCap: 'round',
            lineJoin: 'round',
          });

          const flowOverlay = L.polyline(coords, {
            color: flowColor,
            weight: isHighlighted ? 4.2 : isSelected ? 3.8 : 2.4,
            dashArray: '10 14',
            opacity: 0.98,
            smoothFactor: 2.5,
            lineCap: 'round',
            lineJoin: 'round',
            className: 'ias-river-flow',
          });

          const tooltipHtml = terminals
            ? `${river.name} (${river.basin}) • ${terminals.origin} → ${terminals.mouth} • ${river.tributaries.length} Tributaries`
            : `${river.name} (${river.basin})`;
          baseChannel.bindTooltip(tooltipHtml, { sticky: true, className: 'ias-map-tooltip' });
          flowOverlay.bindTooltip(tooltipHtml, { sticky: true, className: 'ias-map-tooltip' });

          const computeBasinBounds = () => {
            const bounds = L.latLngBounds(coords);
            river.tributaries.forEach((trib) => {
              if (trib.coords.length > 0) bounds.extend(trib.coords);
            });
            return bounds;
          };

          const handleRiverClick = (e: L.LeafletMouseEvent) => {
            if (callbacksRef.current.pinQuizActive) {
              L.DomEvent.stopPropagation(e);
              callbacksRef.current.onPinQuizMapClick(e.latlng.lat, e.latlng.lng);
              return;
            }
            callbacksRef.current.onSelectTributary?.(null);
            callbacksRef.current.onSelectRiver(river);
            setIsFocusedSelection(true);
            map.flyToBounds(computeBasinBounds(), FLY_BOUNDS_OPTS);
          };
          baseChannel.on('click', handleRiverClick);
          flowOverlay.on('click', handleRiverClick);

          baseChannel.addTo(group);
          flowOverlay.addTo(group);

          // Automatically draw & highlight all Left/Right Bank tributaries when this river is focused
          if (isHighlighted && river.tributaries.length > 0) {
            river.tributaries.forEach((trib) => {
              if (!trib.coords || trib.coords.length < 2) return;
              const isActiveTrib = selectedTributaryName === trib.name;
              const hasAnyActiveTrib = Boolean(selectedTributaryName);
              const bankColor = trib.bank === 'left' ? '#059669' : '#E11D48';

              const tribLine = L.polyline(trib.coords, {
                color: isActiveTrib ? '#F59E0B' : bankColor,
                weight: isActiveTrib ? 5.2 : 2.8,
                dashArray: isActiveTrib ? undefined : '6 5',
                opacity: hasAnyActiveTrib ? (isActiveTrib ? 1 : 0.45) : 0.9,
                smoothFactor: 2.2,
                lineCap: 'round',
                lineJoin: 'round',
              });

              if (isActiveTrib) {
                L.polyline(trib.coords, {
                  color: bankColor,
                  weight: 2.4,
                  dashArray: '8 10',
                  opacity: 0.98,
                  lineCap: 'round',
                  className: 'ias-river-flow',
                  interactive: false,
                }).addTo(group);
              }

              const tribTooltip = `${trib.name} (${trib.bank === 'left' ? 'Left Bank' : 'Right Bank'}) • Origin: ${trib.origin} → Confluence: ${trib.confluence}`;
              tribLine.bindTooltip(tribTooltip, { sticky: true, className: 'ias-map-tooltip' });

              const handleTribClick = (e: L.LeafletMouseEvent) => {
                L.DomEvent.stopPropagation(e);
                callbacksRef.current.onSelectRiver(river);
                callbacksRef.current.onSelectTributary?.(trib);
                setIsFocusedSelection(true);
                map.flyToBounds(tribLine.getBounds(), FLY_BOUNDS_OPTS);
              };
              tribLine.on('click', handleTribClick);
              tribLine.addTo(group);

              // Source origin marker + Confluence junction dot
              L.circleMarker(trib.coords[0], {
                radius: isActiveTrib ? 4.5 : 3.0,
                color: bankColor,
                weight: 1.5,
                fillColor: '#FFFFFF',
                fillOpacity: hasAnyActiveTrib && !isActiveTrib ? 0.5 : 0.95,
              })
                .bindTooltip(`${trib.name} Origin: ${trib.origin}`, { className: 'ias-map-tooltip' })
                .on('click', handleTribClick)
                .addTo(group);

              L.circleMarker(trib.coords[trib.coords.length - 1], {
                radius: isActiveTrib ? 5.2 : 3.4,
                color: '#FFFFFF',
                weight: 1.6,
                fillColor: isActiveTrib ? '#F59E0B' : bankColor,
                fillOpacity: hasAnyActiveTrib && !isActiveTrib ? 0.55 : 0.98,
              })
                .bindTooltip(`Confluence: ${trib.name} → ${trib.confluence}`, { className: 'ias-map-tooltip' })
                .on('click', handleTribClick)
                .addTo(group);

              if (isActiveTrib || !hasAnyActiveTrib) {
                const midIdx = Math.floor(trib.coords.length / 2);
                L.tooltip({
                  permanent: true,
                  direction: 'top',
                  offset: [0, -4],
                  className: 'ias-region-label',
                })
                  .setLatLng(trib.coords[midIdx])
                  .setContent(trib.name)
                  .addTo(group);
              }
            });
          }

          // Origin source dot
          L.circleMarker(coords[0], {
            radius: isHighlighted || isSelected ? 5.5 : 3.8,
            color: baseColor,
            weight: 2,
            fillColor: '#FFFFFF',
            fillOpacity: 1,
          })
            .bindTooltip(terminals ? `Source: ${terminals.origin}` : `${river.name} Origin`, {
              className: 'ias-map-tooltip',
            })
            .on('click', handleRiverClick)
            .addTo(group);

          // Directional mouth arrowhead / delta badge
          const lastIdx = coords.length - 1;
          L.marker(coords[lastIdx], {
            icon: createArrowHeadIcon(coords[lastIdx - 1], coords[lastIdx], baseColor, isHighlighted || isSelected ? 17 : 13),
          })
            .bindTooltip(terminals ? `Mouth: ${terminals.mouth}` : `${river.name} Mouth`, {
              className: 'ias-map-tooltip',
            })
            .on('click', handleRiverClick)
            .addTo(group);

          // Permanent crisp river label near midpoint
          if (!pinQuizActive) {
            const midPt = coords[Math.floor(coords.length / 2)];
            L.tooltip({
              permanent: true,
              direction: 'center',
              className: 'ias-region-label',
            })
              .setLatLng(midPt)
              .setContent(river.name.split(' (')[0].replace(' River', ''))
              .addTo(group);
          }
        });
      }

      // 2c) EXCLUSIVE 107 OSM PROTECTED AREAS
      if (physicalSubMode === 'protected-areas') {
        osmParks.forEach((pin) => {
          const isSelected = pin.id === selectedOsmParkId && selectedPhysicalKind === 'osm-park' && !pinQuizActive;
          const isTiger = pin.designation.includes('Tiger');
          const isSanctuary = pin.designation.includes('Sanctuary');

          const marker = L.circleMarker([pin.lat, pin.lon], {
            radius: isSelected ? 8.5 : 4.8,
            color: isSelected ? '#FFFFFF' : '#0F172A',
            weight: isSelected ? 2.4 : 1,
            fillColor: isSelected ? '#B45309' : isTiger ? '#EA580C' : isSanctuary ? '#059669' : '#16A34A',
            fillOpacity: isSelected ? 1 : 0.9,
          });

          marker.bindTooltip(`${pin.name} (${pin.state}) • ${pin.designation}`, {
            className: 'ias-map-tooltip',
          });
          marker.on('click', (e: L.LeafletMouseEvent) => {
            if (callbacksRef.current.pinQuizActive) {
              L.DomEvent.stopPropagation(e);
              callbacksRef.current.onPinQuizMapClick(e.latlng.lat, e.latlng.lng);
              return;
            }
            callbacksRef.current.onSelectOsmPark(pin);
            setIsFocusedSelection(true);
            map.flyTo([pin.lat, pin.lon], 7.5, FLY_POINT_OPTS);
          });
          marker.addTo(group);
        });
      }
    }

    // 3) HISTORICAL EMPIRES & FREEDOM STRUGGLE CARTOGRAPHY (Antique Parchment Atlas)
    let cleanupClipListener: (() => void) | null = null;
    if (activeTab === 'historical-eras') {
      if (indiaGeoJson) {
        L.geoJSON(indiaGeoJson as GeoJSON.GeoJsonObject, {
          interactive: false,
          style: {
            color: darkMode ? '#7A6348' : '#A89780',
            weight: 1.0,
            opacity: isPlainVector ? 0.95 : 0.65,
            fillColor: isPlainVector ? (darkMode ? '#241C14' : '#F4EDE0') : '#F4EDE0',
            fillOpacity: isPlainVector ? 1 : 0.08,
          },
        }).addTo(group);
      }

      const eraGeo = HISTORICAL_GEO_DATA[activeEra.id];
      const histRenderer = historicalRendererRef.current ?? undefined;
      if (eraGeo) {
        const smoothPrimary = smoothClosedPolygon(eraGeo.territoryPolygon, 2);

        // Subtle inner aura wash clipped strictly to subcontinent landmass
        L.polygon(smoothPrimary, {
          renderer: histRenderer,
          color: eraGeo.territoryColor,
          weight: 5,
          opacity: 0.14,
          fill: false,
          smoothFactor: 0.15,
          lineCap: 'round',
          lineJoin: 'round',
          interactive: false,
        }).addTo(group);

        // Double-border cartographic frontier + soft translucent imperial wash
        L.polygon(smoothPrimary, {
          renderer: histRenderer,
          color: eraGeo.territoryColor,
          weight: 2.6,
          opacity: 0.92,
          fillColor: eraGeo.territoryColor,
          fillOpacity: 0.24,
          smoothFactor: 0.15,
          lineCap: 'round',
          lineJoin: 'round',
          interactive: false,
        }).addTo(group);

        L.polygon(smoothPrimary, {
          renderer: histRenderer,
          fill: false,
          color: darkMode ? '#FDE68A' : '#3B2814',
          weight: 1.05,
          dashArray: '5 4',
          opacity: 0.72,
          smoothFactor: 0.15,
          lineCap: 'round',
          lineJoin: 'round',
          interactive: false,
        }).addTo(group);

        // Optional companion dynasties (e.g., Sangam Cholas, Yadava/Hoysala, Vijayanagara)
        eraGeo.secondaryPolygons?.forEach((sec) => {
          const smoothSec = smoothClosedPolygon(sec.polygon, 2);
          const secPoly = L.polygon(smoothSec, {
            renderer: histRenderer,
            color: sec.color,
            weight: 2.2,
            opacity: 0.9,
            fillColor: sec.color,
            fillOpacity: 0.22,
            smoothFactor: 0.15,
            lineCap: 'round',
            lineJoin: 'round',
          });
          secPoly.bindTooltip(sec.label, { sticky: true, className: 'ias-map-tooltip' });
          secPoly.addTo(group);

          L.polygon(smoothSec, {
            renderer: histRenderer,
            fill: false,
            color: darkMode ? '#FDE68A' : '#3B2814',
            weight: 0.95,
            dashArray: '4 4',
            opacity: 0.6,
            smoothFactor: 0.15,
            lineCap: 'round',
            lineJoin: 'round',
            interactive: false,
          }).addTo(group);
        });

        // Sync SVG <clipPath> to real subcontinent coastlines so coastal washes never spill into ocean
        if (histRenderer && (indiaGeoJson || worldGeoJson)) {
          const syncLandClipPath = () => {
            const paneEl = map.getPane('historicalClipPane');
            const svgEl = paneEl?.querySelector('svg');
            const rootGroup = svgEl?.querySelector('g');
            if (!svgEl || !rootGroup) return;

            const pathParts: string[] = [];
            indiaGeoJson?.features.forEach((feat) => {
              appendGeoJsonRingsToSvgPath(feat.geometry, map, pathParts);
            });
            worldGeoJson?.features.forEach((feat) => {
              const cname = String(feat.properties?.name ?? '').toLowerCase();
              if (SUBCONTINENT_CLIP_COUNTRIES.has(cname) && cname !== 'india') {
                appendGeoJsonRingsToSvgPath(feat.geometry, map, pathParts);
              }
            });

            if (pathParts.length === 0) return;

            let defs = svgEl.querySelector('defs');
            if (!defs) {
              defs = document.createElementNS(SVG_NS, 'defs');
              svgEl.insertBefore(defs, svgEl.firstChild);
            }
            let clipEl = defs.querySelector('#ias-subcontinent-land-clip');
            if (!clipEl) {
              clipEl = document.createElementNS(SVG_NS, 'clipPath');
              clipEl.setAttribute('id', 'ias-subcontinent-land-clip');
              clipEl.setAttribute('clipPathUnits', 'userSpaceOnUse');
              const clipPathNode = document.createElementNS(SVG_NS, 'path');
              clipPathNode.setAttribute('clip-rule', 'evenodd');
              clipEl.appendChild(clipPathNode);
              defs.appendChild(clipEl);
            }
            const clipPathNode = clipEl.querySelector('path');
            if (clipPathNode) {
              clipPathNode.setAttribute('d', pathParts.join(' '));
            }
            rootGroup.setAttribute('clip-path', 'url(#ias-subcontinent-land-clip)');
          };

          syncLandClipPath();
          histRenderer.on('update', syncLandClipPath);
          map.on('moveend zoomend viewreset resize', syncLandClipPath);
          cleanupClipListener = () => {
            histRenderer.off('update', syncLandClipPath);
            map.off('moveend zoomend viewreset resize', syncLandClipPath);
          };
        }

        eraGeo.routes.forEach((route) => {
          const baseRoute = L.polyline(route.coords, {
            color: route.color,
            weight: 4.5,
            opacity: 0.3,
            smoothFactor: 2.5,
            lineCap: 'round',
            lineJoin: 'round',
          });
          const flowRoute = L.polyline(route.coords, {
            color: route.color,
            weight: 2.8,
            dashArray: '10 10',
            opacity: 0.95,
            smoothFactor: 2.5,
            lineCap: 'round',
            lineJoin: 'round',
            className: 'ias-corridor-flow',
          });
          baseRoute.bindTooltip(route.label, { sticky: true, className: 'ias-map-tooltip' });
          flowRoute.bindTooltip(route.label, { sticky: true, className: 'ias-map-tooltip' });
          baseRoute.addTo(group);
          flowRoute.addTo(group);
        });

        activeEra.sites.forEach((site) => {
          const coords = eraGeo.sites[site.id];
          if (!coords) return;
          const isCapital = eraGeo.imperialCapitals.includes(site.id);
          const isSelected = isFocusedSelection && site.id === selectedSiteId && !pinQuizActive;
          const shortSiteName = site.name.split(' (')[0];

          const handleSiteClick = (e: L.LeafletMouseEvent) => {
            if (callbacksRef.current.pinQuizActive) {
              L.DomEvent.stopPropagation(e);
              callbacksRef.current.onPinQuizMapClick(e.latlng.lat, e.latlng.lng);
              return;
            }
            callbacksRef.current.onSelectSite(site);
            setIsFocusedSelection(true);
            map.flyTo(coords, 7.5, FLY_POINT_OPTS);
          };

          if (isCapital) {
            const capitalMarker = L.marker(coords, {
              icon: createImperialCapitalIcon(eraGeo.territoryColor, isSelected),
            });
            capitalMarker.bindTooltip(`Imperial Capital: ${site.name} — ${site.role}`, {
              className: 'ias-map-tooltip',
            });
            capitalMarker.on('click', handleSiteClick);
            capitalMarker.addTo(group);
          } else {
            const sitePin = L.circleMarker(coords, {
              radius: isSelected ? 8.5 : 5.8,
              color: '#FFFFFF',
              weight: 2,
              fillColor: isSelected ? '#B45309' : '#1E293B',
              fillOpacity: 0.96,
            });
            sitePin.bindTooltip(`${site.name} — ${site.role}`, { className: 'ias-map-tooltip' });
            sitePin.on('click', handleSiteClick);
            sitePin.addTo(group);
          }

          if (!pinQuizActive) {
            const labelDirection = eraGeo.labelDirections?.[site.id] ?? 'top';
            const labelOffset = eraGeo.labelOffsets?.[site.id] ?? [0, isCapital ? -12 : -8];
            L.tooltip({
              permanent: true,
              direction: labelDirection,
              offset: labelOffset,
              className: isCapital
                ? 'ias-site-label ias-parchment-site-label ias-site-label-capital'
                : 'ias-site-label ias-parchment-site-label',
            })
              .setLatLng(coords)
              .setContent(isCapital ? `★ ${shortSiteName}` : shortSiteName)
              .addTo(group);
          }
        });
      }
    }

    // 4) WORLD GEOPOLITICS & MARITIME CHOKEPOINTS
    if (activeTab === 'world-geopolitics') {
      const groupFilter = WORLD_GROUPING_FILTERS.find((g) => g.id === worldGroupFilter);
      const activeGroupMembers = new Set(groupFilter?.members ?? []);

      if (worldGeoJson) {
        const countryByGeoName = new Map<string, WorldCountryProfile>();
        worldCountries.forEach((wc) => {
          const geoName = WORLD_COUNTRY_GEO_NAME[wc.id];
          if (geoName) countryByGeoName.set(geoName.toLowerCase(), wc);
        });

        const labelEntries: WorldLabelEntry[] = [];

        // 6-shade Oxford/UPSC Political Atlas fill base in Political Clean mode
        if (isPlainVector) {
          worldGeoJson.features.forEach((feature) => {
            const geoName = String(feature.properties?.name ?? '');
            L.geoJSON(feature as GeoJSON.GeoJsonObject, {
              interactive: false,
              style: {
                stroke: false,
                smoothFactor: 0.1,
                fillColor: getPoliticalShadeColor(geoName, darkMode),
                fillOpacity: 1,
              } as L.PolylineOptions,
            }).addTo(backdropGroup);
          });
        }

        worldGeoJson.features.forEach((feature) => {
          const geoName = String(feature.properties?.name ?? '');
          const curatedProfile = countryByGeoName.get(geoName.toLowerCase());
          const ringInfo = getLargestRingInfo(feature.geometry);
          const resolvedProfile = resolveCountryProfile(geoName, curatedProfile, ringInfo.anchor);
          const isSelected = Boolean(
            isFocusedSelection &&
              worldFocusType === 'country' &&
              resolvedProfile.id === selectedCountryId &&
              !pinQuizActive,
          );
          const isGroupMember =
            worldGroupFilter !== 'ALL' && activeGroupMembers.has(geoName);

          const baseBorderColor = isPlainVector
            ? darkMode
              ? '#475569'
              : '#64748B'
            : darkMode
              ? '#475569'
              : '#94A3B8';
          const baseStrokeWeight = 1.05;
          const baseFillColor = isSelected
            ? '#B45309'
            : isGroupMember
              ? '#0284C7'
              : getPoliticalShadeColor(geoName, darkMode);
          const baseFillOpacity = isSelected || isGroupMember ? (isPlainVector ? 0.2 : 0.16) : isPlainVector ? 0 : 0.03;
          const baseStrokeColor = isSelected ? '#B45309' : isGroupMember ? '#0284C7' : baseBorderColor;
          const baseWeight = isSelected || isGroupMember ? 2.0 : baseStrokeWeight;

          const layer = L.geoJSON(feature as GeoJSON.GeoJsonObject, {
            style: {
              color: baseStrokeColor,
              weight: baseWeight,
              opacity: 1,
              smoothFactor: 0.1,
              fillColor: baseFillColor,
              fillOpacity: baseFillOpacity,
            } as L.PolylineOptions,
          });

          layer.bindTooltip(
            curatedProfile ? `${curatedProfile.name} (${curatedProfile.capital})` : `${geoName} (${resolvedProfile.region})`,
            { sticky: true, className: 'ias-map-tooltip' },
          );

          layer.on({
            mouseover: () => {
              if (!isSelected && !isGroupMember) {
                layer.setStyle({
                  color: '#0284C7',
                  weight: 1.6,
                  fillColor: '#0284C7',
                  fillOpacity: 0.14,
                });
              }
            },
            mouseout: () => {
              if (!isSelected && !isGroupMember) {
                layer.setStyle({
                  color: baseStrokeColor,
                  weight: baseWeight,
                  fillColor: baseFillColor,
                  fillOpacity: baseFillOpacity,
                });
              }
            },
            click: (e: L.LeafletMouseEvent) => {
              if (callbacksRef.current.pinQuizActive) {
                L.DomEvent.stopPropagation(e);
                callbacksRef.current.onPinQuizMapClick(e.latlng.lat, e.latlng.lng);
                return;
              }
              callbacksRef.current.onSelectCountry(resolvedProfile);
              setIsFocusedSelection(true);
              const flyBounds = ringInfo.mainlandBounds ?? layer.getBounds();
              map.flyToBounds(flyBounds, { ...FLY_BOUNDS_OPTS, maxZoom: 5.5 });
            },
          });
          worldPolygonLayersRef.current.set(resolvedProfile.id, {
            layer,
            bounds: ringInfo.mainlandBounds,
          });

          const tier: 1 | 2 | 3 = WORLD_LABEL_TIER_1.has(geoName)
            ? 1
            : WORLD_LABEL_TIER_2.has(geoName)
              ? 2
              : 3;
          labelEntries.push({
            geoName,
            displayText: (WORLD_SHORT_DISPLAY_NAME[geoName] ?? geoName).toUpperCase(),
            tier,
            anchor: WORLD_LABEL_ANCHORS[geoName] ?? ringInfo.anchor,
            area: ringInfo.area,
          });

          layer.addTo(group);
        });

        WORLD_SOVEREIGN_DIRECTORY.forEach((entry) => {
          if (entry.isMicroStatePin) {
            labelEntries.push({
              geoName: entry.name,
              displayText: entry.name.toUpperCase(),
              tier: 3,
              anchor: entry.latLon,
              area: 0.05,
            });
          }
        });

        worldLabelEntriesRef.current = labelEntries;
      }

      // Highlight pin for selected micro-state / island sovereign nations not in 110m GeoJSON polygons
      if (isFocusedSelection && worldFocusType === 'country' && !pinQuizActive) {
        const selectedSov = getSovereignEntryById(selectedCountryId);
        if (selectedSov && selectedSov.isMicroStatePin) {
          L.circleMarker(selectedSov.latLon, {
            radius: 13,
            color: '#B45309',
            weight: 2,
            fillColor: '#B45309',
            fillOpacity: 0.22,
          }).addTo(group);
          L.circleMarker(selectedSov.latLon, {
            radius: 5.5,
            color: '#FFFFFF',
            weight: 2,
            fillColor: '#B45309',
            fillOpacity: 1,
          })
            .bindTooltip(`${selectedSov.name} (${selectedSov.capital})`, {
              permanent: true,
              direction: 'top',
              offset: [0, -8],
              className: 'ias-map-tooltip',
            })
            .addTo(group);
        }
      }

      // Chokepoints + INSTC / IMEC Strategic Corridors
      chokepoints.forEach((cp) => {
        const geo = MARITIME_CHOKEPOINT_COORDS[cp.id];
        if (!geo) return;
        const isSelected = Boolean(
          isFocusedSelection &&
            worldFocusType === 'chokepoint' &&
            cp.id === selectedChokepointId &&
            !pinQuizActive,
        );
        const isCorridorMatch =
          (worldGroupFilter === 'INSTC' && cp.id === 'cp-instc') ||
          (worldGroupFilter === 'IMEC' && cp.id === 'cp-imec');

        if (geo.corridorCoords) {
          const lineColor = isSelected || isCorridorMatch ? '#B45309' : '#0284C7';
          const corridorBase = L.polyline(geo.corridorCoords, {
            color: lineColor,
            weight: isSelected || isCorridorMatch ? 5.5 : 3.5,
            opacity: 0.25,
            smoothFactor: 0.1,
          });
          const corridorFlow = L.polyline(geo.corridorCoords, {
            color: lineColor,
            weight: isSelected || isCorridorMatch ? 3.2 : 2.1,
            dashArray: '10 10',
            opacity: 0.94,
            smoothFactor: 0.1,
            className: 'ias-corridor-flow',
          });
          corridorBase.bindTooltip(cp.name, { sticky: true, className: 'ias-map-tooltip' });
          corridorFlow.bindTooltip(cp.name, { sticky: true, className: 'ias-map-tooltip' });
          const handleCorridorClick = (e: L.LeafletMouseEvent) => {
            L.DomEvent.stopPropagation(e);
            setIsFocusedSelection(true);
            callbacksRef.current.onSelectChokepoint(cp);
          };
          corridorBase.on('click', handleCorridorClick);
          corridorFlow.on('click', handleCorridorClick);
          corridorBase.addTo(group);
          corridorFlow.addTo(group);

          const cLast = geo.corridorCoords.length - 1;
          if (cLast >= 1) {
            L.marker(geo.corridorCoords[cLast], {
              icon: createArrowHeadIcon(
                geo.corridorCoords[cLast - 1],
                geo.corridorCoords[cLast],
                lineColor,
                13,
              ),
              interactive: false,
            }).addTo(group);
          }
        }

        const marker = L.circleMarker([geo.lat, geo.lon], {
          radius: isSelected || isCorridorMatch ? 8 : 5.5,
          color: '#FFFFFF',
          weight: 2,
          fillColor: isSelected ? '#B45309' : cp.kind === 'Maritime Chokepoint' ? '#DC2626' : '#0284C7',
          fillOpacity: 0.96,
        });
        marker.bindTooltip(`${cp.name} — ${cp.kind}`, { className: 'ias-map-tooltip' });
        marker.on('click', (e: L.LeafletMouseEvent) => {
          if (callbacksRef.current.pinQuizActive) {
            L.DomEvent.stopPropagation(e);
            callbacksRef.current.onPinQuizMapClick(e.latlng.lat, e.latlng.lng);
            return;
          }
          callbacksRef.current.onSelectChokepoint(cp);
          setIsFocusedSelection(true);
          map.flyTo([geo.lat, geo.lon], 7.5, FLY_POINT_OPTS);
        });
        marker.addTo(group);
      });
    }

    return () => {
      cleanupClipListener?.();
    };
  }, [
    activeTab,
    indiaGeoJson,
    worldGeoJson,
    baseLayer,
    darkMode,
    states,
    selectedStateId,
    physicalSubMode,
    rivers,
    selectedRiverId,
    selectedTributaryName,
    osmParks,
    selectedOsmParkId,
    selectedPhysioId,
    selectedPhysicalKind,
    activeEra,
    selectedSiteId,
    worldCountries,
    worldFocusType,
    selectedCountryId,
    worldGroupFilter,
    chokepoints,
    selectedChokepointId,
    pinQuizActive,
    isFocusedSelection,
  ]);

  // Quantized zoom bucket for lightweight Tier 1 / Tier 2 / Tier 3 country label rendering
  const worldLabelZoomBucket = useMemo(() => Math.floor(currentZoom * 2) / 2, [currentZoom]);

  // Render non-interactive zoom-aware country labels in World Geopolitics mode
  useEffect(() => {
    const map = mapRef.current;
    const labelsGroup = worldLabelsGroupRef.current;
    if (!map || !labelsGroup) return;

    labelsGroup.clearLayers();
    if (activeTab !== 'world-geopolitics' || !showWorldLabels || !worldGeoJson) {
      return;
    }

    const zoom = worldLabelZoomBucket;
    const maxTier = zoom >= 4.0 ? 3 : zoom >= 2.75 ? 2 : zoom >= 1.5 ? 1 : 0;
    if (maxTier === 0) return;

    const candidates = worldLabelEntriesRef.current
      .filter((entry) => entry.tier <= maxTier)
      .sort((a, b) => a.tier - b.tier || b.area - a.area);

    const placedBoxes: { x: number; y: number; halfW: number; halfH: number }[] = [];
    const useDarkHalo = darkMode || baseLayer === 'satellite';
    const textColor = useDarkHalo ? '#F1F5F9' : '#1E293B';
    const textShadow = useDarkHalo
      ? '0 1px 2px rgba(15,23,42,0.95), 0 0 4px rgba(15,23,42,0.9)'
      : '0 1px 2px rgba(255,255,255,0.96), 0 0 4px rgba(255,255,255,0.9)';

    for (const entry of candidates) {
      const pt = map.latLngToLayerPoint(entry.anchor);
      const fontSize = entry.tier === 1 ? (zoom >= 2.75 ? 11 : 10) : entry.tier === 2 ? 9.5 : 9;
      const halfW = Math.max(26, entry.displayText.length * 3.2);
      const halfH = 8;

      // Always keep Tier 1 and Tier 2 countries clearly labeled; screen-space prune Tier 3 overlaps
      if (entry.tier === 3) {
        const overlaps = placedBoxes.some(
          (b) => Math.abs(b.x - pt.x) < b.halfW + halfW + 4 && Math.abs(b.y - pt.y) < b.halfH + halfH + 2,
        );
        if (overlaps) continue;
      }

      placedBoxes.push({ x: pt.x, y: pt.y, halfW, halfH });

      const fontWeight = entry.tier === 1 ? 700 : 600;
      const labelEl = document.createElement('div');
      labelEl.textContent = entry.displayText;
      labelEl.style.cssText = `pointer-events:none; transform:translate(-50%,-50%); white-space:nowrap; font-size:${fontSize}px; font-weight:${fontWeight}; letter-spacing:0.08em; color:${textColor}; text-shadow:${textShadow}; line-height:1; text-transform:uppercase; font-family:ui-sans-serif,system-ui,sans-serif;`;
      L.marker(entry.anchor, {
        pane: 'worldLabelsPane',
        interactive: false,
        keyboard: false,
        icon: L.divIcon({
          className: '',
          iconSize: [0, 0],
          iconAnchor: [0, 0],
          html: labelEl,
        }),
      }).addTo(labelsGroup);
    }
  }, [activeTab, showWorldLabels, worldGeoJson, worldLabelZoomBucket, darkMode, baseLayer]);

  // Smooth flyToBounds when user selects a State from sidebar / search / quick chips
  useEffect(() => {
    if (flyToStateSeq === 0 || activeTab !== 'india-political') return;
    const map = mapRef.current;
    const layer = statePolygonLayersRef.current.get(selectedStateId);
    if (map && layer) {
      setIsFocusedSelection(true);
      map.flyToBounds(layer.getBounds(), FLY_BOUNDS_OPTS);
    }
  }, [flyToStateSeq, selectedStateId, activeTab]);

  // Smooth flyTo when user selects a physical feature / physiographic zone / OSM park from sidebar list
  useEffect(() => {
    if (flyToPhysicalSeq === 0 || activeTab !== 'india-physical') return;
    const map = mapRef.current;
    if (!map) return;

    if (selectedPhysicalKind === 'physiography') {
      const region = INDIA_PHYSIOGRAPHIC_REGIONS.find((r) => r.id === selectedPhysioId);
      if (region) {
        setIsFocusedSelection(true);
        map.flyToBounds(L.latLngBounds(region.polygon), FLY_BOUNDS_OPTS);
      }
      return;
    }
    if (selectedPhysicalKind === 'osm-park') {
      const osm = osmParks.find((p) => p.id === selectedOsmParkId);
      if (osm) {
        setIsFocusedSelection(true);
        map.flyTo([osm.lat, osm.lon], 7.5, FLY_POINT_OPTS);
      }
      return;
    }
    const riverCoords = INDIA_RIVER_COORDS[selectedRiverId];
    if (riverCoords && riverCoords.length > 0) {
      const basinBounds = L.latLngBounds(riverCoords);
      const selectedRiver = rivers.find((r) => r.id === selectedRiverId);
      selectedRiver?.tributaries.forEach((trib) => {
        if (trib.coords.length > 0) basinBounds.extend(trib.coords);
      });
      setIsFocusedSelection(true);
      map.flyToBounds(basinBounds, FLY_BOUNDS_OPTS);
    }
  }, [
    flyToPhysicalSeq,
    activeTab,
    selectedPhysicalKind,
    selectedPhysioId,
    selectedOsmParkId,
    selectedRiverId,
    rivers,
    osmParks,
  ]);

  // Smooth flyToBounds when user clicks a specific Left/Right Bank tributary chip
  useEffect(() => {
    if (flyToTributarySeq === 0 || activeTab !== 'india-physical' || selectedPhysicalKind !== 'river') return;
    if (!selectedTributaryName) return;
    const map = mapRef.current;
    const selectedRiver = rivers.find((r) => r.id === selectedRiverId);
    const trib = selectedRiver?.tributaries.find((t) => t.name === selectedTributaryName);
    if (map && trib && trib.coords.length > 0) {
      setIsFocusedSelection(true);
      map.flyToBounds(L.latLngBounds(trib.coords), FLY_BOUNDS_OPTS);
    }
  }, [flyToTributarySeq, activeTab, selectedPhysicalKind, selectedRiverId, selectedTributaryName, rivers]);

  // Smooth flyTo when user selects a country or chokepoint from World sidebar
  useEffect(() => {
    if (flyToWorldSeq === 0 || activeTab !== 'world-geopolitics') return;
    const map = mapRef.current;
    if (!map) return;
    if (worldFocusType === 'chokepoint') {
      const cpGeo = MARITIME_CHOKEPOINT_COORDS[selectedChokepointId];
      if (cpGeo) {
        setIsFocusedSelection(true);
        map.flyTo([cpGeo.lat, cpGeo.lon], 7.5, FLY_POINT_OPTS);
      }
      return;
    }
    const countryEntry = worldPolygonLayersRef.current.get(selectedCountryId);
    if (countryEntry) {
      setIsFocusedSelection(true);
      const flyBounds = countryEntry.bounds ?? countryEntry.layer.getBounds();
      map.flyToBounds(flyBounds, { ...FLY_BOUNDS_OPTS, maxZoom: 5.5 });
      return;
    }
    const sovereignPoint = getSovereignEntryById(selectedCountryId);
    if (sovereignPoint) {
      setIsFocusedSelection(true);
      map.flyTo(sovereignPoint.latLon, 7.5, FLY_POINT_OPTS);
    }
  }, [flyToWorldSeq, activeTab, worldFocusType, selectedCountryId, selectedChokepointId]);

  // Smooth flyTo when user selects a Historical Site from sidebar
  useEffect(() => {
    if (flyToHistoricalSeq === 0 || activeTab !== 'historical-eras') return;
    const map = mapRef.current;
    const eraGeo = HISTORICAL_GEO_DATA[activeEra.id];
    const coords = eraGeo?.sites[selectedSiteId];
    if (map && coords) {
      setIsFocusedSelection(true);
      map.flyTo(coords, 7.5, FLY_POINT_OPTS);
    }
  }, [flyToHistoricalSeq, activeTab, activeEra.id, selectedSiteId]);

  // Render Pin-Drop Quiz markers & accuracy line
  useEffect(() => {
    const quizGroup = quizGroupRef.current;
    if (!quizGroup) return;
    quizGroup.clearLayers();

    if (!pinQuizActive) return;

    if (pinQuizGuessLatLon) {
      L.circleMarker(pinQuizGuessLatLon, {
        radius: 7,
        color: '#FFFFFF',
        weight: 2,
        fillColor: '#DC2626',
        fillOpacity: 1,
      })
        .bindTooltip('Your Pin Drop', { className: 'ias-map-tooltip' })
        .addTo(quizGroup);
    }

    if (pinQuizShowAnswer && pinQuizTargetLatLon) {
      if (pinQuizGuessLatLon) {
        L.polyline([pinQuizGuessLatLon, pinQuizTargetLatLon], {
          color: '#16A34A',
          weight: 2.5,
          dashArray: '5 5',
        }).addTo(quizGroup);
      }

      L.circleMarker(pinQuizTargetLatLon, {
        radius: 9,
        color: '#FFFFFF',
        weight: 2.5,
        fillColor: '#16A34A',
        fillOpacity: 0.95,
      })
        .bindTooltip('Exact Location', { permanent: true, className: 'ias-map-tooltip', direction: 'top' })
        .addTo(quizGroup);
    }
  }, [pinQuizActive, pinQuizShowAnswer, pinQuizTargetLatLon, pinQuizGuessLatLon]);

  function triggerPulse(kind: 'in' | 'out' | 'reset') {
    setZoomPulse(kind);
    window.setTimeout(() => setZoomPulse((prev) => (prev === kind ? null : prev)), 440);
  }

  function handleZoomIn() {
    const map = mapRef.current;
    if (!map) return;
    triggerPulse('in');
    map.setZoom(Math.min(MAX_ZOOM, map.getZoom() + 0.75), { animate: true });
  }

  function handleZoomOut() {
    const map = mapRef.current;
    if (!map) return;
    triggerPulse('out');
    map.setZoom(Math.max(MIN_ZOOM, map.getZoom() - 0.75), { animate: true });
  }

  function handleResetView() {
    const map = mapRef.current;
    if (!map) return;
    triggerPulse('reset');
    setIsFocusedSelection(false);
    callbacksRef.current.onResetSelection?.();
    if (activeTab === 'world-geopolitics') {
      map.flyToBounds(WORLD_BOUNDS, { padding: [12, 12], duration: 0.75, easeLinearity: 0.22 });
    } else {
      map.flyToBounds(INDIA_BOUNDS, { padding: [18, 18], duration: 0.75, easeLinearity: 0.22 });
    }
  }

  const baseOverviewZoom = activeTab === 'world-geopolitics' ? 1.75 : 4.5;
  const zoomScaleDisplay = (currentZoom / baseOverviewZoom).toFixed(1);
  const showFullMapPill =
    !pinQuizActive && (isFocusedSelection || currentZoom > (activeTab === 'world-geopolitics' ? 2.6 : 5.2));

  return (
    <div
      className={`relative isolate z-0 w-full h-[540px] lg:h-[620px] rounded-xl border overflow-hidden ${
        activeTab === 'historical-eras'
          ? 'ias-parchment-map border-[#B8A992] dark:border-[#6E5A44] bg-[#D9E3E8] dark:bg-[#101924]'
          : activeTab === 'world-geopolitics' && baseLayer === 'political'
            ? 'border-slate-200 dark:border-slate-700 bg-[#DCE9F2] dark:bg-[#0B1526] [&_.leaflet-container]:!bg-[#DCE9F2] dark:[&_.leaflet-container]:!bg-[#0B1526]'
            : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900'
      }`}
    >
      <div
        ref={containerRef}
        className={`w-full h-full ${pinQuizActive ? 'cursor-crosshair' : ''}`}
        aria-label="Interactive GIS Map"
      />

      {/* Subtle Printed Parchment Grain Texture on Historical Atlas */}
      {activeTab === 'historical-eras' && (
        <div className="pointer-events-none absolute inset-0 z-[350] ias-parchment-grain opacity-60" />
      )}

      {/* Ornate Double-Bordered Parchment Title Cartouche (Historical Empires) */}
      {activeTab === 'historical-eras' && !pinQuizActive && (
        <div className="pointer-events-none absolute top-14 left-3 z-[400] max-w-[270px] rounded-md border-2 border-[#8B6F47] bg-[#FDF8EE]/95 dark:bg-[#1E1812]/95 p-1 shadow-md">
          <div className="border border-[#B8A992] dark:border-[#6E5A44] px-2.5 py-1.5">
            <div className="font-mono-code text-[9px] font-bold uppercase tracking-[0.14em] text-[#8B6F47] dark:text-amber-300">
              Atlas Plate • {activeEra.period}
            </div>
            <div className="font-editorial text-xs font-bold leading-snug text-[#3B2814] dark:text-[#F3E8D2] mt-0.5">
              {activeEra.title}
            </div>
            <div className="text-[10px] text-[#5C442B] dark:text-amber-200/80 mt-0.5">
              <strong>Capital:</strong> {activeEra.capital}
            </div>
          </div>
        </div>
      )}

      {/* Top-Left: Base Layer Switcher (Political Clean | Physical Terrain | Satellite) */}
      <div className="absolute top-3 left-3 z-[400] flex flex-wrap items-center gap-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200/80 dark:border-slate-700 rounded-xl p-1 shadow-md">
        <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          Base
        </span>
        {BASE_LAYER_BUTTONS.map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => onBaseLayerChange(btn.id)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
              baseLayer === btn.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-indigo-50/60 dark:hover:bg-slate-800'
            }`}
          >
            {btn.label}
          </button>
        ))}
        {activeTab === 'world-geopolitics' && (
          <>
            <span className="hidden sm:inline-block w-px h-4 bg-slate-200 dark:bg-slate-700 mx-0.5" />
            <button
              type="button"
              onClick={() => setShowWorldLabels((prev) => !prev)}
              aria-pressed={showWorldLabels}
              title="Toggle country name labels on map"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                showWorldLabels
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-indigo-50/60 dark:hover:bg-slate-800'
              }`}
            >
              <Tag className="w-3 h-3" />
              <span>Labels: {showWorldLabels ? 'On' : 'Off'}</span>
            </button>
          </>
        )}
      </div>

      {/* One-Click Return to Overview Pill when zoomed / inspecting */}
      {showFullMapPill && (
        <button
          type="button"
          onClick={handleResetView}
          className="absolute top-3 right-16 z-[400] inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-sm hover:bg-indigo-700 transition-all"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{activeTab === 'world-geopolitics' ? 'Zoom Out to Full World Map' : 'Zoom Out to Full India Map'}</span>
        </button>
      )}

      {/* Top-Right: Animated Zoom Controls + Live Tabular Zoom Badge + Fit Overview */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col items-center gap-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-lg p-1 shadow-md">
        <button
          type="button"
          onClick={handleZoomIn}
          disabled={currentZoom >= MAX_ZOOM - 0.05}
          title="Zoom In (+0.75)"
          className={`p-1.5 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-all active:scale-95 ${
            zoomPulse === 'in' ? 'ias-zoom-ripple' : ''
          }`}
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        <div
          title={`Current map zoom level (${currentZoom.toFixed(2)})`}
          className="px-1 py-0.5 text-center leading-tight select-none"
        >
          <div className="font-mono-code text-[10px] font-bold text-[#0F172A] dark:text-slate-100">
            {zoomScaleDisplay}x
          </div>
          <div className="font-mono-code text-[9px] text-slate-500 dark:text-slate-400">
            Z{currentZoom.toFixed(1)}
          </div>
        </div>

        <button
          type="button"
          onClick={handleZoomOut}
          disabled={currentZoom <= MIN_ZOOM + 0.05}
          title="Zoom Out (-0.75)"
          className={`p-1.5 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-all active:scale-95 ${
            zoomPulse === 'out' ? 'ias-zoom-ripple' : ''
          }`}
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <div className="w-full h-px bg-slate-200 dark:bg-slate-700 my-0.5" />
        <button
          type="button"
          onClick={handleResetView}
          title={activeTab === 'world-geopolitics' ? 'Fit Full World Map' : 'Fit All India / Back to Overview'}
          className={`p-1.5 rounded-md text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-all active:scale-95 ${
            zoomPulse === 'reset' ? 'ias-zoom-ripple' : ''
          }`}
        >
          <LocateFixed className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom-Left: Floating UPSC Atlas Legend & Action Banner */}
      {!pinQuizActive && !geoLoading && !geoError && (
        <div className="absolute bottom-3 left-3 z-[400] max-w-xs sm:max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm p-3 shadow-lg text-[11px] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-code font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              UPSC Atlas Legend
            </span>
            <span className="font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
              {activeTab === 'india-political'
                ? '36 States & UTs'
                : activeTab === 'historical-eras'
                  ? `Era ${activeEra.eraNumber}`
                  : activeTab === 'world-geopolitics'
                    ? 'Global Geopolitics'
                    : physicalSubMode === 'rivers'
                      ? '9 River Systems'
                      : physicalSubMode === 'mountains'
                        ? '7 Mountain Ranges'
                        : physicalSubMode === 'plateaus'
                          ? '4 Peninsular Plateaus'
                          : physicalSubMode === 'plains'
                            ? '4 Alluvial & Coastal Plains'
                            : '107 Protected Areas'}
            </span>
          </div>

          {activeTab === 'india-physical' && physicalSubMode === 'rivers' && (
            <div className="space-y-1 text-slate-700 dark:text-slate-300">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-1 rounded bg-[#0369A1]" /> Himalayan (Perennial)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-1 rounded bg-[#0F766E]" /> Peninsular (Seasonal)
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Directional dashes stream from <strong>● Origin Glacier/Highland</strong> →{' '}
                <strong>▲ Mouth/Delta</strong>.
              </p>
            </div>
          )}

          {activeTab === 'india-physical' && physicalSubMode === 'mountains' && (
            <div className="space-y-1 text-slate-700 dark:text-slate-300">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#6366F1]/40 border border-[#4338CA]" /> Fold &amp; Horst Ranges
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-[#312E81]" /> Structural Crestline
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Covers Tertiary fold Himalayas, Precambrian Aravalli, block Vindhya–Satpura &amp; Ghats escarpments.
              </p>
            </div>
          )}

          {activeTab === 'india-physical' && physicalSubMode === 'plateaus' && (
            <div className="space-y-1 text-slate-700 dark:text-slate-300">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#F59E0B]/40 border border-dashed border-[#C2410C]" /> Basalt Traps &amp; Gondwana Shield
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Cretaceous lava shields (Deccan/Malwa) &amp; Precambrian mineral-rich crystalline blocks (Chota Nagpur/Meghalaya).
              </p>
            </div>
          )}

          {activeTab === 'india-physical' && physicalSubMode === 'plains' && (
            <div className="space-y-1 text-slate-700 dark:text-slate-300">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#10B981]/35 border border-[#059669]" /> Alluvial, Arid &amp; Coastal Plains
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Foredeep Bhabar–Terai–Khadar alluvium, Marusthali aeolian shelf, estuarine West Coast &amp; deltaic East Coast.
              </p>
            </div>
          )}

          {activeTab === 'india-physical' && physicalSubMode === 'protected-areas' && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C]" /> Tiger Reserve
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" /> National Park
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#059669]" /> Sanctuary
              </span>
            </div>
          )}

          {activeTab === 'india-political' && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-sm bg-[#0F172A] border border-[#B45309]" /> Selected State/UT
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-sm bg-white border border-slate-500" /> Boundary
              </span>
            </div>
          )}

          {activeTab === 'historical-eras' && (
            <div className="space-y-1 text-slate-700 dark:text-slate-300">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3 h-3 rounded-sm border"
                    style={{
                      backgroundColor: `${HISTORICAL_GEO_DATA[activeEra.id]?.territoryColor ?? '#92400E'}2B`,
                      borderColor: HISTORICAL_GEO_DATA[activeEra.id]?.territoryColor ?? '#92400E',
                    }}
                  />
                  Empire Extent
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-[#0F172A] border border-[#D97706] text-[8px] text-[#FDE68A]">
                    ★
                  </span>
                  Imperial Capitals
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1E293B] border border-white" /> Sites &amp; Edicts
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="w-4 h-0.5 border-t-2 border-dashed border-[#B45309]" />
                <span>Animated Trade, Highway &amp; Campaign Routes</span>
              </div>
            </div>
          )}

          {activeTab === 'world-geopolitics' && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" /> Chokepoint
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-4 h-1 rounded bg-[#0284C7]" /> Sea Lane / Corridor
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-sm bg-[#0284C7]/50 border border-[#0369A1]" /> Active Bloc
              </span>
            </div>
          )}

          <p className="pt-1 border-t border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-[#0F172A] dark:text-slate-200">
            Click any highlighted region or river on the map to view its full UPSC Prelims &amp; Mains briefing on the right.
          </p>
        </div>
      )}

      {geoLoading && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-slate-900/20 backdrop-blur-[1px]">
          {partnerActive ? (
            <div className="partner-glass-card rounded-2xl border px-5 py-3 shadow-lg">
              <PartnerHeartbeatLoader compact label="Opening Map Boundaries…" className="text-xs font-semibold text-rose-700 dark:text-rose-200" />
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2.5 text-xs font-semibold shadow-lg">
              <Loader2 className="w-4 h-4 animate-spin text-[#B45309]" />
              Loading Real GeoJSON Boundaries...
            </div>
          )}
        </div>
      )}

      {geoError && (
        <div className="absolute bottom-3 left-3 z-[500] bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2 text-xs font-medium shadow">
          Boundary load error: {geoError}
        </div>
      )}

      {tileFallbackNotice && (
        <div className="absolute bottom-3 right-3 z-[450] flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50/95 px-3 py-2 text-[11px] font-medium text-amber-950 shadow-md dark:border-amber-700 dark:bg-slate-900/95 dark:text-amber-200">
          <span>Tiles unavailable offline — vector atlas active.</span>
          <button
            type="button"
            onClick={() => onBaseLayerChange('political')}
            className="rounded-lg bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold text-white hover:bg-indigo-700"
          >
            Political Clean
          </button>
        </div>
      )}
    </div>
  );
}
