import React, { useMemo } from 'react';
import { MiaoliDataset } from '../types';
import { EChartBox } from './EChartBox';

interface AgePyramidTabProps {
  data: MiaoliDataset;
  selectedArea: string;
  onSelectArea: (name: string) => void;
}

export const AgePyramidTab: React.FC<AgePyramidTabProps> = ({
  data,
  selectedArea,
  onSelectArea,
}) => {
  const areaKey = selectedArea === '苗栗縣全縣' ? '苗栗縣' : selectedArea;
  const brackets = data.ageByArea[areaKey] || data.ageByArea['苗栗縣'] || [];
  const metrics = data.ageMetricsByArea[areaKey] || data.ageMetricsByArea['苗栗縣'];

  const pyramidOption = useMemo(() => {
    const labels = brackets.map((b) => b.ageGroup);
    const maxSingle = Math.max(
      ...brackets.map((b) => Math.max(b.male, b.female)),
      10
    );
    const bound = Math.ceil((maxSingle * 1.12) / 100) * 100;

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
        formatter: (params: any) => {
          const idx = params[0].dataIndex;
          const b = brackets[idx];
          const pct = metrics.total ? ((b.total / metrics.total) * 100).toFixed(2) : '0';
          return `<div style="font-weight:700;margin-bottom:4px">${areaKey}｜${b.ageGroup}</div>
            <div>男性：<b>${b.male.toLocaleString()} 人</b></div>
            <div>女性：<b>${b.female.toLocaleString()} 人</b></div>
            <div>小計：<b>${b.total.toLocaleString()} 人 (${pct}%)</b></div>`;
        },
      },
      legend: { top: 0, textStyle: { fontSize: 12, color: '#475569' } },
      grid: { left: 72, right: 32, top: 34, bottom: 28 },
      xAxis: {
        type: 'value',
        min: -bound,
        max: bound,
        axisLabel: {
          fontSize: 10.5,
          color: '#64748B',
          formatter: (v: number) => Math.abs(v).toLocaleString(),
        },
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      },
      yAxis: {
        type: 'category',
        data: labels,
        axisTick: { show: false },
        axisLabel: { fontSize: 10.5, color: '#334155' },
      },
      series: [
        {
          name: '男性 (左側)',
          type: 'bar',
          stack: 'pyramid',
          barMaxWidth: 14,
          data: brackets.map((b) => -b.male),
          itemStyle: { color: '#2563EB', borderRadius: [3, 0, 0, 3] },
        },
        {
          name: '女性 (右側)',
          type: 'bar',
          stack: 'pyramid',
          barMaxWidth: 14,
          data: brackets.map((b) => b.female),
          itemStyle: { color: '#F43F5E', borderRadius: [0, 3, 3, 0] },
        },
      ],
    };
  }, [brackets, areaKey, metrics.total]);

  const threeStageOption = useMemo(() => {
    const ordered = [...data.townships].sort((a, b) => b.elderlyPct - a.elderlyPct);
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { fontSize: 11.5, color: '#475569' } },
      grid: { left: 66, right: 20, top: 34, bottom: 26 },
      xAxis: {
        type: 'value',
        max: 100,
        axisLabel: { fontSize: 10.5, color: '#64748B', formatter: '{value}%' },
      },
      yAxis: {
        type: 'category',
        data: ordered.map((t) => t.name),
        axisLabel: {
          fontSize: 11,
          color: (val: string) => (val === selectedArea ? '#0F766E' : '#334155'),
          fontWeight: (val: string) => (val === selectedArea ? 'bold' : 'normal'),
        },
      },
      series: [
        {
          name: '0–14歲 幼年 (%)',
          type: 'bar',
          stack: 'age',
          data: ordered.map((t) => t.youthPct),
          itemStyle: { color: '#0D9488' },
        },
        {
          name: '15–64歲 青壯年 (%)',
          type: 'bar',
          stack: 'age',
          data: ordered.map((t) => t.workingPct),
          itemStyle: { color: '#3B82F6' },
        },
        {
          name: '65歲以上 高齡 (%)',
          type: 'bar',
          stack: 'age',
          data: ordered.map((t) => t.elderlyPct),
          itemStyle: { color: '#E11D48' },
        },
      ],
    };
  }, [data.townships, selectedArea]);

  return (
    <div className="space-y-4">
      {/* 4 Demographic Structure Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="pbi-card border-t-4 border-t-[#0D9488] p-4">
          <div className="text-xs font-medium text-[#64748B]">0–14 歲 幼年人口 ({areaKey})</div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1">
            {metrics.youth.toLocaleString()} <span className="text-sm font-semibold">人</span>
          </div>
          <div className="text-xs text-[#0F766E] font-semibold mt-1">佔比 {metrics.youthPct}%</div>
        </div>

        <div className="pbi-card border-t-4 border-t-[#2563EB] p-4">
          <div className="text-xs font-medium text-[#64748B]">15–64 歲 青壯年人口</div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1">
            {metrics.working.toLocaleString()} <span className="text-sm font-semibold">人</span>
          </div>
          <div className="text-xs text-[#1D4ED8] font-semibold mt-1">
            佔比 {metrics.workingPct}%（核心勞動力）
          </div>
        </div>

        <div className="pbi-card border-t-4 border-t-[#E11D48] p-4">
          <div className="text-xs font-medium text-[#64748B]">65 歲以上 高齡人口</div>
          <div className="text-2xl font-extrabold text-[#BE123C] mt-1">
            {metrics.elderly.toLocaleString()} <span className="text-sm font-semibold">人</span>
          </div>
          <div className="text-xs text-[#BE123C] font-semibold mt-1">
            佔比 {metrics.elderlyPct}%（{metrics.elderlyPct >= 20 ? '已達超高齡標準 ≥20%' : '高齡社會 14–20%'}）
          </div>
        </div>

        <div className="pbi-card border-t-4 border-t-[#D97706] p-4">
          <div className="text-xs font-medium text-[#64748B]">老化指數 & 扶養比</div>
          <div className="text-2xl font-extrabold text-[#B45309] mt-1">
            {metrics.agingIndex}
          </div>
          <div className="text-xs text-[#64748B] mt-1">
            扶養比 <b className="text-[#0F172A]">{metrics.dependencyRatio}%</b>（老年÷幼年×100）
          </div>
        </div>
      </div>

      {/* Pyramid + 18-Township 3-Stage Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 pbi-card p-4">
          <h3 className="text-[15px] font-bold text-[#1E293B]">
            🧬 {areaKey} 21 層五歲組人口金字塔（民國 {data.meta.latestRocYear} 年 {data.meta.latestMonth} 月）
          </h3>
          <p className="text-xs text-[#64748B] mb-2">
            資料來源：苗栗縣政府戶政服務網 `tables1.php` 年齡分布統計表，切換上方地區即時重繪金字塔
          </p>
          <EChartBox option={pyramidOption} height={490} />
        </div>

        <div className="lg:col-span-5 pbi-card p-4">
          <h3 className="text-[15px] font-bold text-[#1E293B]">
            🏥 18 鄉鎮市三階段年齡結構比較（依高齡比率排序）
          </h3>
          <p className="text-xs text-[#64748B] mb-2">
            點擊任一鄉鎮市可立即查看該地區的專屬人口金字塔
          </p>
          <EChartBox
            option={threeStageOption}
            height={490}
            onChartClick={(p) => {
              if (p?.name) onSelectArea(p.name);
            }}
          />
        </div>
      </div>
    </div>
  );
};
