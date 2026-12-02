import React, { useMemo, useState } from 'react';
import rawData from './data/miaoliPopulation.json';
import { MiaoliDataset } from './types';
import { OverviewTab } from './components/OverviewTab';
import { TownshipCompareTab } from './components/TownshipCompareTab';
import { MonthlyTrendTab } from './components/MonthlyTrendTab';
import { AgePyramidTab } from './components/AgePyramidTab';
import { VillageDrilldownTab } from './components/VillageDrilldownTab';
import { PowerBiAndIndigenousTab } from './components/PowerBiAndIndigenousTab';
import {
  BarChart3,
  Building2,
  CalendarRange,
  Download,
  ExternalLink,
  Laptop2,
  MapPin,
  RotateCcw,
  Users,
} from 'lucide-react';

const data = rawData as unknown as MiaoliDataset;

type TabId = 'overview' | 'compare' | 'monthly' | 'age' | 'villages' | 'powerbi';

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: '全縣人口總覽', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'compare', label: '18 鄉鎮市比較', icon: <Building2 className="w-4 h-4" /> },
  { id: 'monthly', label: '月報趨勢與明細表', icon: <CalendarRange className="w-4 h-4" /> },
  { id: 'age', label: '人口金字塔與高齡化', icon: <Users className="w-4 h-4" /> },
  { id: 'villages', label: '277 村里深度鑽取', icon: <MapPin className="w-4 h-4" /> },
  { id: 'powerbi', label: 'Power BI 模型與原住民', icon: <Laptop2 className="w-4 h-4" /> },
];

const MIN_ROC_YEAR = Math.min(...data.monthlySeries.map((m) => m.rocYear));
const MAX_ROC_YEAR = data.meta.latestRocYear;
const ROC_YEARS = Array.from(
  { length: MAX_ROC_YEAR - MIN_ROC_YEAR + 1 },
  (_, i) => MIN_ROC_YEAR + i
);

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [selectedArea, setSelectedArea] = useState<string>('苗栗縣全縣');
  const [startRocYear, setStartRocYear] = useState<number>(MIN_ROC_YEAR);
  const [endRocYear, setEndRocYear] = useState<number>(MAX_ROC_YEAR);

  const townshipNames = useMemo(() => data.townships.map((t) => t.name), []);

  const handleStartYearChange = (val: number) => {
    setStartRocYear(val);
    if (val > endRocYear) setEndRocYear(val);
  };

  const handleEndYearChange = (val: number) => {
    setEndRocYear(val);
    if (val < startRocYear) setStartRocYear(val);
  };

  const handleReset = () => {
    setSelectedArea('苗栗縣全縣');
    setStartRocYear(MIN_ROC_YEAR);
    setEndRocYear(MAX_ROC_YEAR);
  };

  const exportCurrentFilterCsv = () => {
    const isCounty = selectedArea === '苗栗縣全縣';
    const filtered = data.monthlySeries.filter(
      (m) => m.rocYear >= startRocYear && m.rocYear <= endRocYear
    );
    const headers = [
      '西元年',
      '民國年',
      '月',
      '地區',
      '總人口',
      '戶數',
      '男',
      '女',
      '出生',
      '死亡',
      '自然增減',
      '遷入',
      '遷出',
      '淨遷徙',
      '結婚',
      '離婚',
    ];
    const lines = [headers.join(',')];
    for (const m of filtered) {
      const snap = isCounty ? m : m.townships[selectedArea];
      if (!snap) continue;
      lines.push(
        [
          m.adYear,
          m.rocYear,
          m.month,
          selectedArea,
          snap.total,
          snap.households,
          snap.male,
          snap.female,
          snap.birth,
          snap.death,
          snap.naturalIncrease,
          snap.moveIn,
          snap.moveOut,
          snap.netMigration,
          snap.marriage,
          snap.divorce,
        ].join(',')
      );
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `苗栗縣人口官方實測_${selectedArea}_民國${startRocYear}-${endRocYear}年.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F3F2F1] pb-10">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-4 space-y-4">
        {/* Hero Banner (Navy-to-Teal Gradient matching user's reference style) */}
        <header className="rounded-2xl bg-gradient-to-r from-[#0F2442] via-[#134E5E] to-[#0E746D] text-white p-5 sm:p-7 shadow-lg relative overflow-hidden">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F2C811] text-[#1E293B]">
                  Power BI 互動式商業智慧報表
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/15 border border-white/20 text-teal-50">
                  最新資料：{data.meta.latestLabel}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
                苗栗縣人口互動式分析儀表板（2003–2026 / 民國 92–115 年）
              </h1>
              <p className="text-xs sm:text-sm text-teal-100/95 mt-1.5">
                唯一資料來源：
                <a
                  href={data.meta.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-teal-300/70 hover:text-white font-semibold inline-flex items-center gap-1"
                >
                  苗栗縣政府民政處戶政服務網 <ExternalLink className="w-3.5 h-3.5" />
                </a>
                （涵蓋 18 鄉鎮市、{data.meta.villageCount} 村里、完整 24 年共 {data.monthlySeries.length} 個月官方實測統計彙總）
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/12 border border-white/20">
                  官方實測數據 100% 校驗
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/12 border border-white/20">
                  多圖表即時交叉篩選
                </span>
                <button
                  type="button"
                  onClick={exportCurrentFilterCsv}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold bg-white text-[#0F2442] hover:bg-teal-50 shadow-sm transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  匯出目前篩選 CSV
                </button>
              </div>
            </div>

            {/* Right Quick Summary Badge */}
            <div className="bg-black/20 backdrop-blur-sm border border-white/15 rounded-xl p-4 min-w-[240px]">
              <div className="text-[11px] text-teal-200 font-medium">全苗栗縣官方總人口</div>
              <div className="text-2xl font-extrabold mt-0.5">
                {data.countyLatest.total.toLocaleString()} <span className="text-sm font-normal">人</span>
              </div>
              <div className="text-[11px] text-teal-100/90 mt-1.5 flex items-center justify-between gap-3 border-t border-white/10 pt-1.5">
                <span>18 鄉鎮市</span>
                <span>{data.meta.villageCount} 村里</span>
                <span>{data.countyLatest.households.toLocaleString()} 戶</span>
              </div>
            </div>
          </div>
        </header>

        {/* Control Bar + Interactive Pill Navigation Tabs */}
        <section className="pbi-card p-4 space-y-3.5 sticky top-2 z-20 backdrop-blur-md bg-white/95">
          {/* Slicers Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-[#334155]">地區切換：</label>
                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  className="text-xs sm:text-sm font-semibold text-[#0F172A] bg-white border-2 border-[#0F2442]/80 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40"
                >
                  <option value="苗栗縣全縣">苗栗縣全縣（18 鄉鎮市總計）</option>
                  {townshipNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-[#334155]">年份區間：</label>
                <select
                  value={startRocYear}
                  onChange={(e) => handleStartYearChange(Number(e.target.value))}
                  className="text-xs sm:text-sm font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40"
                >
                  {ROC_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y + 1911} ({y}年)
                    </option>
                  ))}
                </select>
                <span className="text-xs text-[#64748B] font-semibold">至</span>
                <select
                  value={endRocYear}
                  onChange={(e) => handleEndYearChange(Number(e.target.value))}
                  className="text-xs sm:text-sm font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40"
                >
                  {ROC_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y + 1911} ({y}年)
                    </option>
                  ))}
                </select>
                <div className="hidden md:flex items-center gap-1 ml-1">
                  {[
                    { label: '全部24年', s: MIN_ROC_YEAR, e: MAX_ROC_YEAR },
                    { label: '近10年', s: Math.max(MIN_ROC_YEAR, MAX_ROC_YEAR - 10), e: MAX_ROC_YEAR },
                    { label: '近5年', s: Math.max(MIN_ROC_YEAR, MAX_ROC_YEAR - 5), e: MAX_ROC_YEAR },
                  ].map((q) => {
                    const active = startRocYear === q.s && endRocYear === q.e;
                    return (
                      <button
                        key={q.label}
                        type="button"
                        onClick={() => {
                          setStartRocYear(q.s);
                          setEndRocYear(q.e);
                        }}
                        className={`px-2 py-1 text-[11px] rounded-md font-semibold transition-colors ${
                          active
                            ? 'bg-[#0F2442] text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {q.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {selectedArea !== '苗栗縣全縣' && (
                <span className="text-xs px-2.5 py-1 rounded-full bg-teal-50 text-[#0F766E] border border-teal-200 font-semibold">
                  已篩選：{selectedArea}
                </span>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#475569] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                重置條件
              </button>
            </div>
          </div>

          {/* Interactive Tab Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#F1F5F9]">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-[13px] font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#0F766E] text-white shadow-sm'
                      : 'bg-[#F8FAFC] text-[#334155] border border-[#E2E8F0] hover:bg-[#F1F5F9]'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Page Canvas */}
        <main>
          {activeTab === 'overview' && (
            <OverviewTab
              data={data}
              selectedArea={selectedArea}
              startRocYear={startRocYear}
              endRocYear={endRocYear}
              onSelectArea={setSelectedArea}
            />
          )}
          {activeTab === 'compare' && (
            <TownshipCompareTab
              data={data}
              selectedArea={selectedArea}
              startRocYear={startRocYear}
              endRocYear={endRocYear}
              onSelectArea={setSelectedArea}
            />
          )}
          {activeTab === 'monthly' && (
            <MonthlyTrendTab
              data={data}
              selectedArea={selectedArea}
              startRocYear={startRocYear}
              endRocYear={endRocYear}
            />
          )}
          {activeTab === 'age' && (
            <AgePyramidTab
              data={data}
              selectedArea={selectedArea}
              onSelectArea={setSelectedArea}
            />
          )}
          {activeTab === 'villages' && (
            <VillageDrilldownTab
              data={data}
              selectedArea={selectedArea}
              onSelectArea={setSelectedArea}
            />
          )}
          {activeTab === 'powerbi' && <PowerBiAndIndigenousTab data={data} />}
        </main>

        {/* Footer */}
        <footer className="text-center text-xs text-[#64748B] pt-4 border-t border-[#E1DFDD]">
          資料唯一依據：
          <a
            href={data.meta.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="text-[#0F766E] font-semibold hover:underline"
          >
            苗栗縣政府戶政服務網 ({data.meta.sourceUrl})
          </a>
          ｜資料擷取時間：{data.meta.generatedAt}｜Power BI 星型資料模型同步支援
        </footer>
      </div>
    </div>
  );
}

export default App;
