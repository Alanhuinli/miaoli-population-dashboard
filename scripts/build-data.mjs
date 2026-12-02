import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DATA = path.join(ROOT, 'public', 'data');
const SRC_DATA = path.join(ROOT, 'src', 'data');

fs.mkdirSync(PUBLIC_DATA, { recursive: true });
fs.mkdirSync(SRC_DATA, { recursive: true });

const BASE_URL = 'https://mlhr.miaoli.gov.tw';
const TOWNSHIPS = [
  { unit: '20', name: '苗栗市', region: '苗中生活圈' },
  { unit: '21', name: '竹南鎮', region: '苗北科技走廊' },
  { unit: '22', name: '頭份市', region: '苗北科技走廊' },
  { unit: '23', name: '後龍鎮', region: '苗西海線' },
  { unit: '24', name: '通霄鎮', region: '苗西海線' },
  { unit: '25', name: '苑裡鎮', region: '苗西海線' },
  { unit: '26', name: '卓蘭鎮', region: '苗南山城' },
  { unit: '27', name: '大湖鄉', region: '苗南山城' },
  { unit: '28', name: '公館鄉', region: '苗中生活圈' },
  { unit: '29', name: '三義鄉', region: '苗南山城' },
  { unit: '30', name: '銅鑼鄉', region: '苗中生活圈' },
  { unit: '31', name: '西湖鄉', region: '苗西海線' },
  { unit: '32', name: '造橋鄉', region: '苗北科技走廊' },
  { unit: '33', name: '頭屋鄉', region: '苗中生活圈' },
  { unit: '34', name: '三灣鄉', region: '苗東山城' },
  { unit: '35', name: '獅潭鄉', region: '苗東山城' },
  { unit: '36', name: '南庄鄉', region: '苗東山城' },
  { unit: '37', name: '泰安鄉', region: '苗東原鄉' },
];
const TOWNSHIP_BY_NAME = Object.fromEntries(TOWNSHIPS.map((t) => [t.name, t]));

const agent = new https.Agent({ rejectUnauthorized: false, keepAlive: true, maxSockets: 12 });

function fetchHtml(url, retries = 3) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      const req = https.get(
        url,
        { agent, headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }, timeout: 25000 },
        (res) => {
          let body = '';
          res.setEncoding('utf8');
          res.on('data', (c) => (body += c));
          res.on('end', () => resolve(body));
        }
      );
      req.on('timeout', () => {
        req.destroy(new Error('Timeout'));
      });
      req.on('error', (err) => {
        if (n < retries) setTimeout(() => attempt(n + 1), 600 * n);
        else reject(err);
      });
    };
    attempt(1);
  });
}

async function runPool(items, limit, fn) {
  const results = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return results;
}

const stripTags = (s) => s.replace(/<[^>]+>/g, '').trim();
const toInt = (s) => {
  const n = s.replace(/[^\d-]/g, '');
  return n ? parseInt(n, 10) : 0;
};

function parseTables2(html) {
  const m = html.match(/(\d+)年(\d+)月/);
  const rocYear = m ? parseInt(m[1], 10) : null;
  const month = m ? parseInt(m[2], 10) : null;
  const tbody = html.match(/<tbody>([\s\S]*?)<\/tbody>/i);
  if (!tbody) return { rocYear, month, rows: [], totalRow: null };
  const rows = [];
  let totalRow = null;
  for (const tr of tbody[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const tds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => stripTags(x[1]));
    if (tds.length < 12) continue;
    const rec = {
      name: tds[0],
      neighborhoods: toInt(tds[1]),
      households: toInt(tds[2]),
      male: toInt(tds[3]),
      female: toInt(tds[4]),
      total: toInt(tds[5]),
      moveIn: toInt(tds[6]),
      moveOut: toInt(tds[7]),
      birth: toInt(tds[8]),
      death: toInt(tds[9]),
      marriage: toInt(tds[10]),
      divorce: toInt(tds[11]),
    };
    rec.netMigration = rec.moveIn - rec.moveOut;
    rec.naturalIncrease = rec.birth - rec.death;
    rec.sexRatio = rec.female > 0 ? Math.round((rec.male / rec.female) * 10000) / 100 : 0;
    rec.avgHouseholdSize = rec.households > 0 ? Math.round((rec.total / rec.households) * 100) / 100 : 0;
    if (rec.name === '總計') totalRow = rec;
    else rows.push(rec);
  }
  return { rocYear, month, rows, totalRow };
}

function parseTables1(html) {
  const tables = [...html.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/gi)].map((x) => x[1]);
  if (tables.length < 2) return [];
  const tbody = tables[1].match(/<tbody>([\s\S]*?)<\/tbody>/i);
  if (!tbody) return [];
  const brackets = [];
  let cur = null;
  for (const tr of tbody[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const tds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => stripTags(x[1]));
    if (tds.length >= 4 && (tds[0].includes('歲') || tds[0].includes('以上'))) {
      if (cur) brackets.push(cur);
      cur = { ageGroup: tds[0], male: 0, female: 0, total: 0 };
      if (tds[1] === '男') cur.male = toInt(tds[2]);
      else if (tds[1] === '女') cur.female = toInt(tds[2]);
      else if (tds[1] === '合計') cur.total = toInt(tds[2]);
    } else if (tds.length >= 3 && cur) {
      if (tds[0] === '男') cur.male = toInt(tds[1]);
      else if (tds[0] === '女') cur.female = toInt(tds[1]);
      else if (tds[0] === '合計') cur.total = toInt(tds[1]);
    }
  }
  if (cur) brackets.push(cur);
  return brackets;
}

function parseTables3(html) {
  const tbody = html.match(/<tbody>([\s\S]*?)<\/tbody>/i);
  if (!tbody) return { rows: [], totalRow: null };
  const rows = [];
  let totalRow = null;
  for (const tr of tbody[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const tds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => stripTags(x[1]));
    if (tds.length < 5) continue;
    const rec = {
      name: tds[0],
      total: toInt(tds[1]),
      plains: toInt(tds[2]),
      mountain: toInt(tds[3]),
      pingpu: toInt(tds[4]),
    };
    if (rec.name === '總計') totalRow = rec;
    else rows.push(rec);
  }
  return { rows, totalRow };
}

function writeCsv(filePath, cols, rows) {
  const lines = [cols.join(',')];
  for (const r of rows) {
    lines.push(cols.map((c) => (r[c] ?? '')).join(','));
  }
  fs.writeFileSync(filePath, '\uFEFF' + lines.join('\n'), 'utf8');
}

function calcAgeMetrics(brackets) {
  const youthSet = new Set(['0~4歲', '5~9歲', '10~14歲']);
  const elderlySet = new Set(['65~69歲', '70~74歲', '75~79歲', '80~84歲', '85~89歲', '90~94歲', '95~99歲', '100歲以上']);
  const youth = brackets.filter((b) => youthSet.has(b.ageGroup)).reduce((s, b) => s + b.total, 0);
  const elderly = brackets.filter((b) => elderlySet.has(b.ageGroup)).reduce((s, b) => s + b.total, 0);
  const total = brackets.reduce((s, b) => s + b.total, 0);
  const working = total - youth - elderly;
  return {
    youth,
    working,
    elderly,
    total,
    youthPct: total ? Math.round((youth / total) * 10000) / 100 : 0,
    workingPct: total ? Math.round((working / total) * 10000) / 100 : 0,
    elderlyPct: total ? Math.round((elderly / total) * 10000) / 100 : 0,
    agingIndex: youth ? Math.round((elderly / youth) * 1000) / 10 : 0,
    dependencyRatio: working ? Math.round(((youth + elderly) / working) * 1000) / 10 : 0,
  };
}

async function main() {
  console.log('[Miaoli Official Sync] Fetching latest snapshot from mlhr.miaoli.gov.tw ...');
  const latestHtml = await fetchHtml(`${BASE_URL}/tables2.php?unit=`);
  const { rocYear: latestY, month: latestM, rows: latestTownships, totalRow: latestTotal } = parseTables2(latestHtml);
  if (!latestTotal || latestTownships.length !== 18) throw new Error('Invalid latest official response');

  for (const r of latestTownships) {
    const meta = TOWNSHIP_BY_NAME[r.name] || {};
    r.unit = meta.unit || '';
    r.region = meta.region || '';
  }

  // Villages
  const villagesByTownship = {};
  const allVillagesFlat = [];
  await runPool(TOWNSHIPS, 8, async (t) => {
    const html = await fetchHtml(`${BASE_URL}/tables2.php?y=${latestY}&m=${latestM}&unit=${t.unit}`);
    const { rows } = parseTables2(html);
    villagesByTownship[t.name] = rows;
    for (const v of rows) {
      allVillagesFlat.push({
        rocYear: latestY,
        adYear: latestY + 1911,
        month: latestM,
        township: t.name,
        region: t.region,
        village: v.name,
        ...v,
      });
    }
  });

  // Age distribution
  const ageByArea = {};
  const ageTasks = [{ label: '苗栗縣', unit: '' }, ...TOWNSHIPS.map((t) => ({ label: t.name, unit: t.unit }))];
  await runPool(ageTasks, 8, async (item) => {
    const html = await fetchHtml(`${BASE_URL}/tables1.php?y=${latestY}&m=${latestM}&unit=${item.unit}`);
    ageByArea[item.label] = parseTables1(html);
  });
  const ageMetricsByArea = Object.fromEntries(Object.entries(ageByArea).map(([k, v]) => [k, calcAgeMetrics(v)]));

  // Indigenous
  const t3Html = await fetchHtml(`${BASE_URL}/tables3.php?y=${latestY}&m=${latestM}&unit=`);
  const { rows: indRows, totalRow: indTotal } = parseTables3(t3Html);
  const indByName = Object.fromEntries(indRows.map((r) => [r.name, r]));

  for (const r of latestTownships) {
    const am = ageMetricsByArea[r.name] || {};
    Object.assign(r, {
      youth: am.youth || 0,
      working: am.working || 0,
      elderly: am.elderly || 0,
      youthPct: am.youthPct || 0,
      workingPct: am.workingPct || 0,
      elderlyPct: am.elderlyPct || 0,
      agingIndex: am.agingIndex || 0,
      dependencyRatio: am.dependencyRatio || 0,
      indigenousTotal: indByName[r.name]?.total || 0,
      indigenousPlains: indByName[r.name]?.plains || 0,
      indigenousMountain: indByName[r.name]?.mountain || 0,
      indigenousPingpu: indByName[r.name]?.pingpu || 0,
      villageCount: (villagesByTownship[r.name] || []).length,
    });
  }

  // Annual (92 ~ latestY)
  const annualTargets = [];
  for (let y = 92; y <= latestY; y++) annualTargets.push({ y, m: y < latestY ? 12 : latestM });
  const annualRaw = await runPool(annualTargets, 10, async ({ y, m }) => {
    const html = await fetchHtml(`${BASE_URL}/tables2.php?y=${y}&m=${m}&unit=`);
    return { y, m, ...parseTables2(html) };
  });
  const annualSeries = [];
  const annualCsvRows = [];
  for (const item of annualRaw) {
    if (!item.totalRow || !item.totalRow.total) continue;
    const adYear = item.y + 1911;
    annualSeries.push({
      rocYear: item.y,
      adYear,
      month: item.m,
      label: item.m === 12 ? `${item.y}年` : `${item.y}年${item.m}月`,
      total: item.totalRow.total,
      male: item.totalRow.male,
      female: item.totalRow.female,
      households: item.totalRow.households,
      birth: item.totalRow.birth,
      death: item.totalRow.death,
      moveIn: item.totalRow.moveIn,
      moveOut: item.totalRow.moveOut,
      marriage: item.totalRow.marriage,
      divorce: item.totalRow.divorce,
      byTownship: Object.fromEntries(item.rows.map((r) => [r.name, r.total])),
    });
    for (const r of item.rows) {
      annualCsvRows.push({
        rocYear: item.y,
        adYear,
        month: item.m,
        period: `${item.y}年${String(item.m).padStart(2, '0')}月`,
        township: r.name,
        region: TOWNSHIP_BY_NAME[r.name]?.region || '',
        ...r,
      });
    }
  }

  // Monthly (105/01 ~ latestY/latestM)
  const monthlyTargets = [];
  for (let y = 105; y <= latestY; y++) {
    const maxM = y === latestY ? latestM : 12;
    for (let m = 1; m <= maxM; m++) monthlyTargets.push({ y, m });
  }
  const monthlyRaw = await runPool(monthlyTargets, 12, async ({ y, m }) => {
    const html = await fetchHtml(`${BASE_URL}/tables2.php?y=${y}&m=${m}&unit=`);
    return { y, m, ...parseTables2(html) };
  });
  const monthlySeries = [];
  const monthlyCsvRows = [];
  for (const item of monthlyRaw) {
    if (!item.totalRow || !item.totalRow.total) continue;
    const adYear = item.y + 1911;
    const mm = String(item.m).padStart(2, '0');
    monthlySeries.push({
      rocYear: item.y,
      adYear,
      month: item.m,
      period: `${item.y}/${mm}`,
      adPeriod: `${adYear}-${mm}`,
      total: item.totalRow.total,
      male: item.totalRow.male,
      female: item.totalRow.female,
      households: item.totalRow.households,
      moveIn: item.totalRow.moveIn,
      moveOut: item.totalRow.moveOut,
      netMigration: item.totalRow.netMigration,
      birth: item.totalRow.birth,
      death: item.totalRow.death,
      naturalIncrease: item.totalRow.naturalIncrease,
      marriage: item.totalRow.marriage,
      divorce: item.totalRow.divorce,
      townships: Object.fromEntries(
        item.rows.map((r) => [
          r.name,
          {
            total: r.total,
            households: r.households,
            male: r.male,
            female: r.female,
            moveIn: r.moveIn,
            moveOut: r.moveOut,
            netMigration: r.netMigration,
            birth: r.birth,
            death: r.death,
            naturalIncrease: r.naturalIncrease,
            marriage: r.marriage,
            divorce: r.divorce,
          },
        ])
      ),
    });
    for (const r of item.rows) {
      monthlyCsvRows.push({
        rocYear: item.y,
        adYear,
        month: item.m,
        date: `${adYear}-${mm}-01`,
        period: `${item.y}年${mm}月`,
        township: r.name,
        region: TOWNSHIP_BY_NAME[r.name]?.region || '',
        ...r,
      });
    }
  }

  latestTownships.sort((a, b) => b.total - a.total);
  const yoyPrev = monthlySeries.find((m) => m.rocYear === latestY - 1 && m.month === latestM);
  const tenYrPrev = annualSeries.find((a) => a.rocYear === latestY - 10);
  for (const r of latestTownships) {
    const prevPop = yoyPrev?.townships?.[r.name]?.total;
    r.yoyChange = prevPop ? r.total - prevPop : 0;
    r.yoyPct = prevPop ? Math.round(((r.total - prevPop) / prevPop) * 10000) / 100 : 0;
    const p10 = tenYrPrev?.byTownship?.[r.name];
    r.tenYrChange = p10 ? r.total - p10 : 0;
    r.tenYrPct = p10 ? Math.round(((r.total - p10) / p10) * 10000) / 100 : 0;
  }

  const countyYoyChange = yoyPrev ? latestTotal.total - yoyPrev.total : 0;
  const countyYoyPct = yoyPrev ? Math.round((countyYoyChange / yoyPrev.total) * 10000) / 100 : 0;

  const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const master = {
    meta: {
      sourceName: '苗栗縣政府戶政服務網',
      sourceUrl: 'https://mlhr.miaoli.gov.tw/tables2.php?unit=',
      ageSourceUrl: 'https://mlhr.miaoli.gov.tw/tables1.php?unit=',
      indigenousSourceUrl: 'https://mlhr.miaoli.gov.tw/tables3.php?unit=',
      latestRocYear: latestY,
      latestAdYear: latestY + 1911,
      latestMonth: latestM,
      latestLabel: `民國 ${latestY} 年 ${latestM} 月 (${latestY + 1911}/${String(latestM).padStart(2, '0')})`,
      generatedAt: nowStr,
      townshipCount: latestTownships.length,
      villageCount: allVillagesFlat.length,
    },
    countyLatest: {
      ...latestTotal,
      ...ageMetricsByArea['苗栗縣'],
      indigenousTotal: indTotal.total,
      indigenousPlains: indTotal.plains,
      indigenousMountain: indTotal.mountain,
      indigenousPingpu: indTotal.pingpu,
      yoyChange: countyYoyChange,
      yoyPct: countyYoyPct,
    },
    townships: latestTownships,
    villagesByTownship,
    ageByArea,
    ageMetricsByArea,
    indigenous: { total: indTotal, byTownship: indRows },
    annualSeries,
    monthlySeries,
  };

  fs.writeFileSync(path.join(SRC_DATA, 'miaoliPopulation.json'), JSON.stringify(master), 'utf8');
  writeCsv(path.join(PUBLIC_DATA, 'Dim_Township.csv'), ['unit', 'name', 'region', 'villageCount', 'neighborhoods', 'households', 'male', 'female', 'total', 'sexRatio', 'avgHouseholdSize', 'youth', 'working', 'elderly', 'youthPct', 'workingPct', 'elderlyPct', 'agingIndex', 'dependencyRatio', 'indigenousTotal', 'indigenousPlains', 'indigenousMountain', 'indigenousPingpu', 'yoyChange', 'yoyPct', 'tenYrChange', 'tenYrPct'], latestTownships);
  writeCsv(path.join(PUBLIC_DATA, 'Fact_Monthly_Township.csv'), ['rocYear', 'adYear', 'month', 'date', 'period', 'township', 'region', 'neighborhoods', 'households', 'male', 'female', 'total', 'moveIn', 'moveOut', 'netMigration', 'birth', 'death', 'naturalIncrease', 'marriage', 'divorce'], monthlyCsvRows);
  writeCsv(path.join(PUBLIC_DATA, 'Fact_Annual_Township_92_to_115.csv'), ['rocYear', 'adYear', 'month', 'period', 'township', 'region', 'neighborhoods', 'households', 'male', 'female', 'total', 'moveIn', 'moveOut', 'netMigration', 'birth', 'death', 'naturalIncrease', 'marriage', 'divorce'], annualCsvRows);
  writeCsv(path.join(PUBLIC_DATA, 'Fact_Latest_Villages.csv'), ['rocYear', 'adYear', 'month', 'township', 'region', 'village', 'neighborhoods', 'households', 'male', 'female', 'total', 'moveIn', 'moveOut', 'netMigration', 'birth', 'death', 'naturalIncrease', 'marriage', 'divorce', 'sexRatio', 'avgHouseholdSize'], allVillagesFlat);

  const ageFlat = [];
  for (const [area, brackets] of Object.entries(ageByArea)) {
    brackets.forEach((b, idx) => {
      ageFlat.push({ rocYear: latestY, month: latestM, area, sortOrder: idx + 1, ageGroup: b.ageGroup, male: b.male, female: b.female, total: b.total });
    });
  }
  writeCsv(path.join(PUBLIC_DATA, 'Fact_Age_Distribution.csv'), ['rocYear', 'month', 'area', 'sortOrder', 'ageGroup', 'male', 'female', 'total'], ageFlat);
  console.log(`[Miaoli Official Sync] Done! Total Pop: ${latestTotal.total}, Villages: ${allVillagesFlat.length}, Months: ${monthlySeries.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
