"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRightLeft,
  Download,
  Megaphone,
  MessageCircle,
  PackageCheck,
  Pencil,
  Plus,
  Save,
  Trash2,
  Warehouse,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface WarehouseItem {
  id: string;
  name: string;
  unit: string;
  centralStock: number;
  minStock: number;
  primaSent: number;
  regencySent: number;
  melastySent: number;
  buwekSent: number;
}

interface WarehouseMutation {
  id: string;
  date: string;
  type: "MASUK_GUDANG" | "DROP_OUTLET";
  itemName: string;
  qty: number;
  branch: string;
  note: string;
}

const DEFAULT_WAREHOUSE_ITEMS: WarehouseItem[] = [
  { id: "wh-nitro", name: "TABUNG NITROGEN CADANGAN", unit: "Tabung", centralStock: 10, minStock: 4, primaSent: 0, regencySent: 0, melastySent: 0, buwekSent: 0 },
  { id: "wh-olimatic", name: "OLIE MATIC", unit: "Botol", centralStock: 24, minStock: 6, primaSent: 0, regencySent: 0, melastySent: 0, buwekSent: 0 },
  { id: "wh-oliracing", name: "OLIE RACING", unit: "Botol", centralStock: 12, minStock: 4, primaSent: 0, regencySent: 0, melastySent: 0, buwekSent: 0 },
  { id: "wh-tubles", name: "CAIRAN TUBLESS", unit: "Botol", centralStock: 60, minStock: 15, primaSent: 0, regencySent: 0, melastySent: 0, buwekSent: 0 },
  { id: "wh-karet", name: "KARET TUBLESS", unit: "Pcs", centralStock: 200, minStock: 50, primaSent: 0, regencySent: 0, melastySent: 0, buwekSent: 0 },
  { id: "wh-spuyer", name: "SPUYER PENTIL", unit: "Pcs", centralStock: 50, minStock: 15, primaSent: 0, regencySent: 0, melastySent: 0, buwekSent: 0 },
  { id: "wh-lem", name: "LEM BAN", unit: "Kaleng", centralStock: 8, minStock: 2, primaSent: 0, regencySent: 0, melastySent: 0, buwekSent: 0 },
  { id: "wh-tutup", name: "TUTUP PENTIL", unit: "Pcs", centralStock: 500, minStock: 100, primaSent: 0, regencySent: 0, melastySent: 0, buwekSent: 0 },
];

export function WarehouseStockCard({
  branches,
}: {
  branches: { name: string }[];
}) {
  const [items, setItems] = useState<WarehouseItem[]>(DEFAULT_WAREHOUSE_ITEMS);
  const [mutations, setMutations] = useState<WarehouseMutation[]>([]);
  const [selectedItemId, setSelectedItemId] = useState(DEFAULT_WAREHOUSE_ITEMS[0].id);
  const [mutType, setMutType] = useState<"MASUK_GUDANG" | "DROP_OUTLET">("DROP_OUTLET");
  const [mutBranch, setMutBranch] = useState("Graha Prima");
  const [mutQty, setMutQty] = useState("1");
  const [mutNote, setMutNote] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemUnit, setNewItemUnit] = useState("Pcs");
  const [isSaving, setIsSaving] = useState(false);
  const [editItem, setEditItem] = useState<WarehouseItem | null>(null);
  const [editForm, setEditForm] = useState({ name: "", unit: "", centralStock: "0", minStock: "0" });
  const [deleteTarget, setDeleteTarget] = useState<WarehouseItem | null>(null);
  const [actionMsg, setActionMsg] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("alkahfi_warehouse_stock");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed.items)) setItems(parsed.items);
          if (Array.isArray(parsed.mutations)) setMutations(parsed.mutations);
        } catch {}
      }
    }

    (async () => {
      try {
        const { data, error } = await supabase
          .from("transactions")
          .select("*")
          .eq("payment_status", "SYSTEM_CONFIG_WAREHOUSE")
          .order("created_at", { ascending: false })
          .limit(1);
        if (data && !error && data.length > 0 && data[0].snapshot_url) {
          const parsed = JSON.parse(data[0].snapshot_url);
          if (Array.isArray(parsed.items)) setItems(parsed.items);
          if (Array.isArray(parsed.mutations)) setMutations(parsed.mutations);
          if (typeof window !== "undefined") {
            localStorage.setItem("alkahfi_warehouse_stock", data[0].snapshot_url);
          }
        }
      } catch {}
    })();
  }, []);

  const persistWarehouse = async (nextItems: WarehouseItem[], nextMutations: WarehouseMutation[]) => {
    setItems(nextItems);
    setMutations(nextMutations);
    const jsonStr = JSON.stringify({ items: nextItems, mutations: nextMutations });
    if (typeof window !== "undefined") {
      localStorage.setItem("alkahfi_warehouse_stock", jsonStr);
    }
    setIsSaving(true);
    try {
      await supabase.from("transactions").insert({
        total_amount: 0,
        payment_status: "SYSTEM_CONFIG_WAREHOUSE",
        payment_method: "WAREHOUSE_CONFIG",
        snapshot_url: jsonStr,
        branch_id: "GUDANG_PUSAT",
      });
    } catch {}
    setIsSaving(false);
  };

  const handleRecordMutation = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(mutQty) || 0;
    if (qty <= 0) return;

    const targetItem = items.find((i) => i.id === selectedItemId);
    if (!targetItem) return;

    const nextItems = items.map((it) => {
      if (it.id !== selectedItemId) return it;
      if (mutType === "MASUK_GUDANG") {
        return { ...it, centralStock: it.centralStock + qty };
      }
      const lowerBr = mutBranch.toLowerCase();
      return {
        ...it,
        centralStock: Math.max(0, it.centralStock - qty),
        primaSent: lowerBr.includes("prima") ? it.primaSent + qty : it.primaSent,
        regencySent: lowerBr.includes("regen") ? it.regencySent + qty : it.regencySent,
        melastySent: lowerBr.includes("melast") ? it.melastySent + qty : it.melastySent,
        buwekSent: lowerBr.includes("buwek") ? it.buwekSent + qty : it.buwekSent,
      };
    });

    const newMut: WarehouseMutation = {
      id: `mut-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      type: mutType,
      itemName: targetItem.name,
      qty,
      branch: mutType === "MASUK_GUDANG" ? "Gudang Pusat" : mutBranch,
      note: mutNote.trim(),
    };

    const nextMutations = [newMut, ...mutations].slice(0, 100);
    setMutNote("");
    await persistWarehouse(nextItems, nextMutations);
  };

  const handleAddWarehouseItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const newItem: WarehouseItem = {
      id: `wh-${Date.now()}`,
      name: newItemName.trim().toUpperCase(),
      unit: newItemUnit.trim() || "Pcs",
      centralStock: 0,
      minStock: 5,
      primaSent: 0,
      regencySent: 0,
      melastySent: 0,
      buwekSent: 0,
    };
    const next = [...items, newItem];
    setNewItemName("");
    await persistWarehouse(next, mutations);
  };

  // --- EDIT & HAPUS ITEM GUDANG PUSAT ---
  const openEditItem = (it: WarehouseItem) => {
    setEditItem(it);
    setEditForm({
      name: it.name,
      unit: it.unit,
      centralStock: String(it.centralStock),
      minStock: String(it.minStock),
    });
  };

  const handleSaveEditItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    const name = editForm.name.trim().toUpperCase();
    if (!name) {
      setActionMsg({ msg: "Nama material tidak boleh kosong.", type: "error" });
      return;
    }
    const nextItems = items.map((it) =>
      it.id === editItem.id
        ? {
            ...it,
            name,
            unit: editForm.unit.trim() || it.unit,
            centralStock: Math.max(0, Number(editForm.centralStock) || 0),
            minStock: Math.max(0, Number(editForm.minStock) || 0),
          }
        : it
    );
    await persistWarehouse(nextItems, mutations);
    setEditItem(null);
    setActionMsg({ msg: `Item "${name}" berhasil diperbarui.`, type: "success" });
  };

  const handleDeleteItem = async () => {
    if (!deleteTarget) return;
    const nextItems = items.filter((it) => it.id !== deleteTarget.id);
    await persistWarehouse(nextItems, mutations);
    if (selectedItemId === deleteTarget.id) {
      setSelectedItemId(nextItems[0]?.id || "");
    }
    setActionMsg({ msg: `Item "${deleteTarget.name}" dihapus dari gudang pusat.`, type: "success" });
    setDeleteTarget(null);
  };

  // Notifikasi aksi auto-hilang setelah 4 detik
  useEffect(() => {
    if (!actionMsg) return;
    const timer = setTimeout(() => setActionMsg(null), 4000);
    return () => clearTimeout(timer);
  }, [actionMsg]);

  const handleDownloadExcel = () => {
    const rowsHtml = items
      .map(
        (it, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td style="font-weight:bold;">${it.name}</td>
        <td style="text-align:center;">${it.unit}</td>
        <td style="text-align:right;font-weight:bold;">${it.centralStock}</td>
        <td style="text-align:right;">${it.primaSent}</td>
        <td style="text-align:right;">${it.regencySent}</td>
        <td style="text-align:right;">${it.melastySent}</td>
        <td style="text-align:right;">${it.buwekSent}</td>
        <td style="text-align:center;">${it.centralStock <= it.minStock ? "RESTOK" : "AMAN"}</td>
      </tr>`
      )
      .join("");

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8" />
      <style>
        body { font-family: Calibri, Arial, sans-serif; font-size: 10pt; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #334155; padding: 5px 7px; white-space: nowrap; }
        th { background: #0f172a; color: #ffffff; font-weight: bold; text-align: center; }
      </style></head>
      <body>
        <table>
          <tr><td colspan="9" style="font-size:13pt;font-weight:bold;border:none;">MONITORING STOCK GUDANG PUSAT &amp; MUTASI DROP KE 4 OUTLET AL-KAHFI</td></tr>
          <tr>
            <th>NO</th><th>NAMA BARANG / MATERIAL</th><th>SATUAN</th><th>STOK GUDANG PUSAT</th>
            <th>DROP GRAHA PRIMA</th><th>DROP REGENSI</th><th>DROP GRAHA MELASTI</th><th>DROP KP BUWEK</th><th>STATUS</th>
          </tr>
          ${rowsHtml}
        </table>
      </body></html>`;

    const blob = new Blob(["\uFEFF" + html], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Monitoring_Stok_Gudang_AlKahfi_${new Date().toISOString().slice(0, 10)}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden mt-6">
      <div className="p-5 border-b bg-slate-50/80 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
        <div>
          <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
            <Warehouse size={19} className="text-blue-700 shrink-0" />
            <span>Monitoring Stok Gudang Pusat &amp; Mutasi Drop ke Cabang</span>
          </h3>
          <p className="text-xs text-gray-600 mt-0.5 font-medium">
            Catat stok masuk gudang pusat dari supplier dan distribusi/drop material ke 4 outlet (Monthly Report #2).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isSaving && <span className="text-xs font-bold text-blue-600">Menyimpan...</span>}
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm cursor-pointer"
          >
            <Download size={14} />
            <span>Download Excel Gudang</span>
          </button>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Form Mutasi Masuk / Drop */}
        <form onSubmit={handleRecordMutation} className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
          <div className="lg:col-span-2">
            <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Item Material</label>
            <select
              value={selectedItemId}
              onChange={(e) => setSelectedItemId(e.target.value)}
              className="w-full px-2.5 py-2 text-xs font-bold border border-gray-300 rounded-lg bg-white"
            >
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} (Sisa: {it.centralStock} {it.unit})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Jenis Mutasi</label>
            <select
              value={mutType}
              onChange={(e) => setMutType(e.target.value as any)}
              className="w-full px-2.5 py-2 text-xs font-bold border border-gray-300 rounded-lg bg-white"
            >
              <option value="DROP_OUTLET">Drop ke Outlet</option>
              <option value="MASUK_GUDANG">Masuk Gudang (Restok)</option>
            </select>
          </div>
          {mutType === "DROP_OUTLET" ? (
            <div>
              <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Cabang Tujuan</label>
              <select
                value={mutBranch}
                onChange={(e) => setMutBranch(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-bold border border-gray-300 rounded-lg bg-white"
              >
                {branches.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Tujuan</label>
              <input type="text" disabled value="Gudang Pusat" className="w-full px-2.5 py-2 text-xs font-bold border border-gray-200 rounded-lg bg-gray-100" />
            </div>
          )}
          <div>
            <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Qty</label>
            <input
              type="number"
              min="1"
              value={mutQty}
              onChange={(e) => setMutQty(e.target.value)}
              className="w-full px-2.5 py-2 text-xs font-black border border-gray-300 rounded-lg bg-white"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowRightLeft size={14} />
            <span>Catat Mutasi</span>
          </button>
        </form>

        {actionMsg && (
          <div
            className={`mx-1 px-3.5 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-2 ${
              actionMsg.type === "error"
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
          >
            <span>{actionMsg.msg}</span>
            <button
              type="button"
              onClick={() => setActionMsg(null)}
              className="ml-auto opacity-60 hover:opacity-100 cursor-pointer"
              title="Tutup notifikasi"
            >
              <X size={13} />
            </button>
          </div>
        )}

        {/* Tabel Stok Gudang vs Drop Outlet */}
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-white font-extrabold text-[10px] uppercase">
                <th className="px-3 py-2.5">Material Gudang</th>
                <th className="px-3 py-2.5 text-center">Satuan</th>
                <th className="px-3 py-2.5 text-right bg-blue-900">Stok Gudang Pusat</th>
                <th className="px-3 py-2.5 text-right">Drop Graha Prima</th>
                <th className="px-3 py-2.5 text-right">Drop Regensi</th>
                <th className="px-3 py-2.5 text-right">Drop Melasti</th>
                <th className="px-3 py-2.5 text-right">Drop Buwek</th>
                <th className="px-3 py-2.5 text-center">Status</th>
                <th className="px-3 py-2.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((it) => {
                const isLow = it.centralStock <= it.minStock;
                return (
                  <tr key={it.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-extrabold text-gray-900">{it.name}</td>
                    <td className="px-3 py-2.5 text-center text-gray-600 font-semibold">{it.unit}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-black text-blue-700 bg-blue-50/40">
                      {it.centralStock}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono">{it.primaSent}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{it.regencySent}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{it.melastySent}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{it.buwekSent}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          isLow ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {isLow ? "Perlu Restok" : "Aman"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditItem(it)}
                          title={`Edit ${it.name}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 font-bold text-[11px] cursor-pointer"
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(it)}
                          title={`Hapus ${it.name}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 font-bold text-[11px] cursor-pointer"
                        >
                          <Trash2 size={12} /> Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Tambah Item Gudang + Log Mutasi */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={handleAddWarehouseItem} className="flex items-center gap-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
            <input
              type="text"
              placeholder="Tambah item gudang baru..."
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              className="flex-1 px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-white"
            />
            <input
              type="text"
              placeholder="Satuan"
              value={newItemUnit}
              onChange={(e) => setNewItemUnit(e.target.value)}
              className="w-20 px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-white text-center"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-black text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              <Plus size={13} />
              <span>Tambah</span>
            </button>
          </form>

          <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 max-h-32 overflow-y-auto space-y-1.5">
            <div className="text-[10px] font-extrabold uppercase text-gray-600">
              Riwayat Mutasi Terbaru ({mutations.length})
            </div>
            {mutations.slice(0, 8).map((m) => (
              <div key={m.id} className="text-xs flex justify-between items-center bg-white px-2.5 py-1 rounded border border-gray-100">
                <span>
                  <b className={m.type === "MASUK_GUDANG" ? "text-emerald-700" : "text-blue-700"}>
                    {m.type === "MASUK_GUDANG" ? "+MASUK" : "→DROP"}
                  </b>{" "}
                  {m.itemName} ({m.qty}) • {m.branch}
                </span>
                <span className="text-[10px] text-gray-500">{m.date}</span>
              </div>
            ))}
            {mutations.length === 0 && (
              <p className="text-xs text-gray-500">Belum ada riwayat mutasi gudang.</p>
            )}
          </div>
        </div>
      </div>

      {/* MODAL EDIT ITEM GUDANG PUSAT */}
      {editItem && (
        <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditItem}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-gray-200 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-base text-gray-900">Edit Item Gudang Pusat</h3>
              <button
                type="button"
                onClick={() => setEditItem(null)}
                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg cursor-pointer"
                title="Tutup"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="block text-[11px] font-extrabold text-gray-700 uppercase mb-1">Nama Material</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-bold border-2 border-gray-300 rounded-lg outline-none focus:border-blue-500 bg-white text-gray-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-gray-700 uppercase mb-1">Satuan</label>
                  <input
                    type="text"
                    value={editForm.unit}
                    onChange={(e) => setEditForm({ ...editForm, unit: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-bold border-2 border-gray-300 rounded-lg outline-none focus:border-blue-500 bg-white text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-gray-700 uppercase mb-1">Stok Gudang Pusat</label>
                  <input
                    type="number"
                    min="0"
                    value={editForm.centralStock}
                    onChange={(e) => setEditForm({ ...editForm, centralStock: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-black border-2 border-gray-300 rounded-lg outline-none focus:border-blue-500 bg-white text-gray-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-gray-700 uppercase mb-1">Min. Stok (Batas Restok)</label>
                <input
                  type="number"
                  min="0"
                  value={editForm.minStock}
                  onChange={(e) => setEditForm({ ...editForm, minStock: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-bold border-2 border-gray-300 rounded-lg outline-none focus:border-blue-500 bg-white text-gray-900"
                />
                <p className="text-[10px] text-gray-500 mt-1">
                  Status akan menjadi "Perlu Restok" bila stok gudang pusat ≤ batas ini.
                </p>
              </div>
            </div>
            <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditItem(null)}
                disabled={isSaving}
                className="px-4 py-2 font-bold text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg text-sm cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg text-sm cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Save size={14} /> {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS ITEM GUDANG PUSAT */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-gray-200 overflow-hidden">
            <div className="p-5 flex items-start gap-3">
              <div className="p-2.5 bg-red-100 text-red-600 rounded-xl shrink-0">
                <Trash2 size={20} />
              </div>
              <div className="min-w-0">
                <h3 className="font-extrabold text-lg text-gray-900">Hapus Item Gudang?</h3>
                <p className="text-sm text-gray-600 mt-1 break-words">
                  <b>{deleteTarget.name}</b> ({deleteTarget.centralStock} {deleteTarget.unit}) akan dihapus dari daftar gudang pusat.
                  Riwayat mutasi yang sudah tercatat tidak ikut terhapus.
                </p>
              </div>
            </div>
            <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isSaving}
                className="px-4 py-2 font-bold text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg text-sm cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteItem}
                disabled={isSaving}
                className="px-4 py-2 font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg text-sm cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Trash2 size={14} /> {isSaving ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface MarketingCampaign {
  id: string;
  month: string;
  title: string;
  channel: string;
  cost: number;
  reachCount: number;
  notes: string;
}

export function MarketingCampaignCard({
  customers,
}: {
  customers: any[];
}) {
  const now = new Date();
  const curMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const [promoTemplate, setPromoTemplate] = useState(
    "Halo Kak! Ban kendaraan sudah waktunya cek tekanan Nitrogen di Outlet Al-Kahfi. Tunjukkan pesan ini untuk GRATIS Cek Bocor & dapatkan +10 Poin Loyalti!"
  );
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([]);
  const [campTitle, setCampTitle] = useState("");
  const [campChannel, setCampChannel] = useState("WhatsApp Broadcast");
  const [campCost, setCampCost] = useState("");
  const [campReach, setCampReach] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("alkahfi_marketing_campaigns");
      if (saved) {
        try {
          setCampaigns(JSON.parse(saved));
        } catch {}
      }
    }
    (async () => {
      try {
        const { data, error } = await supabase
          .from("transactions")
          .select("*")
          .eq("payment_status", "SYSTEM_CONFIG_MARKETING")
          .order("created_at", { ascending: false })
          .limit(1);
        if (data && !error && data.length > 0 && data[0].snapshot_url) {
          const parsed = JSON.parse(data[0].snapshot_url);
          if (Array.isArray(parsed)) {
            setCampaigns(parsed);
            if (typeof window !== "undefined") {
              localStorage.setItem("alkahfi_marketing_campaigns", data[0].snapshot_url);
            }
          }
        }
      } catch {}
    })();
  }, []);

  const persistCampaigns = async (next: MarketingCampaign[]) => {
    setCampaigns(next);
    const jsonStr = JSON.stringify(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("alkahfi_marketing_campaigns", jsonStr);
    }
    try {
      await supabase.from("transactions").insert({
        total_amount: 0,
        payment_status: "SYSTEM_CONFIG_MARKETING",
        payment_method: "MARKETING_CONFIG",
        snapshot_url: jsonStr,
        branch_id: "MARKETING",
      });
    } catch {}
  };

  const handleAddCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campTitle.trim()) return;
    const item: MarketingCampaign = {
      id: `mkt-${Date.now()}`,
      month: curMonth,
      title: campTitle.trim(),
      channel: campChannel,
      cost: Number(campCost) || 0,
      reachCount: Number(campReach) || 0,
      notes: "",
    };
    setCampTitle("");
    setCampCost("");
    setCampReach("");
    await persistCampaigns([item, ...campaigns]);
  };

  const handleDeleteCampaign = async (id: string) => {
    await persistCampaigns(campaigns.filter((c) => c.id !== id));
  };

  const formatWaUrl = (cust: any) => {
    const raw = String(cust.phone || "").replace(/\D/g, "");
    const normalized = raw.startsWith("0") ? `62${raw.slice(1)}` : raw.startsWith("62") ? raw : `62${raw}`;
    const msg = `${promoTemplate}\n\nPlat: ${cust.plat || "-"} | Poin Anda: ${cust.poin || 0} pts`;
    return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`;
  };

  const customersWithPhone = useMemo(
    () => (customers || []).filter((c) => String(c.phone || "").replace(/\D/g, "").length >= 8),
    [customers]
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden mt-6">
      <div className="p-5 border-b bg-gradient-to-r from-emerald-900 to-teal-800 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-extrabold text-base flex items-center gap-2">
            <Megaphone size={18} className="text-yellow-300 shrink-0" />
            <span>Modul Marketing &amp; Broadcast Promo WhatsApp</span>
          </h3>
          <p className="text-xs text-emerald-100 mt-0.5">
            Kirim promo ke pelanggan loyalti lewat WhatsApp 1-klik dan catat program/biaya marketing bulanan (Monthly Report #4).
          </p>
        </div>
        <span className="text-[11px] font-black px-3 py-1 rounded-full bg-yellow-400 text-emerald-950 shrink-0 self-start sm:self-auto">
          {customersWithPhone.length} Kontak WA Siap
        </span>
      </div>

      <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Promo WhatsApp Blast */}
        <div className="space-y-3 border border-gray-200 rounded-xl p-4 bg-slate-50/60">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-gray-800 uppercase">Template Pesan Promo WhatsApp</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setPromoTemplate(
                    "Halo Kak! Ban kendaraan sudah waktunya cek tekanan Nitrogen di Outlet Al-Kahfi. Tunjukkan pesan ini untuk GRATIS Cek Bocor & dapatkan +10 Poin Loyalti!"
                  )
                }
                className="text-[10px] font-bold px-2 py-1 bg-white border border-gray-300 rounded-md hover:bg-gray-100 cursor-pointer"
              >
                Promo Cek Bocor
              </button>
              <button
                type="button"
                onClick={() =>
                  setPromoTemplate(
                    "Promo Spesial Al-Kahfi! Ganti Oli Mesin + Isi Nitrogen Full langsung dapat Diskon & Double Poin Loyalti. Kunjungi cabang Al-Kahfi terdekat hari ini!"
                  )
                }
                className="text-[10px] font-bold px-2 py-1 bg-white border border-gray-300 rounded-md hover:bg-gray-100 cursor-pointer"
              >
                Promo Oli
              </button>
            </div>
          </div>
          <textarea
            rows={3}
            value={promoTemplate}
            onChange={(e) => setPromoTemplate(e.target.value)}
            className="w-full p-2.5 text-xs border border-gray-300 rounded-lg bg-white outline-none focus:border-emerald-500"
          />

          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            {customersWithPhone.map((c, idx) => (
              <div
                key={c.id || idx}
                className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-gray-200 text-xs"
              >
                <div>
                  <span className="font-mono font-extrabold text-gray-900">{c.plat}</span>
                  <span className="text-gray-500 ml-2">{c.phone} • {c.poin || 0} pts</span>
                </div>
                <a
                  href={formatWaUrl(c)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-bold text-[11px]"
                >
                  <MessageCircle size={12} />
                  <span>Kirim WA</span>
                </a>
              </div>
            ))}
            {customersWithPhone.length === 0 && (
              <p className="text-xs text-gray-500 text-center py-3">Belum ada nomor WhatsApp pelanggan di CRM.</p>
            )}
          </div>
        </div>

        {/* Log Program & Biaya Marketing Bulanan */}
        <div className="space-y-3 border border-gray-200 rounded-xl p-4 bg-slate-50/60">
          <span className="text-xs font-extrabold text-gray-800 uppercase block">
            Log Program &amp; Biaya Marketing Bulanan
          </span>
          <form onSubmit={handleAddCampaign} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Nama program (misal: Spanduk / Promo Oli)"
              value={campTitle}
              onChange={(e) => setCampTitle(e.target.value)}
              className="sm:col-span-2 px-2.5 py-2 text-xs border border-gray-300 rounded-lg bg-white"
            />
            <select
              value={campChannel}
              onChange={(e) => setCampChannel(e.target.value)}
              className="px-2.5 py-2 text-xs border border-gray-300 rounded-lg bg-white font-semibold"
            >
              <option value="WhatsApp Broadcast">WhatsApp Broadcast</option>
              <option value="Banner / Spanduk Outlet">Banner / Spanduk Outlet</option>
              <option value="Promo Diskon / Reward">Promo Diskon / Reward</option>
              <option value="Media Sosial / Reels">Media Sosial / Reels</option>
            </select>
            <input
              type="number"
              placeholder="Biaya (Rp)"
              value={campCost}
              onChange={(e) => setCampCost(e.target.value)}
              className="px-2.5 py-2 text-xs border border-gray-300 rounded-lg bg-white"
            />
            <input
              type="number"
              placeholder="Jangkauan / Pelanggan"
              value={campReach}
              onChange={(e) => setCampReach(e.target.value)}
              className="px-2.5 py-2 text-xs border border-gray-300 rounded-lg bg-white"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-slate-900 hover:bg-black text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus size={13} />
              <span>Catat Program</span>
            </button>
          </form>

          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
            {campaigns.map((c) => (
              <div key={c.id} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-gray-200 text-xs">
                <div>
                  <div className="font-extrabold text-gray-900">{c.title}</div>
                  <div className="text-gray-500 text-[11px]">
                    {c.month} • {c.channel} • Jangkauan: {c.reachCount} org
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-blue-700">
                    Rp {Number(c.cost || 0).toLocaleString("id-ID")}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteCampaign(c.id)}
                    className="p-1 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
            {campaigns.length === 0 && (
              <p className="text-xs text-gray-500 text-center py-3">Belum ada program marketing tercatat.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
