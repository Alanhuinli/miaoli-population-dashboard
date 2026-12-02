import os
import re
import json
import csv
import time
import ssl
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from html.parser import HTMLParser
from pathlib import Path

BASE_URL = "https://mlhr.miaoli.gov.tw"
ROOT_DIR = Path(r"C:\Users\USER\.gemini\antigravity\scratch\miaoli-population-dashboard")
PBI_DATA_DIR = ROOT_DIR / "powerbi" / "data"
WEB_DATA_DIR = ROOT_DIR / "src" / "data"

PBI_DATA_DIR.mkdir(parents=True, exist_ok=True)
WEB_DATA_DIR.mkdir(parents=True, exist_ok=True)

TOWNSHIPS = [
    {"unit": "20", "name": "苗栗市", "region": "苗中生活圈"},
    {"unit": "21", "name": "竹南鎮", "region": "苗北科技走廊"},
    {"unit": "22", "name": "頭份市", "region": "苗北科技走廊"},
    {"unit": "23", "name": "後龍鎮", "region": "苗西海線"},
    {"unit": "24", "name": "通霄鎮", "region": "苗西海線"},
    {"unit": "25", "name": "苑裡鎮", "region": "苗西海線"},
    {"unit": "26", "name": "卓蘭鎮", "region": "苗南山城"},
    {"unit": "27", "name": "大湖鄉", "region": "苗南山城"},
    {"unit": "28", "name": "公館鄉", "region": "苗中生活圈"},
    {"unit": "29", "name": "三義鄉", "region": "苗南山城"},
    {"unit": "30", "name": "銅鑼鄉", "region": "苗中生活圈"},
    {"unit": "31", "name": "西湖鄉", "region": "苗西海線"},
    {"unit": "32", "name": "造橋鄉", "region": "苗北科技走廊"},
    {"unit": "33", "name": "頭屋鄉", "region": "苗中生活圈"},
    {"unit": "34", "name": "三灣鄉", "region": "苗東山城"},
    {"unit": "35", "name": "獅潭鄉", "region": "苗東山城"},
    {"unit": "36", "name": "南庄鄉", "region": "苗東山城"},
    {"unit": "37", "name": "泰安鄉", "region": "苗東原鄉"},
]
TOWNSHIP_BY_NAME = {t["name"]: t for t in TOWNSHIPS}

SSL_CTX = ssl.create_default_context()
SSL_CTX.check_hostname = False
SSL_CTX.verify_mode = ssl.CERT_NONE


def fetch_html(url: str, retries: int = 3) -> str:
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
                },
            )
            with urllib.request.urlopen(req, timeout=20, context=SSL_CTX) as resp:
                return resp.read().decode("utf-8", errors="replace")
        except Exception as e:
            if attempt == retries - 1:
                raise
            time.sleep(0.6 * (attempt + 1))
    return ""


def strip_tags(html_str: str) -> str:
    return re.sub(r"<[^>]+>", "", html_str).strip()


def to_int(val: str) -> int:
    s = re.sub(r"[^\d\-]", "", val)
    return int(s) if s else 0


def parse_tables2(html: str):
    """Parse tables2.php (both county->townships and township->villages)."""
    # Extract title y, m
    title_match = re.search(r"(\d+)年(\d+)月", html)
    roc_year = int(title_match.group(1)) if title_match else None
    month = int(title_match.group(2)) if title_match else None

    tbody_match = re.search(r"<tbody>(.*?)</tbody>", html, re.S | re.I)
    if not tbody_match:
        return roc_year, month, [], None

    rows = []
    total_row = None
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", tbody_match.group(1), re.S | re.I):
        tds = [strip_tags(td) for td in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S | re.I)]
        if len(tds) < 12:
            continue
        rec = {
            "name": tds[0],
            "neighborhoods": to_int(tds[1]),
            "households": to_int(tds[2]),
            "male": to_int(tds[3]),
            "female": to_int(tds[4]),
            "total": to_int(tds[5]),
            "moveIn": to_int(tds[6]),
            "moveOut": to_int(tds[7]),
            "birth": to_int(tds[8]),
            "death": to_int(tds[9]),
            "marriage": to_int(tds[10]),
            "divorce": to_int(tds[11]),
        }
        rec["netMigration"] = rec["moveIn"] - rec["moveOut"]
        rec["naturalIncrease"] = rec["birth"] - rec["death"]
        rec["sexRatio"] = round((rec["male"] / rec["female"]) * 100, 2) if rec["female"] > 0 else 0
        rec["avgHouseholdSize"] = round(rec["total"] / rec["households"], 2) if rec["households"] > 0 else 0
        if rec["name"] == "總計":
            total_row = rec
        else:
            rows.append(rec)
    return roc_year, month, rows, total_row


def parse_tables1(html: str):
    """Parse tables1.php (age distribution by 5-year brackets & gender)."""
    tables = re.findall(r"<table[^>]*>(.*?)</table>", html, re.S | re.I)
    if len(tables) < 2:
        return []
    age_table = tables[1]
    tbody_match = re.search(r"<tbody>(.*?)</tbody>", age_table, re.S | re.I)
    if not tbody_match:
        return []

    trs = re.findall(r"<tr[^>]*>(.*?)</tr>", tbody_match.group(1), re.S | re.I)
    brackets = []
    current_group = None
    current_data = {}

    for tr in trs:
        tds = [strip_tags(td) for td in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S | re.I)]
        if len(tds) >= 4 and ("歲" in tds[0] or "以上" in tds[0]):
            if current_group and current_data:
                brackets.append(current_data)
            current_group = tds[0]
            gender = tds[1]
            count = to_int(tds[2])
            current_data = {"ageGroup": current_group, "male": 0, "female": 0, "total": 0}
            if gender == "男":
                current_data["male"] = count
            elif gender == "女":
                current_data["female"] = count
            elif gender == "合計":
                current_data["total"] = count
        elif len(tds) >= 3 and current_group:
            gender = tds[0]
            count = to_int(tds[1])
            if gender == "男":
                current_data["male"] = count
            elif gender == "女":
                current_data["female"] = count
            elif gender == "合計":
                current_data["total"] = count

    if current_group and current_data:
        brackets.append(current_data)

    return brackets


def parse_tables3(html: str):
    """Parse tables3.php (indigenous population)."""
    tbody_match = re.search(r"<tbody>(.*?)</tbody>", html, re.S | re.I)
    if not tbody_match:
        return [], None
    rows = []
    total_row = None
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", tbody_match.group(1), re.S | re.I):
        tds = [strip_tags(td) for td in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S | re.I)]
        if len(tds) < 5:
            continue
        rec = {
            "name": tds[0],
            "total": to_int(tds[1]),
            "plains": to_int(tds[2]),
            "mountain": to_int(tds[3]),
            "pingpu": to_int(tds[4]),
        }
        if rec["name"] == "總計":
            total_row = rec
        else:
            rows.append(rec)
    return rows, total_row


def write_csv_bom(path: Path, fieldnames: list, rows: list):
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for r in rows:
            writer.writerow({k: r.get(k, "") for k in fieldnames})


def main():
    print("1) Fetching latest Miaoli County tables2.php ...")
    latest_html = fetch_html(f"{BASE_URL}/tables2.php?unit=")
    latest_y, latest_m, latest_townships, latest_total = parse_tables2(latest_html)
    print(f"   Latest snapshot: ROC {latest_y}年{latest_m}月 | Townships: {len(latest_townships)} | Total Pop: {latest_total['total']:,}")

    # Verify sum matches official total
    sum_pop = sum(r["total"] for r in latest_townships)
    assert sum_pop == latest_total["total"], f"Mismatch: {sum_pop} != {latest_total['total']}"
    print(f"   [VERIFIED] Sum of 18 townships ({sum_pop:,}) == Official Total ({latest_total['total']:,})")

    # Attach unit & region metadata
    for r in latest_townships:
        meta = TOWNSHIP_BY_NAME.get(r["name"], {})
        r["unit"] = meta.get("unit", "")
        r["region"] = meta.get("region", "")

    # 2) Fetch all 18 townships' village-level data for latest month
    print("2) Fetching village-level (村里) data for all 18 townships ...")
    villages_by_township = {}
    all_villages_flat = []

    def fetch_township_villages(t):
        url = f"{BASE_URL}/tables2.php?y={latest_y}&m={latest_m}&unit={t['unit']}"
        html = fetch_html(url)
        _, _, v_rows, v_total = parse_tables2(html)
        return t, v_rows, v_total

    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(fetch_township_villages, t) for t in TOWNSHIPS]
        for fut in as_completed(futs):
            t, v_rows, v_total = fut.result()
            villages_by_township[t["name"]] = v_rows
            for v in v_rows:
                all_villages_flat.append({
                    "rocYear": latest_y,
                    "adYear": latest_y + 1911,
                    "month": latest_m,
                    "township": t["name"],
                    "region": t["region"],
                    "village": v["name"],
                    **{k: v[k] for k in ["neighborhoods", "households", "male", "female", "total", "moveIn", "moveOut", "netMigration", "birth", "death", "naturalIncrease", "marriage", "divorce", "sexRatio", "avgHouseholdSize"]},
                })
    print(f"   Fetched {len(all_villages_flat)} villages across {len(villages_by_township)} townships.")

    # 3) Fetch age distribution for County + all 18 townships (tables1.php)
    print("3) Fetching age distribution (年齡分布) for Miaoli County & all 18 townships ...")
    age_by_area = {}

    def fetch_age(label, unit):
        url = f"{BASE_URL}/tables1.php?y={latest_y}&m={latest_m}&unit={unit}"
        html = fetch_html(url)
        return label, parse_tables1(html)

    age_tasks = [("苗栗縣", "")] + [(t["name"], t["unit"]) for t in TOWNSHIPS]
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(fetch_age, label, unit) for label, unit in age_tasks]
        for fut in as_completed(futs):
            label, brackets = fut.result()
            age_by_area[label] = brackets

    # Compute demographic structure (0-14 Youth, 15-64 Working, 65+ Elderly) for every area
    def calc_age_metrics(brackets):
        youth_groups = {"0~4歲", "5~9歲", "10~14歲"}
        elderly_groups = {"65~69歲", "70~74歲", "75~79歲", "80~84歲", "85~89歲", "90~94歲", "95~99歲", "100歲以上"}
        youth = sum(b["total"] for b in brackets if b["ageGroup"] in youth_groups)
        elderly = sum(b["total"] for b in brackets if b["ageGroup"] in elderly_groups)
        total = sum(b["total"] for b in brackets)
        working = total - youth - elderly
        return {
            "youth": youth,
            "working": working,
            "elderly": elderly,
            "total": total,
            "youthPct": round(youth / total * 100, 2) if total else 0,
            "workingPct": round(working / total * 100, 2) if total else 0,
            "elderlyPct": round(elderly / total * 100, 2) if total else 0,
            "agingIndex": round(elderly / youth * 100, 1) if youth else 0,
            "dependencyRatio": round((youth + elderly) / working * 100, 1) if working else 0,
        }

    age_metrics_by_area = {k: calc_age_metrics(v) for k, v in age_by_area.items()}
    print(f"   County aging rate (65+): {age_metrics_by_area['苗栗縣']['elderlyPct']}% | Aging index: {age_metrics_by_area['苗栗縣']['agingIndex']}")

    # 4) Fetch indigenous population (tables3.php)
    print("4) Fetching indigenous population (原住民人口統計) ...")
    t3_html = fetch_html(f"{BASE_URL}/tables3.php?y={latest_y}&m={latest_m}&unit=")
    indigenous_rows, indigenous_total = parse_tables3(t3_html)
    indigenous_by_township = {r["name"]: r for r in indigenous_rows}
    print(f"   Indigenous total: {indigenous_total['total']:,} (平地 {indigenous_total['plains']:,}, 山地 {indigenous_total['mountain']:,}, 平埔 {indigenous_total['pingpu']:,})")

    # Merge age metrics & indigenous into latest_townships
    for r in latest_townships:
        am = age_metrics_by_area.get(r["name"], {})
        r["youth"] = am.get("youth", 0)
        r["working"] = am.get("working", 0)
        r["elderly"] = am.get("elderly", 0)
        r["youthPct"] = am.get("youthPct", 0)
        r["workingPct"] = am.get("workingPct", 0)
        r["elderlyPct"] = am.get("elderlyPct", 0)
        r["agingIndex"] = am.get("agingIndex", 0)
        r["dependencyRatio"] = am.get("dependencyRatio", 0)
        ind = indigenous_by_township.get(r["name"], {})
        r["indigenousTotal"] = ind.get("total", 0)
        r["indigenousPlains"] = ind.get("plains", 0)
        r["indigenousMountain"] = ind.get("mountain", 0)
        r["indigenousPingpu"] = ind.get("pingpu", 0)
        r["villageCount"] = len(villages_by_township.get(r["name"], []))

    # 5) Fetch annual historical trend (ROC 92 ~ latest_y, December snapshot for past years, latest_m for current year)
    print(f"5) Fetching annual historical series (ROC 92 ~ {latest_y}) ...")
    annual_targets = [(y, 12 if y < latest_y else latest_m) for y in range(92, latest_y + 1)]
    annual_series = []
    annual_township_rows = []

    def fetch_period(y, m):
        url = f"{BASE_URL}/tables2.php?y={y}&m={m}&unit="
        html = fetch_html(url)
        _, _, rows, total = parse_tables2(html)
        return y, m, rows, total

    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(fetch_period, y, m) for y, m in annual_targets]
        results = [f.result() for f in as_completed(futs)]

    results.sort(key=lambda x: (x[0], x[1]))
    for y, m, rows, total in results:
        if not total or total["total"] == 0:
            continue
        ad_year = y + 1911
        by_township = {r["name"]: r["total"] for r in rows}
        annual_series.append({
            "rocYear": y,
            "adYear": ad_year,
            "month": m,
            "label": f"{y}年" if m == 12 else f"{y}年{m}月",
            "total": total["total"],
            "male": total["male"],
            "female": total["female"],
            "households": total["households"],
            "birth": total["birth"],
            "death": total["death"],
            "moveIn": total["moveIn"],
            "moveOut": total["moveOut"],
            "marriage": total["marriage"],
            "divorce": total["divorce"],
            "byTownship": by_township,
        })
        for r in rows:
            annual_township_rows.append({
                "rocYear": y,
                "adYear": ad_year,
                "month": m,
                "period": f"{y}年{m:02d}月",
                "township": r["name"],
                "region": TOWNSHIP_BY_NAME.get(r["name"], {}).get("region", ""),
                "neighborhoods": r["neighborhoods"],
                "households": r["households"],
                "male": r["male"],
                "female": r["female"],
                "total": r["total"],
                "moveIn": r["moveIn"],
                "moveOut": r["moveOut"],
                "netMigration": r["netMigration"],
                "birth": r["birth"],
                "death": r["death"],
                "naturalIncrease": r["naturalIncrease"],
                "marriage": r["marriage"],
                "divorce": r["divorce"],
            })
    print(f"   Collected {len(annual_series)} annual snapshots ({annual_series[0]['rocYear']} ~ {annual_series[-1]['rocYear']}).")

    # 6) Fetch full 24-year monthly trend (ROC 92/01 ~ 115/11, skipping zero-pop months automatically)
    print("6) Fetching full 24 years (ROC 92/01 ~ latest) detailed monthly trend ...")
    monthly_targets = []
    for y in range(92, latest_y + 1):
        max_m = latest_m if y == latest_y else 12
        for m in range(1, max_m + 1):
            monthly_targets.append((y, m))

    monthly_series = []
    monthly_township_rows = []
    with ThreadPoolExecutor(max_workers=16) as ex:
        futs = [ex.submit(fetch_period, y, m) for y, m in monthly_targets]
        m_results = [f.result() for f in as_completed(futs)]

    m_results.sort(key=lambda x: (x[0], x[1]))
    for y, m, rows, total in m_results:
        if not total or total["total"] == 0:
            continue
        ad_year = y + 1911
        monthly_series.append({
            "rocYear": y,
            "adYear": ad_year,
            "month": m,
            "period": f"{y}/{m:02d}",
            "adPeriod": f"{ad_year}-{m:02d}",
            "total": total["total"],
            "male": total["male"],
            "female": total["female"],
            "households": total["households"],
            "moveIn": total["moveIn"],
            "moveOut": total["moveOut"],
            "netMigration": total["netMigration"],
            "birth": total["birth"],
            "death": total["death"],
            "naturalIncrease": total["naturalIncrease"],
            "marriage": total["marriage"],
            "divorce": total["divorce"],
            "townships": {
                r["name"]: {
                    "total": r["total"],
                    "households": r["households"],
                    "male": r["male"],
                    "female": r["female"],
                    "moveIn": r["moveIn"],
                    "moveOut": r["moveOut"],
                    "netMigration": r["netMigration"],
                    "birth": r["birth"],
                    "death": r["death"],
                    "naturalIncrease": r["naturalIncrease"],
                    "marriage": r["marriage"],
                    "divorce": r["divorce"],
                }
                for r in rows
            },
        })
        for r in rows:
            monthly_township_rows.append({
                "rocYear": y,
                "adYear": ad_year,
                "month": m,
                "date": f"{ad_year}-{m:02d}-01",
                "period": f"{y}年{m:02d}月",
                "township": r["name"],
                "region": TOWNSHIP_BY_NAME.get(r["name"], {}).get("region", ""),
                "neighborhoods": r["neighborhoods"],
                "households": r["households"],
                "male": r["male"],
                "female": r["female"],
                "total": r["total"],
                "moveIn": r["moveIn"],
                "moveOut": r["moveOut"],
                "netMigration": r["netMigration"],
                "birth": r["birth"],
                "death": r["death"],
                "naturalIncrease": r["naturalIncrease"],
                "marriage": r["marriage"],
                "divorce": r["divorce"],
            })
    print(f"   Collected {len(monthly_series)} monthly snapshots ({monthly_series[0]['period']} ~ {monthly_series[-1]['period']}).")

    # Sort latest_townships by population descending
    latest_townships.sort(key=lambda x: x["total"], reverse=True)

    # Calculate 10-year change (105 vs 115) & YoY change (114/11 vs 115/11)
    yoy_prev = next((m for m in monthly_series if m["rocYear"] == latest_y - 1 and m["month"] == latest_m), None)
    ten_yr_prev = next((a for a in annual_series if a["rocYear"] == latest_y - 10), None)
    for r in latest_townships:
        tname = r["name"]
        if yoy_prev and tname in yoy_prev["townships"]:
            prev_pop = yoy_prev["townships"][tname]["total"]
            r["yoyChange"] = r["total"] - prev_pop
            r["yoyPct"] = round((r["total"] - prev_pop) / prev_pop * 100, 2) if prev_pop else 0
        else:
            r["yoyChange"] = 0
            r["yoyPct"] = 0
        if ten_yr_prev and tname in ten_yr_prev["byTownship"]:
            p10 = ten_yr_prev["byTownship"][tname]
            r["tenYrChange"] = r["total"] - p10
            r["tenYrPct"] = round((r["total"] - p10) / p10 * 100, 2) if p10 else 0
        else:
            r["tenYrChange"] = 0
            r["tenYrPct"] = 0

    county_yoy_change = latest_total["total"] - yoy_prev["total"] if yoy_prev else 0
    county_yoy_pct = round(county_yoy_change / yoy_prev["total"] * 100, 2) if yoy_prev else 0

    # Assemble Master JSON for Web Dashboard
    master_json = {
        "meta": {
            "sourceName": "苗栗縣政府戶政服務網",
            "sourceUrl": "https://mlhr.miaoli.gov.tw/tables2.php?unit=",
            "ageSourceUrl": "https://mlhr.miaoli.gov.tw/tables1.php?unit=",
            "indigenousSourceUrl": "https://mlhr.miaoli.gov.tw/tables3.php?unit=",
            "latestRocYear": latest_y,
            "latestAdYear": latest_y + 1911,
            "latestMonth": latest_m,
            "latestLabel": f"民國 {latest_y} 年 {latest_m} 月 ({latest_y + 1911}/{latest_m:02d})",
            "generatedAt": time.strftime("%Y-%m-%d %H:%M:%S"),
            "townshipCount": len(latest_townships),
            "villageCount": len(all_villages_flat),
        },
        "countyLatest": {
            **latest_total,
            **age_metrics_by_area["苗栗縣"],
            "indigenousTotal": indigenous_total["total"],
            "indigenousPlains": indigenous_total["plains"],
            "indigenousMountain": indigenous_total["mountain"],
            "indigenousPingpu": indigenous_total["pingpu"],
            "yoyChange": county_yoy_change,
            "yoyPct": county_yoy_pct,
        },
        "townships": latest_townships,
        "villagesByTownship": villages_by_township,
        "ageByArea": age_by_area,
        "ageMetricsByArea": age_metrics_by_area,
        "indigenous": {
            "total": indigenous_total,
            "byTownship": indigenous_rows,
        },
        "annualSeries": annual_series,
        "monthlySeries": monthly_series,
    }

    json_path = WEB_DATA_DIR / "miaoliPopulation.json"
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(master_json, f, ensure_ascii=False, separators=(",", ":"))
    print(f"7) Wrote Web JSON: {json_path} ({json_path.stat().st_size / 1024:.1f} KB)")

    # Write Power BI Ready Star-Schema CSVs (UTF-8 with BOM for seamless Excel / Power BI Traditional Chinese import)
    write_csv_bom(
        PBI_DATA_DIR / "Dim_Township.csv",
        ["unit", "name", "region", "villageCount", "neighborhoods", "households", "male", "female", "total", "sexRatio", "avgHouseholdSize", "youth", "working", "elderly", "youthPct", "workingPct", "elderlyPct", "agingIndex", "dependencyRatio", "indigenousTotal", "indigenousPlains", "indigenousMountain", "indigenousPingpu", "yoyChange", "yoyPct", "tenYrChange", "tenYrPct"],
        latest_townships,
    )
    write_csv_bom(
        PBI_DATA_DIR / "Fact_Monthly_Township.csv",
        ["rocYear", "adYear", "month", "date", "period", "township", "region", "neighborhoods", "households", "male", "female", "total", "moveIn", "moveOut", "netMigration", "birth", "death", "naturalIncrease", "marriage", "divorce"],
        monthly_township_rows,
    )
    write_csv_bom(
        PBI_DATA_DIR / "Fact_Annual_Township_92_to_115.csv",
        ["rocYear", "adYear", "month", "period", "township", "region", "neighborhoods", "households", "male", "female", "total", "moveIn", "moveOut", "netMigration", "birth", "death", "naturalIncrease", "marriage", "divorce"],
        annual_township_rows,
    )
    write_csv_bom(
        PBI_DATA_DIR / "Fact_Latest_Villages.csv",
        ["rocYear", "adYear", "month", "township", "region", "village", "neighborhoods", "households", "male", "female", "total", "moveIn", "moveOut", "netMigration", "birth", "death", "naturalIncrease", "marriage", "divorce", "sexRatio", "avgHouseholdSize"],
        all_villages_flat,
    )

    age_flat = []
    for area, brackets in age_by_area.items():
        for idx, b in enumerate(brackets, start=1):
            age_flat.append({
                "rocYear": latest_y,
                "month": latest_m,
                "area": area,
                "sortOrder": idx,
                "ageGroup": b["ageGroup"],
                "male": b["male"],
                "female": b["female"],
                "total": b["total"],
            })
    write_csv_bom(
        PBI_DATA_DIR / "Fact_Age_Distribution.csv",
        ["rocYear", "month", "area", "sortOrder", "ageGroup", "male", "female", "total"],
        age_flat,
    )
    print(f"8) Wrote 5 Power BI Star-Schema CSV tables to {PBI_DATA_DIR}")
    print("ALL DONE!")


if __name__ == "__main__":
    main()
