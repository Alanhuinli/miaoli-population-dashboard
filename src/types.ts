export interface TownshipRecord {
  unit: string;
  name: string;
  region: string;
  neighborhoods: number;
  households: number;
  male: number;
  female: number;
  total: number;
  moveIn: number;
  moveOut: number;
  netMigration: number;
  birth: number;
  death: number;
  naturalIncrease: number;
  marriage: number;
  divorce: number;
  sexRatio: number;
  avgHouseholdSize: number;
  youth: number;
  working: number;
  elderly: number;
  youthPct: number;
  workingPct: number;
  elderlyPct: number;
  agingIndex: number;
  dependencyRatio: number;
  indigenousTotal: number;
  indigenousPlains: number;
  indigenousMountain: number;
  indigenousPingpu: number;
  villageCount: number;
  yoyChange: number;
  yoyPct: number;
  tenYrChange: number;
  tenYrPct: number;
}

export interface VillageRecord {
  name: string;
  neighborhoods: number;
  households: number;
  male: number;
  female: number;
  total: number;
  moveIn: number;
  moveOut: number;
  netMigration: number;
  birth: number;
  death: number;
  naturalIncrease: number;
  marriage: number;
  divorce: number;
  sexRatio: number;
  avgHouseholdSize: number;
}

export interface AgeBracket {
  ageGroup: string;
  male: number;
  female: number;
  total: number;
}

export interface AgeMetrics {
  youth: number;
  working: number;
  elderly: number;
  total: number;
  youthPct: number;
  workingPct: number;
  elderlyPct: number;
  agingIndex: number;
  dependencyRatio: number;
}

export interface AnnualPoint {
  rocYear: number;
  adYear: number;
  month: number;
  label: string;
  total: number;
  male: number;
  female: number;
  households: number;
  birth: number;
  death: number;
  moveIn: number;
  moveOut: number;
  marriage: number;
  divorce: number;
  byTownship: Record<string, number>;
}

export interface MonthlyTownshipSnapshot {
  total: number;
  households: number;
  male: number;
  female: number;
  moveIn: number;
  moveOut: number;
  netMigration: number;
  birth: number;
  death: number;
  naturalIncrease: number;
  marriage: number;
  divorce: number;
}

export interface MonthlyPoint {
  rocYear: number;
  adYear: number;
  month: number;
  period: string;
  adPeriod: string;
  total: number;
  male: number;
  female: number;
  households: number;
  moveIn: number;
  moveOut: number;
  netMigration: number;
  birth: number;
  death: number;
  naturalIncrease: number;
  marriage: number;
  divorce: number;
  townships: Record<string, MonthlyTownshipSnapshot>;
}

export interface MiaoliDataset {
  meta: {
    sourceName: string;
    sourceUrl: string;
    ageSourceUrl: string;
    indigenousSourceUrl: string;
    latestRocYear: number;
    latestAdYear: number;
    latestMonth: number;
    latestLabel: string;
    generatedAt: string;
    townshipCount: number;
    villageCount: number;
  };
  countyLatest: {
    neighborhoods: number;
    households: number;
    male: number;
    female: number;
    total: number;
    moveIn: number;
    moveOut: number;
    netMigration: number;
    birth: number;
    death: number;
    naturalIncrease: number;
    marriage: number;
    divorce: number;
    sexRatio: number;
    avgHouseholdSize: number;
    youth: number;
    working: number;
    elderly: number;
    youthPct: number;
    workingPct: number;
    elderlyPct: number;
    agingIndex: number;
    dependencyRatio: number;
    indigenousTotal: number;
    indigenousPlains: number;
    indigenousMountain: number;
    indigenousPingpu: number;
    yoyChange: number;
    yoyPct: number;
  };
  townships: TownshipRecord[];
  villagesByTownship: Record<string, VillageRecord[]>;
  ageByArea: Record<string, AgeBracket[]>;
  ageMetricsByArea: Record<string, AgeMetrics>;
  indigenous: {
    total: { name: string; total: number; plains: number; mountain: number; pingpu: number };
    byTownship: { name: string; total: number; plains: number; mountain: number; pingpu: number }[];
  };
  annualSeries: AnnualPoint[];
  monthlySeries: MonthlyPoint[];
}
