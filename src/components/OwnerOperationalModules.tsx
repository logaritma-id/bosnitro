"use client";

import React, { useMemo, useState, useEffect } from "react";
import {
  Award,
  BarChart3,
  Calculator,
  CalendarDays,
  CheckCircle2,
  Download,
  Plus,
  Trash2,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import {
  calculateFinancialSummary,
  calculateNightShiftProfitShare,
  calculateOutletIncentive,
  calculateSupervisorIncentive,
  DEFAULT_MONTHLY_EXPENSES,
  matchOutletRuleKey,
  OperationalExpenseItem,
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

export function ThreeMonthComparisonCard({
  rawTransactions,
  branches,
}: {
  rawTransactions: any[];
  branches: { name: string }[];
}) {
  const now = new Date();
  const monthLabels = [0, 1, 2, 3].map((offset) => {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    return {
      offset,
      year: d.getFullYear(),
      month: d.getMonth(),
      label: d.toLocaleDateString("id-ID", { month: "short", year: "2-digit" }),
    };
  });

  const rows = useMemo(() => {
    const completed = rawTransactions.filter((t) => t.payment_status === "COMPLETED");
    return branches.map((b) => {
      const ruleKey = matchOutletRuleKey(b.name);
      const dailyTarget = OUTLET_INCENTIVE_RULES[ruleKey].baseTarget;

      const monthlyTotals = monthLabels.map((m) => {
        const sum = completed
          .filter((t) => {
            if (!matchBranchName(t.branch_id || t.branch, b.name)) return false;
            const d = new Date(t.created_at);
            return d.getFullYear() === m.year && d.getMonth() === m.month;
          })
          .reduce((acc, t) => acc + (Number(t.total_amount) || 0), 0);

        const daysDivisor =
          m.offset === 0
            ? Math.max(1, now.getDate())
            : new Date(m.year, m.month + 1, 0).getDate();
        const avgDaily = Math.round(sum / daysDivisor);
        const pct = Math.round((avgDaily / dailyTarget) * 100);
        return { sum, avgDaily, pct };
      });

      return {
        name: b.name,
        dailyTarget,
        monthlyTotals,
      };
    });
  }, [rawTransactions, branches]);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-5 border-b bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-extrabold text-gray-900 text-sm md:text-base flex items-center gap-2">
            <TrendingUp size={18} className="text-blue-700 shrink-0" />
            <span>Perbandingan Omzet &amp; Pencapaian Target (Bulan Ini vs 3 Bulan Ke Belakang)</span>
          </h3>
          <p className="text-xs text-gray-600 mt-0.5 font-medium">
            Otomatis membandingkan rata-rata harian tiap outlet terhadap target resmi harian Al-Kahfi.
          </p>
        </div>
        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200 shrink-0 whitespace-nowrap self-start sm:self-auto">
          Auto Daily Report #5
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-gray-100 text-gray-800 text-xs uppercase tracking-wider font-extrabold border-b">
              <th className="px-4 py-3 whitespace-nowrap">Outlet Al-Kahfi</th>
              <th className="px-4 py-3 text-right whitespace-nowrap">Target / Hari</th>
              {monthLabels.map((m) => (
                <th key={m.offset} className="px-4 py-3 text-right whitespace-nowrap">
                  {m.offset === 0 ? `Bulan Ini (${m.label})` : m.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((r) => (
              <tr key={r.name} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3.5 font-extrabold text-gray-900 whitespace-nowrap">{r.name}</td>
                <td className="px-4 py-3.5 text-right font-bold text-gray-700 whitespace-nowrap">
                  Rp {r.dailyTarget.toLocaleString("id-ID")}
                </td>
                {r.monthlyTotals.map((mt, idx) => (
                  <td key={idx} className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="font-black text-gray-900">Rp {mt.sum.toLocaleString("id-ID")}</div>
                    <div className="text-[11px] font-semibold text-gray-500">
                      Avg Rp {mt.avgDaily.toLocaleString("id-ID")}/hr{" "}
                      <span
                        className={`ml-1 font-extrabold ${
                          mt.pct >= 100
                            ? "text-emerald-600"
                            : mt.pct >= 75
                            ? "text-amber-600"
                            : "text-rose-600"
                        }`}
                      >
                        ({mt.pct}%)
                      </span>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AttendanceMatrixCard({
  operators,
  attendanceLogs,
}: {
  operators: { id: number | string; name: string; branch?: string }[];
  attendanceLogs: any[];
}) {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  );
  const [lateCutoff, setLateCutoff] = useState("07:15");

  const [yearNum, monthNum] = selectedMonth.split("-").map(Number);
  const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const matrixRows = useMemo(() => {
    const [cutH, cutM] = lateCutoff.split(":").map(Number);
    const cutoffMinutes = (cutH || 7) * 60 + (cutM || 15);

    return operators.map((op) => {
      const dayMap: Record<number, { mark: "V" | "X" | "-"; time?: string }> = {};
      let lateCount = 0;
      let onTimeCount = 0;

      for (const day of days) {
        const match = attendanceLogs.find((log) => {
          const logName = (log.operator || log.name || "").toLowerCase();
          if (!logName || !op.name.toLowerCase().includes(logName.split(" ")[0])) {
            if (logName !== op.name.toLowerCase()) return false;
          }
          const d = new Date(log.createdAt || log.created_at || Date.now());
          return (
            d.getFullYear() === yearNum &&
            d.getMonth() + 1 === monthNum &&
            d.getDate() === day
          );
        });

        if (!match) {
          dayMap[day] = { mark: "-" };
        } else {
          const d = new Date(match.createdAt || match.created_at);
          const mins = d.getHours() * 60 + d.getMinutes();
          const hhmm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
          if (mins > cutoffMinutes) {
            lateCount++;
            dayMap[day] = { mark: "X", time: hhmm };
          } else {
            onTimeCount++;
            dayMap[day] = { mark: "V", time: hhmm };
          }
        }
      }

      return { op, dayMap, lateCount, onTimeCount };
    });
  }, [operators, attendanceLogs, yearNum, monthNum, days, lateCutoff]);

  const handleDownloadAttendanceExcel = () => {
    const monthLabel = new Date(yearNum, monthNum - 1, 1)
      .toLocaleDateString("id-ID", { month: "long", year: "numeric" })
      .toUpperCase();

    const headerDays = days.map((d) => `<th>${d}</th>`).join("");
    const bodyRows = matrixRows
      .map(({ op, dayMap, lateCount }, idx) => {
        const markCells = days
          .map((d) => {
            const c = dayMap[d];
            if (c.mark === "V") return `<td style="text-align:center;color:#15803d;font-weight:bold;">V</td>`;
            if (c.mark === "X") return `<td style="text-align:center;color:#b91c1c;font-weight:bold;">X</td>`;
            return `<td style="text-align:center;color:#94a3b8;"></td>`;
          })
          .join("");
        const timeCells = days
          .map((d) => {
            const c = dayMap[d];
            return `<td style="text-align:center;font-size:9pt;">${c.mark === "X" && c.time ? c.time : ""}</td>`;
          })
          .join("");
        return `
          <tr>
            <td rowspan="2" style="text-align:center;font-weight:bold;">${idx + 1}</td>
            <td style="font-weight:bold;">${op.name.toUpperCase()}</td>
            ${markCells}
            <td rowspan="2" style="text-align:center;font-weight:bold;color:#b91c1c;">${lateCount}</td>
          </tr>
          <tr>
            <td style="font-size:9pt;color:#475569;">WAKTU MASUK (JIKA TELAT)</td>
            ${timeCells}
          </tr>
        `;
      })
      .join("");

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8" />
      <style>
        body { font-family: Calibri, Arial, sans-serif; font-size: 10pt; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #334155; padding: 4px 5px; white-space: nowrap; }
        th { background: #1e3a8a; color: #ffffff; font-weight: bold; text-align: center; }
      </style></head>
      <body>
        <table>
          <tr><td colspan="${days.length + 3}" style="font-size:13pt;font-weight:bold;border:none;">MONITORING ABSENSI OPERATOR NITROGEN — ${monthLabel}</td></tr>
          <tr>
            <th>NO</th>
            <th>NAMA OPERATOR</th>
            ${headerDays}
            <th>JML TELAT (X)</th>
          </tr>
          ${bodyRows}
        </table>
      </body></html>`;

    const blob = new Blob(["\uFEFF" + html], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Monitoring_Absensi_AlKahfi_${selectedMonth}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-5 border-b bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
            <CalendarDays size={18} className="text-blue-700" />
            <span>Matriks Monitoring Absensi Operator Otomatis (Tgl 1 – {daysInMonth})</span>
          </h3>
          <p className="text-xs text-gray-600 mt-0.5 font-medium">
            Terisi otomatis dari absensi foto kasir. <strong className="text-emerald-700">V</strong> = Tepat Waktu (&le; {lateCutoff}), <strong className="text-rose-700">X</strong> = Terlambat (&gt; {lateCutoff}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5">
            <span>Batas Masuk:</span>
            <input
              type="time"
              value={lateCutoff}
              onChange={(e) => setLateCutoff(e.target.value)}
              className="font-bold text-gray-900 outline-none cursor-pointer"
            />
          </label>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="text-xs font-bold text-gray-900 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 outline-none cursor-pointer"
          />
          <button
            type="button"
            onClick={handleDownloadAttendanceExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <Download size={14} />
            <span>Download Excel</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-gray-100 text-gray-800 font-extrabold border-b">
              <th className="px-3 py-2.5 sticky left-0 bg-gray-100 z-10 min-w-[150px] border-r">Operator</th>
              {days.map((d) => (
                <th key={d} className="px-1.5 py-2.5 text-center min-w-[30px] border-r border-gray-200/70">
                  {d}
                </th>
              ))}
              <th className="px-3 py-2.5 text-center bg-emerald-50 text-emerald-800 whitespace-nowrap">V</th>
              <th className="px-3 py-2.5 text-center bg-rose-50 text-rose-800 whitespace-nowrap">X (Telat)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {matrixRows.map(({ op, dayMap, lateCount, onTimeCount }) => (
              <tr key={op.id} className="hover:bg-slate-50">
                <td className="px-3 py-2.5 font-bold text-gray-900 sticky left-0 bg-white z-10 border-r whitespace-nowrap">
                  <div>{op.name}</div>
                  {op.branch && <div className="text-[10px] text-gray-500 font-semibold">{op.branch}</div>}
                </td>
                {days.map((d) => {
                  const cell = dayMap[d];
                  return (
                    <td
                      key={d}
                      title={cell.time ? `Masuk: ${cell.time} WIB` : "Belum ada data"}
                      className="px-1 py-2 text-center border-r border-gray-100"
                    >
                      {cell.mark === "V" && (
                        <span className="inline-flex flex-col items-center">
                          <span className="font-black text-emerald-600">V</span>
                          <span className="text-[9px] text-gray-400">{cell.time}</span>
                        </span>
                      )}
                      {cell.mark === "X" && (
                        <span className="inline-flex flex-col items-center">
                          <span className="font-black text-rose-600">X</span>
                          <span className="text-[9px] text-rose-500 font-bold">{cell.time}</span>
                        </span>
                      )}
                      {cell.mark === "-" && <span className="text-gray-300">·</span>}
                    </td>
                  );
                })}
                <td className="px-3 py-2.5 text-center font-black text-emerald-700 bg-emerald-50/50">{onTimeCount}</td>
                <td className="px-3 py-2.5 text-center font-black text-rose-700 bg-rose-50/50">{lateCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function IncentiveSystemCard({
  rawTransactions,
  branches,
}: {
  rawTransactions: any[];
  branches: { name: string }[];
}) {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  );
  const [selYear, selMonth] = selectedMonth.split("-").map(Number);
  const isCurrentMonth = selYear === now.getFullYear() && selMonth === now.getMonth() + 1;
  const currentDays = isCurrentMonth
    ? Math.max(1, now.getDate())
    : new Date(selYear, selMonth, 0).getDate();

  const { outletResults, supSummary, rollingSummary } = useMemo(() => {
    const completedThisMonth = rawTransactions.filter((t) => {
      if (t.payment_status !== "COMPLETED") return false;
      const d = new Date(t.created_at);
      return d.getFullYear() === selYear && d.getMonth() + 1 === selMonth;
    });

    const results = branches.map((b) => {
      const monthOmzet = completedThisMonth
        .filter((t) => matchBranchName(t.branch_id || t.branch, b.name))
        .reduce((acc, t) => acc + (Number(t.total_amount) || 0), 0);
      const avgDaily = Math.round(monthOmzet / currentDays);
      return {
        branchName: b.name,
        monthOmzet,
        ...calculateOutletIncentive(b.name, avgDaily),
      };
    });

    const sup = calculateSupervisorIncentive(results);

    // Hitung otomatis OPR PENGGANTI (Rolling) dari log ATTENDANCE bulan terpilih
    const rollingLogs = rawTransactions.filter((t) => {
      if (t.payment_status !== "ATTENDANCE") return false;
      const pm = String(t.payment_method || "");
      if (!pm.toLowerCase().includes("pengganti")) return false;
      const d = new Date(t.created_at);
      return d.getFullYear() === selYear && d.getMonth() + 1 === selMonth;
    });

    const rollingMap = new Map<string, { name: string; branch: string; days: number }>();
    rollingLogs.forEach((log) => {
      const pm = String(log.payment_method || "").replace(/^ABSEN:/i, "");
      const nameOnly = pm.split("(")[0].trim() || "Operator Pengganti";
      const br = log.branch_id || "Graha Prima";
      const k = `${nameOnly}__${br}`;
      const existing = rollingMap.get(k) || { name: nameOnly, branch: br, days: 0 };
      existing.days += 1;
      rollingMap.set(k, existing);
    });

    const rollingRows = Array.from(rollingMap.values()).map((r) => {
      const brRes = results.find((res) => matchBranchName(r.branch, res.branchName));
      const status = brRes?.status || "TIDAK DAPAT";
      const oprPenggantiLabel =
        status === "FINALTI"
          ? "FINALTI (-10%)"
          : status === "DAPAT"
          ? `DAPAT 25% (Rp ${Math.round((brRes?.bonusAmount || 0) * 0.25).toLocaleString("id-ID")})`
          : "TIDAK DAPAT (Rp 0)";
      const bonusRp =
        status === "DAPAT" ? Math.round((brRes?.bonusAmount || 0) * 0.25) : 0;
      return {
        ...r,
        branchStatus: status,
        oprPenggantiLabel,
        bonusRp,
      };
    });

    return { outletResults: results, supSummary: sup, rollingSummary: rollingRows };
  }, [rawTransactions, branches, currentDays, selYear, selMonth]);

  const handleDownloadIncentiveExcel = () => {
    const monthLabel = new Date(selYear, selMonth - 1, 1)
      .toLocaleDateString("id-ID", { month: "long", year: "numeric" })
      .toUpperCase();

    const outletRows = outletResults
      .map(
        (r, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td style="font-weight:bold;">${r.branchName}</td>
        <td style="text-align:right;">${r.monthOmzet}</td>
        <td style="text-align:right;">${r.avgDaily}</td>
        <td style="text-align:right;">${r.baseTarget}</td>
        <td style="text-align:center;font-weight:bold;">${r.status}</td>
        <td style="text-align:right;font-weight:bold;">${r.bonusAmount}</td>
      </tr>`
      )
      .join("");

    const rollingRowsHtml = rollingSummary
      .map(
        (r, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td style="font-weight:bold;">${r.name}</td>
        <td>${r.branch}</td>
        <td style="text-align:center;">${r.days} hari</td>
        <td style="text-align:center;">${r.branchStatus}</td>
        <td style="text-align:right;font-weight:bold;">${r.bonusRp}</td>
      </tr>`
      )
      .join("");

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8" />
      <style>
        body { font-family: Calibri, Arial, sans-serif; font-size: 10pt; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 16px; }
        th, td { border: 1px solid #334155; padding: 5px 7px; white-space: nowrap; }
        th { background: #1e3a8a; color: #ffffff; font-weight: bold; text-align: center; }
      </style></head>
      <body>
        <table>
          <tr><td colspan="7" style="font-size:13pt;font-weight:bold;border:none;">SYSTEM INCENTIVE CLEAR &amp; CLEAN NITROGEN AL-KAHFI — ${monthLabel}</td></tr>
          <tr>
            <th>NO</th><th>OUTLET</th><th>OMZET BULAN (RP)</th><th>RATA2/HARI (RP)</th><th>TARGET/HARI (RP)</th><th>STATUS</th><th>INCENTIVE OPERATOR (RP)</th>
          </tr>
          ${outletRows}
          <tr>
            <td colspan="5" style="font-weight:bold;">REKAP SUPERVISOR (Share ${supSummary.sharePercent}%, Finalti -${supSummary.penaltyRate}%)</td>
            <td style="text-align:center;font-weight:bold;">${supSummary.qualifyingCount} Outlet</td>
            <td style="text-align:right;font-weight:bold;">${supSummary.netSupervisorBonus}</td>
          </tr>
        </table>
        <table>
          <tr><td colspan="6" style="font-size:11pt;font-weight:bold;border:none;">REKAP OPR PENGGANTI (ROLLING — 25% INCENTIVE / -10% FINALTI)</td></tr>
          <tr><th>NO</th><th>NAMA OPR PENGGANTI</th><th>CABANG TUGAS</th><th>JML HARI</th><th>STATUS CABANG</th><th>ESTIMASI INCENTIVE (RP)</th></tr>
          ${rollingRowsHtml || '<tr><td colspan="6" style="text-align:center;">Tidak ada catatan Operator Pengganti bulan ini</td></tr>'}
        </table>
      </body></html>`;

    const blob = new Blob(["\uFEFF" + html], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `System_Incentive_AlKahfi_${selectedMonth}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-5 border-b bg-gradient-to-r from-[#012B89] to-blue-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-base flex items-center gap-2">
            <Award size={18} className="text-yellow-300 shrink-0" />
            <span>Sistem Incentive Otomatis Al-Kahfi (Revisi 02/inc/12/26)</span>
          </h3>
          <p className="text-xs text-blue-100 mt-0.5">
            Kalkulasi real-time rata-rata harian bulan terpilih (dibagi {currentDays} hari) beserta skema Supervisor &amp; OPR Pengganti (Rolling).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="text-xs font-bold text-gray-900 bg-white rounded-lg px-2.5 py-1.5 outline-none cursor-pointer"
          />
          <button
            type="button"
            onClick={handleDownloadIncentiveExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-white rounded-lg text-xs font-extrabold shadow-sm transition-all cursor-pointer"
          >
            <Download size={14} />
            <span>Download Excel</span>
          </button>
        </div>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {outletResults.map((res) => (
            <div
              key={res.branchName}
              className={`rounded-xl border p-4 space-y-2 ${
                res.status === "DAPAT"
                  ? "bg-emerald-50/40 border-emerald-200"
                  : res.status === "TIDAK DAPAT"
                  ? "bg-amber-50/40 border-amber-200"
                  : "bg-rose-50/40 border-rose-200"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-gray-900 text-sm">{res.branchName}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap ${
                    res.status === "DAPAT"
                      ? "bg-emerald-600 text-white"
                      : res.status === "TIDAK DAPAT"
                      ? "bg-amber-500 text-white"
                      : "bg-rose-600 text-white"
                  }`}
                >
                  {res.status}
                </span>
              </div>
              <div className="text-xs text-gray-600 font-semibold">
                Avg Harian: <strong className="text-gray-900">Rp {res.avgDaily.toLocaleString("id-ID")}</strong>
              </div>
              <div className="text-xs text-gray-500">
                Target Dasar: Rp {res.baseTarget.toLocaleString("id-ID")}/hr
              </div>
              <div className="pt-2 border-t border-gray-200/70 font-black text-sm text-gray-900">
                {res.label}
              </div>
            </div>
          ))}
        </div>

        {/* Supervisor Summary Strip */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-extrabold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
              <Users size={14} className="text-blue-700" />
              <span>Rekap Incentive Supervisor Otomatis</span>
            </div>
            <p className="text-xs text-gray-600 font-medium">
              Outlet Dapat Incentive: <strong>{supSummary.qualifyingCount}</strong> (Share: <strong>{supSummary.sharePercent}%</strong>) • Outlet Kena Finalti: <strong className="text-rose-600">{supSummary.penaltyCount}</strong> (Potongan Finalti: <strong>-{supSummary.penaltyRate}%</strong>)
            </p>
          </div>
          <div className="text-left md:text-right shrink-0">
            <div className="text-[11px] font-bold text-gray-500 uppercase">Estimasi Incentive Supervisor</div>
            <div className="text-xl font-black text-[#012B89]">
              Rp {supSummary.netSupervisorBonus.toLocaleString("id-ID")}
            </div>
          </div>
        </div>

        {/* OPR PENGGANTI (Rolling) Summary */}
        <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-950">
              Rekap Otomatis OPR Pengganti / Rolling ({rollingSummary.length} Catatan)
            </span>
            <span className="text-[10px] font-bold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-full">
              Aturan: 25% Incentive Outlet / Finalti -10% (Max 1x Tdk Tercapai)
            </span>
          </div>
          {rollingSummary.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
              {rollingSummary.map((r, idx) => (
                <div key={idx} className="bg-white border border-amber-200 rounded-lg px-3 py-2 text-xs flex justify-between items-center">
                  <div>
                    <div className="font-extrabold text-gray-900">{r.name}</div>
                    <div className="text-gray-600 font-semibold">{r.branch} • {r.days} hari rolling</div>
                  </div>
                  <div className="text-right font-black text-amber-900">{r.oprPenggantiLabel}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-amber-900/80 font-medium">
              Belum ada absensi masuk dengan role <strong>Operator Pengganti (Rolling)</strong> pada bulan ini.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function PendapatanVsOperasionalCard({
  grossRevenue,
  periodLabel,
}: {
  grossRevenue: number;
  periodLabel: string;
}) {
  const [expenses, setExpenses] = useState<OperationalExpenseItem[]>(DEFAULT_MONTHLY_EXPENSES);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<OperationalExpenseItem["category"]>("Operasional & Lainnya");
  const [newAmount, setNewAmount] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("alkahfi_operational_expenses");
      if (saved) {
        try {
          setExpenses(JSON.parse(saved));
        } catch {}
      }
    }
  }, []);

  const persistExpenses = (next: OperationalExpenseItem[]) => {
    setExpenses(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("alkahfi_operational_expenses", JSON.stringify(next));
    }
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !Number(newAmount)) return;
    const item: OperationalExpenseItem = {
      id: `exp-${Date.now()}`,
      name: newName.trim(),
      category: newCategory,
      amount: Number(newAmount),
    };
    persistExpenses([...expenses, item]);
    setNewName("");
    setNewAmount("");
  };

  const summary = useMemo(
    () => calculateFinancialSummary(grossRevenue, expenses),
    [grossRevenue, expenses]
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-5 border-b bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
            <Calculator size={18} className="text-emerald-700 shrink-0" />
            <span>Rekapitulasi Pendapatan vs Biaya Operasional &amp; Infaq 2,5% ({periodLabel})</span>
          </h3>
          <p className="text-xs text-gray-600 mt-0.5 font-medium">
            Menghitung otomatis Laba Sebelum Infaq, potongan Infaq 2,5%, hingga Keuntungan Bersih Akhir.
          </p>
        </div>
        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0 whitespace-nowrap self-start sm:self-auto">
          Monthly Report #3
        </span>
      </div>

      <div className="p-5 space-y-6">
        {/* 4 Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200">
            <div className="text-xs font-bold text-blue-900">Pendapatan Kotor</div>
            <div className="text-xl font-black text-blue-700 mt-1">
              Rp {summary.grossRevenue.toLocaleString("id-ID")}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200">
            <div className="text-xs font-bold text-rose-900">Total Biaya Operasional</div>
            <div className="text-xl font-black text-rose-700 mt-1">
              Rp {summary.totalExpenses.toLocaleString("id-ID")}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200">
            <div className="text-xs font-bold text-amber-900">Infaq Otomatis (2,5%)</div>
            <div className="text-xl font-black text-amber-700 mt-1">
              Rp {summary.infaqAmount.toLocaleString("id-ID")}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-300">
            <div className="text-xs font-bold text-emerald-900">Keuntungan Bersih</div>
            <div className={`text-xl font-black mt-1 ${summary.netProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
              Rp {summary.netProfit.toLocaleString("id-ID")}
            </div>
          </div>
        </div>

        {/* Expense List */}
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-100 text-gray-800 text-xs uppercase font-extrabold border-b">
                <th className="px-4 py-2.5">Pos Pengeluaran / Retribusi / Upah</th>
                <th className="px-4 py-2.5">Kategori</th>
                <th className="px-4 py-2.5 text-right">Nominal (Rp)</th>
                <th className="px-4 py-2.5 text-right">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-semibold text-gray-900">{exp.name}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 whitespace-nowrap">
                      {exp.category}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-bold text-gray-900 whitespace-nowrap">
                    <input
                      type="number"
                      value={exp.amount}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        persistExpenses(expenses.map((x) => (x.id === exp.id ? { ...x, amount: val } : x)));
                      }}
                      className="w-32 text-right bg-gray-50 border border-gray-200 rounded px-2 py-1 font-bold text-gray-900 outline-none focus:border-blue-500"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => persistExpenses(expenses.filter((x) => x.id !== exp.id))}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      title="Hapus item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add New Expense Form */}
        <form onSubmit={handleAddExpense} className="flex flex-wrap items-center gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Tambah pos pengeluaran (misal: Token Listrik, Lem Ban, Iuran RT)..."
            className="flex-1 min-w-[200px] px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-900 outline-none focus:border-blue-500"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as any)}
            className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-800 outline-none"
          >
            <option value="Upah & Gaji">Upah &amp; Gaji</option>
            <option value="Sewa & Utilitas">Sewa &amp; Utilitas</option>
            <option value="Bahan Baku">Bahan Baku</option>
            <option value="Operasional & Lainnya">Operasional &amp; Lainnya</option>
          </select>
          <input
            type="number"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder="Nominal Rp"
            className="w-36 px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-900 outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#012B89] hover:bg-blue-900 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} />
            <span>Tambah Biaya</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export function NightShiftProfitShareCard({
  transactions,
  products,
  branches,
  periodLabel,
}: {
  transactions: any[];
  products: any[];
  branches: { name: string }[];
  periodLabel: string;
}) {
  const { byBranch, totals } = useMemo(
    () => calculateNightShiftProfitShare(transactions, products, branches),
    [transactions, products, branches]
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-indigo-200 overflow-hidden">
      <div className="p-5 border-b bg-gradient-to-r from-indigo-950 via-[#012B89] to-blue-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-extrabold text-base flex items-center gap-2">
            <Award size={18} className="text-yellow-300 shrink-0" />
            <span>Bagi Hasil Jam 19.00 – Tutup (30% Karyawan : 70% Al-Kahfi)</span>
          </h3>
          <p className="text-xs text-blue-100 mt-0.5">
            Periode: <strong>{periodLabel}</strong> • Transaksi ritel (oli, cairan, dll.) otomatis dipotong HPP terlebih dahulu sebelum profit dibagi 30/70.
          </p>
        </div>
        <span className="text-[11px] font-black px-3 py-1 rounded-full bg-yellow-400 text-[#012B89] shrink-0 whitespace-nowrap self-start sm:self-auto">
          Auto 19:00+ Split
        </span>
      </div>

      <div className="p-5 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold text-slate-600">Omzet &ge; 19:00 ({totals.trxCount} Trx)</div>
            <div className="text-xl font-black text-slate-900 mt-1">
              Rp {totals.grossOmzet.toLocaleString("id-ID")}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200">
            <div className="text-xs font-bold text-rose-800">Potongan HPP Ritel</div>
            <div className="text-xl font-black text-rose-700 mt-1">
              - Rp {totals.retailHpp.toLocaleString("id-ID")}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-300">
            <div className="text-xs font-bold text-emerald-900">Bagian Karyawan (30%)</div>
            <div className="text-xl font-black text-emerald-700 mt-1">
              Rp {totals.employeeShare30.toLocaleString("id-ID")}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-blue-50/80 border border-blue-300">
            <div className="text-xs font-bold text-blue-900">Bagian Al-Kahfi (70%)</div>
            <div className="text-xl font-black text-[#012B89] mt-1">
              Rp {totals.alkahfiShare70.toLocaleString("id-ID")}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-100 text-gray-800 text-xs uppercase font-extrabold border-b">
                <th className="px-4 py-3 whitespace-nowrap">Outlet</th>
                <th className="px-4 py-3 text-center whitespace-nowrap">Trx &ge; 19:00</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Omzet Kotor</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">HPP Ritel</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Profit Dibagi</th>
                <th className="px-4 py-3 text-right whitespace-nowrap text-emerald-800">30% Karyawan</th>
                <th className="px-4 py-3 text-right whitespace-nowrap text-blue-900">70% Al-Kahfi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {byBranch.map((row) => (
                <tr key={row.branchName} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-extrabold text-gray-900 whitespace-nowrap">{row.branchName}</td>
                  <td className="px-4 py-3 text-center font-bold text-gray-700 whitespace-nowrap">{row.trxCount}</td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-800 whitespace-nowrap">
                    Rp {row.grossOmzet.toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-rose-600 whitespace-nowrap">
                    Rp {row.retailHpp.toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-gray-900 whitespace-nowrap">
                    Rp {row.shareableProfit.toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-3 text-right font-black text-emerald-700 whitespace-nowrap">
                    Rp {row.employeeShare30.toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-3 text-right font-black text-[#012B89] whitespace-nowrap">
                    Rp {row.alkahfiShare70.toLocaleString("id-ID")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
