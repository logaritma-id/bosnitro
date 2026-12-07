"use client";

import React, { useEffect, useState } from "react";
import { CheckSquare, ClipboardList, Plus, Receipt, Trash2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

const PRESET_SPV_ITEMS = [
  "TOKEN LISTRIK",
  "AIR GALON & KEBERSIHAN",
  "IURAN RT / KEAMANAN",
  "RETRIBUSI PAM",
  "OLIE MATIC / RACING",
  "CAIRAN TUBLESS",
  "KARET TUBLESS",
  "SPUYER PENTIL",
  "LEM BAN",
  "ENTERTAIN OPERATOR",
  "SERVICE MOTOR",
  "PULSA OPERASIONAL",
  "KONSUMSI RAPAT BULANAN",
  "LAINNYA (KETIK MANUAL)",
];

const CHECKLIST_TEMPLATES = [
  "Mesin Nitrogen & Kompresor berfungsi normal",
  "Kebersihan area outlet & rak barang terjaga",
  "Stok Cairan Tubless & Karet tambal mencukupi",
  "Stok Oli mesin & aksesoris aman",
  "Tablet kasir, printer struk & jaringan internet aktif",
  "Kamera / CCTV outlet menyala normal",
];

export function SpvExpenseChecklistModal({
  isOpen,
  onClose,
  spvName,
  defaultBranch,
  branches,
}: {
  isOpen: boolean;
  onClose: () => void;
  spvName: string;
  defaultBranch: string;
  branches: { name: string }[];
}) {
  const [tab, setTab] = useState<"expense" | "checklist">("expense");
  const todayStr = new Date().toISOString().slice(0, 10);

  // Expense states
  const [expDate, setExpDate] = useState(todayStr);
  const [expBranch, setExpBranch] = useState(defaultBranch || "Graha Prima");
  const [expPreset, setExpPreset] = useState("TOKEN LISTRIK");
  const [expCustomName, setExpCustomName] = useState("");
  const [expQty, setExpQty] = useState("1");
  const [expAmount, setExpAmount] = useState("");
  const [expNote, setExpNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Checklist states
  const [chkBranch, setChkBranch] = useState(defaultBranch || "Graha Prima");
  const [chkChecks, setChkChecks] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(CHECKLIST_TEMPLATES.map((t) => [t, true]))
  );
  const [chkNote, setChkNote] = useState("");

  // Recent SPV records
  const [recentExpenses, setRecentExpenses] = useState<any[]>([]);
  const [recentChecklists, setRecentChecklists] = useState<any[]>([]);

  const loadRecentSpvRecords = async () => {
    try {
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .in("payment_status", ["SPV_EXPENSE", "SPV_CHECKLIST"])
        .order("created_at", { ascending: false })
        .limit(40);
      if (data && !error) {
        setRecentExpenses(data.filter((d: any) => d.payment_status === "SPV_EXPENSE"));
        setRecentChecklists(data.filter((d: any) => d.payment_status === "SPV_CHECKLIST"));
      }
    } catch {}
  };

  useEffect(() => {
    if (isOpen) {
      setExpBranch(defaultBranch || "Graha Prima");
      setChkBranch(defaultBranch || "Graha Prima");
      loadRecentSpvRecords();
    }
  }, [isOpen, defaultBranch]);

  if (!isOpen) return null;

  const branchOptions = [
    ...(branches?.length ? branches.map((b) => b.name) : ["Graha Prima", "Regency", "Graha Melasty", "Buwek"]),
    "Umum / Pusat",
  ];

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName =
      expPreset === "LAINNYA (KETIK MANUAL)" ? expCustomName.trim().toUpperCase() : expPreset;
    const amount = Number(expAmount) || 0;
    if (!finalName || amount <= 0) {
      alert("Lengkapi nama item pengeluaran dan nominal Rp!");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        itemName: finalName,
        qty: expQty.trim() || "1",
        amount,
        date: expDate,
        note: expNote.trim(),
        spvName,
      };
      const createdAtIso = new Date(`${expDate}T12:00:00+07:00`).toISOString();
      const { error } = await supabase.from("transactions").insert({
        total_amount: amount,
        payment_status: "SPV_EXPENSE",
        payment_method: JSON.stringify(payload),
        branch_id: expBranch,
        created_at: createdAtIso,
      });
      if (error) throw error;

      try {
        const ch = new BroadcastChannel("pos_demo_channel");
        ch.postMessage({ type: "DB_UPDATE", payload: { entity: "transactions" } });
        ch.close();
      } catch {}

      setExpAmount("");
      setExpNote("");
      setExpCustomName("");
      await loadRecentSpvRecords();
      alert(`✅ Pengeluaran "${finalName}" Rp ${amount.toLocaleString("id-ID")} (${expBranch}) tersimpan & otomatis masuk ke Laporan Keuangan Owner!`);
    } catch (err: any) {
      alert("Gagal menyimpan pengeluaran SPV: " + (err?.message || "Error"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm("Hapus catatan pengeluaran SPV ini?")) return;
    try {
      await supabase.from("transactions").delete().eq("id", id);
      setRecentExpenses((prev) => prev.filter((x) => x.id !== id));
    } catch {}
  };

  const handleSaveChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const checkedCount = Object.values(chkChecks).filter(Boolean).length;
      const payload = {
        branch: chkBranch,
        spvName,
        date: todayStr,
        passedCount: checkedCount,
        totalCount: CHECKLIST_TEMPLATES.length,
        items: chkChecks,
        note: chkNote.trim(),
      };
      const { error } = await supabase.from("transactions").insert({
        total_amount: 0,
        payment_status: "SPV_CHECKLIST",
        payment_method: JSON.stringify(payload),
        branch_id: chkBranch,
      });
      if (error) throw error;

      setChkNote("");
      await loadRecentSpvRecords();
      alert(`✅ Ceklist harian outlet ${chkBranch} (${checkedCount}/${CHECKLIST_TEMPLATES.length} OK) berhasil dikirim ke Owner!`);
    } catch (err: any) {
      alert("Gagal menyimpan ceklist: " + (err?.message || "Error"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-500/20 text-emerald-300 rounded-xl">
              <ClipboardList size={22} />
            </div>
            <div>
              <h2 className="font-black text-base sm:text-lg leading-tight">
                Menu Pengeluaran &amp; Ceklist Harian SPV
              </h2>
              <p className="text-xs text-slate-300 font-medium">
                Supervisor: <b>{spvName}</b> • Otomatis sinkron ke P&amp;L Owner
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-6 pt-3 pb-2 bg-slate-50 border-b flex space-x-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab("expense")}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
              tab === "expense"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
            }`}
          >
            <Receipt size={16} />
            <span>Input Pengeluaran / Nota</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("checklist")}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
              tab === "checklist"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
            }`}
          >
            <CheckSquare size={16} />
            <span>Ceklist Harian Outlet</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {tab === "expense" ? (
            <>
              <form onSubmit={handleSaveExpense} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Tanggal</label>
                    <input
                      type="date"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-bold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Outlet / Cabang</label>
                    <select
                      value={expBranch}
                      onChange={(e) => setExpBranch(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-bold bg-white"
                    >
                      {branchOptions.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Item Pengeluaran / Material</label>
                  <select
                    value={expPreset}
                    onChange={(e) => setExpPreset(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-bold bg-white"
                  >
                    {PRESET_SPV_ITEMS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                {expPreset === "LAINNYA (KETIK MANUAL)" && (
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Nama Item Pengeluaran</label>
                    <input
                      type="text"
                      placeholder="Misal: LAMPU / SENTER / BENSIN"
                      value={expCustomName}
                      onChange={(e) => setExpCustomName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-bold bg-white"
                    />
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Qty</label>
                    <input
                      type="text"
                      value={expQty}
                      onChange={(e) => setExpQty(e.target.value)}
                      placeholder="1"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-bold bg-white text-center"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-700 mb-1">Nominal (Rp)</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      placeholder="Contoh: 54000"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-black bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Keterangan / Catatan Nota (Opsional)</label>
                  <input
                    type="text"
                    value={expNote}
                    onChange={(e) => setExpNote(e.target.value)}
                    placeholder="Misal: Beli token listrik tgl 7 / lem ban 2 pcs"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black text-sm flex items-center justify-center space-x-2 shadow-md cursor-pointer disabled:opacity-50"
                >
                  <Plus size={18} />
                  <span>{isSaving ? "Menyimpan..." : "SIMPAN PENGELUARAN KE SISTEM OWNER"}</span>
                </button>
              </form>

              {/* Riwayat Input SPV */}
              <div>
                <h3 className="text-xs font-extrabold text-gray-700 uppercase mb-2">
                  Riwayat Input Pengeluaran SPV Terbaru ({recentExpenses.length})
                </h3>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {recentExpenses.map((row) => {
                    let parsed: any = {};
                    try {
                      parsed = JSON.parse(row.payment_method || "{}");
                    } catch {}
                    return (
                      <div
                        key={row.id}
                        className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-xl text-xs"
                      >
                        <div>
                          <div className="font-extrabold text-gray-900">
                            {parsed.itemName || "Pengeluaran"} ({parsed.qty || 1})
                          </div>
                          <div className="text-gray-500 font-semibold">
                            {row.branch_id} • {parsed.date || String(row.created_at).slice(0, 10)}
                            {parsed.note ? ` • ${parsed.note}` : ""}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="font-black text-rose-600">
                            Rp {Number(row.total_amount || 0).toLocaleString("id-ID")}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(row.id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                            title="Hapus"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {recentExpenses.length === 0 && (
                    <p className="text-xs text-gray-500 text-center py-4">Belum ada catatan pengeluaran SPV.</p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              <form onSubmit={handleSaveChecklist} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Cabang yang Dicek</label>
                  <select
                    value={chkBranch}
                    onChange={(e) => setChkBranch(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-bold bg-white"
                  >
                    {branchOptions.filter((b) => b !== "Umum / Pusat").map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-700">Ceklist Kondisi Outlet</label>
                  {CHECKLIST_TEMPLATES.map((tpl) => (
                    <label
                      key={tpl}
                      className="flex items-center space-x-2.5 p-2.5 bg-white border border-gray-200 rounded-xl cursor-pointer hover:bg-emerald-50/40"
                    >
                      <input
                        type="checkbox"
                        checked={!!chkChecks[tpl]}
                        onChange={(e) =>
                          setChkChecks((prev) => ({ ...prev, [tpl]: e.target.checked }))
                        }
                        className="w-4 h-4 accent-emerald-600"
                      />
                      <span className="text-xs font-semibold text-gray-800">{tpl}</span>
                    </label>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Catatan Temuan Lapangan (Opsional)</label>
                  <input
                    type="text"
                    value={chkNote}
                    onChange={(e) => setChkNote(e.target.value)}
                    placeholder="Misal: Karet tambal tinggal 1 pack, perlu drop besok"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-sm flex items-center justify-center space-x-2 shadow-md cursor-pointer disabled:opacity-50"
                >
                  <CheckSquare size={18} />
                  <span>{isSaving ? "Mengirim..." : "KIRIM CEKLIST HARIAN KE OWNER"}</span>
                </button>
              </form>

              <div>
                <h3 className="text-xs font-extrabold text-gray-700 uppercase mb-2">
                  Riwayat Ceklist SPV ({recentChecklists.length})
                </h3>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {recentChecklists.map((row) => {
                    let parsed: any = {};
                    try {
                      parsed = JSON.parse(row.payment_method || "{}");
                    } catch {}
                    return (
                      <div key={row.id} className="p-2.5 bg-white border border-gray-200 rounded-xl text-xs flex justify-between items-center">
                        <div>
                          <div className="font-bold text-gray-900">
                            {row.branch_id} • {parsed.passedCount ?? 0}/{parsed.totalCount ?? 6} OK
                          </div>
                          <div className="text-gray-500">
                            {parsed.date || String(row.created_at).slice(0, 10)} • SPV: {parsed.spvName || "-"}
                            {parsed.note ? ` • ${parsed.note}` : ""}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[10px]">
                          Terkirim
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
