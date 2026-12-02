import React, { useMemo, useState } from 'react';
import { MiaoliDataset } from '../types';
import { EChartBox } from './EChartBox';
import { Download, Search } from 'lucide-react';

interface VillageDrilldownTabProps {
  data: MiaoliDataset;
  selectedArea: string;
  onSelectArea: (name: string) => void;
}

export const VillageDrilldownTab: React.FC<VillageDrilldownTabProps> = ({
  data,
  selectedArea,
  onSelectArea,
}) => {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'total' | 'households' | 'netMigration' | 'birth'>('total');

  const allVillages = useMemo(() => {
    const out: {
      township: string;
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
    }[] = [];

    for (const [township, list] of Object.entries(data.villagesByTownship)) {
      if (selectedArea !== '苗栗縣全縣' && township !== selectedArea) continue;
      for (const v of list) {
        out.push({ township, ...v });
      }
    }
    return out;
  }, [data.villagesByTownship, selectedArea]);

  const filtered = useMemo(() => {
    const q = query.trim();
    const list = q
      ? allVillages.filter((v) => v.name.includes(q) || v.township.includes(q))
      : allVillages;
    return [...list].sort((a, b) => b[sortBy] - a[sortBy]);
  }, [allVillages, query, sortBy]);

  const top15Option = useMemo(() => {
    const top15 = filtered.slice(0, 15).reverse();
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
      },
      grid: { left: 112, right: 42, top: 14, bottom: 24 },
      xAxis: {
        type: 'value',
        axisLabel: { fontSize: 10.5, color: '#64748B' },
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      },
      yAxis: {
        type: 'category',
        data: top15.map((v) => `${v.township}・${v.name}`),
        axisLabel: { fontSize: 11, color: '#1E293B' },
      },
      series: [
        {
          name: '總人口',
          type: 'bar',
          barMaxWidth: 18,
          data: top15.map((v) => v.total),
          itemStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 1,
              y2: 0,
              colorStops: [
                { offset: 0, color: '#0F766E' },
                { offset: 1, color: '#14B8A6' },
              ],
            },
            borderRadius: [0, 5, 5, 0],
          },
          label: {
            show: true,
            position: 'right',
            fontSize: 10.5,
            color: '#0F172A',
            formatter: (p: any) => p.value.toLocaleString(),
          },
        },
      ],
    };
  }, [filtered]);

  const exportCsv = () => {
    const headers = ['鄉鎮市', '村里別', '鄰數', '戶數', '男', '女', '總人口', '性別比', '平均戶量', '遷入', '遷出', '淨遷徙', '出生', '死亡', '結婚', '離婚'];
    const lines = [headers.join(',')];
    for (const v of filtered) {
      lines.push(
        [v.township, v.name, v.neighborhoods, v.households, v.male, v.female, v.total, v.sexRatio, v.avgHouseholdSize, v.moveIn, v.moveOut, v.netMigration, v.birth, v.death, v.marriage, v.divorce].join(',')
      );
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `苗栗縣_${selectedArea}_村里詳細資料_${data.meta.latestRocYear}年${data.meta.latestMonth}月.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="pbi-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-[15px] font-bold text-[#1E293B]">
              📍 {selectedArea} 村里人口前 15 大排行榜（最新 {data.meta.latestLabel}）
            </h3>
            <p className="text-xs text-[#64748B]">
              完整鑽取苗栗縣 18 鄉鎮市共 {data.meta.villageCount} 個村里官方即時戶政統計
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {selectedArea !== '苗栗縣全縣' && (
              <button
                type="button"
                onClick={() => onSelectArea('苗栗縣全縣')}
                className="px-2.5 py-1 text-xs rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium"
              >
                顯示全縣 277 村里
              </button>
            )}
          </div>
        </div>
        <EChartBox option={top15Option} height={380} />
      </div>

      <div className="pbi-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-bold text-[#1E293B]">
              🏘️ 村里詳細明細表（共 {filtered.length} 個村里）
            </h3>
            <div className="flex gap-1">
              {(
                [
                  ['total', '依人口排序'],
                  ['households', '依戶數'],
                  ['netMigration', '依淨遷徙'],
                  ['birth', '依本月出生'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSortBy(k)}
                  className={`px-2 py-1 text-[11px] rounded font-medium ${
                    sortBy === k ? 'bg-[#0F766E] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜尋鄉鎮或村里名稱..."
                className="pl-8 pr-3 py-1.5 text-xs border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30"
              />
            </div>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0F766E] text-white rounded-md hover:bg-[#115E59]"
            >
              <Download className="w-3.5 h-3.5" />
              匯出村里 CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#F8FAFC] border-y border-[#E2E8F0] text-[#475569]">
                <th className="py-2 px-2.5 text-left">鄉鎮市</th>
                <th className="py-2 px-2.5 text-left">村里別</th>
                <th className="py-2 px-2">鄰數</th>
                <th className="py-2 px-2">戶數</th>
                <th className="py-2 px-2">總人口</th>
                <th className="py-2 px-2">男</th>
                <th className="py-2 px-2">女</th>
                <th className="py-2 px-2">性別比</th>
                <th className="py-2 px-2">戶量</th>
                <th className="py-2 px-2">遷入</th>
                <th className="py-2 px-2">遷出</th>
                <th className="py-2 px-2">出生</th>
                <th className="py-2 px-2">死亡</th>
                <th className="py-2 px-2">結婚</th>
                <th className="py-2 px-2">離婚</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filtered.map((v) => (
                <tr key={`${v.township}-${v.name}`} className="hover:bg-slate-50">
                  <td className="py-2 px-2.5 text-left text-[#64748B]">{v.township}</td>
                  <td className="py-2 px-2.5 text-left font-bold text-[#0F172A]">{v.name}</td>
                  <td className="py-2 px-2 text-[#64748B]">{v.neighborhoods}</td>
                  <td className="py-2 px-2">{v.households.toLocaleString()}</td>
                  <td className="py-2 px-2 font-bold text-[#0F766E]">{v.total.toLocaleString()}</td>
                  <td className="py-2 px-2 text-blue-700">{v.male.toLocaleString()}</td>
                  <td className="py-2 px-2 text-rose-600">{v.female.toLocaleString()}</td>
                  <td className="py-2 px-2 text-[#475569]">{v.sexRatio}</td>
                  <td className="py-2 px-2 text-[#475569]">{v.avgHouseholdSize}</td>
                  <td className="py-2 px-2 text-teal-700">{v.moveIn}</td>
                  <td className="py-2 px-2 text-amber-700">{v.moveOut}</td>
                  <td className="py-2 px-2 text-emerald-700 font-medium">{v.birth}</td>
                  <td className="py-2 px-2 text-rose-600">{v.death}</td>
                  <td className="py-2 px-2 text-purple-700">{v.marriage}</td>
                  <td className="py-2 px-2 text-slate-500">{v.divorce}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
