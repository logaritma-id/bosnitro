"use client";

import React, { useMemo, useState } from "react";
import { CalendarDays, Download, FileSpreadsheet, TrendingDown, TrendingUp } from "lucide-react";
import {
  matchOutletRuleKey,
  OUTLET_INCENTIVE_RULES,
} from "@/lib/alkahfi-rules";

function matchBranchName(trxBranch: string, targetBranch: string): boolean {
  const a = (trxBranch || "").toLowerCase();
  const b = (targetBranch || "").toLowerCase();
  if (a === b) return true;
  if (b.includes("prima") && a.includes("prima")) return true;
  if (b.includes("regen") && a.includes("regen")) return true;
  if (b.includes("melast") && a.includes("melast")) return true;
  if (b.includes("buwek") && a.includes("buwek")) return true;
  return false;
}

function getWibDateParts(isoString: string) {
  const d = new Date(isoString);
  const wib = new Date(d.toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  return {
    year: wib.getFullYear(),
    month: wib.getMonth(), // 0-11
    day: wib.getDate(), // 1-31
    hour: wib.getHours(),
  };
}

function downloadHtmlExcel(filename: string, title: string, tableHtml: string) {
  const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>${title.slice(0, 30)}</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #334155; padding: 4px 6px; white-space: nowrap; }
    th { font-weight: bold; text-align: center; vertical-align: middle; }
    .num { mso-number-format:"\\#\\,\\#\\#0"; text-align: right; }
    .pct { mso-number-format:"0\\.0\\%"; text-align: right; }
    .center { text-align: center; }
    .title { font-size: 14pt; font-weight: bold; text-align: left; border: none; padding: 6px 0; }
    .hdr-main { background: #1e3a8a; color: #ffffff; }
    .hdr-sub { background: #dbeafe; color: #0f172a; }
    .hdr-sum { background: #fef08a; color: #0f172a; }
    .row-total { background: #e2e8f0; font-weight: bold; }
    .row-target { background: #eff6ff; font-weight: bold; }
    .row-pct { background: #dcfce7; font-weight: bold; }
  </style>
</head>
<body>
  ${tableHtml}
</body>
</html>`;

  const blob = new Blob(["\uFEFF" + html], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const ORDERED_OUTLETS = [
  { key: "Graha Prima", label: "OUTLET GRAHA PRIMA", dailyTarget: OUTLET_INCENTIVE_RULES[matchOutletRuleKey("Graha Prima")]?.baseTarget ?? 275000 },
  { key: "Graha Melasty", label: "OUTLET GRAHA MELASTI", dailyTarget: OUTLET_INCENTIVE_RULES[matchOutletRuleKey("Graha Melasty")]?.baseTarget ?? 200000 },
  { key: "Regency", label: "OUTLET REGENSI", dailyTarget: OUTLET_INCENTIVE_RULES[matchOutletRuleKey("Regency")]?.baseTarget ?? 325000 },
  { key: "Buwek", label: "OUTLET KP BUWEK", dailyTarget: OUTLET_INCENTIVE_RULES[matchOutletRuleKey("Buwek")]?.baseTarget ?? 150000 },
];

export function MonthlyMonitoringMatrixCard({
  rawTransactions,
}: {
  rawTransactions: any[];
}) {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonthStr, setSelectedMonthStr] = useState(defaultMonth);

  const [selYear, selMonthIdx] = useMemo(() => {
    const [y, m] = selectedMonthStr.split("-").map(Number);
    return [y || now.getFullYear(), (m ? m - 1 : now.getMonth())];
  }, [selectedMonthStr]);

  const monthTitle = useMemo(() => {
    return new Date(selYear, selMonthIdx, 1)
      .toLocaleDateString("id-ID", { month: "long", year: "numeric" })
      .toUpperCase();
  }, [selYear, selMonthIdx]);

  const daysInMonth = useMemo(
    () => new Date(selYear, selMonthIdx + 1, 0).getDate(),
    [selYear, selMonthIdx]
  );

  const isCurrentMonth =
    selYear === now.getFullYear() && selMonthIdx === now.getMonth();
  const avgDivisor = isCurrentMonth ? Math.max(1, now.getDate()) : daysInMonth;

  const matrix = useMemo(() => {
    const completed = rawTransactions.filter((t) => t.payment_status === "COMPLETED");
    const shiftReports = rawTransactions.filter((t) => t.payment_status === "SHIFT_REPORT");

    const days = Array.from({ length: 31 }, (_, idx) => {
      const tgl = idx + 1;

      const outletsData = ORDERED_OUTLETS.map((outlet) => {
        const dayTrx = completed.filter((t) => {
          if (!matchBranchName(t.branch_id || t.branch, outlet.key)) return false;
          const p = getWibDateParts(t.created_at);
          return p.year === selYear && p.month === selMonthIdx && p.day === tgl;
        });

        const dayShifts = shiftReports
          .filter((t) => {
            if (!matchBranchName(t.branch_id || t.branch, outlet.key)) return false;
            const p = getWibDateParts(t.created_at);
            return p.year === selYear && p.month === selMonthIdx && p.day === tgl;
          })
          .map((s) => {
            try {
              return JSON.parse(s.payment_method || "{}");
            } catch {
              return {};
            }
          });

        const psiIn = dayShifts.reduce((m, s) => Math.max(m, Number(s.psiIn) || 0), 0);
        const psiOut = dayShifts.reduce((m, s) => {
          const out = Number(s.psiOut) || 0;
          return m === 0 ? out : Math.min(m, out || m);
        }, 0);
        const psiTtl = dayShifts.reduce((sum, s) => sum + (Number(s.psiUsed) || 0), 0) || Math.max(0, psiIn - psiOut);

        const petugasNames = Array.from(
          new Set(
            dayShifts
              .map((s) => String(s.cashier || "").trim())
              .filter(Boolean)
              .map((n) => n.split(" ")[0].slice(0, 4).toUpperCase())
          )
        ).join("/");

        let shift1 = 0;
        let shift2 = 0;
        dayTrx.forEach((t) => {
          const amt = Number(t.total_amount) || 0;
          const p = getWibDateParts(t.created_at);
          if (p.hour >= 19) shift2 += amt;
          else shift1 += amt;
        });

        const total = shift1 + shift2;
        // Bagi hasil resmi shift malam (19.00 - tutup): 70% Al-Kahfi (MNG) & 30% Karyawan (OPRT)
        const oprtShare = Math.round(shift2 * 0.3);
        const mngShare = shift2 - oprtShare;
        const ttlMng = shift1 + mngShare;

        return {
          psiIn,
          psiOut,
          psiTtl,
          shift1,
          shift2,
          total,
          mngShare,
          oprtShare,
          ttlMng,
          petugas: petugasNames || "-",
        };
      });

      const rekapPsi = outletsData.reduce((s, o) => s + o.psiTtl, 0);
      const rekapShift1 = outletsData.reduce((s, o) => s + o.shift1, 0);
      const rekapShift2 = outletsData.reduce((s, o) => s + o.shift2, 0);
      const rekapTotal = rekapShift1 + rekapShift2;
      const rekapTtlMng = outletsData.reduce((s, o) => s + o.ttlMng, 0);
      const rekapOprt = outletsData.reduce((s, o) => s + o.oprtShare, 0);

      return {
        tgl,
        outlets: outletsData,
        rekap: {
          psiTtl: rekapPsi,
          shift1: rekapShift1,
          shift2: rekapShift2,
          total: rekapTotal,
          ttlMng: rekapTtlMng,
          oprt: rekapOprt,
        },
      };
    });

    const totalsByOutlet = ORDERED_OUTLETS.map((outlet, oIdx) => {
      const sum = days.reduce(
        (acc, d) => {
          const o = d.outlets[oIdx];
          acc.psiIn += o.psiIn;
          acc.psiOut += o.psiOut;
          acc.psiTtl += o.psiTtl;
          acc.shift1 += o.shift1;
          acc.shift2 += o.shift2;
          acc.total += o.total;
          acc.mngShare += o.mngShare;
          acc.oprtShare += o.oprtShare;
          acc.ttlMng += o.ttlMng;
          return acc;
        },
        { psiIn: 0, psiOut: 0, psiTtl: 0, shift1: 0, shift2: 0, total: 0, mngShare: 0, oprtShare: 0, ttlMng: 0 }
      );
      const avgDaily = Math.round(sum.total / avgDivisor);
      const pct = outlet.dailyTarget > 0 ? (avgDaily / outlet.dailyTarget) * 100 : 0;
      return { ...sum, dailyTarget: outlet.dailyTarget, avgDaily, pct };
    });

    const grandRekap = {
      psiTtl: days.reduce((s, d) => s + d.rekap.psiTtl, 0),
      shift1: days.reduce((s, d) => s + d.rekap.shift1, 0),
      shift2: days.reduce((s, d) => s + d.rekap.shift2, 0),
      total: days.reduce((s, d) => s + d.rekap.total, 0),
      ttlMng: days.reduce((s, d) => s + d.rekap.ttlMng, 0),
      oprt: days.reduce((s, d) => s + d.rekap.oprt, 0),
      dailyTarget: ORDERED_OUTLETS.reduce((s, o) => s + o.dailyTarget, 0),
    };
    const grandAvg = Math.round(grandRekap.total / avgDivisor);
    const grandPct = grandRekap.dailyTarget > 0 ? (grandAvg / grandRekap.dailyTarget) * 100 : 0;

    return { days, totalsByOutlet, grandRekap: { ...grandRekap, avgDaily: grandAvg, pct: grandPct } };
  }, [rawTransactions, selYear, selMonthIdx, avgDivisor]);

  const handleDownloadExcel = () => {
    const headerRow1 = `
      <tr>
        <th rowspan="2" class="hdr-main">TGL</th>
        ${ORDERED_OUTLETS.map((o) => `<th colspan="10" class="hdr-main">${o.label}</th>`).join("")}
        <th colspan="6" class="hdr-sum">REKAPITULASI 4 OUTLET</th>
      </tr>
      <tr>
        ${ORDERED_OUTLETS.map(
          () => `
          <th class="hdr-sub">PSI IN</th>
          <th class="hdr-sub">PSI OUT</th>
          <th class="hdr-sub">PSI TTL</th>
          <th class="hdr-sub">SHIFT 1</th>
          <th class="hdr-sub">+ SHIFT MLM</th>
          <th class="hdr-sub">TOTAL</th>
          <th class="hdr-sub">MNG (70%)</th>
          <th class="hdr-sub">OPRT (30%)</th>
          <th class="hdr-sub">TTL MNG</th>
          <th class="hdr-sub">OPRT</th>
        `
        ).join("")}
        <th class="hdr-sum">JML PSI</th>
        <th class="hdr-sum">SHIFT 1</th>
        <th class="hdr-sum">+ SHIFT MLM</th>
        <th class="hdr-sum">GRAND TOTAL</th>
        <th class="hdr-sum">TTL MNG</th>
        <th class="hdr-sum">TTL OPRT</th>
      </tr>
    `;

    const bodyRows = matrix.days
      .map(
        (d) => `
      <tr>
        <td class="center">${d.tgl}</td>
        ${d.outlets
          .map(
            (o) => `
          <td class="num">${o.psiIn}</td>
          <td class="num">${o.psiOut}</td>
          <td class="num">${o.psiTtl}</td>
          <td class="num">${o.shift1}</td>
          <td class="num">${o.shift2}</td>
          <td class="num"><b>${o.total}</b></td>
          <td class="num">${o.mngShare}</td>
          <td class="num">${o.oprtShare}</td>
          <td class="num">${o.ttlMng}</td>
          <td class="center">${o.petugas}</td>
        `
          )
          .join("")}
        <td class="num">${d.rekap.psiTtl}</td>
        <td class="num">${d.rekap.shift1}</td>
        <td class="num">${d.rekap.shift2}</td>
        <td class="num"><b>${d.rekap.total}</b></td>
        <td class="num">${d.rekap.ttlMng}</td>
        <td class="num">${d.rekap.oprt}</td>
      </tr>
    `
      )
      .join("");

    const footerRows = `
      <tr class="row-total">
        <td class="center">JML</td>
        ${matrix.totalsByOutlet
          .map(
            (t) => `
          <td class="num">${t.psiIn}</td>
          <td class="num">${t.psiOut}</td>
          <td class="num">${t.psiTtl}</td>
          <td class="num">${t.shift1}</td>
          <td class="num">${t.shift2}</td>
          <td class="num">${t.total}</td>
          <td class="num">${t.mngShare}</td>
          <td class="num">${t.oprtShare}</td>
          <td class="num">${t.ttlMng}</td>
          <td></td>
        `
          )
          .join("")}
        <td class="num">${matrix.grandRekap.psiTtl}</td>
        <td class="num">${matrix.grandRekap.shift1}</td>
        <td class="num">${matrix.grandRekap.shift2}</td>
        <td class="num">${matrix.grandRekap.total}</td>
        <td class="num">${matrix.grandRekap.ttlMng}</td>
        <td class="num">${matrix.grandRekap.oprt}</td>
      </tr>
      <tr class="row-target">
        <td class="center">TARGET / HR</td>
        ${matrix.totalsByOutlet
          .map(
            (t) => `
          <td colspan="4"></td>
          <td class="center">TARGET</td>
          <td class="num">${t.dailyTarget}</td>
          <td class="center">AVG/HR</td>
          <td class="num">${t.avgDaily}</td>
          <td class="center">%</td>
          <td class="pct">${t.pct.toFixed(1)}%</td>
        `
          )
          .join("")}
        <td class="center">TARGET 4 OUTLET</td>
        <td class="num">${matrix.grandRekap.dailyTarget}</td>
        <td class="center">AVG/HR</td>
        <td class="num">${matrix.grandRekap.avgDaily}</td>
        <td class="center">%</td>
        <td class="pct">${matrix.grandRekap.pct.toFixed(1)}%</td>
      </tr>
    `;

    const tableHtml = `
      <table>
        <tr><td colspan="47" class="title">MONITORING PEMAKAIAN NITROGEN &amp; PENDAPATAN 4 OUTLET BULAN ${monthTitle}</td></tr>
        ${headerRow1}
        ${bodyRows}
        ${footerRows}
      </table>
    `;

    downloadHtmlExcel(
      `Monitoring_Bulanan_AlKahfi_${selectedMonthStr}.xls`,
      `Monitoring ${monthTitle}`,
      tableHtml
    );
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-5 border-b bg-slate-50/70 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
            <FileSpreadsheet size={19} className="text-blue-700 shrink-0" />
            <span>Monitoring Pendapatan &amp; Nitrogen Bulanan (Tanggal 1–31)</span>
          </h3>
          <p className="text-xs text-gray-600 mt-0.5 font-medium">
            Rekap otomatis PSI, Shift 1 + Shift Malam (19.00–Tutup, Bagi Hasil 70% MNG / 30% Oprt), dan pencapaian target 4 outlet.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <div className="flex items-center gap-1.5 bg-white border border-gray-300 rounded-lg px-2.5 py-1.5">
            <CalendarDays size={15} className="text-gray-600" />
            <input
              type="month"
              value={selectedMonthStr}
              onChange={(e) => setSelectedMonthStr(e.target.value)}
              className="text-xs font-bold text-gray-900 outline-none bg-transparent cursor-pointer"
            />
          </div>
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <Download size={14} />
            <span>Download Excel (.xls)</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto max-h-[520px]">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 z-10">
            <tr className="bg-slate-900 text-white font-extrabold text-[11px] uppercase">
              <th rowSpan={2} className="px-2.5 py-2.5 border border-slate-700 text-center bg-slate-900 sticky left-0 z-20">
                TGL
              </th>
              {ORDERED_OUTLETS.map((o) => (
                <th key={o.key} colSpan={6} className="px-3 py-2 border border-slate-700 text-center">
                  {o.label}
                </th>
              ))}
              <th colSpan={4} className="px-3 py-2 border border-slate-700 text-center bg-amber-500 text-slate-950">
                REKAPITULASI 4 OUTLET
              </th>
            </tr>
            <tr className="bg-slate-100 text-slate-800 font-bold text-[10px] uppercase">
              {ORDERED_OUTLETS.map((o) => (
                <React.Fragment key={o.key}>
                  <th className="px-2 py-2 border border-gray-200 text-right whitespace-nowrap">PSI</th>
                  <th className="px-2 py-2 border border-gray-200 text-right whitespace-nowrap">Shift 1</th>
                  <th className="px-2 py-2 border border-gray-200 text-right whitespace-nowrap">+Malam</th>
                  <th className="px-2 py-2 border border-gray-200 text-right whitespace-nowrap bg-blue-50 text-blue-900">Total</th>
                  <th className="px-2 py-2 border border-gray-200 text-right whitespace-nowrap">Oprt 30%</th>
                  <th className="px-2 py-2 border border-gray-200 text-center whitespace-nowrap">Petugas</th>
                </React.Fragment>
              ))}
              <th className="px-2 py-2 border border-gray-200 text-right whitespace-nowrap bg-amber-50">Total PSI</th>
              <th className="px-2 py-2 border border-gray-200 text-right whitespace-nowrap bg-amber-50">Grand Total</th>
              <th className="px-2 py-2 border border-gray-200 text-right whitespace-nowrap bg-amber-50">TTL MNG</th>
              <th className="px-2 py-2 border border-gray-200 text-right whitespace-nowrap bg-amber-50">TTL OPRT</th>
            </tr>
          </thead>
          <tbody>
            {matrix.days.map((d) => (
              <tr key={d.tgl} className="hover:bg-blue-50/40 transition-colors">
                <td className="px-2.5 py-2 border border-gray-200 text-center font-extrabold text-gray-800 bg-gray-50 sticky left-0">
                  {d.tgl}
                </td>
                {d.outlets.map((o, idx) => (
                  <React.Fragment key={idx}>
                    <td className="px-2 py-2 border border-gray-200 text-right text-gray-600 font-mono">
                      {o.psiTtl > 0 ? o.psiTtl : "-"}
                    </td>
                    <td className="px-2 py-2 border border-gray-200 text-right text-gray-700 font-mono">
                      {o.shift1 > 0 ? o.shift1.toLocaleString("id-ID") : "-"}
                    </td>
                    <td className="px-2 py-2 border border-gray-200 text-right text-gray-700 font-mono">
                      {o.shift2 > 0 ? o.shift2.toLocaleString("id-ID") : "-"}
                    </td>
                    <td className="px-2 py-2 border border-gray-200 text-right font-extrabold text-slate-900 bg-blue-50/40 font-mono">
                      {o.total > 0 ? o.total.toLocaleString("id-ID") : "0"}
                    </td>
                    <td className="px-2 py-2 border border-gray-200 text-right text-emerald-700 font-semibold font-mono">
                      {o.oprtShare > 0 ? o.oprtShare.toLocaleString("id-ID") : "-"}
                    </td>
                    <td className="px-2 py-2 border border-gray-200 text-center text-[10px] font-bold text-gray-600">
                      {o.petugas}
                    </td>
                  </React.Fragment>
                ))}
                <td className="px-2 py-2 border border-gray-200 text-right font-mono bg-amber-50/30">
                  {d.rekap.psiTtl > 0 ? d.rekap.psiTtl : "-"}
                </td>
                <td className="px-2 py-2 border border-gray-200 text-right font-black text-slate-900 bg-amber-50/50 font-mono">
                  {d.rekap.total > 0 ? d.rekap.total.toLocaleString("id-ID") : "0"}
                </td>
                <td className="px-2 py-2 border border-gray-200 text-right font-bold text-blue-800 bg-amber-50/30 font-mono">
                  {d.rekap.ttlMng > 0 ? d.rekap.ttlMng.toLocaleString("id-ID") : "0"}
                </td>
                <td className="px-2 py-2 border border-gray-200 text-right font-bold text-emerald-700 bg-amber-50/30 font-mono">
                  {d.rekap.oprt > 0 ? d.rekap.oprt.toLocaleString("id-ID") : "0"}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-slate-100 font-extrabold text-slate-900">
            <tr>
              <td className="px-2.5 py-2.5 border border-gray-300 text-center sticky left-0 bg-slate-200">
                JML
              </td>
              {matrix.totalsByOutlet.map((t, idx) => (
                <React.Fragment key={idx}>
                  <td className="px-2 py-2.5 border border-gray-300 text-right font-mono">{t.psiTtl}</td>
                  <td className="px-2 py-2.5 border border-gray-300 text-right font-mono">{t.shift1.toLocaleString("id-ID")}</td>
                  <td className="px-2 py-2.5 border border-gray-300 text-right font-mono">{t.shift2.toLocaleString("id-ID")}</td>
                  <td className="px-2 py-2.5 border border-gray-300 text-right font-mono bg-blue-100 text-blue-950">
                    {t.total.toLocaleString("id-ID")}
                  </td>
                  <td className="px-2 py-2.5 border border-gray-300 text-right font-mono text-emerald-800">
                    {t.oprtShare.toLocaleString("id-ID")}
                  </td>
                  <td className="px-2 py-2.5 border border-gray-300 text-center text-[10px]">
                    {t.pct.toFixed(1)}%
                  </td>
                </React.Fragment>
              ))}
              <td className="px-2 py-2.5 border border-gray-300 text-right font-mono bg-amber-100">
                {matrix.grandRekap.psiTtl}
              </td>
              <td className="px-2 py-2.5 border border-gray-300 text-right font-mono bg-amber-200">
                {matrix.grandRekap.total.toLocaleString("id-ID")}
              </td>
              <td className="px-2 py-2.5 border border-gray-300 text-right font-mono bg-amber-100">
                {matrix.grandRekap.ttlMng.toLocaleString("id-ID")}
              </td>
              <td className="px-2 py-2.5 border border-gray-300 text-right font-mono bg-amber-100">
                {matrix.grandRekap.oprt.toLocaleString("id-ID")}
              </td>
            </tr>
            <tr className="bg-blue-50 text-[11px]">
              <td className="px-2.5 py-2 border border-gray-300 text-center sticky left-0 bg-blue-100">
                TARGET
              </td>
              {matrix.totalsByOutlet.map((t, idx) => (
                <td key={idx} colSpan={6} className="px-3 py-2 border border-gray-300 text-center">
                  Target: <b>Rp {t.dailyTarget.toLocaleString("id-ID")}/hr</b> • Avg:{" "}
                  <b>Rp {t.avgDaily.toLocaleString("id-ID")}/hr</b> •{" "}
                  <span className={t.pct >= 100 ? "text-emerald-700 font-black" : "text-red-700 font-black"}>
                    {t.pct.toFixed(1)}%
                  </span>
                </td>
              ))}
              <td colSpan={4} className="px-3 py-2 border border-gray-300 text-center bg-amber-50">
                Target 4 Outlet: <b>Rp {matrix.grandRekap.dailyTarget.toLocaleString("id-ID")}/hr</b> • Avg:{" "}
                <b>Rp {matrix.grandRekap.avgDaily.toLocaleString("id-ID")}/hr</b> ({matrix.grandRekap.pct.toFixed(1)}%)
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

export function DailyOutletComparisonMatrixCard({
  rawTransactions,
}: {
  rawTransactions: any[];
}) {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonthStr, setSelectedMonthStr] = useState(defaultMonth);

  const [baseYear, baseMonthIdx] = useMemo(() => {
    const [y, m] = selectedMonthStr.split("-").map(Number);
    return [y || now.getFullYear(), m ? m - 1 : now.getMonth()];
  }, [selectedMonthStr]);

  // Bandingkan 3 bulan ke belakang + bulan terpilih (4 kolom per outlet)
  const months = useMemo(() => {
    return [3, 2, 1, 0].map((offset) => {
      const d = new Date(baseYear, baseMonthIdx - offset, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const isCur = y === now.getFullYear() && m === now.getMonth();
      const daysInM = new Date(y, m + 1, 0).getDate();
      return {
        offset,
        year: y,
        month: m,
        label: d.toLocaleDateString("id-ID", { month: "short", year: "2-digit" }).toUpperCase(),
        divisor: isCur ? Math.max(1, now.getDate()) : daysInM,
      };
    });
  }, [baseYear, baseMonthIdx]);

  const comparison = useMemo(() => {
    const completed = rawTransactions.filter((t) => t.payment_status === "COMPLETED");

    const rows = Array.from({ length: 31 }, (_, idx) => {
      const tgl = idx + 1;

      const byOutlet = ORDERED_OUTLETS.map((outlet) => {
        const vals = months.map((m) =>
          completed
            .filter((t) => {
              if (!matchBranchName(t.branch_id || t.branch, outlet.key)) return false;
              const p = getWibDateParts(t.created_at);
              return p.year === m.year && p.month === m.month && p.day === tgl;
            })
            .reduce((s, t) => s + (Number(t.total_amount) || 0), 0)
        );
        return vals;
      });

      const total4OutletByMonth = months.map((_, mIdx) =>
        byOutlet.reduce((s, oVals) => s + oVals[mIdx], 0)
      );

      return { tgl, byOutlet, total4OutletByMonth };
    });

    const outletSummaries = ORDERED_OUTLETS.map((outlet, oIdx) => {
      const totals = months.map((m, mIdx) => {
        const sum = rows.reduce((s, r) => s + r.byOutlet[oIdx][mIdx], 0);
        const avg = Math.round(sum / m.divisor);
        const pct = outlet.dailyTarget > 0 ? (avg / outlet.dailyTarget) * 100 : 0;
        return { sum, avg, pct };
      });
      const diffAvg = totals[3].avg - totals[2].avg;
      return { outlet, totals, diffAvg };
    });

    const grandTarget = ORDERED_OUTLETS.reduce((s, o) => s + o.dailyTarget, 0);
    const grandSummaries = months.map((m, mIdx) => {
      const sum = rows.reduce((s, r) => s + r.total4OutletByMonth[mIdx], 0);
      const avg = Math.round(sum / m.divisor);
      const pct = grandTarget > 0 ? (avg / grandTarget) * 100 : 0;
      return { sum, avg, pct };
    });
    const grandDiffAvg = grandSummaries[3].avg - grandSummaries[2].avg;

    return { rows, outletSummaries, grandTarget, grandSummaries, grandDiffAvg };
  }, [rawTransactions, months]);

  const handleDownloadExcel = () => {
    const headerHtml = `
      <tr>
        <th rowspan="2" class="hdr-main">TGL</th>
        ${ORDERED_OUTLETS.map((o) => `<th colspan="4" class="hdr-main">${o.label}</th>`).join("")}
        <th colspan="4" class="hdr-sum">TOTAL 4 OUTLET PER HARI/BULAN</th>
      </tr>
      <tr>
        ${ORDERED_OUTLETS.map(() =>
          months.map((m) => `<th class="hdr-sub">${m.label}</th>`).join("")
        ).join("")}
        ${months.map((m) => `<th class="hdr-sum">${m.label}</th>`).join("")}
      </tr>
    `;

    const bodyHtml = comparison.rows
      .map(
        (r) => `
      <tr>
        <td class="center">${r.tgl}</td>
        ${r.byOutlet
          .map((vals) => vals.map((v) => `<td class="num">${v}</td>`).join(""))
          .join("")}
        ${r.total4OutletByMonth.map((v) => `<td class="num"><b>${v}</b></td>`).join("")}
      </tr>
    `
      )
      .join("");

    const footerHtml = `
      <tr class="row-total">
        <td class="center">JUMLAH</td>
        ${comparison.outletSummaries
          .map((s) => s.totals.map((t) => `<td class="num">${t.sum}</td>`).join(""))
          .join("")}
        ${comparison.grandSummaries.map((t) => `<td class="num">${t.sum}</td>`).join("")}
      </tr>
      <tr class="row-target">
        <td class="center">TARGET/HARI</td>
        ${comparison.outletSummaries
          .map((s) =>
            months.map(() => `<td class="num">${s.outlet.dailyTarget}</td>`).join("")
          )
          .join("")}
        ${months.map(() => `<td class="num">${comparison.grandTarget}</td>`).join("")}
      </tr>
      <tr>
        <td class="center"><b>RATA2/HARI</b></td>
        ${comparison.outletSummaries
          .map((s) => s.totals.map((t) => `<td class="num">${t.avg}</td>`).join(""))
          .join("")}
        ${comparison.grandSummaries.map((t) => `<td class="num">${t.avg}</td>`).join("")}
      </tr>
      <tr class="row-pct">
        <td class="center">% TARGET</td>
        ${comparison.outletSummaries
          .map((s) => s.totals.map((t) => `<td class="pct">${t.pct.toFixed(1)}%</td>`).join(""))
          .join("")}
        ${comparison.grandSummaries.map((t) => `<td class="pct">${t.pct.toFixed(1)}%</td>`).join("")}
      </tr>
      <tr>
        <td class="center"><b>NAIK/TURUN</b></td>
        ${comparison.outletSummaries
          .map((s) => `<td colspan="4" class="num"><b>${s.diffAvg}</b></td>`)
          .join("")}
        <td colspan="4" class="num"><b>${comparison.grandDiffAvg}</b></td>
      </tr>
    `;

    const tableHtml = `
      <table>
        <tr><td colspan="21" class="title">PERBANDINGAN PENDAPATAN OUTLET PERHARI (BULAN LALU DIBANDING BULAN BERJALAN)</td></tr>
        ${headerHtml}
        ${bodyHtml}
        ${footerHtml}
      </table>
    `;

    downloadHtmlExcel(
      `Perbandingan_Pendapatan_Harian_4Outlet_${selectedMonthStr}.xls`,
      "Perbandingan Harian",
      tableHtml
    );
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-5 border-b bg-slate-50/70 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
            <TrendingUp size={19} className="text-indigo-700 shrink-0" />
            <span>Perbandingan Pendapatan Outlet Per Hari (Tanggal 1–31 • Bulan Lalu vs Berjalan)</span>
          </h3>
          <p className="text-xs text-gray-600 mt-0.5 font-medium">
            Matriks harian 4 outlet (4 bulan berurutan) lengkap dengan Target/Hari, Rata-rata/Hari, % Capaian, dan selisih Naik/Turun Rp.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <div className="flex items-center gap-1.5 bg-white border border-gray-300 rounded-lg px-2.5 py-1.5">
            <CalendarDays size={15} className="text-gray-600" />
            <input
              type="month"
              value={selectedMonthStr}
              onChange={(e) => setSelectedMonthStr(e.target.value)}
              className="text-xs font-bold text-gray-900 outline-none bg-transparent cursor-pointer"
            />
          </div>
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <Download size={14} />
            <span>Download Excel (.xls)</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto max-h-[520px]">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 z-10">
            <tr className="bg-slate-900 text-white font-extrabold text-[11px] uppercase">
              <th rowSpan={2} className="px-2.5 py-2.5 border border-slate-700 text-center bg-slate-900 sticky left-0 z-20">
                TGL
              </th>
              {ORDERED_OUTLETS.map((o) => (
                <th key={o.key} colSpan={4} className="px-3 py-2 border border-slate-700 text-center">
                  {o.label}
                </th>
              ))}
              <th colSpan={4} className="px-3 py-2 border border-slate-700 text-center bg-amber-500 text-slate-950">
                TOTAL PER HARI / BULAN (4 OUTLET)
              </th>
            </tr>
            <tr className="bg-slate-100 text-slate-800 font-bold text-[10px] uppercase">
              {ORDERED_OUTLETS.map((o) =>
                months.map((m) => (
                  <th
                    key={`${o.key}-${m.offset}`}
                    className={`px-2 py-2 border border-gray-200 text-right whitespace-nowrap ${
                      m.offset === 0 ? "bg-blue-50 text-blue-900" : ""
                    }`}
                  >
                    {m.label}
                  </th>
                ))
              )}
              {months.map((m) => (
                <th
                  key={`grand-${m.offset}`}
                  className={`px-2 py-2 border border-gray-200 text-right whitespace-nowrap ${
                    m.offset === 0 ? "bg-amber-100 text-slate-950" : "bg-amber-50"
                  }`}
                >
                  {m.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {comparison.rows.map((r) => (
              <tr key={r.tgl} className="hover:bg-blue-50/40 transition-colors">
                <td className="px-2.5 py-2 border border-gray-200 text-center font-extrabold text-gray-800 bg-gray-50 sticky left-0">
                  {r.tgl}
                </td>
                {r.byOutlet.map((vals, oIdx) =>
                  vals.map((v, mIdx) => (
                    <td
                      key={`${oIdx}-${mIdx}`}
                      className={`px-2 py-2 border border-gray-200 text-right font-mono ${
                        mIdx === 3 ? "font-extrabold text-slate-900 bg-blue-50/30" : "text-gray-700"
                      }`}
                    >
                      {v > 0 ? v.toLocaleString("id-ID") : "0"}
                    </td>
                  ))
                )}
                {r.total4OutletByMonth.map((v, mIdx) => (
                  <td
                    key={`g-${mIdx}`}
                    className={`px-2 py-2 border border-gray-200 text-right font-mono ${
                      mIdx === 3 ? "font-black text-slate-950 bg-amber-100/60" : "font-bold text-slate-800 bg-amber-50/30"
                    }`}
                  >
                    {v > 0 ? v.toLocaleString("id-ID") : "0"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot className="font-extrabold text-slate-900">
            <tr className="bg-slate-200">
              <td className="px-2.5 py-2 border border-gray-300 text-center sticky left-0 bg-slate-300">
                JUMLAH
              </td>
              {comparison.outletSummaries.map((s, oIdx) =>
                s.totals.map((t, mIdx) => (
                  <td key={`${oIdx}-${mIdx}`} className="px-2 py-2 border border-gray-300 text-right font-mono">
                    {t.sum.toLocaleString("id-ID")}
                  </td>
                ))
              )}
              {comparison.grandSummaries.map((t, mIdx) => (
                <td key={`gs-${mIdx}`} className="px-2 py-2 border border-gray-300 text-right font-mono bg-amber-200">
                  {t.sum.toLocaleString("id-ID")}
                </td>
              ))}
            </tr>
            <tr className="bg-blue-50 text-[11px]">
              <td className="px-2.5 py-2 border border-gray-300 text-center sticky left-0 bg-blue-100">
                RATA2/HR
              </td>
              {comparison.outletSummaries.map((s, oIdx) =>
                s.totals.map((t, mIdx) => (
                  <td key={`avg-${oIdx}-${mIdx}`} className="px-2 py-2 border border-gray-300 text-right font-mono">
                    {t.avg.toLocaleString("id-ID")}
                  </td>
                ))
              )}
              {comparison.grandSummaries.map((t, mIdx) => (
                <td key={`gavg-${mIdx}`} className="px-2 py-2 border border-gray-300 text-right font-mono bg-amber-100">
                  {t.avg.toLocaleString("id-ID")}
                </td>
              ))}
            </tr>
            <tr className="bg-emerald-50 text-[11px]">
              <td className="px-2.5 py-2 border border-gray-300 text-center sticky left-0 bg-emerald-100">
                % TARGET
              </td>
              {comparison.outletSummaries.map((s, oIdx) =>
                s.totals.map((t, mIdx) => (
                  <td
                    key={`pct-${oIdx}-${mIdx}`}
                    className={`px-2 py-2 border border-gray-300 text-right font-mono ${
                      t.pct >= 100 ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    {t.pct.toFixed(1)}%
                  </td>
                ))
              )}
              {comparison.grandSummaries.map((t, mIdx) => (
                <td
                  key={`gpct-${mIdx}`}
                  className={`px-2 py-2 border border-gray-300 text-right font-mono bg-amber-50 ${
                    t.pct >= 100 ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {t.pct.toFixed(1)}%
                </td>
              ))}
            </tr>
            <tr className="bg-white text-[11px]">
              <td className="px-2.5 py-2 border border-gray-300 text-center sticky left-0 bg-gray-100">
                NAIK/TURUN
              </td>
              {comparison.outletSummaries.map((s, oIdx) => (
                <td
                  key={`diff-${oIdx}`}
                  colSpan={4}
                  className={`px-2 py-2 border border-gray-300 text-center font-black ${
                    s.diffAvg >= 0 ? "text-emerald-700 bg-emerald-50/40" : "text-red-700 bg-red-50/40"
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    {s.diffAvg >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                    {s.diffAvg >= 0 ? "+" : ""}
                    Rp {s.diffAvg.toLocaleString("id-ID")}/hr
                  </span>
                </td>
              ))}
              <td
                colSpan={4}
                className={`px-2 py-2 border border-gray-300 text-center font-black ${
                  comparison.grandDiffAvg >= 0 ? "text-emerald-700 bg-emerald-50" : "text-red-700 bg-red-50"
                }`}
              >
                {comparison.grandDiffAvg >= 0 ? "+" : ""}
                Rp {comparison.grandDiffAvg.toLocaleString("id-ID")}/hr
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
