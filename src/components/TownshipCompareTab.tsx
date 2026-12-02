import React, { useMemo, useState } from 'react';
import { MiaoliDataset, TownshipRecord } from '../types';
import { EChartBox } from './EChartBox';

interface TownshipCompareTabProps {
  data: MiaoliDataset;
  selectedArea: string;
  startRocYear: number;
  endRocYear: number;
  onSelectArea: (name: string) => void;
}

type SortKey =
  | 'total'
  | 'households'
  | 'elderlyPct'
  | 'agingIndex'
  | 'tenYrPct'
  | 'yoyChange'
  | 'cumNatural'
  | 'cumMigration';

export const TownshipCompareTab: React.FC<TownshipCompareTabProps> = ({
  data,
  selectedArea,
  startRocYear,
  endRocYear,
  onSelectArea,
}) => {
  const [compareList, setCompareList] = useState<string[]>([
    '頭份市',
    '竹南鎮',
    '苗栗市',
    '苑裡鎮',
    '後龍鎮',
  ]);
  const [sortKey, setSortKey] = useState<SortKey>('total');
  const [sortAsc, setSortAsc] = useState(false);

  const toggleCompare = (name: string) => {
    setCompareList((prev) =>
      prev.includes(name)
        ? prev.length > 1
          ? prev.filter((x) => x !== name)
          : prev
        : [...prev, name].slice(0, 8)
    );
  };

  // Compute cumulative vital & migration stats per township inside [startRocYear, endRocYear]
  const townshipRangeRows = useMemo(() => {
    const agg: Record<
      string,
      { birth: number; death: number; moveIn: number; moveOut: number; marriage: number; divorce: number }
    > = {};
    for (const t of data.townships) {
      agg[t.name] = { birth: 0, death: 0, moveIn: 0, moveOut: 0, marriage: 0, divorce: 0 };
    }
    for (const m of data.monthlySeries) {
      if (m.rocYear < startRocYear || m.rocYear > endRocYear) continue;
      for (const [name, snap] of Object.entries(m.townships)) {
        if (!agg[name]) continue;
        agg[name].birth += snap.birth;
        agg[name].death += snap.death;
        agg[name].moveIn += snap.moveIn;
        agg[name].moveOut += snap.moveOut;
        agg[name].marriage += snap.marriage;
        agg[name].divorce += snap.divorce;
      }
    }
    return data.townships.map((t) => {
      const a = agg[t.name];
      return {
        ...t,
        cumBirth: a.birth,
        cumDeath: a.death,
        cumNatural: a.birth - a.death,
        cumMoveIn: a.moveIn,
        cumMoveOut: a.moveOut,
        cumMigration: a.moveIn - a.moveOut,
        cumMarriage: a.marriage,
        cumDivorce: a.divorce,
      };
    });
  }, [data.townships, data.monthlySeries, startRocYear, endRocYear]);

  // 1) Multi-Township 24-Year Trajectory
  const multiLineOption = useMemo(() => {
    const palette = ['#0D9488', '#2563EB', '#E11D48', '#D97706', '#7C3AED', '#059669', '#0284C7', '#EA580C'];
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { fontSize: 11.5, color: '#475569' } },
      grid: { left: 62, right: 20, top: 36, bottom: 38 },
      xAxis: {
        type: 'category',
        data: data.annualSeries.map((a) => `${a.adYear}(${a.rocYear})`),
        axisLabel: { fontSize: 10.5, color: '#64748B', interval: 2 },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          fontSize: 11,
          color: '#64748B',
          formatter: (v: number) => `${(v / 10000).toFixed(1)}萬`,
        },
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      },
      series: compareList.map((name, idx) => ({
        name,
        type: 'line',
        smooth: 0.25,
        symbolSize: 5,
        lineStyle: { width: 2.5, color: palette[idx % palette.length] },
        itemStyle: { color: palette[idx % palette.length] },
        data: data.annualSeries.map((a) => a.byTownship[name] ?? 0),
      })),
    };
  }, [data.annualSeries, compareList]);

  // 2) Strategic Quadrant Bubble Chart (X: Elderly %, Y: 10-Yr Growth %, Size: Pop)
  const quadrantOption = useMemo(() => {
    const regionColors: Record<string, string> = {
      苗北科技走廊: '#0D9488',
      苗中生活圈: '#2563EB',
      苗西海線: '#D97706',
      苗南山城: '#E11D48',
      苗東山城: '#7C3AED',
      苗東原鄉: '#059669',
    };
    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
        formatter: (p: any) => {
          const t: TownshipRecord = p.data.raw;
          return `<div style="font-weight:700;margin-bottom:4px">${t.name}（${t.region}）</div>
            <div>總人口：<b>${t.total.toLocaleString()} 人</b></div>
            <div>65+高齡比率：<b>${t.elderlyPct}%</b></div>
            <div>近10年成長率：<b>${t.tenYrPct > 0 ? '+' : ''}${t.tenYrPct}%</b></div>
            <div>老化指數：<b>${t.agingIndex}</b></div>`;
        },
      },
      grid: { left: 56, right: 26, top: 28, bottom: 44 },
      xAxis: {
        type: 'value',
        name: '65歲以上高齡比率 (%)',
        nameLocation: 'middle',
        nameGap: 26,
        min: 12,
        max: 36,
        axisLabel: { fontSize: 11, color: '#64748B', formatter: '{value}%' },
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      },
      yAxis: {
        type: 'value',
        name: '近10年成長率 (%)',
        nameTextStyle: { fontSize: 11, color: '#64748B' },
        axisLabel: { fontSize: 11, color: '#64748B', formatter: '{value}%' },
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      },
      series: [
        {
          type: 'scatter',
          data: data.townships.map((t) => ({
            value: [t.elderlyPct, t.tenYrPct],
            raw: t,
            symbolSize: Math.max(16, Math.min(54, Math.sqrt(t.total) * 0.16)),
            itemStyle: {
              color: regionColors[t.region] || '#475569',
              opacity: selectedArea === '苗栗縣全縣' || selectedArea === t.name ? 0.86 : 0.25,
              borderColor: selectedArea === t.name ? '#F2C811' : '#ffffff',
              borderWidth: selectedArea === t.name ? 3 : 1.5,
            },
            label: {
              show: true,
              position: 'top',
              formatter: t.name,
              fontSize: 10.5,
              color: '#1E293B',
              fontWeight: selectedArea === t.name ? 'bold' : 'normal',
            },
          })),
          markLine: {
            silent: true,
            lineStyle: { type: 'dashed', color: '#94A3B8', width: 1.2 },
            data: [{ xAxis: 20 }, { yAxis: 0 }],
          },
        },
      ],
    };
  }, [data.townships, selectedArea]);

  // 3) Range Cumulative Natural vs Migration Bar Chart across 18 Townships
  const driverOption = useMemo(() => {
    const ordered = [...townshipRangeRows].sort((a, b) => b.cumMigration - a.cumMigration);
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { fontSize: 11.5, color: '#475569' } },
      grid: { left: 56, right: 20, top: 34, bottom: 52 },
      xAxis: {
        type: 'category',
        data: ordered.map((t) => t.name),
        axisLabel: { fontSize: 11, color: '#334155', rotate: 35 },
      },
      yAxis: {
        type: 'value',
        axisLabel: { fontSize: 11, color: '#64748B' },
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      },
      series: [
        {
          name: '區間淨遷徙 (遷入-遷出)',
          type: 'bar',
          data: ordered.map((t) => ({
            value: t.cumMigration,
            itemStyle: {
              color: t.cumMigration >= 0 ? '#0D9488' : '#F59E0B',
              borderRadius: t.cumMigration >= 0 ? [4, 4, 0, 0] : [0, 0, 4, 4],
            },
          })),
        },
        {
          name: '區間自然增減 (出生-死亡)',
          type: 'bar',
          data: ordered.map((t) => ({
            value: t.cumNatural,
            itemStyle: {
              color: t.cumNatural >= 0 ? '#2563EB' : '#E11D48',
              borderRadius: t.cumNatural >= 0 ? [4, 4, 0, 0] : [0, 0, 4, 4],
            },
          })),
        },
      ],
    };
  }, [townshipRangeRows]);

  const sortedTable = useMemo(() => {
    const copy = [...townshipRangeRows];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      return sortAsc ? av - bv : bv - av;
    });
    return copy;
  }, [townshipRangeRows, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Row 1: Multi-Township Trajectory + Quadrant Bubble */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 pbi-card p-4">
          <h3 className="text-[15px] font-bold text-[#1E293B]">
            📈 多鄉鎮市 24 年人口軌跡對比（可自由點選最多 8 個鄉鎮）
          </h3>
          <div className="flex flex-wrap gap-1.5 my-2.5">
            {data.townships.map((t) => {
              const active = compareList.includes(t.name);
              return (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => toggleCompare(t.name)}
                  className={`px-2 py-0.5 text-xs rounded-full border transition-all ${
                    active
                      ? 'bg-[#0F766E] text-white border-[#0F766E] font-semibold'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-slate-50'
                  }`}
                >
                  {t.name}
                </button>
              );
            })}
          </div>
          <EChartBox option={multiLineOption} height={330} />
        </div>

        <div className="lg:col-span-6 pbi-card p-4">
          <h3 className="text-[15px] font-bold text-[#1E293B]">
            🎯 人口結構戰略象限圖：高齡化率 vs 近 10 年成長率
          </h3>
          <p className="text-xs text-[#64748B] mb-2">
            虛線為超高齡門檻 (20%) 與人口零成長線 (0%)；氣泡大小代表總人口，點擊氣泡可篩選
          </p>
          <EChartBox
            option={quadrantOption}
            height={365}
            onChartClick={(p) => {
              if (p?.data?.raw?.name) {
                onSelectArea(selectedArea === p.data.raw.name ? '苗栗縣全縣' : p.data.raw.name);
              }
            }}
          />
        </div>
      </div>

      {/* Row 2: Natural vs Migration Drivers */}
      <div className="pbi-card p-4">
        <h3 className="text-[15px] font-bold text-[#1E293B]">
          ⚖️ 18 鄉鎮市人口增減雙引擎對比（民國 {startRocYear}–{endRocYear} 年累計）
        </h3>
        <p className="text-xs text-[#64748B] mb-2">
          對比各鄉鎮市「社會增減（淨遷徙）」與「自然增減（出生−死亡）」之真實消長，一眼看清苗北科技走廊磁吸效應
        </p>
        <EChartBox option={driverOption} height={310} />
      </div>

      {/* Row 3: Full 18-Township Sortable Scorecard */}
      <div className="pbi-card p-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-[15px] font-bold text-[#1E293B]">
              📋 苗栗縣 18 鄉鎮市完整人口績效計分卡（點擊標題可排序、點擊列可篩選）
            </h3>
            <p className="text-xs text-[#64748B]">
              涵蓋最新人口、戶數、高齡化、老化指數、10年變化及民國 {startRocYear}–{endRocYear} 年累計自然/社會增減
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-y border-[#E2E8F0] text-[#475569]">
                <th className="py-2.5 px-2.5 text-left font-semibold">鄉鎮市</th>
                <th className="py-2.5 px-2 text-left font-semibold">生活圈</th>
                <th className="py-2.5 px-2 cursor-pointer hover:text-[#0F766E]" onClick={() => handleSort('total')}>
                  最新總人口 {sortKey === 'total' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-2.5 px-2 cursor-pointer hover:text-[#0F766E]" onClick={() => handleSort('households')}>
                  總戶數 {sortKey === 'households' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-2.5 px-2 cursor-pointer hover:text-[#0F766E]" onClick={() => handleSort('yoyChange')}>
                  較去年同期 {sortKey === 'yoyChange' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-2.5 px-2 cursor-pointer hover:text-[#0F766E]" onClick={() => handleSort('tenYrPct')}>
                  10年成長率 {sortKey === 'tenYrPct' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-2.5 px-2 cursor-pointer hover:text-[#0F766E]" onClick={() => handleSort('elderlyPct')}>
                  65+高齡率 {sortKey === 'elderlyPct' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-2.5 px-2 cursor-pointer hover:text-[#0F766E]" onClick={() => handleSort('agingIndex')}>
                  老化指數 {sortKey === 'agingIndex' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-2.5 px-2 cursor-pointer hover:text-[#0F766E]" onClick={() => handleSort('cumNatural')}>
                  區間自然增減 {sortKey === 'cumNatural' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-2.5 px-2 cursor-pointer hover:text-[#0F766E]" onClick={() => handleSort('cumMigration')}>
                  區間淨遷徙 {sortKey === 'cumMigration' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {sortedTable.map((t) => {
                const active = selectedArea === t.name;
                return (
                  <tr
                    key={t.name}
                    onClick={() => onSelectArea(active ? '苗栗縣全縣' : t.name)}
                    className={`cursor-pointer transition-colors ${
                      active ? 'bg-teal-50/90 font-semibold' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2 px-2.5 text-left font-bold text-[#0F172A]">{t.name}</td>
                    <td className="py-2 px-2 text-left text-[#64748B]">{t.region}</td>
                    <td className="py-2 px-2 font-semibold text-[#0F172A]">{t.total.toLocaleString()}</td>
                    <td className="py-2 px-2 text-[#475569]">{t.households.toLocaleString()}</td>
                    <td className={`py-2 px-2 font-medium ${t.yoyChange >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {t.yoyChange >= 0 ? '+' : ''}{t.yoyChange.toLocaleString()}
                    </td>
                    <td className={`py-2 px-2 font-semibold ${t.tenYrPct >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {t.tenYrPct >= 0 ? '+' : ''}{t.tenYrPct}%
                    </td>
                    <td className={`py-2 px-2 font-semibold ${t.elderlyPct >= 25 ? 'text-rose-700' : t.elderlyPct >= 20 ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {t.elderlyPct}%
                    </td>
                    <td className="py-2 px-2 text-[#334155]">{t.agingIndex}</td>
                    <td className={`py-2 px-2 font-medium ${t.cumNatural >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {t.cumNatural >= 0 ? '+' : ''}{t.cumNatural.toLocaleString()}
                    </td>
                    <td className={`py-2 px-2 font-medium ${t.cumMigration >= 0 ? 'text-teal-700' : 'text-amber-700'}`}>
                      {t.cumMigration >= 0 ? '+' : ''}{t.cumMigration.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
