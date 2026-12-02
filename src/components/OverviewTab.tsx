import React, { useMemo } from 'react';
import { MiaoliDataset, TownshipRecord } from '../types';
import { EChartBox } from './EChartBox';
import { MiaoliMapGrid } from './MiaoliMapGrid';

interface OverviewTabProps {
  data: MiaoliDataset;
  selectedArea: string;
  startRocYear: number;
  endRocYear: number;
  onSelectArea: (name: string) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  data,
  selectedArea,
  startRocYear,
  endRocYear,
  onSelectArea,
}) => {
  const isCounty = selectedArea === '苗栗縣全縣';
  const activeTownship: TownshipRecord | undefined = useMemo(
    () => data.townships.find((t) => t.name === selectedArea),
    [data.townships, selectedArea]
  );

  // Filter monthly series inside the chosen ROC year range for accurate cumulative Birth/Death/Migration KPIs
  const rangeMonthly = useMemo(() => {
    return data.monthlySeries.filter(
      (m) => m.rocYear >= startRocYear && m.rocYear <= endRocYear
    );
  }, [data.monthlySeries, startRocYear, endRocYear]);

  // Aggregate yearly birth/death/netMigration for the selected area across the year range (from 131 monthly snapshots!)
  const yearlyStatsInRange = useMemo(() => {
    const map = new Map<
      number,
      {
        rocYear: number;
        adYear: number;
        months: number;
        birth: number;
        death: number;
        moveIn: number;
        moveOut: number;
        marriage: number;
        divorce: number;
        endPop: number;
      }
    >();

    for (const m of rangeMonthly) {
      const rec = isCounty ? m : m.townships[selectedArea];
      if (!rec) continue;
      const cur = map.get(m.rocYear) || {
        rocYear: m.rocYear,
        adYear: m.adYear,
        months: 0,
        birth: 0,
        death: 0,
        moveIn: 0,
        moveOut: 0,
        marriage: 0,
        divorce: 0,
        endPop: rec.total,
      };
      cur.months += 1;
      cur.birth += rec.birth;
      cur.death += rec.death;
      cur.moveIn += rec.moveIn;
      cur.moveOut += rec.moveOut;
      cur.marriage += rec.marriage;
      cur.divorce += rec.divorce;
      cur.endPop = rec.total;
      map.set(m.rocYear, cur);
    }

    return Array.from(map.values()).sort((a, b) => a.rocYear - b.rocYear);
  }, [rangeMonthly, isCounty, selectedArea]);

  const kpi = useMemo(() => {
    const latestPop = isCounty ? data.countyLatest.total : activeTownship?.total ?? 0;
    const latestHouseholds = isCounty
      ? data.countyLatest.households
      : activeTownship?.households ?? 0;
    const avgHouse = isCounty
      ? data.countyLatest.avgHouseholdSize
      : activeTownship?.avgHouseholdSize ?? 0;
    const male = isCounty ? data.countyLatest.male : activeTownship?.male ?? 0;
    const female = isCounty ? data.countyLatest.female : activeTownship?.female ?? 0;
    const sexRatio = isCounty ? data.countyLatest.sexRatio : activeTownship?.sexRatio ?? 0;
    const elderlyPct = isCounty ? data.countyLatest.elderlyPct : activeTownship?.elderlyPct ?? 0;
    const agingIndex = isCounty ? data.countyLatest.agingIndex : activeTownship?.agingIndex ?? 0;
    const yoyChange = isCounty ? data.countyLatest.yoyChange : activeTownship?.yoyChange ?? 0;
    const yoyPct = isCounty ? data.countyLatest.yoyPct : activeTownship?.yoyPct ?? 0;

    const cumBirth = yearlyStatsInRange.reduce((s, x) => s + x.birth, 0);
    const cumDeath = yearlyStatsInRange.reduce((s, x) => s + x.death, 0);
    const cumNatural = cumBirth - cumDeath;
    const cumMoveIn = yearlyStatsInRange.reduce((s, x) => s + x.moveIn, 0);
    const cumMoveOut = yearlyStatsInRange.reduce((s, x) => s + x.moveOut, 0);
    const cumMigration = cumMoveIn - cumMoveOut;

    const avgAnnualBirth = yearlyStatsInRange.length
      ? Math.round(cumBirth / yearlyStatsInRange.length)
      : 0;

    return {
      latestPop,
      latestHouseholds,
      avgHouse,
      male,
      female,
      sexRatio,
      elderlyPct,
      agingIndex,
      yoyChange,
      yoyPct,
      cumBirth,
      cumDeath,
      cumNatural,
      cumMoveIn,
      cumMoveOut,
      cumMigration,
      avgAnnualBirth,
      monthCount: rangeMonthly.length,
    };
  }, [data, isCounty, activeTownship, yearlyStatsInRange, rangeMonthly.length]);

  // 1) Historical Population Trend respecting selected startRocYear ~ endRocYear
  const filteredAnnual = useMemo(() => {
    return data.annualSeries.filter(
      (a) => a.rocYear >= startRocYear && a.rocYear <= endRocYear
    );
  }, [data.annualSeries, startRocYear, endRocYear]);

  const historyOption = useMemo(() => {
    const labels = filteredAnnual.map((a) => `${a.adYear}\n(${a.rocYear}年)`);
    const values = filteredAnnual.map((a) =>
      isCounty ? a.total : a.byTownship[selectedArea] ?? 0
    );
    const minVal = values.length ? Math.min(...values) : 0;
    const maxVal = values.length ? Math.max(...values) : 1000;
    const pad = Math.max(Math.round((maxVal - minVal) * 0.15), 200);

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
        formatter: (params: any) => {
          const p = params[0];
          const idx = p.dataIndex;
          const pt = filteredAnnual[idx];
          const val = p.value as number;
          const prev = idx > 0 ? values[idx - 1] : val;
          const diff = val - prev;
          const diffStr =
            idx === 0
              ? '區間起始年'
              : `${diff >= 0 ? '+' : ''}${diff.toLocaleString()} 人`;
          return `<div style="font-weight:700;margin-bottom:4px">${selectedArea}｜${pt.adYear}年 (民國${pt.rocYear}年${pt.month}月)</div>
            <div>總人口數：<b>${val.toLocaleString()} 人</b></div>
            <div>較前一年：<b>${diffStr}</b></div>`;
        },
      },
      grid: { left: 62, right: 20, top: 28, bottom: 44 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLabel: { fontSize: 10.5, color: '#64748B', interval: filteredAnnual.length > 14 ? 2 : 0 },
        axisLine: { lineStyle: { color: '#CBD5E1' } },
      },
      yAxis: {
        type: 'value',
        min: Math.max(0, Math.floor((minVal - pad) / 100) * 100),
        max: Math.ceil((maxVal + pad) / 100) * 100,
        axisLabel: {
          fontSize: 11,
          color: '#64748B',
          formatter: (v: number) => v.toLocaleString(),
        },
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      },
      series: [
        {
          name: '總人口數',
          type: 'line',
          smooth: 0.25,
          data: values,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { width: 3, color: '#0D9488' },
          itemStyle: { color: '#0F766E', borderWidth: 2, borderColor: '#fff' },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(13, 148, 136, 0.26)' },
                { offset: 1, color: 'rgba(13, 148, 136, 0.02)' },
              ],
            },
          },
          markPoint: {
            data: [
              { type: 'max', name: '最高點', itemStyle: { color: '#0F766E' } },
              { type: 'min', name: '最低點', itemStyle: { color: '#E11D48' } },
            ],
            label: { fontSize: 10, formatter: (p: any) => p.value.toLocaleString() },
          },
        },
      ],
    };
  }, [filteredAnnual, isCounty, selectedArea]);

  // 2) Range Annual Birth vs Death + Natural Increase Combo Chart
  const vitalComboOption = useMemo(() => {
    const labels = yearlyStatsInRange.map((y) =>
      y.months < 12 ? `${y.adYear}\n(${y.rocYear}年1-${y.months}月)` : `${y.adYear}\n(${y.rocYear}年)`
    );
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
      },
      legend: {
        top: 0,
        textStyle: { fontSize: 11.5, color: '#475569' },
      },
      grid: { left: 52, right: 50, top: 36, bottom: 44 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLabel: { fontSize: 10.5, color: '#64748B' },
      },
      yAxis: [
        {
          type: 'value',
          name: '人數',
          nameTextStyle: { fontSize: 11, color: '#64748B' },
          axisLabel: { fontSize: 11, color: '#64748B' },
          splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
        },
        {
          type: 'value',
          name: '自然增減',
          nameTextStyle: { fontSize: 11, color: '#64748B' },
          axisLabel: { fontSize: 11, color: '#64748B' },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: '出生人數',
          type: 'bar',
          barMaxWidth: 22,
          data: yearlyStatsInRange.map((y) => y.birth),
          itemStyle: { color: '#0D9488', borderRadius: [4, 4, 0, 0] },
        },
        {
          name: '死亡人數',
          type: 'bar',
          barMaxWidth: 22,
          data: yearlyStatsInRange.map((y) => y.death),
          itemStyle: { color: '#FB7185', borderRadius: [4, 4, 0, 0] },
        },
        {
          name: '自然增減 (出生-死亡)',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          data: yearlyStatsInRange.map((y) => y.birth - y.death),
          lineStyle: { width: 2.5, color: '#D97706' },
          itemStyle: { color: '#D97706' },
        },
      ],
    };
  }, [yearlyStatsInRange]);

  // 3) 18-Township Stacked Bar (Male + Female) clickable to cross-filter
  const townshipBarOption = useMemo(() => {
    const sorted = [...data.townships].sort((a, b) => a.total - b.total);
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { fontSize: 11.5, color: '#475569' } },
      color: ['#1D4ED8', '#F43F5E'],
      grid: { left: 68, right: 32, top: 32, bottom: 24 },
      xAxis: {
        type: 'value',
        axisLabel: {
          fontSize: 10.5,
          color: '#64748B',
          formatter: (v: number) => `${(v / 10000).toFixed(0)}萬`,
        },
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      },
      yAxis: {
        type: 'category',
        data: sorted.map((t) => t.name),
        axisLabel: {
          fontSize: 11.5,
          fontWeight: (val: string) => (val === selectedArea ? 'bold' : 'normal'),
          color: (val: string) => (val === selectedArea ? '#0F766E' : '#334155'),
        },
      },
      series: [
        {
          name: '男性',
          type: 'bar',
          stack: 'pop',
          data: sorted.map((t) => ({
            value: t.male,
            itemStyle: {
              color:
                selectedArea === '苗栗縣全縣' || selectedArea === t.name
                  ? '#1D4ED8'
                  : 'rgba(29, 78, 216, 0.25)',
            },
          })),
        },
        {
          name: '女性',
          type: 'bar',
          stack: 'pop',
          data: sorted.map((t) => ({
            value: t.female,
            itemStyle: {
              color:
                selectedArea === '苗栗縣全縣' || selectedArea === t.name
                  ? '#F43F5E'
                  : 'rgba(244, 63, 94, 0.25)',
              borderRadius: [0, 4, 4, 0],
            },
          })),
          label: {
            show: true,
            position: 'right',
            fontSize: 10.5,
            color: '#475569',
            formatter: (p: any) => sorted[p.dataIndex].total.toLocaleString(),
          },
        },
      ],
    };
  }, [data.townships, selectedArea]);

  // 4) Living Circle Donut Chart
  const regionDonutOption = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of data.townships) {
      map.set(t.region, (map.get(t.region) || 0) + t.total);
    }
    const items = Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
        formatter: '{b}<br/>人口數：<b>{c}</b> 人 ({d}%)',
      },
      legend: {
        bottom: 0,
        textStyle: { fontSize: 11, color: '#475569' },
      },
      color: ['#0F766E', '#2563EB', '#D97706', '#E11D48', '#7C3AED', '#059669'],
      series: [
        {
          name: '生活圈人口',
          type: 'pie',
          radius: ['46%', '74%'],
          center: ['50%', '43%'],
          itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
          label: {
            show: true,
            fontSize: 11,
            formatter: '{b}\n{d}%',
          },
          data: items,
        },
      ],
    };
  }, [data.townships]);

  return (
    <div className="space-y-4">
      {/* 6 Signature Top-Bordered KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <div className="pbi-card border-t-4 border-t-[#0D9488] p-4">
          <div className="text-xs font-medium text-[#64748B] truncate">
            {selectedArea} 最新總人口
          </div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tracking-tight">
            {kpi.latestPop.toLocaleString()} <span className="text-sm font-semibold">人</span>
          </div>
          <div className="text-[11.5px] mt-1.5 text-[#64748B]">
            較去年同期{' '}
            <span className={kpi.yoyChange >= 0 ? 'text-emerald-700 font-bold' : 'text-rose-600 font-bold'}>
              {kpi.yoyChange >= 0 ? '+' : ''}
              {kpi.yoyChange.toLocaleString()} ({kpi.yoyPct >= 0 ? '+' : ''}
              {kpi.yoyPct}%)
            </span>
          </div>
        </div>

        <div className="pbi-card border-t-4 border-t-[#2563EB] p-4">
          <div className="text-xs font-medium text-[#64748B]">總戶數與平均戶量</div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tracking-tight">
            {kpi.latestHouseholds.toLocaleString()} <span className="text-sm font-semibold">戶</span>
          </div>
          <div className="text-[11.5px] mt-1.5 text-[#64748B]">
            平均每戶 <b className="text-[#1E293B]">{kpi.avgHouse} 人</b>｜性別比{' '}
            <b className="text-[#1E293B]">{kpi.sexRatio}</b>
          </div>
        </div>

        <div className="pbi-card border-t-4 border-t-[#059669] p-4">
          <div className="text-xs font-medium text-[#64748B]">
            區間累計出生（{startRocYear}–{endRocYear}年）
          </div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tracking-tight">
            {kpi.cumBirth.toLocaleString()} <span className="text-sm font-semibold">人</span>
          </div>
          <div className="text-[11.5px] mt-1.5 text-[#64748B]">
            共 {kpi.monthCount} 個月實測｜年均 <b className="text-[#047857]">{kpi.avgAnnualBirth.toLocaleString()} 人</b>
          </div>
        </div>

        <div className="pbi-card border-t-4 border-t-[#E11D48] p-4">
          <div className="text-xs font-medium text-[#64748B]">區間自然增加（出生−死亡）</div>
          <div
            className={`text-2xl font-extrabold mt-1 tracking-tight ${
              kpi.cumNatural >= 0 ? 'text-emerald-700' : 'text-[#BE123C]'
            }`}
          >
            {kpi.cumNatural >= 0 ? '+' : ''}
            {kpi.cumNatural.toLocaleString()} <span className="text-sm font-semibold">人</span>
          </div>
          <div className="text-[11.5px] mt-1.5 text-[#64748B]">
            累計出生 {kpi.cumBirth.toLocaleString()} vs 死亡 {kpi.cumDeath.toLocaleString()}
          </div>
        </div>

        <div className="pbi-card border-t-4 border-t-[#4F46E5] p-4">
          <div className="text-xs font-medium text-[#64748B]">區間社會增加（遷入−遷出）</div>
          <div
            className={`text-2xl font-extrabold mt-1 tracking-tight ${
              kpi.cumMigration >= 0 ? 'text-[#047857]' : 'text-[#BE123C]'
            }`}
          >
            {kpi.cumMigration >= 0 ? '+' : ''}
            {kpi.cumMigration.toLocaleString()} <span className="text-sm font-semibold">人</span>
          </div>
          <div className="text-[11.5px] mt-1.5 text-[#64748B]">
            遷入 {kpi.cumMoveIn.toLocaleString()} vs 遷出 {kpi.cumMoveOut.toLocaleString()}
          </div>
        </div>

        <div className="pbi-card border-t-4 border-t-[#D97706] p-4">
          <div className="text-xs font-medium text-[#64748B]">65歲以上高齡比率</div>
          <div className="text-2xl font-extrabold text-[#B45309] mt-1 tracking-tight">
            {kpi.elderlyPct}%
          </div>
          <div className="text-[11.5px] mt-1.5 text-[#64748B]">
            老化指數 <b className="text-[#0F172A]">{kpi.agingIndex}</b>（{kpi.elderlyPct >= 20 ? '超高齡社會' : '高齡社會'}）
          </div>
        </div>
      </div>

      {/* Row 2: Interactive Spatial Grid Map + 24-Year Historical Line */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6">
          <MiaoliMapGrid
            townships={data.townships}
            selectedTownship={selectedArea}
            onSelectTownship={onSelectArea}
          />
        </div>
        <div className="lg:col-span-6 pbi-card p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-[15px] font-bold text-[#1E293B]">
                📈 {selectedArea} 區間人口總數演變（{startRocYear + 1911}–{endRocYear + 1911} / 民國 {startRocYear}–{endRocYear} 年）
              </h3>
              <p className="text-xs text-[#64748B]">
                官方歷年年底人口（115年採最新11月統計），自動標示歷史高點與低點
              </p>
            </div>
          </div>
          <EChartBox option={historyOption} height={350} />
        </div>
      </div>

      {/* Row 3: Annual Birth vs Death Combo + Living Circle Donut + 18 Township Stacked Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 pbi-card p-4">
          <h3 className="text-[15px] font-bold text-[#1E293B]">
            👶 {selectedArea} 區間年度出生、死亡與自然增減（{startRocYear}–{endRocYear}年）
          </h3>
          <p className="text-xs text-[#64748B] mb-2">
            依上方年份區間即時重算各年度累計出生數、死亡數及自然增減差額
          </p>
          <EChartBox option={vitalComboOption} height={340} />
        </div>

        <div className="lg:col-span-3 pbi-card p-4">
          <h3 className="text-[15px] font-bold text-[#1E293B]">
            🧭 六大生活圈人口佔比
          </h3>
          <p className="text-xs text-[#64748B] mb-2">
            苗北科技走廊（頭份/竹南/造橋）佔比近 4 成
          </p>
          <EChartBox option={regionDonutOption} height={340} />
        </div>

        <div className="lg:col-span-4 pbi-card p-4">
          <h3 className="text-[15px] font-bold text-[#1E293B]">
            📊 18 鄉鎮市人口與男女結構排行
          </h3>
          <p className="text-xs text-[#64748B] mb-2">
            點擊任一長條即可交叉篩選該鄉鎮市數據
          </p>
          <EChartBox
            option={townshipBarOption}
            height={340}
            onChartClick={(params) => {
              if (params?.name) {
                onSelectArea(selectedArea === params.name ? '苗栗縣全縣' : params.name);
              }
            }}
          />
        </div>
      </div>
    </div>
  );
};
