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
