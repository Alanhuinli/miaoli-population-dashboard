import React, { useMemo, useState } from 'react';
import { MiaoliDataset } from '../types';
import { EChartBox } from './EChartBox';
import { Download, Search } from 'lucide-react';

interface MonthlyTrendTabProps {
  data: MiaoliDataset;
  selectedArea: string;
  startRocYear: number;
  endRocYear: number;
}

export const MonthlyTrendTab: React.FC<MonthlyTrendTabProps> = ({
  data,
  selectedArea,
  startRocYear,
  endRocYear,
}) => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 18;
  const isCounty = selectedArea === '苗栗縣全縣';

  const rows = useMemo(() => {
    return data.monthlySeries
      .filter((m) => m.rocYear >= startRocYear && m.rocYear <= endRocYear)
      .map((m) => {
        const snap = isCounty ? m : m.townships[selectedArea];
        return {
          rocYear: m.rocYear,
          adYear: m.adYear,
          month: m.month,
          period: `${m.adYear}-${String(m.month).padStart(2, '0')} (${m.rocYear}/${String(m.month).padStart(2, '0')})`,
          shortPeriod: `${m.rocYear}/${String(m.month).padStart(2, '0')}`,
          area: selectedArea,
          total: snap?.total ?? 0,
          households: snap?.households ?? 0,
          male: snap?.male ?? 0,
          female: snap?.female ?? 0,
          birth: snap?.birth ?? 0,
          death: snap?.death ?? 0,
          naturalIncrease: snap?.naturalIncrease ?? 0,
          moveIn: snap?.moveIn ?? 0,
          moveOut: snap?.moveOut ?? 0,
          netMigration: snap?.netMigration ?? 0,
          marriage: snap?.marriage ?? 0,
          divorce: snap?.divorce ?? 0,
        };
      });
  }, [data.monthlySeries, selectedArea, isCounty, startRocYear, endRocYear]);

  const birthDeathOption = useMemo(() => {
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { fontSize: 11.5, color: '#475569' } },
      dataZoom: [
        { type: 'inside', start: 0, end: 100 },
        { type: 'slider', height: 18, bottom: 4 },
      ],
      grid: { left: 50, right: 20, top: 34, bottom: 48 },
      xAxis: {
        type: 'category',
        data: rows.map((r) => r.shortPeriod),
        axisLabel: { fontSize: 10.5, color: '#64748B' },
      },
      yAxis: {
        type: 'value',
        axisLabel: { fontSize: 11, color: '#64748B' },
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      },
      series: [
        {
          name: '出生人數',
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2.2, color: '#0D9488' },
          itemStyle: { color: '#0D9488' },
          data: rows.map((r) => r.birth),
        },
        {
          name: '死亡人數',
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2.2, color: '#E11D48' },
          itemStyle: { color: '#E11D48' },
          data: rows.map((r) => r.death),
        },
        {
          name: '自然增減',
          type: 'bar',
          barMaxWidth: 10,
          data: rows.map((r) => ({
            value: r.naturalIncrease,
            itemStyle: {
              color: r.naturalIncrease >= 0 ? 'rgba(16, 185, 129, 0.45)' : 'rgba(244, 63, 94, 0.35)',
            },
          })),
        },
      ],
    };
  }, [rows]);

  const migrationOption = useMemo(() => {
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { fontSize: 11.5, color: '#475569' } },
      dataZoom: [
        { type: 'inside', start: 0, end: 100 },
        { type: 'slider', height: 18, bottom: 4 },
      ],
      grid: { left: 50, right: 20, top: 34, bottom: 48 },
      xAxis: {
        type: 'category',
        data: rows.map((r) => r.shortPeriod),
        axisLabel: { fontSize: 10.5, color: '#64748B' },
      },
      yAxis: {
        type: 'value',
        axisLabel: { fontSize: 11, color: '#64748B' },
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      },
      series: [
        {
          name: '遷入',
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2, color: '#2563EB' },
          itemStyle: { color: '#2563EB' },
          data: rows.map((r) => r.moveIn),
        },
        {
          name: '遷出',
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2, color: '#D97706' },
          itemStyle: { color: '#D97706' },
          data: rows.map((r) => r.moveOut),
        },
        {
          name: '淨遷徙 (遷入-遷出)',
          type: 'bar',
          barMaxWidth: 10,
          data: rows.map((r) => ({
            value: r.netMigration,
            itemStyle: {
              color: r.netMigration >= 0 ? 'rgba(13, 148, 136, 0.5)' : 'rgba(217, 119, 6, 0.45)',
            },
          })),
        },
      ],
    };
  }, [rows]);

  const marriageOption = useMemo(() => {
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { fontSize: 11.5, color: '#475569' } },
      grid: { left: 48, right: 20, top: 34, bottom: 32 },
      xAxis: {
        type: 'category',
        data: rows.map((r) => r.shortPeriod),
        axisLabel: { fontSize: 10.5, color: '#64748B' },
      },
      yAxis: {
        type: 'value',
        axisLabel: { fontSize: 11, color: '#64748B' },
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      },
      series: [
        {
          name: '結婚對數',
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2.2, color: '#7C3AED' },
          itemStyle: { color: '#7C3AED' },
          areaStyle: { color: 'rgba(124, 58, 237, 0.08)' },
          data: rows.map((r) => r.marriage),
        },
        {
          name: '離婚對數',
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2, color: '#64748B', type: 'dashed' },
          itemStyle: { color: '#64748B' },
          data: rows.map((r) => r.divorce),
        },
      ],
    };
  }, [rows]);

  const filteredTable = useMemo(() => {
    const rev = [...rows].reverse();
    if (!search.trim()) return rev;
    return rev.filter((r) => r.period.includes(search.trim()));
  }, [rows, search]);

  const totalPages = Math.max(1, Math.ceil(filteredTable.length / pageSize));
  const pagedRows = filteredTable.slice((page - 1) * pageSize, page * pageSize);

  const exportMonthlyCsv = () => {
    const headers = ['西元年', '民國年', '月', '地區', '總人口', '戶數', '男', '女', '出生', '死亡', '自然增減', '遷入', '遷出', '淨遷徙', '結婚', '離婚'];
    const lines = [headers.join(',')];
    for (const r of filteredTable) {
      lines.push(
        [r.adYear, r.rocYear, r.month, r.area, r.total, r.households, r.male, r.female, r.birth, r.death, r.naturalIncrease, r.moveIn, r.moveOut, r.netMigration, r.marriage, r.divorce].join(',')
      );
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `苗栗縣_${selectedArea}_月報明細_${startRocYear}-${endRocYear}年.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="pbi-card p-4">
          <h3 className="text-[15px] font-bold text-[#1E293B]">
            👶 {selectedArea} 逐月出生、死亡與自然增減趨勢（共 {rows.length} 個月）
          </h3>
          <p className="text-xs text-[#64748B] mb-2">
            支援滑鼠滾輪縮放與下方拉桿自由檢視任一月份區段
          </p>
          <EChartBox option={birthDeathOption} height={310} />
        </div>

        <div className="pbi-card p-4">
          <h3 className="text-[15px] font-bold text-[#1E293B]">
            🚚 {selectedArea} 逐月遷入、遷出與社會增減趨勢
          </h3>
          <p className="text-xs text-[#64748B] mb-2">
            完整追蹤每個月人口移動流向（綠色柱為淨遷入、橘色柱為淨遷出）
          </p>
          <EChartBox option={migrationOption} height={310} />
        </div>
      </div>

      <div className="pbi-card p-4">
        <h3 className="text-[15px] font-bold text-[#1E293B]">
          💍 {selectedArea} 逐月結婚與離婚對數走勢
        </h3>
        <EChartBox option={marriageOption} height={240} />
      </div>

      {/* Official Monthly Detail Table */}
      <div className="pbi-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-[15px] font-bold text-[#1E293B]">
              📑 {selectedArea} 官方逐月統計明細表（共 {filteredTable.length} 筆月報）
            </h3>
            <p className="text-xs text-[#64748B]">
              100% 原始對照苗栗縣政府戶政服務網 `tables2.php` 逐月統計表
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="搜尋年月 (如 2025 或 114/05)"
                className="pl-8 pr-3 py-1.5 text-xs border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30"
              />
            </div>
            <button
              type="button"
              onClick={exportMonthlyCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0F766E] text-white rounded-md hover:bg-[#115E59] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              匯出月報 CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-y border-[#E2E8F0] text-[#475569]">
                <th className="py-2 px-2.5 text-left">統計年月</th>
                <th className="py-2 px-2">總人口</th>
                <th className="py-2 px-2">戶數</th>
                <th className="py-2 px-2">男</th>
                <th className="py-2 px-2">女</th>
                <th className="py-2 px-2">出生</th>
                <th className="py-2 px-2">死亡</th>
                <th className="py-2 px-2">自然增減</th>
                <th className="py-2 px-2">遷入</th>
                <th className="py-2 px-2">遷出</th>
                <th className="py-2 px-2">淨遷徙</th>
                <th className="py-2 px-2">結婚</th>
                <th className="py-2 px-2">離婚</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {pagedRows.map((r) => (
                <tr key={r.shortPeriod} className="hover:bg-slate-50">
                  <td className="py-2 px-2.5 text-left font-semibold text-[#0F172A]">{r.period}</td>
                  <td className="py-2 px-2 font-semibold">{r.total.toLocaleString()}</td>
                  <td className="py-2 px-2 text-[#475569]">{r.households.toLocaleString()}</td>
                  <td className="py-2 px-2 text-blue-700">{r.male.toLocaleString()}</td>
                  <td className="py-2 px-2 text-rose-600">{r.female.toLocaleString()}</td>
                  <td className="py-2 px-2 text-teal-700 font-medium">{r.birth}</td>
                  <td className="py-2 px-2 text-rose-700">{r.death}</td>
                  <td className={`py-2 px-2 font-semibold ${r.naturalIncrease >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {r.naturalIncrease >= 0 ? '+' : ''}{r.naturalIncrease}
                  </td>
                  <td className="py-2 px-2">{r.moveIn}</td>
                  <td className="py-2 px-2">{r.moveOut}</td>
                  <td className={`py-2 px-2 font-semibold ${r.netMigration >= 0 ? 'text-teal-700' : 'text-amber-700'}`}>
                    {r.netMigration >= 0 ? '+' : ''}{r.netMigration}
                  </td>
                  <td className="py-2 px-2 text-purple-700">{r.marriage}</td>
                  <td className="py-2 px-2 text-slate-600">{r.divorce}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between mt-3 pt-2 border-t border-[#F1F5F9] text-xs text-[#64748B]">
          <span>
            第 {page} / {totalPages} 頁（共 {filteredTable.length} 筆）
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded border border-[#CBD5E1] disabled:opacity-40 hover:bg-slate-50"
            >
              上一頁
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded border border-[#CBD5E1] disabled:opacity-40 hover:bg-slate-50"
            >
              下一頁
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
