// src/utils/indiaMacroIndicators.ts
export interface MacroIndicator {
  code: string;
  label: string;
  latestYear: string;
  value: number;
  unit: string;
  source: 'Live World Bank API' | 'Cached World Bank Baseline';
}

const WORLD_BANK_INDICATORS = [
  {
    code: 'NY.GDP.MKTP.KD.ZG',
    label: 'India Real GDP Growth (Annual %)',
    unit: '%',
    fallbackYear: '2024',
    fallbackValue: 6.5,
  },
  {
    code: 'FP.CPI.TOTL.ZG',
    label: 'Consumer Price Inflation (CPI %)',
    unit: '%',
    fallbackYear: '2024',
    fallbackValue: 4.9,
  },
  {
    code: 'SL.TLF.CACT.FE.ZS',
    label: 'Female Labor Force Participation (%)',
    unit: '%',
    fallbackYear: '2024',
    fallbackValue: 32.7,
  },
  {
    code: 'EG.FEC.RNEW.ZS',
    label: 'Renewable Energy Consumption (% of Total)',
    unit: '%',
    fallbackYear: '2022',
    fallbackValue: 34.9,
  },
  {
    code: 'GC.DOD.TOTL.GD.ZS',
    label: 'Central Govt Debt (% of GDP)',
    unit: '%',
    fallbackYear: '2023',
    fallbackValue: 57.1,
  },
] as const;

export function getCachedMacroBaseline(): MacroIndicator[] {
  return WORLD_BANK_INDICATORS.map((ind) => ({
    code: ind.code,
    label: ind.label,
    latestYear: ind.fallbackYear,
    value: ind.fallbackValue,
    unit: ind.unit,
    source: 'Cached World Bank Baseline',
  }));
}

export async function fetchIndiaMacroSnapshot(): Promise<MacroIndicator[]> {
  const results = await Promise.all(
    WORLD_BANK_INDICATORS.map(async (ind): Promise<MacroIndicator> => {
      try {
        const res = await fetch(
          `https://api.worldbank.org/v2/country/IND/indicator/${ind.code}?format=json&per_page=6`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as unknown[];
        const series = Array.isArray(data) && Array.isArray(data[1]) ? (data[1] as Array<{ value: number | null; date: string }>) : [];
        const latest = series.find((entry) => entry.value !== null && entry.value !== undefined);
        if (latest && typeof latest.value === 'number') {
          return {
            code: ind.code,
            label: ind.label,
            latestYear: latest.date,
            value: Number(latest.value.toFixed(2)),
            unit: ind.unit,
            source: 'Live World Bank API',
          };
        }
      } catch {
        // Fallback gracefully when offline or rate-limited
      }
      return {
        code: ind.code,
        label: ind.label,
        latestYear: ind.fallbackYear,
        value: ind.fallbackValue,
        unit: ind.unit,
        source: 'Cached World Bank Baseline',
      };
    })
  );

  return results;
}
