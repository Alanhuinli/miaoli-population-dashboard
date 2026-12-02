import React, { useMemo } from 'react';
import { MiaoliDataset } from '../types';
import { EChartBox } from './EChartBox';
import { Database, Download, ExternalLink, Layers, CheckCircle2 } from 'lucide-react';

interface PowerBiAndIndigenousTabProps {
  data: MiaoliDataset;
}

const CSV_TABLES = [
  {
    file: 'Dim_Township.csv',
    title: 'Dim_Township（18鄉鎮市維度主表）',
    desc: '含生活圈分類、村里數、最新人口、高齡化比率、老化指數、10年成長率、原住民人口',
    rows: '18 筆',
  },
  {
    file: 'Fact_Monthly_Township.csv',
    title: 'Fact_Monthly_Township（完整24年・281個月逐月事實表）',
    desc: '民國 92/07 至 115/11 共 281 個月 × 18 鄉鎮市官方逐月戶數、出生、死亡、遷徙、婚嫁',
    rows: '5,058 筆',
  },
  {
    file: 'Fact_Annual_Township_92_to_115.csv',
    title: 'Fact_Annual_Township（24年歷年演變事實表）',
    desc: '民國 92 年至 115 年跨 24 年完整年度人口演變資料',
    rows: '432 筆',
  },
  {
    file: 'Fact_Latest_Villages.csv',
    title: 'Fact_Latest_Villages（277村里明細事實表）',
    desc: '全苗栗縣 277 村里最新鄰數、戶數、男女人口、遷徙、生死與婚嫁完整明細',
    rows: '277 筆',
  },
  {
    file: 'Fact_Age_Distribution.csv',
    title: 'Fact_Age_Distribution（五歲組年齡結構表）',
    desc: '全縣與 18 鄉鎮市 × 21 個年齡分組之男女精確人口（供繪製人口金字塔）',
    rows: '399 筆',
  },
];

const DAX_SNIPPETS = `-- Power BI 核心 DAX 度量值（可直接貼入 Power BI Desktop）
總人口數 = SUM(Fact_Monthly_Township[total])
最新月人口數 =
VAR MaxDate = MAX(Fact_Monthly_Township[date])
RETURN CALCULATE(SUM(Fact_Monthly_Township[total]), Fact_Monthly_Township[date] = MaxDate)

區間累計出生 = SUM(Fact_Monthly_Township[birth])
區間累計死亡 = SUM(Fact_Monthly_Township[death])
區間自然增加 = [區間累計出生] - [區間累計死亡]
區間淨遷徙 = SUM(Fact_Monthly_Township[moveIn]) - SUM(Fact_Monthly_Township[moveOut])
高齡化比率(%) = DIVIDE(SUM(Dim_Township[elderly]), SUM(Dim_Township[total]), 0) * 100
老化指數 = DIVIDE(SUM(Dim_Township[elderly]), SUM(Dim_Township[youth]), 0) * 100`;

export const PowerBiAndIndigenousTab: React.FC<PowerBiAndIndigenousTabProps> = ({ data }) => {
  const indigenousOption = useMemo(() => {
    const sorted = [...data.indigenous.byTownship].sort((a, b) => b.total - a.total);
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { fontSize: 11.5, color: '#475569' } },
      grid: { left: 54, right: 20, top: 34, bottom: 52 },
      xAxis: {
        type: 'category',
        data: sorted.map((r) => r.name),
        axisLabel: { fontSize: 11, color: '#334155', rotate: 35 },
      },
      yAxis: {
        type: 'value',
        axisLabel: { fontSize: 11, color: '#64748B' },
        splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      },
      series: [
        {
          name: '山地原住民',
          type: 'bar',
          stack: 'ind',
          data: sorted.map((r) => r.mountain),
          itemStyle: { color: '#0F766E' },
        },
        {
          name: '平地原住民',
          type: 'bar',
          stack: 'ind',
          data: sorted.map((r) => r.plains),
          itemStyle: { color: '#2563EB' },
        },
        {
          name: '平埔原住民',
          type: 'bar',
          stack: 'ind',
          data: sorted.map((r) => r.pingpu),
          itemStyle: { color: '#D97706', borderRadius: [4, 4, 0, 0] },
        },
      ],
    };
  }, [data.indigenous.byTownship]);

  return (
    <div className="space-y-4">
      {/* Indigenous Population Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 space-y-3">
          <div className="pbi-card border-t-4 border-t-[#0F766E] p-4">
            <div className="text-xs text-[#64748B] font-medium">苗栗縣原住民總人口（{data.meta.latestLabel}）</div>
            <div className="text-3xl font-extrabold text-[#0F172A] mt-1">
              {data.indigenous.total.total.toLocaleString()} <span className="text-sm font-semibold">人</span>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-[#F1F5F9] text-center">
              <div className="bg-teal-50 rounded p-2">
                <div className="text-[11px] text-[#0F766E] font-medium">山地原住民</div>
                <div className="text-sm font-bold text-[#0F172A]">
                  {data.indigenous.total.mountain.toLocaleString()}
                </div>
              </div>
              <div className="bg-blue-50 rounded p-2">
                <div className="text-[11px] text-[#1D4ED8] font-medium">平地原住民</div>
                <div className="text-sm font-bold text-[#0F172A]">
                  {data.indigenous.total.plains.toLocaleString()}
                </div>
              </div>
              <div className="bg-amber-50 rounded p-2">
                <div className="text-[11px] text-[#B45309] font-medium">平埔原住民</div>
                <div className="text-sm font-bold text-[#0F172A]">
                  {data.indigenous.total.pingpu.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          <div className="pbi-card p-4 text-xs text-[#475569] space-y-2">
            <div className="font-bold text-[#0F172A] text-sm flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
              官方唯一資料來源驗證紀錄
            </div>
            <p>
              本系統所有數據皆透過自動化爬蟲直接擷取自<b>苗栗縣政府戶政服務網</b>，並經過 18 鄉鎮加總與官方總計列 100% 校驗一致：
            </p>
            <ul className="space-y-1 pl-4 list-disc">
              <li>
                <a href={data.meta.sourceUrl} target="_blank" rel="noreferrer" className="text-[#0F766E] hover:underline inline-flex items-center gap-1">
                  戶數、人口數詳細資料表 (tables2.php) <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a href={data.meta.ageSourceUrl} target="_blank" rel="noreferrer" className="text-[#0F766E] hover:underline inline-flex items-center gap-1">
                  各鄉鎮年齡分佈統計表 (tables1.php) <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a href={data.meta.indigenousSourceUrl} target="_blank" rel="noreferrer" className="text-[#0F766E] hover:underline inline-flex items-center gap-1">
                  原住民人口統計表 (tables3.php) <ExternalLink className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-8 pbi-card p-4">
          <h3 className="text-[15px] font-bold text-[#1E293B]">
            🏔️ 苗栗縣 18 鄉鎮市原住民人口分佈（山地 / 平地 / 平埔）
          </h3>
          <p className="text-xs text-[#64748B] mb-2">
            泰安鄉（山地原住民核心）、南庄鄉（平地原住民核心）及頭份/竹南都會原住民聚落
          </p>
          <EChartBox option={indigenousOption} height={310} />
        </div>
      </div>

      {/* Power BI Desktop Star Schema & Download Center */}
      <div className="pbi-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#F2C811]" />
              Power BI Desktop 星型資料模型（Star Schema）與實測檔案下載
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              本專案同步建置 Power BI Desktop 本機星型模型資料表（UTF-8 with BOM 繁體中文零亂碼），可直接下載並載入 Power BI Desktop 進階建模
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
            Power BI Desktop 完整相容
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
          {CSV_TABLES.map((tbl) => (
            <div
              key={tbl.file}
              className="border border-[#E2E8F0] rounded-lg p-3.5 bg-[#F8FAFC] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs text-[#0F172A] flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-[#0F766E]" />
                    {tbl.title}
                  </span>
                  <span className="text-[10.5px] font-semibold px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-600">
                    {tbl.rows}
                  </span>
                </div>
                <p className="text-[11.5px] text-[#64748B] mt-1.5 leading-relaxed">{tbl.desc}</p>
              </div>
              <a
                href={`/data/${tbl.file}`}
                download={tbl.file}
                className="mt-3 inline-flex items-center justify-center gap-1.5 w-full py-1.5 text-xs font-semibold bg-white border border-[#0F766E] text-[#0F766E] rounded hover:bg-[#0F766E] hover:text-white transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                下載 {tbl.file}
              </a>
            </div>
          ))}
        </div>

        <div className="bg-[#0F172A] text-slate-100 rounded-lg p-4">
          <div className="text-xs font-bold text-[#F2C811] mb-2">
            📐 Power BI Desktop 專用 DAX 商業智慧公式集
          </div>
          <pre className="text-[11.5px] font-mono overflow-x-auto leading-relaxed text-slate-200">
            {DAX_SNIPPETS}
          </pre>
        </div>
      </div>
    </div>
  );
};
