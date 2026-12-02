import React, { useState } from 'react';
import { TownshipRecord } from '../types';

interface MiaoliMapGridProps {
  townships: TownshipRecord[];
  selectedTownship: string;
  onSelectTownship: (name: string) => void;
}

type MapMetric = 'total' | 'elderlyPct' | 'tenYrPct' | 'netMigration';

// Geographic tile grid mirroring Miaoli County's true 18-township spatial layout (5 cols x 5 rows)
const GRID_LAYOUT: { name: string; col: number; row: number }[] = [
  { name: '竹南鎮', col: 2, row: 1 },
  { name: '頭份市', col: 3, row: 1 },
  { name: '三灣鄉', col: 4, row: 1 },
  { name: '南庄鄉', col: 5, row: 1 },

  { name: '後龍鎮', col: 1, row: 2 },
  { name: '造橋鄉', col: 2, row: 2 },
  { name: '頭屋鄉', col: 3, row: 2 },
  { name: '獅潭鄉', col: 4, row: 2 },
  { name: '泰安鄉', col: 5, row: 2 },

  { name: '西湖鄉', col: 1, row: 3 },
  { name: '苗栗市', col: 2, row: 3 },
  { name: '公館鄉', col: 3, row: 3 },
  { name: '大湖鄉', col: 4, row: 3 },

  { name: '通霄鎮', col: 1, row: 4 },
  { name: '銅鑼鄉', col: 2, row: 4 },
  { name: '三義鄉', col: 3, row: 4 },
  { name: '卓蘭鎮', col: 4, row: 4 },

  { name: '苑裡鎮', col: 1, row: 5 },
];

const METRIC_META: Record<MapMetric, { label: string; unit: string; desc: string }> = {
  total: { label: '總人口數', unit: '人', desc: '深色代表人口聚集核心' },
  elderlyPct: { label: '65+高齡比率', unit: '%', desc: '深紅代表超高齡化地區' },
  tenYrPct: { label: '近10年成長率', unit: '%', desc: '綠為正成長、紅為人口減少' },
  netMigration: { label: '最新月淨遷徙', unit: '人', desc: '綠為淨遷入、紅為淨遷出' },
};

export const MiaoliMapGrid: React.FC<MiaoliMapGridProps> = ({
  townships,
  selectedTownship,
  onSelectTownship,
}) => {
  const [metric, setMetric] = useState<MapMetric>('total');
  const [hovered, setHovered] = useState<TownshipRecord | null>(null);

  const byName = Object.fromEntries(townships.map((t) => [t.name, t]));

  const getTileStyle = (t: TownshipRecord) => {
    if (metric === 'total') {
      if (t.total >= 80000) return { bg: '#0F4C5C', text: '#FFFFFF' };
      if (t.total >= 30000) return { bg: '#0D9488', text: '#FFFFFF' };
      if (t.total >= 14000) return { bg: '#5EEAD4', text: '#0F172A' };
      if (t.total >= 8000) return { bg: '#CCFBF1', text: '#0F172A' };
      return { bg: '#F0FDFA', text: '#334155' };
    }
    if (metric === 'elderlyPct') {
      if (t.elderlyPct >= 28) return { bg: '#9F1239', text: '#FFFFFF' };
      if (t.elderlyPct >= 24) return { bg: '#E11D48', text: '#FFFFFF' };
      if (t.elderlyPct >= 20) return { bg: '#FB7185', text: '#FFFFFF' };
      if (t.elderlyPct >= 16) return { bg: '#FECDD3', text: '#0F172A' };
      return { bg: '#D1FAE5', text: '#065F46' };
    }
    if (metric === 'tenYrPct') {
      if (t.tenYrPct >= 5) return { bg: '#047857', text: '#FFFFFF' };
      if (t.tenYrPct >= 0) return { bg: '#34D399', text: '#064E3B' };
      if (t.tenYrPct >= -8) return { bg: '#FEF3C7', text: '#78350F' };
      if (t.tenYrPct >= -15) return { bg: '#FCA5A5', text: '#7F1D1D' };
      return { bg: '#B91C1C', text: '#FFFFFF' };
    }
    // netMigration
    if (t.netMigration >= 20) return { bg: '#047857', text: '#FFFFFF' };
    if (t.netMigration > 0) return { bg: '#6EE7B7', text: '#064E3B' };
    if (t.netMigration === 0) return { bg: '#E2E8F0', text: '#334155' };
    if (t.netMigration >= -15) return { bg: '#FECACA', text: '#7F1D1D' };
    return { bg: '#DC2626', text: '#FFFFFF' };
  };

  const formatMetricVal = (t: TownshipRecord) => {
    if (metric === 'total') return t.total.toLocaleString();
    if (metric === 'elderlyPct') return `${t.elderlyPct.toFixed(1)}%`;
    if (metric === 'tenYrPct') return `${t.tenYrPct > 0 ? '+' : ''}${t.tenYrPct.toFixed(1)}%`;
    return `${t.netMigration > 0 ? '+' : ''}${t.netMigration}`;
  };

  return (
    <div className="pbi-card p-4 flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-[15px] font-bold text-[#1E293B]">
            🗺️ 苗栗縣 18 鄉鎮市空間分布互動熱力圖
          </h3>
          <p className="text-xs text-[#64748B]">
            點擊任一鄉鎮方塊可立即聯動篩選全頁圖表（再次點擊恢復全縣）
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          {(Object.keys(METRIC_META) as MapMetric[]).map((k) => (
            <button
              key={k}
              onClick={() => setMetric(k)}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition-all ${
                metric === k
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
              }`}
            >
              {METRIC_META[k].label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2 my-auto py-1">
        {Array.from({ length: 25 }).map((_, idx) => {
          const row = Math.floor(idx / 5) + 1;
          const col = (idx % 5) + 1;
          const cell = GRID_LAYOUT.find((g) => g.row === row && g.col === col);
          if (!cell) {
            return <div key={idx} className="min-h-[58px]" />;
          }
          const t = byName[cell.name];
          if (!t) return <div key={idx} />;
          const style = getTileStyle(t);
          const isSelected = selectedTownship === t.name;
          const isDimmed = selectedTownship !== '苗栗縣全縣' && !isSelected;

          return (
            <button
              key={t.name}
              type="button"
              onClick={() =>
                onSelectTownship(isSelected ? '苗栗縣全縣' : t.name)
              }
              onMouseEnter={() => setHovered(t)}
              onMouseLeave={() => setHovered(null)}
              style={{
                backgroundColor: style.bg,
                color: style.text,
              }}
              className={`relative min-h-[60px] rounded-lg p-1.5 flex flex-col items-center justify-center border transition-all duration-150 cursor-pointer ${
                isSelected
                  ? 'ring-2 ring-[#F2C811] border-[#F2C811] scale-[1.04] z-10 shadow-md'
                  : 'border-black/10 hover:scale-[1.03] hover:shadow-md'
              } ${isDimmed ? 'opacity-45 hover:opacity-90' : 'opacity-100'}`}
            >
              <span className="text-[13px] font-bold leading-tight">{t.name}</span>
              <span className="text-[11px] font-semibold opacity-95 mt-0.5">
                {formatMetricVal(t)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Inspector Footer */}
      <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] min-h-[42px] flex items-center justify-between text-xs text-[#475569]">
        {hovered ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-bold text-[#0F172A]">{hovered.name}</span>
            <span className="px-1.5 py-0.5 bg-slate-100 rounded text-[11px]">{hovered.region}</span>
            <span>人口 <b>{hovered.total.toLocaleString()}</b></span>
            <span>高齡率 <b>{hovered.elderlyPct}%</b></span>
            <span>10年變化 <b className={hovered.tenYrPct >= 0 ? 'text-emerald-700' : 'text-rose-600'}>{hovered.tenYrPct > 0 ? '+' : ''}{hovered.tenYrPct}%</b></span>
            <span>村里數 <b>{hovered.villageCount}</b></span>
          </div>
        ) : (
          <div className="flex items-center justify-between w-full">
            <span>指標說明：{METRIC_META[metric].desc}</span>
            <span className="text-[11px] text-[#0F766E] font-medium">
              北 ↑（新竹方向）｜ 南 ↓（台中方向）
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
