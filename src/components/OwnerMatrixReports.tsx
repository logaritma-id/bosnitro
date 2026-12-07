"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Calculator, CalendarDays, Download, FileSpreadsheet, Plus, Save, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import {
  matchOutletRuleKey,
  OUTLET_INCENTIVE_RULES,
} from "@/lib/alkahfi-rules";
import { supabase } from "@/lib/supabase";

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
            <span>Monitoring Pendapatan &amp; Nitrogen Bulanan (Tanggal 1â€“31)</span>
          </h3>
          <p className="text-xs text-gray-600 mt-0.5 font-medium">
            Rekap otomatis PSI, Shift 1 + Shift Malam (19.00â€“Tutup, Bagi Hasil 70% MNG / 30% Oprt), dan pencapaian target 4 outlet.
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
                  Target: <b>Rp {t.dailyTarget.toLocaleString("id-ID")}/hr</b> â€¢ Avg:{" "}
                  <b>Rp {t.avgDaily.toLocaleString("id-ID")}/hr</b> â€¢{" "}
                  <span className={t.pct >= 100 ? "text-emerald-700 font-black" : "text-red-700 font-black"}>
                    {t.pct.toFixed(1)}%
                  </span>
                </td>
              ))}
              <td colSpan={4} className="px-3 py-2 border border-gray-300 text-center bg-amber-50">
                Target 4 Outlet: <b>Rp {matrix.grandRekap.dailyTarget.toLocaleString("id-ID")}/hr</b> â€¢ Avg:{" "}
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
            <span>Perbandingan Pendapatan Outlet Per Hari (Tanggal 1â€“31 â€¢ Bulan Lalu vs Berjalan)</span>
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

interface PnlExpenseRow {
  id: string;
  name: string;
  primaQty: string;
  primaRp: number;
  regencyQty: string;
  regencyRp: number;
  melastyQty: string;
  melastyRp: number;
  buwekQty: string;
  buwekRp: number;
  sharedQty: string;
  sharedRp: number;
}

const DEFAULT_PNL_EXPENSES: PnlExpenseRow[] = [
  { id: "pnl-sewa", name: "SEWA OUTLET", primaQty: "1 BL", primaRp: 450000, regencyQty: "1 BL", regencyRp: 750000, melastyQty: "1 BL", melastyRp: 400000, buwekQty: "1 BL", buwekRp: 500000, sharedQty: "", sharedRp: 0 },
  { id: "pnl-rapat", name: "KONSUMSI RAPAT BULANAN", primaQty: "", primaRp: 0, regencyQty: "", regencyRp: 0, melastyQty: "", melastyRp: 0, buwekQty: "", buwekRp: 0, sharedQty: "1 PKT", sharedRp: 90000 },
  { id: "pnl-pulsa", name: "PULSA OPERASIONAL", primaQty: "", primaRp: 0, regencyQty: "", regencyRp: 0, melastyQty: "", melastyRp: 0, buwekQty: "", buwekRp: 0, sharedQty: "1 PKT", sharedRp: 154500 },
  { id: "pnl-nitro", name: "NITROGEN (TABUNG)", primaQty: "0", primaRp: 0, regencyQty: "0", regencyRp: 0, melastyQty: "0", melastyRp: 0, buwekQty: "0", buwekRp: 0, sharedQty: "", sharedRp: 0 },
  { id: "pnl-oli", name: "OLIE MATIC / RACING", primaQty: "0", primaRp: 0, regencyQty: "0", regencyRp: 0, melastyQty: "0", melastyRp: 0, buwekQty: "0", buwekRp: 0, sharedQty: "", sharedRp: 0 },
  { id: "pnl-tubles", name: "CAIRAN TUBLESS", primaQty: "0", primaRp: 0, regencyQty: "0", regencyRp: 0, melastyQty: "0", melastyRp: 0, buwekQty: "0", buwekRp: 0, sharedQty: "", sharedRp: 0 },
  { id: "pnl-karet", name: "KARET TUBLESS", primaQty: "0", primaRp: 0, regencyQty: "0", regencyRp: 0, melastyQty: "0", melastyRp: 0, buwekQty: "0", buwekRp: 0, sharedQty: "", sharedRp: 0 },
  { id: "pnl-spuyer", name: "SPUYER PENTIL", primaQty: "0", primaRp: 0, regencyQty: "0", regencyRp: 0, melastyQty: "0", melastyRp: 0, buwekQty: "0", buwekRp: 0, sharedQty: "", sharedRp: 0 },
  { id: "pnl-rt", name: "IURAN RT / KEAMANAN", primaQty: "1", primaRp: 20000, regencyQty: "", regencyRp: 0, melastyQty: "", melastyRp: 0, buwekQty: "", buwekRp: 0, sharedQty: "", sharedRp: 0 },
  { id: "pnl-pam", name: "RETRIBUSI PAM", primaQty: "1", primaRp: 30000, regencyQty: "", regencyRp: 0, melastyQty: "", melastyRp: 0, buwekQty: "", buwekRp: 0, sharedQty: "", sharedRp: 0 },
  { id: "pnl-listrik", name: "TOKEN LISTRIK", primaQty: "1", primaRp: 54000, regencyQty: "", regencyRp: 0, melastyQty: "", melastyRp: 0, buwekQty: "", buwekRp: 0, sharedQty: "", sharedRp: 0 },
  { id: "pnl-galon", name: "AIR GALON & KEBERSIHAN", primaQty: "1", primaRp: 11000, regencyQty: "1", regencyRp: 5000, melastyQty: "1", melastyRp: 12000, buwekQty: "1", buwekRp: 12000, sharedQty: "", sharedRp: 0 },
];

export function MonthlyProfitLossMatrixCard({
  rawTransactions,
  operators,
  kpiSettings,
}: {
  rawTransactions: any[];
  operators: any[];
  kpiSettings?: {
    operatorBaseRate?: number;
    supervisorBaseRate?: number;
    operatorAdjustmentRate?: number;
    supervisorAdjustmentRate?: number;
    thresholdDaily?: number;
  };
}) {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonthStr, setSelectedMonthStr] = useState(defaultMonth);
  const [directorSalary, setDirectorSalary] = useState<number>(6000000);
  const [depreciationAmount, setDepreciationAmount] = useState<number>(0);
  const [pnlNote, setPnlNote] = useState<string>("");
  const [expenseRows, setExpenseRows] = useState<PnlExpenseRow[]>(DEFAULT_PNL_EXPENSES);
  const [newItemName, setNewItemName] = useState("");
  const [newItemBranch, setNewItemBranch] = useState<"prima" | "regency" | "melasty" | "buwek" | "shared">("shared");
  const [newItemQty, setNewItemQty] = useState("1");
  const [newItemRp, setNewItemRp] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [selYear, selMonthIdx] = useMemo(() => {
    const [y, m] = selectedMonthStr.split("-").map(Number);
    return [y || now.getFullYear(), m ? m - 1 : now.getMonth()];
  }, [selectedMonthStr]);

  const monthTitle = useMemo(() => {
    return new Date(selYear, selMonthIdx, 1)
      .toLocaleDateString("id-ID", { month: "long", year: "numeric" })
      .toUpperCase();
  }, [selYear, selMonthIdx]);

  // Load saved P&L config per bulan dari localStorage + Supabase
  useEffect(() => {
    const storageKey = `alkahfi_pnl_${selectedMonthStr}`;
    let loadedLocal = false;
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed.expenseRows)) setExpenseRows(parsed.expenseRows);
          if (parsed.directorSalary !== undefined) setDirectorSalary(Number(parsed.directorSalary) || 0);
          if (parsed.depreciationAmount !== undefined) setDepreciationAmount(Number(parsed.depreciationAmount) || 0);
          if (parsed.pnlNote !== undefined) setPnlNote(String(parsed.pnlNote || ""));
          loadedLocal = true;
        } catch {}
      }
    }
    if (!loadedLocal) {
      setExpenseRows(DEFAULT_PNL_EXPENSES);
      setDepreciationAmount(0);
      setPnlNote("");
    }

    (async () => {
      try {
        const { data, error } = await supabase
          .from("transactions")
          .select("*")
          .eq("payment_status", "SYSTEM_CONFIG_PNL")
          .eq("branch_id", selectedMonthStr)
          .order("created_at", { ascending: false })
          .limit(1);
        if (data && !error && data.length > 0 && data[0].snapshot_url) {
          const parsed = JSON.parse(data[0].snapshot_url);
          if (Array.isArray(parsed.expenseRows)) setExpenseRows(parsed.expenseRows);
          if (parsed.directorSalary !== undefined) setDirectorSalary(Number(parsed.directorSalary) || 0);
          if (parsed.depreciationAmount !== undefined) setDepreciationAmount(Number(parsed.depreciationAmount) || 0);
          if (parsed.pnlNote !== undefined) setPnlNote(String(parsed.pnlNote || ""));
          if (typeof window !== "undefined") {
            localStorage.setItem(storageKey, data[0].snapshot_url);
          }
        }
      } catch {}
    })();
  }, [selectedMonthStr]);

  const handleSaveCloud = async () => {
    setIsSaving(true);
    const payload = {
      directorSalary,
      depreciationAmount,
      pnlNote,
      expenseRows,
    };
    const jsonStr = JSON.stringify(payload);
    if (typeof window !== "undefined") {
      localStorage.setItem(`alkahfi_pnl_${selectedMonthStr}`, jsonStr);
    }
    try {
      await supabase.from("transactions").insert({
        total_amount: 0,
        payment_status: "SYSTEM_CONFIG_PNL",
        payment_method: "PNL_CONFIG",
        snapshot_url: jsonStr,
        branch_id: selectedMonthStr,
      });
      alert(`âœ… Rekapitulasi P&L bulan ${monthTitle} berhasil disimpan ke Cloud Supabase!`);
    } catch {
      alert("Tersimpan di browser lokal (Cloud gagal dijangkau).");
    } finally {
      setIsSaving(false);
    }
  };

  // Hitung Pendapatan Kotor per 4 Outlet + Upah Operator Otomatis untuk bulan terpilih
  const computed = useMemo(() => {
    const completed = rawTransactions.filter((t) => {
      if (t.payment_status !== "COMPLETED") return false;
      const p = getWibDateParts(t.created_at);
      return p.year === selYear && p.month === selMonthIdx;
    });

    const isCurMonth = selYear === now.getFullYear() && selMonthIdx === now.getMonth();
    const daysDivisor = isCurMonth
      ? Math.max(1, now.getDate())
      : new Date(selYear, selMonthIdx + 1, 0).getDate();

    const outletKeys = [
      { key: "Graha Prima", label: "GRAHA PRIMA" },
      { key: "Regency", label: "REGENSI" },
      { key: "Graha Melasty", label: "GRAHA MELASTI" },
      { key: "Buwek", label: "KP BUWEK" },
    ];

    const revenueByOutlet = outletKeys.map((o) => {
      const trx = completed.filter((t) => matchBranchName(t.branch_id || t.branch, o.key));
      const omzet = trx.reduce((s, t) => s + (Number(t.total_amount) || 0), 0);
      const nightShare30 = trx
        .filter((t) => getWibDateParts(t.created_at).hour >= 19)
        .reduce((s, t) => s + Math.round((Number(t.total_amount) || 0) * 0.3), 0);
      const dailyAvg = Math.round(omzet / daysDivisor);
      const threshold = kpiSettings?.thresholdDaily ?? 250000;
      const isTargetMet = dailyAvg >= threshold;
      return { ...o, omzet, nightShare30, dailyAvg, isTargetMet };
    });

    const totalGrossRevenue = revenueByOutlet.reduce((s, o) => s + o.omzet, 0);

    // Hitung Gaji/Komisi Otomatis setiap Karyawan + Bagi Hasil Shift Malam
    const opsList = Array.isArray(operators) ? operators : [];
    const autoSalaries = opsList.map((op) => {
      const role = op.role === "Supervisor" ? "Supervisor" : "Operator";
      const brRev = revenueByOutlet.find((b) => matchBranchName(op.branch || "", b.key));
      const brOmzet = brRev ? brRev.omzet : 0;
      const baseRate =
        op.baseCommissionRate !== undefined
          ? Number(op.baseCommissionRate)
          : role === "Supervisor"
          ? kpiSettings?.supervisorBaseRate ?? 3
          : kpiSettings?.operatorBaseRate ?? 5;
      const baseCommission = Math.round(brOmzet * (baseRate / 100));
      const adjRate =
        role === "Supervisor"
          ? kpiSettings?.supervisorAdjustmentRate ?? 10
          : kpiSettings?.operatorAdjustmentRate ?? 15;
      const isBonus = brRev?.isTargetMet ?? false;
      const adjAmount = Math.round(baseCommission * (adjRate / 100));
      const netCommission = isBonus ? baseCommission + adjAmount : Math.max(0, baseCommission - adjAmount);

      const opsAtBranch = Math.max(1, opsList.filter((x) => matchBranchName(x.branch || "", op.branch || "")).length);
      const nightBonus = brRev ? Math.round(brRev.nightShare30 / opsAtBranch) : 0;

      return {
        id: op.id,
        name: String(op.name || "Operator").toUpperCase(),
        role,
        branch: op.branch || "-",
        amount: netCommission + nightBonus,
      };
    });

    const totalOperatorSalaries = autoSalaries.reduce((s, o) => s + o.amount, 0) + (Number(directorSalary) || 0);

    // Auto-hitung Nitrogen (Tabung) dari PSI Terpakai (SHIFT_REPORT) & tarik SPV_EXPENSE bulan terpilih
    const monthShifts = rawTransactions.filter((t) => {
      if (t.payment_status !== "SHIFT_REPORT") return false;
      const p = getWibDateParts(t.created_at);
      return p.year === selYear && p.month === selMonthIdx;
    });

    const psiUsedByOutlet = {
      prima: 0,
      regency: 0,
      melasty: 0,
      buwek: 0,
    };
    monthShifts.forEach((s) => {
      let used = 0;
      try {
        const parsed = JSON.parse(s.payment_method || "{}");
        used = Number(parsed.psiUsed) || 0;
      } catch {}
      const br = s.branch_id || "";
      if (matchBranchName(br, "Graha Prima")) psiUsedByOutlet.prima += used;
      else if (matchBranchName(br, "Regency")) psiUsedByOutlet.regency += used;
      else if (matchBranchName(br, "Graha Melasty")) psiUsedByOutlet.melasty += used;
      else if (matchBranchName(br, "Buwek")) psiUsedByOutlet.buwek += used;
    });

    const spvExpensesMonth = rawTransactions
      .filter((t) => {
        if (t.payment_status !== "SPV_EXPENSE") return false;
        const p = getWibDateParts(t.created_at);
        return p.year === selYear && p.month === selMonthIdx;
      })
      .map((t) => {
        let parsed: any = {};
        try {
          parsed = JSON.parse(t.payment_method || "{}");
        } catch {}
        return {
          id: t.id,
          itemName: String(parsed.itemName || "LAINNYA").toUpperCase().trim(),
          qty: String(parsed.qty || "1"),
          amount: Number(t.total_amount) || Number(parsed.amount) || 0,
          branch: t.branch_id || "Umum / Pusat",
          date: parsed.date || String(t.created_at).slice(0, 10),
          note: parsed.note || "",
          spvName: parsed.spvName || "SPV",
        };
      });

    const spvChecklistsMonth = rawTransactions
      .filter((t) => {
        if (t.payment_status !== "SPV_CHECKLIST") return false;
        const p = getWibDateParts(t.created_at);
        return p.year === selYear && p.month === selMonthIdx;
      })
      .map((t) => {
        let parsed: any = {};
        try {
          parsed = JSON.parse(t.payment_method || "{}");
        } catch {}
        return {
          id: t.id,
          branch: t.branch_id || parsed.branch || "-",
          date: parsed.date || String(t.created_at).slice(0, 10),
          spvName: parsed.spvName || "SPV",
          passedCount: parsed.passedCount ?? 0,
          totalCount: parsed.totalCount ?? 6,
          note: parsed.note || "",
        };
      });

    const getBranchField = (br: string): "primaRp" | "regencyRp" | "melastyRp" | "buwekRp" | "sharedRp" => {
      if (matchBranchName(br, "Graha Prima")) return "primaRp";
      if (matchBranchName(br, "Regency")) return "regencyRp";
      if (matchBranchName(br, "Graha Melasty")) return "melastyRp";
      if (matchBranchName(br, "Buwek")) return "buwekRp";
      return "sharedRp";
    };

    const spvExtraMap = new Map<string, PnlExpenseRow>();
    const spvMatchedIds = new Set<string>();

    const mergedExpenseRows = expenseRows.map((r) => {
      const next: any = { ...r, spvAddedRp: 0, autoPsiRp: 0, isCustomSpv: false };

      if (r.name.includes("NITROGEN")) {
        const pRp = Math.round((psiUsedByOutlet.prima / 2100) * 90000);
        const regRp = Math.round((psiUsedByOutlet.regency / 2100) * 90000);
        const mRp = Math.round((psiUsedByOutlet.melasty / 2100) * 90000);
        const bRp = Math.round((psiUsedByOutlet.buwek / 2100) * 90000);
        if (pRp > 0 && !next.primaRp) { next.primaRp = pRp; next.primaQty = (psiUsedByOutlet.prima / 2100).toFixed(2); }
        if (regRp > 0 && !next.regencyRp) { next.regencyRp = regRp; next.regencyQty = (psiUsedByOutlet.regency / 2100).toFixed(2); }
        if (mRp > 0 && !next.melastyRp) { next.melastyRp = mRp; next.melastyQty = (psiUsedByOutlet.melasty / 2100).toFixed(2); }
        if (bRp > 0 && !next.buwekRp) { next.buwekRp = bRp; next.buwekQty = (psiUsedByOutlet.buwek / 2100).toFixed(2); }
        next.autoPsiRp = pRp + regRp + mRp + bRp;
      }

      spvExpensesMonth.forEach((spv) => {
        if (spv.itemName === r.name.toUpperCase().trim()) {
          const field = getBranchField(spv.branch);
          next[field] = (Number(next[field]) || 0) + spv.amount;
          next.spvAddedRp += spv.amount;
          spvMatchedIds.add(spv.id);
        }
      });

      return next;
    });

    spvExpensesMonth.forEach((spv) => {
      if (spvMatchedIds.has(spv.id)) return;
      const existing = spvExtraMap.get(spv.itemName) || {
        id: `spv-dyn-${spv.itemName}`,
        name: spv.itemName,
        primaQty: "",
        primaRp: 0,
        regencyQty: "",
        regencyRp: 0,
        melastyQty: "",
        melastyRp: 0,
        buwekQty: "",
        buwekRp: 0,
        sharedQty: "",
        sharedRp: 0,
      };
      const field = getBranchField(spv.branch);
      (existing as any)[field] += spv.amount;
      spvExtraMap.set(spv.itemName, existing);
    });

    const allMergedRows = [
      ...mergedExpenseRows,
      ...Array.from(spvExtraMap.values()).map((r) => ({ ...r, spvAddedRp: r.primaRp + r.regencyRp + r.melastyRp + r.buwekRp + r.sharedRp, autoPsiRp: 0, isCustomSpv: true })),
    ];

    // Total Material, Retribusi & Akomodasi per Outlet & Total
    const matPrima = allMergedRows.reduce((s, r) => s + (Number(r.primaRp) || 0), 0);
    const matRegency = allMergedRows.reduce((s, r) => s + (Number(r.regencyRp) || 0), 0);
    const matMelasty = allMergedRows.reduce((s, r) => s + (Number(r.melastyRp) || 0), 0);
    const matBuwek = allMergedRows.reduce((s, r) => s + (Number(r.buwekRp) || 0), 0);
    const matShared = allMergedRows.reduce((s, r) => s + (Number(r.sharedRp) || 0), 0);
    const totalMaterial = matPrima + matRegency + matMelasty + matBuwek + matShared;

    const totalOperationalCost = totalOperatorSalaries + totalMaterial;
    const sisaPendapatan = totalGrossRevenue - totalOperationalCost;
    const profitBeforeInfaq = sisaPendapatan - (Number(depreciationAmount) || 0);
    const infaq25 = Math.round(profitBeforeInfaq * 0.025);
    const netProfit = profitBeforeInfaq - infaq25;

    return {
      revenueByOutlet,
      totalGrossRevenue,
      autoSalaries,
      totalOperatorSalaries,
      allMergedRows,
      spvExpensesMonth,
      spvChecklistsMonth,
      matPrima,
      matRegency,
      matMelasty,
      matBuwek,
      matShared,
      totalMaterial,
      totalOperationalCost,
      sisaPendapatan,
      profitBeforeInfaq,
      infaq25,
      netProfit,
    };
  }, [rawTransactions, operators, kpiSettings, selYear, selMonthIdx, directorSalary, expenseRows, depreciationAmount]);

  const updateRowCell = (id: string, field: keyof PnlExpenseRow, value: string) => {
    setExpenseRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        if (field.endsWith("Rp")) {
          return { ...r, [field]: Number(value.replace(/\D/g, "")) || 0 };
        }
        return { ...r, [field]: value };
      })
    );
  };

  const handleAddRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const rp = Number(newItemRp) || 0;
    const row: PnlExpenseRow = {
      id: `pnl-${Date.now()}`,
      name: newItemName.trim().toUpperCase(),
      primaQty: newItemBranch === "prima" ? newItemQty : "",
      primaRp: newItemBranch === "prima" ? rp : 0,
      regencyQty: newItemBranch === "regency" ? newItemQty : "",
      regencyRp: newItemBranch === "regency" ? rp : 0,
      melastyQty: newItemBranch === "melasty" ? newItemQty : "",
      melastyRp: newItemBranch === "melasty" ? rp : 0,
      buwekQty: newItemBranch === "buwek" ? newItemQty : "",
      buwekRp: newItemBranch === "buwek" ? rp : 0,
      sharedQty: newItemBranch === "shared" ? newItemQty : "",
      sharedRp: newItemBranch === "shared" ? rp : 0,
    };
    setExpenseRows((prev) => [...prev, row]);
    setNewItemName("");
    setNewItemRp("");
  };

  const handleDeleteRow = (id: string) => {
    setExpenseRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleDownloadExcel = () => {
    const rev = computed.revenueByOutlet;
    const salaryRowsHtml = [
      `<tr><td class="center">1</td><td colspan="9">GAJI DIREKTUR</td><td class="center">${monthTitle}</td><td class="num">${directorSalary}</td></tr>`,
      ...computed.autoSalaries.map(
        (s, idx) =>
          `<tr><td class="center">${idx + 2}</td><td colspan="9">GAJI ${s.name} (${s.branch})</td><td class="center">${monthTitle}</td><td class="num">${s.amount}</td></tr>`
      ),
    ].join("");

    const matRowsHtml = computed.allMergedRows
      .map((r, idx) => {
        const rowTotal =
          (Number(r.primaRp) || 0) +
          (Number(r.regencyRp) || 0) +
          (Number(r.melastyRp) || 0) +
          (Number(r.buwekRp) || 0) +
          (Number(r.sharedRp) || 0);
        return `
          <tr>
            <td class="center">${idx + 1}</td>
            <td>${r.name}</td>
            <td class="center">${r.primaQty || ""}</td>
            <td class="num">${r.primaRp || 0}</td>
            <td class="center">${r.regencyQty || ""}</td>
            <td class="num">${r.regencyRp || 0}</td>
            <td class="center">${r.melastyQty || ""}</td>
            <td class="num">${r.melastyRp || 0}</td>
            <td class="center">${r.buwekQty || ""}</td>
            <td class="num">${r.buwekRp || 0}</td>
            <td class="center">${r.sharedQty || ""}</td>
            <td class="num"><b>${rowTotal}</b></td>
          </tr>
        `;
      })
      .join("");

    const tableHtml = `
      <table>
        <tr><td colspan="12" class="title">REKAPITULASI PENDAPATAN VS PENGELUARAN OUTLET NITROGEN AL-KAHFI</td></tr>
        <tr><td colspan="12" class="title" style="font-size:11pt;">PERIODE : ${monthTitle}</td></tr>
        <tr>
          <th rowspan="2" class="hdr-main">NO</th>
          <th rowspan="2" class="hdr-main">ITEM</th>
          <th colspan="2" class="hdr-main">GRAHA PRIMA</th>
          <th colspan="2" class="hdr-main">REGENSI</th>
          <th colspan="2" class="hdr-main">GRAHA MELASTI</th>
          <th colspan="2" class="hdr-main">KP BUWEK</th>
          <th colspan="2" class="hdr-sum">TOTAL</th>
        </tr>
        <tr>
          <th class="hdr-sub">JML/BL</th><th class="hdr-sub">RP</th>
          <th class="hdr-sub">JML/BL</th><th class="hdr-sub">RP</th>
          <th class="hdr-sub">JML/BL</th><th class="hdr-sub">RP</th>
          <th class="hdr-sub">JML/BL</th><th class="hdr-sub">RP</th>
          <th class="hdr-sum">KET</th><th class="hdr-sum">RP</th>
        </tr>
        <tr class="row-total">
          <td colspan="2">PENDAPATAN KOTOR OUTLET</td>
          <td class="center">${monthTitle.slice(0, 3)}</td><td class="num">${rev[0]?.omzet || 0}</td>
          <td class="center">${monthTitle.slice(0, 3)}</td><td class="num">${rev[1]?.omzet || 0}</td>
          <td class="center">${monthTitle.slice(0, 3)}</td><td class="num">${rev[2]?.omzet || 0}</td>
          <td class="center">${monthTitle.slice(0, 3)}</td><td class="num">${rev[3]?.omzet || 0}</td>
          <td class="center">4 OUTLET</td><td class="num">${computed.totalGrossRevenue}</td>
        </tr>
        <tr><td colspan="12" class="hdr-sub" style="text-align:left;">UPAH OPERATOR NITROGEN &amp; DIREKTUR (OTOMATIS)</td></tr>
        ${salaryRowsHtml}
        <tr class="row-total">
          <td colspan="10">JUMLAH PEMBAYARAN GAJI KOTOR OPERATOR &amp; DIREKTUR</td>
          <td class="center">${monthTitle}</td>
          <td class="num">${computed.totalOperatorSalaries}</td>
        </tr>
        <tr><td colspan="12" class="hdr-sub" style="text-align:left;">MATERIAL, RETRIBUSI DAN AKOMODASI</td></tr>
        ${matRowsHtml}
        <tr class="row-total">
          <td colspan="2">JML BAHAN BAKU DLL =</td>
          <td></td><td class="num">${computed.matPrima}</td>
          <td></td><td class="num">${computed.matRegency}</td>
          <td></td><td class="num">${computed.matMelasty}</td>
          <td></td><td class="num">${computed.matBuwek}</td>
          <td class="center">+ UMUM ${computed.matShared.toLocaleString("id-ID")}</td>
          <td class="num">${computed.totalMaterial}</td>
        </tr>
        <tr class="row-target"><td colspan="11">TOTAL BIAYA OPERASIONAL 4 OUTLET (${monthTitle})</td><td class="num">${computed.totalOperationalCost}</td></tr>
        <tr class="row-total"><td colspan="11">SISA PENDAPATAN (${monthTitle})</td><td class="num">${computed.sisaPendapatan}</td></tr>
        <tr><td colspan="11">PENYUSUTAN ASET / CICILAN HUTANG</td><td class="num">${depreciationAmount}</td></tr>
        <tr class="row-total"><td colspan="11">KEUNTUNGAN SEBELUM INFAQ</td><td class="num">${computed.profitBeforeInfaq}</td></tr>
        <tr><td colspan="11">INFAQ 2,5 %</td><td class="num">${computed.infaq25}</td></tr>
        <tr class="row-pct"><td colspan="11">KEUNTUNGAN BERSIH (${monthTitle})</td><td class="num">${computed.netProfit}</td></tr>
        ${pnlNote ? `<tr><td colspan="12">Note: ${pnlNote}</td></tr>` : ""}
      </table>
    `;

    downloadHtmlExcel(
      `Rekapitulasi_Pendapatan_vs_Pengeluaran_${selectedMonthStr}.xls`,
      `P&L ${monthTitle}`,
      tableHtml
    );
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-5 border-b bg-slate-50/70 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
            <Calculator size={19} className="text-emerald-700 shrink-0" />
            <span>Rekapitulasi Pendapatan vs Pengeluaran 4 Outlet (Otomatis + Gaji + Infaq 2,5%)</span>
          </h3>
          <p className="text-xs text-gray-600 mt-0.5 font-medium">
            Otomatis menarik Pendapatan Kotor 4 Outlet, Gaji/Komisi Operator + Bagi Hasil Shift Malam, Material/Retribusi, hingga Laba Bersih &amp; Excel.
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
            onClick={handleSaveCloud}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            <Save size={14} />
            <span>{isSaving ? "Menyimpan..." : "Simpan ke Cloud"}</span>
          </button>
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

      <div className="p-5 space-y-5">
        {/* Ringkasan 5 Kartu Laba Rugi */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
            <div className="text-[11px] font-bold text-blue-900">Pendapatan Kotor (4 Outlet)</div>
            <div className="text-lg font-black text-blue-700 mt-1">Rp {computed.totalGrossRevenue.toLocaleString("id-ID")}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
            <div className="text-[11px] font-bold text-indigo-900">Total Upah (Otomatis)</div>
            <div className="text-lg font-black text-indigo-700 mt-1">Rp {computed.totalOperatorSalaries.toLocaleString("id-ID")}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
            <div className="text-[11px] font-bold text-rose-900">Material &amp; Operasional</div>
            <div className="text-lg font-black text-rose-700 mt-1">Rp {computed.totalMaterial.toLocaleString("id-ID")}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
            <div className="text-[11px] font-bold text-amber-900">Infaq Otomatis (2,5%)</div>
            <div className="text-lg font-black text-amber-700 mt-1">Rp {computed.infaq25.toLocaleString("id-ID")}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 col-span-2 lg:col-span-1">
            <div className="text-[11px] font-bold text-emerald-900">Keuntungan Bersih</div>
            <div className={`text-lg font-black mt-1 ${computed.netProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
              Rp {computed.netProfit.toLocaleString("id-ID")}
            </div>
          </div>
        </div>

        {/* Pendapatan Kotor per 4 Outlet + Upah Otomatis */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-900 text-white text-xs font-extrabold uppercase">
              A. Pendapatan Kotor Outlet ({monthTitle})
            </div>
            <table className="w-full text-xs">
              <tbody className="divide-y divide-gray-100">
                {computed.revenueByOutlet.map((o) => (
                  <tr key={o.key}>
                    <td className="px-4 py-2.5 font-bold text-gray-800">{o.label}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-black text-blue-700">
                      Rp {o.omzet.toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
                <tr className="bg-blue-50 font-black">
                  <td className="px-4 py-2.5 text-blue-950">TOTAL 4 OUTLET</td>
                  <td className="px-4 py-2.5 text-right font-mono text-blue-900">
                    Rp {computed.totalGrossRevenue.toLocaleString("id-ID")}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-900 text-white text-xs font-extrabold uppercase">
              B. Upah Operator &amp; Direktur (Tarik Otomatis)
            </div>
            <table className="w-full text-xs">
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="px-4 py-2 font-bold text-gray-800">GAJI DIREKTUR</td>
                  <td className="px-4 py-1.5 text-right">
                    <input
                      type="number"
                      value={directorSalary}
                      onChange={(e) => setDirectorSalary(Number(e.target.value) || 0)}
                      className="w-32 text-right font-mono font-bold border border-gray-300 rounded px-2 py-1 text-xs"
                    />
                  </td>
                </tr>
                {computed.autoSalaries.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2 font-semibold text-gray-800">
                      {s.name} <span className="text-[10px] text-gray-500">({s.branch})</span>
                    </td>
                    <td className="px-4 py-2 text-right font-mono font-bold text-gray-900">
                      Rp {s.amount.toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
                <tr className="bg-indigo-50 font-black">
                  <td className="px-4 py-2.5 text-indigo-950">TOTAL UPAH KOTOR</td>
                  <td className="px-4 py-2.5 text-right font-mono text-indigo-900">
                    Rp {computed.totalOperatorSalaries.toLocaleString("id-ID")}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* C. Material, Retribusi & Akomodasi per 4 Outlet */}
        <div className="border border-gray-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-white font-extrabold text-[10px] uppercase">
                <th className="px-3 py-2.5 border border-slate-700">Item Material / Retribusi</th>
                <th className="px-2 py-2.5 border border-slate-700 text-right">Graha Prima (Rp)</th>
                <th className="px-2 py-2.5 border border-slate-700 text-right">Regensi (Rp)</th>
                <th className="px-2 py-2.5 border border-slate-700 text-right">Graha Melasti (Rp)</th>
                <th className="px-2 py-2.5 border border-slate-700 text-right">Kp Buwek (Rp)</th>
                <th className="px-2 py-2.5 border border-slate-700 text-right">Umum / Pusat (Rp)</th>
                <th className="px-2 py-2.5 border border-slate-700 text-right bg-amber-500 text-slate-950">Total</th>
                <th className="px-2 py-2.5 border border-slate-700 text-center">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {computed.allMergedRows.map((r: any) => {
                const rowSum =
                  (Number(r.primaRp) || 0) +
                  (Number(r.regencyRp) || 0) +
                  (Number(r.melastyRp) || 0) +
                  (Number(r.buwekRp) || 0) +
                  (Number(r.sharedRp) || 0);
                return (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-3 py-1.5 font-bold text-gray-800 whitespace-nowrap">
                      <span>{r.name}</span>
                      {r.spvAddedRp > 0 && (
                        <span className="ml-1.5 text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          +SPV
                        </span>
                      )}
                      {r.autoPsiRp > 0 && (
                        <span className="ml-1.5 text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-sky-100 text-sky-800">
                          Auto PSI
                        </span>
                      )}
                    </td>
                    {(["primaRp", "regencyRp", "melastyRp", "buwekRp", "sharedRp"] as const).map((field) => (
                      <td key={field} className="px-1.5 py-1.5 text-right">
                        <input
                          type="text"
                          inputMode="numeric"
                          disabled={r.isCustomSpv}
                          value={r[field] ? Number(r[field]).toLocaleString("id-ID") : "0"}
                          onChange={(e) => updateRowCell(r.id, field, e.target.value)}
                          className="w-24 text-right font-mono text-xs border border-gray-200 rounded px-1.5 py-1 focus:border-blue-500 outline-none disabled:bg-emerald-50/40"
                        />
                      </td>
                    ))}
                    <td className="px-2 py-1.5 text-right font-mono font-extrabold text-slate-900 bg-amber-50/40">
                      Rp {rowSum.toLocaleString("id-ID")}
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      {!r.isCustomSpv && (
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(r.id)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                          title="Hapus baris"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-100 font-extrabold text-slate-900">
              <tr>
                <td className="px-3 py-2.5">JML BAHAN BAKU DLL =</td>
                <td className="px-2 py-2.5 text-right font-mono">Rp {computed.matPrima.toLocaleString("id-ID")}</td>
                <td className="px-2 py-2.5 text-right font-mono">Rp {computed.matRegency.toLocaleString("id-ID")}</td>
                <td className="px-2 py-2.5 text-right font-mono">Rp {computed.matMelasty.toLocaleString("id-ID")}</td>
                <td className="px-2 py-2.5 text-right font-mono">Rp {computed.matBuwek.toLocaleString("id-ID")}</td>
                <td className="px-2 py-2.5 text-right font-mono">Rp {computed.matShared.toLocaleString("id-ID")}</td>
                <td className="px-2 py-2.5 text-right font-mono bg-amber-100">Rp {computed.totalMaterial.toLocaleString("id-ID")}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Form Tambah Pos Pengeluaran + Penyusutan */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-end">
          <form onSubmit={handleAddRow} className="flex flex-wrap items-center gap-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
            <input
              type="text"
              placeholder="Nama item (misal: LEM BAN)"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              className="flex-1 min-w-[140px] px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-white"
            />
            <select
              value={newItemBranch}
              onChange={(e) => setNewItemBranch(e.target.value as any)}
              className="px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-white font-semibold"
            >
              <option value="shared">Umum / Pusat</option>
              <option value="prima">Graha Prima</option>
              <option value="regency">Regensi</option>
              <option value="melasty">Graha Melasti</option>
              <option value="buwek">Kp Buwek</option>
            </select>
            <input
              type="text"
              placeholder="Qty"
              value={newItemQty}
              onChange={(e) => setNewItemQty(e.target.value)}
              className="w-16 px-2 py-1.5 text-xs border border-gray-300 rounded-lg bg-white text-center"
            />
            <input
              type="number"
              placeholder="Rp"
              value={newItemRp}
              onChange={(e) => setNewItemRp(e.target.value)}
              className="w-28 px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-black text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              <Plus size={13} />
              <span>Tambah</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
            <div className="flex-1 min-w-[160px]">
              <label className="block text-[10px] font-bold text-gray-600 uppercase mb-0.5">
                Penyusutan Aset / Hutang (Rp)
              </label>
              <input
                type="number"
                value={depreciationAmount}
                onChange={(e) => setDepreciationAmount(Number(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 text-xs font-mono font-bold border border-gray-300 rounded-lg bg-white"
              />
            </div>
            <div className="flex-1 min-w-[180px]">
              <label className="block text-[10px] font-bold text-gray-600 uppercase mb-0.5">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                placeholder="Misal: Penyusutan Aset 5 Tahun"
                value={pnlNote}
                onChange={(e) => setPnlNote(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-white"
              />
            </div>
          </div>
        </div>

        {/* Log Input Pengeluaran & Ceklist Harian SPV (Otomatis Tersinkron) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-gray-200">
          <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold text-emerald-950 uppercase">
                Log Pengeluaran Harian SPV ({computed.spvExpensesMonth.length})
              </span>
              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                Auto-Sync ke Tabel C
              </span>
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 text-xs">
              {computed.spvExpensesMonth.map((s) => (
                <div key={s.id} className="flex justify-between items-center bg-white px-2.5 py-1.5 rounded-lg border border-emerald-100">
                  <div>
                    <span className="font-bold text-gray-900">{s.itemName}</span>
                    <span className="text-gray-500 ml-1.5 text-[11px]">
                      ({s.branch} • {s.date} • {s.spvName})
                    </span>
                  </div>
                  <span className="font-mono font-bold text-rose-600">
                    Rp {s.amount.toLocaleString("id-ID")}
                  </span>
                </div>
              ))}
              {computed.spvExpensesMonth.length === 0 && (
                <p className="text-xs text-gray-500">Belum ada input pengeluaran dari SPV pada bulan ini.</p>
              )}
            </div>
          </div>

          <div className="bg-blue-50/50 border border-blue-200 rounded-xl p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold text-blue-950 uppercase">
                Log Ceklist Harian Outlet SPV ({computed.spvChecklistsMonth.length})
              </span>
              <span className="text-[10px] font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded-full">
                Audit Lapangan
              </span>
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 text-xs">
              {computed.spvChecklistsMonth.map((c) => (
                <div key={c.id} className="flex justify-between items-center bg-white px-2.5 py-1.5 rounded-lg border border-blue-100">
                  <div>
                    <span className="font-bold text-gray-900">{c.branch}</span>
                    <span className="text-gray-500 ml-1.5 text-[11px]">
                      ({c.date} • {c.spvName}){c.note ? ` • ${c.note}` : ""}
                    </span>
                  </div>
                  <span className="font-extrabold text-emerald-700">
                    {c.passedCount}/{c.totalCount} OK
                  </span>
                </div>
              ))}
              {computed.spvChecklistsMonth.length === 0 && (
                <p className="text-xs text-gray-500">Belum ada laporan ceklist outlet dari SPV pada bulan ini.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
