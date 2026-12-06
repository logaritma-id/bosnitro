export interface IncentiveTierResult {
  branchKey: string;
  avgDaily: number;
  status: "FINALTI" | "TIDAK DAPAT" | "DAPAT";
  label: string;
  bonusAmount: number;
  penaltyPercent: number;
  baseTarget: number;
}

export interface OutletRuleConfig {
  label: string;
  baseTarget: number; // Target standar harian untuk % pencapaian
  penaltyMax: number; // Batas atas kena finalti
  penaltyPercent: number; // % finalti jika di bawah penaltyMax
  noBonusMax: number; // Batas atas tidak dapat bonus (Rp 0)
  tier1Max: number;
  tier1Bonus: number;
  tier2Max: number;
  tier2Bonus: number;
  tier3Bonus: number;
}

// Aturan Resmi: SYSTEM INCENTIVE Clear & Clean NITROGEN AL-KAHFI (revisi 02/inc/12/26)
export const OUTLET_INCENTIVE_RULES: Record<string, OutletRuleConfig> = {
  "Graha Prima": {
    label: "Graha Prima",
    baseTarget: 275000,
    penaltyMax: 225000,
    penaltyPercent: 20,
    noBonusMax: 274000,
    tier1Max: 300000,
    tier1Bonus: 275000,
    tier2Max: 325000,
    tier2Bonus: 325000,
    tier3Bonus: 400000,
  },
  "Regency": {
    label: "Regensi 1",
    baseTarget: 325000,
    penaltyMax: 350000,
    penaltyPercent: 25,
    noBonusMax: 400000,
    tier1Max: 475000,
    tier1Bonus: 500000,
    tier2Max: 550000,
    tier2Bonus: 650000,
    tier3Bonus: 900000,
  },
  "Graha Melasty": {
    label: "Graha Melasti",
    baseTarget: 200000,
    penaltyMax: 150000,
    penaltyPercent: 15,
    noBonusMax: 199000,
    tier1Max: 225000,
    tier1Bonus: 200000,
    tier2Max: 250000,
    tier2Bonus: 250000,
    tier3Bonus: 325000,
  },
  "Buwek": {
    label: "Kp Buwek",
    baseTarget: 150000,
    penaltyMax: 100000,
    penaltyPercent: 15,
    noBonusMax: 149000,
    tier1Max: 175000,
    tier1Bonus: 150000,
    tier2Max: 200000,
    tier2Bonus: 200000,
    tier3Bonus: 275000,
  },
};

export function matchOutletRuleKey(branchName: string): string {
  const lower = (branchName || "").toLowerCase();
  if (lower.includes("prima")) return "Graha Prima";
  if (lower.includes("regen")) return "Regency";
  if (lower.includes("melast")) return "Graha Melasty";
  if (lower.includes("buwek")) return "Buwek";
  return "Graha Prima";
}

export function calculateOutletIncentive(branchName: string, avgDaily: number): IncentiveTierResult {
  const key = matchOutletRuleKey(branchName);
  const rule = OUTLET_INCENTIVE_RULES[key];

  if (avgDaily <= rule.penaltyMax) {
    return {
      branchKey: key,
      avgDaily,
      status: "FINALTI",
      label: `FINALTI (-${rule.penaltyPercent}%)`,
      bonusAmount: 0,
      penaltyPercent: rule.penaltyPercent,
      baseTarget: rule.baseTarget,
    };
  }
  if (avgDaily <= rule.noBonusMax) {
    return {
      branchKey: key,
      avgDaily,
      status: "TIDAK DAPAT",
      label: "TIDAK DAPAT (Rp 0)",
      bonusAmount: 0,
      penaltyPercent: 0,
      baseTarget: rule.baseTarget,
    };
  }
  if (avgDaily <= rule.tier1Max) {
    return {
      branchKey: key,
      avgDaily,
      status: "DAPAT",
      label: `DAPAT Rp ${rule.tier1Bonus.toLocaleString("id-ID")}`,
      bonusAmount: rule.tier1Bonus,
      penaltyPercent: 0,
      baseTarget: rule.baseTarget,
    };
  }
  if (avgDaily <= rule.tier2Max) {
    return {
      branchKey: key,
      avgDaily,
      status: "DAPAT",
      label: `DAPAT Rp ${rule.tier2Bonus.toLocaleString("id-ID")}`,
      bonusAmount: rule.tier2Bonus,
      penaltyPercent: 0,
      baseTarget: rule.baseTarget,
    };
  }
  return {
    branchKey: key,
    avgDaily,
    status: "DAPAT",
    label: `DAPAT Rp ${rule.tier3Bonus.toLocaleString("id-ID")}`,
    bonusAmount: rule.tier3Bonus,
    penaltyPercent: 0,
    baseTarget: rule.baseTarget,
  };
}

export function calculateSupervisorIncentive(results: IncentiveTierResult[]) {
  const qualifyingOutlets = results.filter((r) => r.status === "DAPAT");
  const penaltyOutlets = results.filter((r) => r.status === "FINALTI");
  const totalOutletBonus = qualifyingOutlets.reduce((s, r) => s + r.bonusAmount, 0);

  let sharePercent = 0;
  if (qualifyingOutlets.length === 2) sharePercent = 50;
  else if (qualifyingOutlets.length > 2) sharePercent = 100;

  const grossSupervisorBonus = Math.round((totalOutletBonus * sharePercent) / 100);
  const hasPenalty = penaltyOutlets.length > 0;
  const penaltyRate = hasPenalty ? 15 : 0;
  const netSupervisorBonus = hasPenalty
    ? Math.round(grossSupervisorBonus * (1 - penaltyRate / 100))
    : grossSupervisorBonus;

  return {
    qualifyingCount: qualifyingOutlets.length,
    penaltyCount: penaltyOutlets.length,
    sharePercent,
    penaltyRate,
    grossSupervisorBonus,
    netSupervisorBonus,
  };
}

export interface OperationalExpenseItem {
  id: string;
  name: string;
  category: "Upah & Gaji" | "Sewa & Utilitas" | "Bahan Baku" | "Operasional & Lainnya";
  amount: number;
}

export const DEFAULT_MONTHLY_EXPENSES: OperationalExpenseItem[] = [
  { id: "exp-1", name: "Sewa 4 Outlet (Graha Prima, Regency, Melasti, Buwek)", category: "Sewa & Utilitas", amount: 2100000 },
  { id: "exp-2", name: "Token Listrik, PAM & Iuran RT", category: "Sewa & Utilitas", amount: 104000 },
  { id: "exp-3", name: "Pembelian Bahan Baku (Nitrogen, Cairan, Karet, Spuyer, Oli)", category: "Bahan Baku", amount: 3500000 },
  { id: "exp-4", name: "Upah Operator & Gaji Manajemen", category: "Upah & Gaji", amount: 12000000 },
  { id: "exp-5", name: "Penyusutan Aset (5 Tahun / 60 Bulan)", category: "Operasional & Lainnya", amount: 2066667 },
];

export function calculateFinancialSummary(grossRevenue: number, expenses: OperationalExpenseItem[]) {
  const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const profitBeforeInfaq = grossRevenue - totalExpenses;
  const infaqAmount = profitBeforeInfaq > 0 ? Math.round(profitBeforeInfaq * 0.025) : 0;
  const netProfit = profitBeforeInfaq - infaqAmount;
  return {
    grossRevenue,
    totalExpenses,
    profitBeforeInfaq,
    infaqAmount,
    netProfit,
  };
}

export interface NightShiftBranchShare {
  branchName: string;
  trxCount: number;
  grossOmzet: number;
  retailHpp: number;
  shareableProfit: number;
  employeeShare30: number;
  alkahfiShare70: number;
}

export function calculateNightShiftProfitShare(
  transactions: any[],
  products: any[],
  branches: { name: string }[]
) {
  const matchBranch = (a: string, b: string) => {
    const la = (a || "").toLowerCase();
    const lb = (b || "").toLowerCase();
    if (la === lb) return true;
    if (lb.includes("prima") && la.includes("prima")) return true;
    if (lb.includes("regen") && la.includes("regen")) return true;
    if (lb.includes("melast") && la.includes("melast")) return true;
    if (lb.includes("buwek") && la.includes("buwek")) return true;
    return false;
  };

  const nightTrx = transactions.filter((t) => {
    if (t.payment_status !== "COMPLETED") return false;
    const d = new Date(t.created_at);
    return !isNaN(d.getTime()) && d.getHours() >= 19;
  });

  const computeTrxFinancials = (trx: any) => {
    const trxTotal = Number(trx.total_amount) || 0;
    let items: any[] = [];
    if (Array.isArray(trx.items)) {
      items = trx.items;
    } else if (typeof trx.items === "string") {
      try {
        const parsed = JSON.parse(trx.items);
        if (Array.isArray(parsed)) items = parsed;
      } catch {}
    }

    if (items.length === 0) {
      return { gross: trxTotal, hpp: 0, profit: trxTotal };
    }

    let sumHpp = 0;
    let sumItemRevenue = 0;
    for (const item of items) {
      const qty = Number(item.qty) || 1;
      const price = Number(item.harga ?? item.price) || 0;
      sumItemRevenue += price * qty;

      const matched = products.find(
        (p) =>
          String(p.id) === String(item.id) ||
          (p.name && item.name && p.name.toLowerCase() === String(item.name).toLowerCase())
      );
      const cat = String(item.category || matched?.category || "").toLowerCase();
      const itemName = String(item.name || "").toLowerCase();
      const isRetail =
        cat === "ritel" ||
        cat === "retail" ||
        itemName.includes("oli") ||
        itemName.includes("cairan") ||
        itemName.includes("pentil");

      if (isRetail) {
        const unitHpp = Number(item.hpp ?? matched?.hpp) || 0;
        sumHpp += unitHpp * qty;
      }
    }

    const effectiveGross = trxTotal > 0 ? trxTotal : sumItemRevenue;
    const profit = Math.max(0, effectiveGross - sumHpp);
    return { gross: effectiveGross, hpp: sumHpp, profit };
  };

  const byBranch: NightShiftBranchShare[] = branches.map((b) => {
    const branchTrx = nightTrx.filter((t) => matchBranch(t.branch_id || t.branch, b.name));
    let grossOmzet = 0;
    let retailHpp = 0;
    let shareableProfit = 0;

    for (const trx of branchTrx) {
      const f = computeTrxFinancials(trx);
      grossOmzet += f.gross;
      retailHpp += f.hpp;
      shareableProfit += f.profit;
    }

    const employeeShare30 = Math.round(shareableProfit * 0.3);
    const alkahfiShare70 = shareableProfit - employeeShare30;

    return {
      branchName: b.name,
      trxCount: branchTrx.length,
      grossOmzet,
      retailHpp,
      shareableProfit,
      employeeShare30,
      alkahfiShare70,
    };
  });

  const totals = byBranch.reduce(
    (acc, r) => ({
      trxCount: acc.trxCount + r.trxCount,
      grossOmzet: acc.grossOmzet + r.grossOmzet,
      retailHpp: acc.retailHpp + r.retailHpp,
      shareableProfit: acc.shareableProfit + r.shareableProfit,
      employeeShare30: acc.employeeShare30 + r.employeeShare30,
      alkahfiShare70: acc.alkahfiShare70 + r.alkahfiShare70,
    }),
    {
      trxCount: 0,
      grossOmzet: 0,
      retailHpp: 0,
      shareableProfit: 0,
      employeeShare30: 0,
      alkahfiShare70: 0,
    }
  );

  return { byBranch, totals };
}
