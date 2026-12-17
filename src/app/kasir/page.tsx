"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { uploadSnapshot } from "@/lib/cloudinary";
import { printReceipt, printTestPage, connectPrinter, activePrinterDevice, getPrinterDiagnostics } from "@/lib/print";
import { Camera, Printer, ShoppingCart, Info, ScanLine, User, MapPin, Wifi, Bluetooth, Plus, Minus, Trash2, XCircle, RefreshCcw, Video, ChevronLeft, ChevronRight, Wrench, CheckCircle, Lock, Unlock, LogOut, ClipboardList } from "lucide-react";

import { getProducts, saveProducts, ensureOfficialProducts, getOperators, saveOperators, ensureOfficialOperators, getBranches, saveBranches, getCustomers, saveCustomers } from "@/lib/localDb";
import { SpvExpenseChecklistModal } from "@/components/SpvExpenseChecklistModal";
import LivePlayer from "@/components/CCTV/LivePlayer";
import { cctvConfigured } from "@/lib/cctv";
import { captureTransactionProof } from "@/lib/cctv-proof";

type Product = {
  id: string | number;
  name: string;
  harga: number;
  img?: string;
  category?: string;
  barcode?: string;
};

export default function KasirPage() {
  const [activeTab, setActiveTab] = useState<"nitrogen" | "retail">("nitrogen");
  const [cart, setCart] = useState<(Product & { qty: number })[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [showLiveCctv, setShowLiveCctv] = useState(false);
  const cctvVideoRef = useRef<HTMLVideoElement | null>(null);
  const [barcodeInput, setBarcodeInput] = useState("");
  
  // Mobile View State
  const [mobileView, setMobileView] = useState<"products" | "cart">("products");
  
  // Auth & Shift States
  const [appState, setAppState] = useState<"login" | "open_shift" | "pos" | "close_shift">("login");
  const [operator, setOperator] = useState<{name: string, id: string, role?: string} | null>(null);
  const [operatorsList, setOperatorsList] = useState<any[]>([]);
  const [branchesList, setBranchesList] = useState<any[]>([]);
  const [selectedOperatorId, setSelectedOperatorId] = useState<string>("");
  const [selectedRollingBranch, setSelectedRollingBranch] = useState<string>("");
  const [shiftRole, setShiftRole] = useState<"Operator" | "Operator Pengganti (Rolling)" | "Supervisor">("Operator");
  const [pinInput, setPinInput] = useState("");
  const [startingCash, setStartingCash] = useState(0);
  const [actualEndingCash, setActualEndingCash] = useState(0);
  const [startingPsi, setStartingPsi] = useState<number>(0);
  const [endingPsi, setEndingPsi] = useState<number>(0);
  const [shiftStats, setShiftStats] = useState({ cash: 0, qris: 0, trxCount: 0 });
  const [cekBocorCount, setCekBocorCount] = useState<number>(0);
  const [showSpvMenuModal, setShowSpvMenuModal] = useState(false);
  
  // States
  const [checkoutStep, setCheckoutStep] = useState<"cart" | "payment">("cart");
  const [pendingTrxId, setPendingTrxId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "QRIS">("CASH");
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [customerPlat, setCustomerPlat] = useState<string>("");
  const [printerConnected, setPrinterConnected] = useState(false);
  const [printerTestMsg, setPrinterTestMsg] = useState<string | null>(null);
  const [iotStatus, setIotStatus] = useState<"Online" | "Offline">("Offline");
  const [showIotPrompt, setShowIotPrompt] = useState(false);
  const [showIgnoreReason, setShowIgnoreReason] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<"Loading" | "Ready" | "Error">("Loading");
  const [vehicleType, setVehicleType] = useState<"motor" | "mobil" | null>(null);
  const [lastSnapshotUrl, setLastSnapshotUrl] = useState<string>("");
  const [isValveStoppedManually, setIsValveStoppedManually] = useState(false);
  
  const [products, setProducts] = useState<Product[]>([]);
  const [branchName, setBranchName] = useState("");

  useEffect(() => {
    setProducts(getProducts());
    const initOps = getOperators();
    setOperatorsList(initOps);
    if (initOps.length > 0) {
      setSelectedOperatorId(String(initOps[0].id));
      setShiftRole(initOps[0].role === "Supervisor" ? "Supervisor" : "Operator");
    }
    const savedBranches = getBranches();
    setBranchesList(savedBranches);
    if (savedBranches && savedBranches.length > 0) {
      setBranchName(savedBranches[0].name);
      setSelectedRollingBranch(savedBranches[0].name);
    }

    // Load konfigurasi cabang & karyawan dari Supabase (sinkron lintas browser / device)
    const loadConfigFromSupabase = async () => {
      try {
        const { data, error } = await supabase
          .from('transactions')
          .select('*')
          .in('payment_status', ['SYSTEM_CONFIG_OPERATORS', 'SYSTEM_CONFIG_BRANCHES'])
          .order('created_at', { ascending: false });

        if (data && !error && data.length > 0) {
          const opsRow = data.find((r: any) => r.payment_status === 'SYSTEM_CONFIG_OPERATORS');
          if (opsRow && opsRow.snapshot_url) {
            try {
              const ops = ensureOfficialOperators(JSON.parse(opsRow.snapshot_url));
              localStorage.setItem("pos_operators", JSON.stringify(ops));
              setOperatorsList(ops);
              if (ops.length > 0) {
                setSelectedOperatorId(String(ops[0].id));
              }
            } catch {}
          }
          const branchRow = data.find((r: any) => r.payment_status === 'SYSTEM_CONFIG_BRANCHES');
          if (branchRow && branchRow.snapshot_url) {
            try {
              const brs = JSON.parse(branchRow.snapshot_url);
              saveBranches(brs);
              setBranchesList(brs);
              if (brs && brs.length > 0) {
                setBranchName(brs[0].name);
                setSelectedRollingBranch(brs[0].name);
              }
            } catch {}
          }
        }
      } catch (err) {
        console.error("Config cloud sync error:", err);
      }
    };
    loadConfigFromSupabase();

    // Load produk dari Supabase (lebih prioritas dari localStorage)
    const loadProductsFromSupabase = async () => {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('id', { ascending: true });
        if (data && !error && data.length > 0) {
          const { products: ensured, changed } = ensureOfficialProducts(data);
          setProducts(ensured as any);
          saveProducts(ensured);
          if (changed) {
            const cekItem = ensured.find((p: any) => p.barcode === 'NITRO-CEK-01');
            if (cekItem) {
              try {
                await supabase.from('products').insert({
                  name: cekItem.name,
                  harga: cekItem.harga,
                  hpp: cekItem.hpp,
                  stok: cekItem.stok,
                  img: cekItem.img,
                  category: cekItem.category,
                  barcode: cekItem.barcode
                });
              } catch {}
            }
          }
        }
      } catch (e) {
        // fallback ke localStorage sudah di-set di atas
      }
    };
    loadProductsFromSupabase();
    
    // Broadcast listener for live DB updates
    const channel = new BroadcastChannel('pos_demo_channel');
    channel.onmessage = (event) => {
      if (event.data.type === 'DB_UPDATE') {
        if (event.data.payload.entity === 'products') setProducts(getProducts());
        if (event.data.payload.entity === 'branchStats') {
          const branches = getBranches();
          if (branches && branches.length > 0) setBranchName(branches[0].name);
        }
      }
    };
    return () => channel.close();
  }, []);
  const [lastCart, setLastCart] = useState<any[] | null>(null);
  const [lastTotal, setLastTotal] = useState<number>(0);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const loginVideoRef = useRef<HTMLVideoElement>(null);

  // Cek Status Printer Periodik
  useEffect(() => {
    const interval = setInterval(() => {
      setPrinterConnected(!!(activePrinterDevice && activePrinterDevice.gatt?.connected));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleConnectPrinter = async () => {
    const success = await connectPrinter();
    setPrinterConnected(success);
  };

  // Tes printer manual — bisa dipakai sebelum login / buka shift
  const handleTestPrinter = async () => {
    setPrinterTestMsg("Menyiapkan printer...");
    let connected = !!(activePrinterDevice && activePrinterDevice.gatt?.connected);
    if (!connected) {
      connected = await connectPrinter();
      setPrinterConnected(connected);
    }
    if (!connected) {
      setPrinterTestMsg("Printer belum terhubung. Aktifkan Bluetooth lalu pilih printer.");
      return;
    }
    const res = await printTestPage();
    const info = getPrinterDiagnostics();
    if (res === "bluetooth") setPrinterTestMsg(`Tes struk dikirim ke printer. ${info}`);
    else if (res === "rawbt") setPrinterTestMsg(`Bluetooth tidak bisa menulis — struk diteruskan ke RawBT. ${info}`);
    else setPrinterTestMsg(`Printer tidak tersedia di perangkat ini. ${info}`);
  };

  // Cek Status Real Perangkat IoT dari Database Supabase (branch_devices)
  useEffect(() => {
    setCameraStatus("Ready");

    const checkRealIotStatus = async () => {
      try {
        const { data, error } = await supabase
          .from('branch_devices')
          .select('device_status, last_heartbeat, updated_at')
          .eq('device_code', 'NITRO-01')
          .single();

        if (data && !error) {
          const lastHb = data.last_heartbeat ? new Date(data.last_heartbeat).getTime() : 0;
          const isEspOnline = lastHb > 0 && Math.abs((Date.now() - lastHb) / 1000) <= 60;
          setIotStatus(isEspOnline ? "Online" : "Offline");
        } else {
          setIotStatus("Offline");
        }
      } catch (err) {
        console.error("Gagal memeriksa status IoT:", err);
        setIotStatus("Offline");
      }
    };

    checkRealIotStatus();
    const interval = setInterval(checkRealIotStatus, 5000);

    // Supabase Realtime channel untuk branch_devices
    const channel = supabase
      .channel('kasir_branch_devices_live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'branch_devices' },
        (payload: any) => {
          if (payload.new) {
            const lastHb = payload.new.last_heartbeat ? new Date(payload.new.last_heartbeat).getTime() : 0;
            const isEspOnline = lastHb > 0 && Math.abs((Date.now() - lastHb) / 1000) <= 60;
            setIotStatus(isEspOnline ? "Online" : "Offline");
          }
        }
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, []);

  // Live Camera Feed for Login Attendance
  useEffect(() => {
    let stream: MediaStream | null = null;
    let isMounted = true;
    
    if (appState === "login") {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } })
        .then(s => {
          if (!isMounted) {
            s.getTracks().forEach(t => t.stop());
            return;
          }
          stream = s;
          if (loginVideoRef.current) {
            loginVideoRef.current.srcObject = s;
            // Dihapus: loginVideoRef.current.play().catch(console.error);
            // Browser akan play otomatis karena ada attribute autoPlay
          }
        }).catch(err => console.log("Login camera error:", err));
    }
    
    return () => {
      isMounted = false;
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }
    };
  }, [appState]);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id: string | number, delta: number) => {
    setCart((prev) => prev.map(item => {
      if (item.id === id) {
        const newQty = item.qty + delta;
        return { ...item, qty: newQty > 0 ? newQty : 0 };
      }
      return item;
    }).filter(item => item.qty > 0));
  };

  const removeItem = (id: string | number) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    if (confirm("Kosongkan keranjang?")) {
      setCart([]);
      setCashReceived(0);
      setMobileView("products");
    }
  };

  const reprintLastReceipt = async () => {
    if (!lastCart || lastCart.length === 0) {
      alert("Belum ada transaksi sebelumnya untuk dicetak ulang.");
      return;
    }
    await printReceipt(lastCart, lastTotal);
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.harga || 0) * item.qty, 0);
  const kembalian = paymentMethod === "CASH" ? Math.max(0, cashReceived - totalAmount) : 0;
  
  // Hitung jumlah ban untuk Nitrogen
  const nitrogenQty = cart.filter(c => 
    c.category === 'nitrogen' || 
    c.name.toLowerCase().includes('isi') || 
    c.name.toLowerCase().includes('tambal') || 
    c.name.toLowerCase().includes('nitrogen')
  ).reduce((sum, item) => sum + item.qty, 0);
  const iotDurationSeconds = nitrogenQty * 120; // 120 detik per ban

  const capturePhoto = async (): Promise<string | null> => {
    try {
      setCameraStatus("Loading");
      const getStreamWithTimeout = (): Promise<MediaStream> => {
        return Promise.race([
          navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } }),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Camera timeout")), 1500))
        ]);
      };
      const stream = await getStreamWithTimeout();
      
      return new Promise((resolve) => {
        const video = document.createElement("video");
        video.muted = true;
        video.playsInline = true;
        video.srcObject = stream;
        
        let hasResolved = false;
        const cleanup = () => {
          stream.getTracks().forEach(track => track.stop());
          setCameraStatus("Ready");
        };

        const doCapture = () => {
          if (hasResolved) return;
          hasResolved = true;
          try {
            const canvas = document.createElement("canvas");
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 480;
            canvas.getContext("2d")?.drawImage(video, 0, 0);
            cleanup();
            resolve(canvas.toDataURL("image/jpeg", 0.7));
          } catch (e) {
            cleanup();
            resolve(null);
          }
        };

        // Safety timeout 1.5 detik agar transaksi tidak pernah gantung jika kamera lambat
        const timeoutId = setTimeout(doCapture, 1500);

        video.onplaying = () => {
          setTimeout(() => {
            clearTimeout(timeoutId);
            doCapture();
          }, 300);
        };

        video.play().catch(() => {
          clearTimeout(timeoutId);
          doCapture();
        });
      });
    } catch (err) {
      console.log("Kamera gagal diakses atau timeout:", err);
      setCameraStatus("Ready");
      return null;
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    const ops = getOperators();
    const selectedOp = ops.find((op: any) => String(op.id) === selectedOperatorId);
    const found = selectedOp
      ? (selectedOp.pin === pinInput ? selectedOp : null)
      : ops.find((op: any) => op.pin === pinInput);

    if (found) {
      const targetBranch = selectedRollingBranch || found.branch || branchName || 'Graha Prima';
      // Capture attendance photo
      try {
        if (loginVideoRef.current) {
          const canvas = document.createElement("canvas");
          canvas.width = loginVideoRef.current.videoWidth || 640;
          canvas.height = loginVideoRef.current.videoHeight || 480;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(loginVideoRef.current, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
            
            // Upload ke Cloudinary dan simpan ke Supabase sebagai data ATTENDANCE
            uploadSnapshot(dataUrl).then(async (photoUrl) => {
              if (photoUrl) {
                try {
                  await supabase.from('transactions').insert({
                    total_amount: 0,
                    payment_status: 'ATTENDANCE',
                    payment_method: `ABSEN:${found.name} (${shiftRole})`,
                    snapshot_url: photoUrl,
                    branch_id: targetBranch
                  });
                } catch (dbErr) {
                  console.error("Gagal simpan absensi ke Supabase:", dbErr);
                }

                // Broadcast ke tab/window lain secara instan
                try {
                  const channel = new BroadcastChannel('pos_demo_channel');
                  channel.postMessage({
                    type: 'ATTENDANCE',
                    payload: {
                      id: `ABS-${Math.floor(1000 + Math.random() * 9000)}`,
                      cashier: `${found.name} (${shiftRole})`,
                      branch: targetBranch,
                      img: photoUrl,
                      url: photoUrl,
                      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                      date: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
                    }
                  });
                  channel.close();
                } catch (bErr) {
                  console.error("Broadcast attendance failed:", bErr);
                }
              }
            }).catch(console.error);
          }
        }
      } catch (err) {
        console.error("Gagal foto absensi:", err);
      }
      
      setOperator({ id: found.id, name: found.name, role: shiftRole });
      setBranchName(targetBranch);
      setPinInput("");
      setAppState("open_shift");
    } else {
      alert("PIN Salah! Gunakan PIN standar (1234) atau cek pilihan operator.");
      setPinInput("");
    }
    setIsProcessing(false);
  };

  const handleOpenShift = (e: React.FormEvent) => {
    e.preventDefault();
    setAppState("pos");
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const systemEndingCash = startingCash + shiftStats.cash;
    const selisih = actualEndingCash - systemEndingCash;
    const branchTarget = branchName || "Tambun 1";
    const cashierName = operator?.name || "Kasir Utama";
    const shiftDateStr = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) + " " + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const shiftIdStr = `SH-${Math.floor(1000 + Math.random() * 9000)}`;

    const shiftReportData = {
      id: shiftIdStr,
      date: shiftDateStr,
      cashier: cashierName,
      role: operator?.role || shiftRole,
      branch: branchTarget,
      modal: startingCash,
      system: systemEndingCash,
      physical: actualEndingCash,
      selisih: selisih,
      psiIn: startingPsi,
      psiOut: endingPsi,
      psiUsed: Math.max(0, startingPsi - endingPsi),
    };

    // 1. Simpan ke Supabase agar tersinkronisasi lintas perangkat (cross-device)
    try {
      await supabase.from('transactions').insert({
        total_amount: actualEndingCash,
        payment_status: 'SHIFT_REPORT',
        payment_method: JSON.stringify(shiftReportData),
        branch_id: branchTarget
      });

      // Jika ada selisih uang fisik kurang dari sistem -> Catat sebagai FRAUD ALERT
      if (selisih < 0) {
        await supabase.from('transactions').insert({
          total_amount: Math.abs(selisih),
          payment_status: 'FRAUD_ALERT',
          payment_method: JSON.stringify({
            title: `Selisih Setoran Fisik Kurang: Rp ${Math.abs(selisih).toLocaleString('id-ID')}`,
            cashier: cashierName,
            branch: branchTarget,
            time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
            selisih: selisih
          }),
          branch_id: branchTarget
        });
      }
    } catch (dbErr) {
      console.error("Gagal menyimpan shift ke Supabase:", dbErr);
    }

    // 2. Broadcast Shift Event for Demo
    try {
      const channel = new BroadcastChannel('pos_demo_channel');
      channel.postMessage({
        type: 'CLOSE_SHIFT',
        payload: {
          shiftReport: shiftReportData
        }
      });
      if (selisih < 0) {
        channel.postMessage({
          type: 'FRAUD_ALERT',
          payload: {
            title: `Selisih Setoran Karyawan (Kurang Rp ${Math.abs(selisih).toLocaleString('id-ID')})`,
            branch: branchTarget,
            time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
          }
        });
      }
      channel.close();
    } catch (err) {
      console.error("Broadcast failed:", err);
    }

    alert(`Shift Ditutup!\nTotal Transaksi: ${shiftStats.trxCount}\nTotal QRIS: Rp ${shiftStats.qris.toLocaleString('id-ID')}\nSistem Tunai: Rp ${systemEndingCash.toLocaleString('id-ID')}\nFisik Tunai: Rp ${actualEndingCash.toLocaleString('id-ID')}\nSelisih: Rp ${selisih.toLocaleString('id-ID')}`);
    
    setAppState("login");
    setOperator(null);
    setShiftStats({ cash: 0, qris: 0, trxCount: 0 });
    setCekBocorCount(0);
    setStartingCash(0);
    setActualEndingCash(0);
  };

  const isCekBocorItem = (item: { name?: string; barcode?: string }) =>
    item.barcode === 'NITRO-CEK-01' || (item.name || '').toLowerCase().includes('cek bocor');

  const isCekBocorCart = cart.some(isCekBocorItem);

  // Bukti transaksi dari CCTV: tidak memblokir transaksi, hasil di-update setelah insert.
  // delayMs dipakai untuk transaksi nitrogen: gambar diambil beberapa saat SETELAH katup
  // dibuka, supaya yang terekam adalah aktivitasnya, bukan ruang sebelum tombol ditekan.
  const captureTransactionProofAsync = (trxId: string, delayMs = 0) => {
    if (!cctvConfigured()) return;
    (async () => {
      if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
      try {
        const dataUrl = await captureTransactionProof("kasir", cctvVideoRef.current, 1500);
        if (!dataUrl) return;
        const photoUrl = await uploadSnapshot(dataUrl);
        if (photoUrl) {
          await supabase.from("transactions").update({ snapshot_url: photoUrl }).eq("id", trxId);
        }
      } catch (err) {
        console.error("Snapshot CCTV gagal:", err);
      }
    })();
  };

  const handleStartPengerjaan = async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);
    
    let proofTrxId: string | null = null;
    let valveOpened = false;

    try {
      let snapshotUrl = "";
      // Untuk transaksi Cek Bocor (Rp 0), ambil foto bukti kamera sebagai audit anti-fraud
      if (isCekBocorCart) {
        try {
          const dataUrl = await capturePhoto();
          if (dataUrl) {
            const uploaded = await uploadSnapshot(dataUrl);
            if (uploaded) snapshotUrl = uploaded;
          }
        } catch {}
      }
      setLastSnapshotUrl(snapshotUrl);

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (supabaseUrl && supabaseUrl !== 'https://mock.supabase.co') {
        const { data: trxData, error: trxError } = await supabase
          .from('transactions')
          .insert({
            total_amount: totalAmount,
            payment_status: 'PENDING',
            snapshot_url: snapshotUrl,
            branch_id: branchName || 'Tambun 1'
          })
          .select()
          .single();
          
        if (trxError) throw trxError;
        setPendingTrxId(trxData.id);
        proofTrxId = trxData.id;

        // Hanya picu katup solenoid jika keranjang berisi layanan Nitrogen
        if (nitrogenQty > 0) {
          const duration = Math.max(60, iotDurationSeconds || 60);
          await supabase
            .from('branch_devices')
            .update({
              device_status: 'ACTIVE',
              active_duration_seconds: duration,
              updated_at: new Date().toISOString()
            })
            .eq('device_code', 'NITRO-01');
          valveOpened = true;
        }
      } else {
        console.log("ℹ️ Mode Demo: Transaksi disimpan lokal sebagai PENDING.");
        setPendingTrxId("demo-trx-id");
      }

      // Bukti CCTV diambil SEKALI per transaksi: nitrogen setelah katup terbuka,
      // transaksi biasa langsung saat tombol ditekan. Tidak memblokir kasir.
      if (proofTrxId && proofTrxId !== "demo-trx-id") {
        captureTransactionProofAsync(proofTrxId, valveOpened ? 1200 : 0);
      }

      setIsValveStoppedManually(false);
      setCheckoutStep("payment");
    } catch (error) {
      console.error(error);
      alert("Terjadi kesalahan saat memulai pengerjaan.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMatikanKatupCepat = async () => {
    try {
      await supabase
        .from('branch_devices')
        .update({
          device_status: 'IDLE',
          active_duration_seconds: 0,
          updated_at: new Date().toISOString()
        })
        .eq('device_code', 'NITRO-01');
      setIsValveStoppedManually(true);
    } catch (e) {
      console.error("Gagal mematikan katup cepat:", e);
    }
  };

  const handleUpgradeCekBocorToTambal = async (jenis: "motor" | "mobil") => {
    const targetName = jenis === "mobil" ? "tambal ban mobil" : "tambal ban motor";
    const tambalProduct =
      products.find((p) => p.name.toLowerCase().includes(targetName)) ||
      products.find((p) => p.name.toLowerCase().includes("tambal")) || {
        id: jenis === "mobil" ? 6 : 3,
        name: jenis === "mobil" ? "Tambal Ban Mobil" : "Tambal Ban Motor",
        harga: jenis === "mobil" ? 25000 : 15000,
        category: "nitrogen",
        barcode: jenis === "mobil" ? "NITRO-MBL-03" : "NITRO-MTR-03"
      };

    const nextCart = cart.map((item) =>
      isCekBocorItem(item) ? { ...tambalProduct, qty: item.qty } : item
    );
    const nextTotal = nextCart.reduce((sum, item) => sum + (item.harga || 0) * item.qty, 0);
    setCart(nextCart);
    setCashReceived(0);

    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (supabaseUrl && supabaseUrl !== 'https://mock.supabase.co' && pendingTrxId && pendingTrxId !== "demo-trx-id") {
        await supabase
          .from('transactions')
          .update({ total_amount: nextTotal })
          .eq('id', pendingTrxId);
      }
    } catch (err) {
      console.warn("Gagal update nominal upgrade tambal ban:", err);
    }
  };

  const handleSelesaikanPembayaran = async () => {
    if (totalAmount > 0 && paymentMethod === "CASH" && cashReceived < totalAmount) {
      alert("Uang diterima kurang dari total belanja!");
      return;
    }

    const isGratisCekBocor = totalAmount === 0 && isCekBocorCart;
    const finalPaymentMethod = isGratisCekBocor ? 'CEK_BOCOR_GRATIS' : paymentMethod;

    setIsProcessing(true);
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (supabaseUrl && supabaseUrl !== 'https://mock.supabase.co' && pendingTrxId && pendingTrxId !== "demo-trx-id") {
        const { error: updateError } = await supabase
          .from('transactions')
          .update({
             payment_method: finalPaymentMethod,
             payment_status: 'COMPLETED',
             total_amount: totalAmount
          })
          .eq('id', pendingTrxId);
          
        if (updateError) throw updateError;

        // Otomatis tutup katup solenoid seketika saat kasir klik Selesai / Lunasi
        try {
          await supabase
            .from('branch_devices')
            .update({
              device_status: 'IDLE',
              active_duration_seconds: 0,
              updated_at: new Date().toISOString()
            })
            .eq('device_code', 'NITRO-01');
          setIsValveStoppedManually(true);
        } catch (devErr) {
          console.warn("Gagal update device status ke IDLE:", devErr);
        }
      }

      await printReceipt(cart, totalAmount);
      setPrinterConnected(true);
      
      setLastCart([...cart]);
      setLastTotal(totalAmount);
      
      // Update Shift Stats
      setShiftStats(prev => ({
        ...prev,
        trxCount: prev.trxCount + 1,
        cash: !isGratisCekBocor && paymentMethod === "CASH" ? prev.cash + totalAmount : prev.cash,
        qris: !isGratisCekBocor && paymentMethod === "QRIS" ? prev.qris + totalAmount : prev.qris
      }));

      // Audit Anti-Fraud Cek Bocor (Rp 0): jika > 3 kali per shift, kirim alert ke Owner & Telegram
      if (isGratisCekBocor) {
        const nextCekCount = cekBocorCount + 1;
        setCekBocorCount(nextCekCount);
        if (nextCekCount >= 4) {
          const branchTarget = branchName || "Graha Prima";
          const cashierTarget = operator?.name || "Kasir Utama";
          const alertDesc = `Operator ${cashierTarget} mencatat ${nextCekCount}x Cek Bocor Gratis (Rp 0) dalam 1 shift di ${branchTarget}. Mohon cek CCTV.`;
          const alertTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
          try {
            if (supabaseUrl && supabaseUrl !== 'https://mock.supabase.co') {
              await supabase.from('transactions').insert({
                total_amount: 0,
                payment_status: 'FRAUD_ALERT',
                payment_method: JSON.stringify({
                  title: `Frekuensi Cek Bocor Tinggi (${nextCekCount}x / Shift)`,
                  cashier: cashierTarget,
                  branch: branchTarget,
                  time: alertTime,
                  description: alertDesc
                }),
                snapshot_url: lastSnapshotUrl || null,
                branch_id: branchTarget
              });
            }
            const ch = new BroadcastChannel('pos_demo_channel');
            ch.postMessage({
              type: 'FRAUD_ALERT',
              payload: {
                title: `Frekuensi Cek Bocor Tinggi (${nextCekCount}x / Shift)`,
                branch: branchTarget,
                cashier: cashierTarget,
                description: alertDesc,
                time: alertTime
              }
            });
            ch.close();
          } catch {}
          fetch('/api/audit-alert', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: `Frekuensi Cek Bocor Tinggi (${nextCekCount}x / Shift)`,
              branch: branchTarget,
              cashier: cashierTarget,
              description: alertDesc
            })
          }).catch(() => {});
        }
      }

      // --- Broadcast Event for Realtime Demo to Owner Dashboard ---
      const activeSnapUrl = lastSnapshotUrl || "https://res.cloudinary.com/y1dqh5nu/image/upload/v1791868734/u9ymxjvra7vqh4psuumu.jpg";
      try {
        const channel = new BroadcastChannel('pos_demo_channel');
        channel.postMessage({
          type: 'NEW_TRANSACTION',
          payload: {
            id: pendingTrxId ? `TRX-${pendingTrxId.slice(0, 6)}` : `TRX-${Math.floor(1000 + Math.random() * 9000)}`,
            time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
            branch: branchName || "Tambun 1",
            cashier: operator?.name || "Kasir Utama",
            amount: totalAmount,
            newSnap: {
              id: pendingTrxId ? `TRX-${pendingTrxId.slice(0, 6)}` : `TRX-${Math.floor(1000 + Math.random() * 9000)}`,
              time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
              branch: branchName || "Tambun 1",
              cashier: operator?.name || "Kasir Utama",
              amount: totalAmount,
              img: activeSnapUrl,
              url: activeSnapUrl
            }
          }
        });
        channel.close();
      } catch (err) {
        console.error("Broadcast failed:", err);
      }
      // ---------------------------------------------------------

      // Simpan / Tambah Poin Loyalti CRM Pelanggan jika plat diinput
      if (customerPlat && customerPlat.trim()) {
        try {
          const platClean = customerPlat.trim().toUpperCase();
          const allCust = getCustomers();
          const existing = allCust.find((c: any) => c.plat.toUpperCase() === platClean);
          let updatedCust;
          const timeLabel = 'Hari Ini, ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
          if (existing) {
            updatedCust = allCust.map((c: any) => c.plat.toUpperCase() === platClean ? {
              ...c,
              kunjung: (c.kunjung || 0) + 1,
              poin: (c.poin || 0) + 10,
              last: timeLabel,
              fav: cart[0]?.name || c.fav
            } : c);
          } else {
            updatedCust = [
              ...allCust,
              {
                id: Date.now(),
                plat: platClean,
                phone: '',
                kunjung: 1,
                poin: 10,
                last: timeLabel,
                fav: cart[0]?.name || 'Layanan Nitrogen',
                branch: branchName
              }
            ];
          }
          saveCustomers(updatedCust);
          // Sync ke database Supabase
          await supabase.from('customers').upsert({
            plat: platClean,
            kunjung: existing ? (existing.kunjung || 0) + 1 : 1,
            poin: existing ? (existing.poin || 0) + 10 : 10,
            last: timeLabel,
            fav: cart[0]?.name || 'Layanan Nitrogen',
            branch: branchName
          }, { onConflict: 'plat' });
        } catch (e) {
          console.warn("CRM sync error in kasir:", e);
        }
      }
      setCustomerPlat("");

      alert(`Transaksi Lunas! ${paymentMethod === 'CASH' ? '\nKembalian: Rp ' + kembalian.toLocaleString('id-ID') : ''}`);
      setCart([]);
      setCashReceived(0);
      setMobileView("products");
      setCheckoutStep("cart");
      setPendingTrxId(null);
    } catch (error) {
      console.error(error);
      alert("Terjadi kesalahan saat menyelesaikan pembayaran.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCashChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Hilangkan semua karakter selain angka
    const val = e.target.value.replace(/\D/g, '');
    setCashReceived(Number(val));
  };

  // Tombol tes printer (dipakai di layar Login & Buka Shift, sebelum kasir aktif)
  const testPrinterBox = (
    <div className="mt-6 pt-5 border-t border-gray-100">
      <button
        type="button"
        onClick={handleTestPrinter}
        className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-2xl text-sm flex items-center justify-center gap-2 transition-colors"
      >
        <Printer size={16} />
        <span>Tes Printer</span>
      </button>
      {printerTestMsg && (
        <p className="mt-2 text-xs font-semibold text-gray-600">{printerTestMsg}</p>
      )}
    </div>
  );

  if (appState === "login") {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 touch-manipulation">
        <div className="bg-white p-7 md:p-8 rounded-3xl shadow-xl w-full max-w-md text-center">
          <div className="w-20 h-20 rounded-full overflow-hidden mx-auto mb-4 border-4 border-blue-100 bg-gray-100 relative shadow-inner">
            <video ref={loginVideoRef} className="object-cover w-full h-full transform scale-x-[-1]" autoPlay playsInline muted />
            <div className="absolute inset-0 flex items-center justify-center bg-black/10">
              <Camera size={22} className="text-white drop-shadow-md opacity-80" />
            </div>
          </div>
          <h1 className="text-2xl font-black text-gray-800 mb-1">Login &amp; Absensi Kasir</h1>
          <p className="text-gray-600 mb-5 text-xs font-semibold">Wajah difoto otomatis. Pilih nama, lokasi tugas (rolling), dan PIN standar (1234).</p>
          <form onSubmit={handleLogin} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Nama Operator / Petugas</label>
              <select
                value={selectedOperatorId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedOperatorId(id);
                  const op = operatorsList.find((o) => String(o.id) === id);
                  if (op) {
                    if (op.branch) setSelectedRollingBranch(op.branch);
                    setShiftRole(op.role === "Supervisor" ? "Supervisor" : "Operator");
                  }
                }}
                className="w-full px-3.5 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl font-bold text-sm text-gray-900 outline-none focus:border-blue-500 cursor-pointer"
              >
                {operatorsList.map((op) => (
                  <option key={op.id} value={String(op.id)}>
                    {op.name} ({op.role || "Operator"})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Cabang Tugas (Rolling)</label>
                <select
                  value={selectedRollingBranch}
                  onChange={(e) => setSelectedRollingBranch(e.target.value)}
                  className="w-full px-3 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl font-bold text-xs text-gray-900 outline-none focus:border-blue-500 cursor-pointer"
                >
                  {branchesList.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Role Shift</label>
                <select
                  value={shiftRole}
                  onChange={(e) => setShiftRole(e.target.value as any)}
                  className="w-full px-3 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl font-bold text-xs text-gray-900 outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="Operator">Operator Tetap</option>
                  <option value="Operator Pengganti (Rolling)">Operator Rolling</option>
                  <option value="Supervisor">Supervisor</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 text-center">PIN Kasir (Standar: 1234)</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                className="w-full text-center text-3xl font-black tracking-[0.5em] p-3.5 bg-gray-50 border-2 border-gray-200 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-gray-900"
                placeholder="••••"
                autoFocus
              />
            </div>

            <button type="submit" disabled={pinInput.length < 4 || isProcessing} className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer">
              {isProcessing ? <span className="animate-pulse">Memverifikasi...</span> : <span>MASUK &amp; ABSEN</span>}
            </button>
          </form>
          {testPrinterBox}
        </div>
      </div>
    );
  }

  if (appState === "open_shift") {
    return (
      <div className="min-h-screen bg-blue-600 flex items-center justify-center p-4 touch-manipulation">
        <div className="bg-white p-7 md:p-8 rounded-3xl shadow-2xl w-full max-w-md text-center">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Unlock size={34} />
          </div>
          <h1 className="text-2xl font-black text-gray-800 mb-1">Buka Shift</h1>
          <p className="text-gray-700 mb-6 text-sm font-semibold">
            Halo, <strong>{operator?.name}</strong> ({operator?.role}) • Cabang <strong>{branchName}</strong>
          </p>
          <form onSubmit={handleOpenShift} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Modal Awal Uang Laci</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-700 font-bold text-lg">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={startingCash ? startingCash.toLocaleString('id-ID') : ''}
                  onChange={(e) => setStartingCash(Number(e.target.value.replace(/\D/g, '')))}
                  className="w-full text-right text-2xl font-black p-3.5 pl-12 bg-gray-50 border-2 border-gray-200 rounded-2xl focus:border-green-500 focus:ring-4 focus:ring-green-100 outline-none transition-all text-gray-900"
                  placeholder="0"
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">PSI Tabung Nitrogen Awal (IN)</label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="numeric"
                  value={startingPsi || ''}
                  onChange={(e) => setStartingPsi(Number(e.target.value) || 0)}
                  className="w-full text-right text-xl font-black p-3.5 pr-14 bg-gray-50 border-2 border-gray-200 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-gray-900"
                  placeholder="Contoh: 2000"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-extrabold text-sm">PSI</span>
              </div>
            </div>

            <button type="submit" className="w-full py-4 bg-green-600 hover:bg-green-700 text-white font-bold rounded-2xl shadow-lg transition-all cursor-pointer">
              MULAI BEKERJA
            </button>
          </form>
          {testPrinterBox}
        </div>
      </div>
    );
  }

  if (appState === "close_shift") {
    const systemEndingCash = startingCash + shiftStats.cash;
    const psiUsed = Math.max(0, startingPsi - endingPsi);
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 touch-manipulation">
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-2xl w-full max-w-md">
          <div className="text-center mb-5">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <LogOut size={32} />
            </div>
            <h1 className="text-2xl font-black text-gray-800">Tutup Shift</h1>
            <p className="text-gray-700 text-sm font-semibold">Hitung fisik uang laci &amp; sisa tekanan PSI tabung.</p>
          </div>
          
          <div className="bg-gray-50 rounded-2xl p-4 mb-5 space-y-2.5 text-sm">
            <div className="flex justify-between text-gray-600"><span className="font-semibold">Modal Awal</span><span className="font-bold">Rp {startingCash.toLocaleString('id-ID')}</span></div>
            <div className="flex justify-between text-gray-600"><span className="font-semibold">Pendapatan Tunai</span><span className="font-bold">+ Rp {shiftStats.cash.toLocaleString('id-ID')}</span></div>
            <div className="flex justify-between text-gray-600"><span className="font-semibold">Pendapatan QRIS</span><span className="font-bold text-blue-600">Rp {shiftStats.qris.toLocaleString('id-ID')}</span></div>
            <div className="border-t pt-2 mt-2 flex justify-between items-center">
              <span className="font-black text-gray-800">Uang Tunai Seharusnya</span>
              <span className="font-black text-xl text-gray-800">Rp {systemEndingCash.toLocaleString('id-ID')}</span>
            </div>
          </div>

          <form onSubmit={handleCloseShift} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Uang Tunai Fisik di Laci</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-700 font-bold text-lg">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={actualEndingCash ? actualEndingCash.toLocaleString('id-ID') : ''}
                  onChange={(e) => setActualEndingCash(Number(e.target.value.replace(/\D/g, '')))}
                  className="w-full text-right text-2xl font-black p-3.5 pl-12 bg-white border-2 border-gray-300 rounded-2xl focus:border-red-500 focus:ring-4 focus:ring-red-100 outline-none transition-all text-gray-900"
                  placeholder="0"
                />
              </div>
              <div className="mt-1.5 text-center text-sm font-bold">
                {actualEndingCash > 0 && (
                  actualEndingCash === systemEndingCash ? (
                    <span className="text-green-600">Balance (Pas) ✅</span>
                  ) : actualEndingCash > systemEndingCash ? (
                    <span className="text-blue-600">Lebih Rp {(actualEndingCash - systemEndingCash).toLocaleString('id-ID')}</span>
                  ) : (
                    <span className="text-red-600">Kurang Rp {(systemEndingCash - actualEndingCash).toLocaleString('id-ID')} ⚠️</span>
                  )
                )}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-sm font-bold text-gray-700">PSI Tabung Akhir (OUT)</label>
                {startingPsi > 0 && (
                  <span className="text-xs font-bold text-blue-700">
                    Awal: {startingPsi} PSI • Terpakai: {psiUsed} PSI
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type="number"
                  inputMode="numeric"
                  value={endingPsi || ''}
                  onChange={(e) => setEndingPsi(Number(e.target.value) || 0)}
                  className="w-full text-right text-xl font-black p-3 pr-14 bg-white border-2 border-gray-300 rounded-2xl focus:border-blue-500 outline-none text-gray-900"
                  placeholder="0"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-extrabold text-sm">PSI</span>
              </div>
            </div>
            
            <div className="flex space-x-3 pt-2">
              <button type="button" onClick={() => setAppState("pos")} className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-all cursor-pointer">Batal</button>
              <button type="submit" disabled={!actualEndingCash} className="flex-1 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white font-bold rounded-xl transition-all shadow-lg cursor-pointer">Akhiri Shift</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50 font-sans overflow-hidden touch-manipulation select-none">
      {/* Hidden Video element for auto-snapshot */}
      <video ref={videoRef} className="hidden" muted playsInline autoPlay />

      {/* Header Info - Clean horizontal bar for Desktop & Tablet */}
      <header className="bg-gradient-to-r from-red-600 to-red-700 shadow-md border-b-4 border-[#012B89] px-4 md:px-6 py-2.5 flex flex-row justify-between items-center z-10 gap-3 shrink-0">
        <div className="flex items-center space-x-3 md:space-x-5 min-w-0">
          <div className="flex items-center space-x-3 text-white shrink-0">
            <img src="/logo.png" alt="Logo Al-Kahfi" className="h-10 w-auto drop-shadow-md" />
            <div className="flex flex-col">
              <span className="font-black text-base md:text-lg leading-tight drop-shadow-md uppercase">{branchName}</span>
              <span className="text-[10px] font-bold text-yellow-300">Outlet Nitrogen Al-Kahfi</span>
            </div>
          </div>
          <div className="flex items-center space-x-3 border-l border-white/20 pl-4 md:pl-5 min-w-0">
            <div className="flex items-center space-x-1.5 text-white min-w-0">
              <User size={18} className="shrink-0" />
              <span className="font-semibold text-sm md:text-base drop-shadow-md truncate">Kasir: {operator?.name}</span>
            </div>
            {(operator?.role === "Supervisor" || shiftRole === "Supervisor") && (
              <button
                type="button"
                onClick={() => setShowSpvMenuModal(true)}
                className="shrink-0 px-3 py-2 bg-emerald-500 text-white hover:bg-emerald-400 active:scale-95 rounded-xl text-xs md:text-sm font-black transition-all shadow-sm flex items-center space-x-1.5 cursor-pointer"
              >
                <ClipboardList size={15} />
                <span>Pengeluaran &amp; Ceklist SPV</span>
              </button>
            )}
            <button onClick={() => setAppState("close_shift")} className="shrink-0 px-3 py-2 bg-yellow-400 text-red-700 hover:bg-yellow-300 active:scale-95 rounded-xl text-xs md:text-sm font-black transition-all shadow-sm flex items-center space-x-1.5 cursor-pointer">
              <LogOut size={15} />
              <span>Tutup Shift</span>
            </button>
          </div>
        </div>
        
        <div 
          className="flex items-center flex-nowrap gap-2 shrink-0"
        >
          {/* Status Kamera */}
          <div className={`shrink-0 flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold ${
            cameraStatus === 'Ready' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600'
          }`}>
            <Video size={14} />
            <span>Cam: {cameraStatus}</span>
          </div>
          {/* Tombol Live CCTV lokasi */}
          <button
            onClick={() => setShowLiveCctv(v => !v)}
            className={`shrink-0 flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] md:text-sm font-semibold transition-all ${showLiveCctv ? 'bg-red-600 text-white shadow-sm' : 'bg-white/15 text-white hover:bg-white/25'}`}
            title="Tampilkan kamera CCTV live"
          >
            <Video size={12} className="md:w-[14px] md:h-[14px]" />
            <span>CCTV Live</span>
          </button>
          {/* Status IoT */}
          <div className={`shrink-0 flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold ${iotStatus === 'Online' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            <Wifi size={14} />
            <span>IoT: {iotStatus}</span>
          </div>
          {/* Status Printer */}
          <button 
            onClick={handleConnectPrinter}
            className={`shrink-0 flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold transition-all active:scale-95 hover:ring-2 hover:ring-blue-300 ${printerConnected ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200 cursor-pointer'}`}
          >
            <Bluetooth size={14} />
            <span>Printer: {printerConnected ? 'Connected' : 'Disconnected'}</span>
          </button>
        </div>
      </header>
      {/* Live CCTV mengambang (kamera kasir) */}
      {showLiveCctv && (
        <div className="fixed bottom-3 right-3 z-40 w-[min(92vw,340px)] rounded-xl overflow-hidden shadow-2xl border-2 border-white/20 bg-black">
          <LivePlayer cam="kasir" label="Kamera Kasir" className="w-full aspect-video" videoRef={cctvVideoRef} />
          <div className="flex items-center justify-between px-2 py-1.5 bg-slate-900">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wide">Pemantauan Lokasi</span>
            <button onClick={() => setShowLiveCctv(false)} className="text-[10px] font-bold text-white/80 hover:text-white">Tutup</button>
          </div>
        </div>
      )}

      {/* Main Content Area - Side-by-side Desktop & Tablet Layout */}
      <div className="flex-1 flex flex-row overflow-hidden relative">
        {/* Kiri: Area Produk */}
        <div className="flex-1 min-w-0 flex flex-col p-4 space-y-4 overflow-y-auto pb-4">
          {/* Header Tabs */}
          <div className="flex space-x-2 p-1 bg-white rounded-xl shadow-sm border shrink-0">
            <button
              onClick={() => setActiveTab("nitrogen")}
              className={`flex-1 py-2.5 md:py-3 text-sm md:text-lg font-bold rounded-lg transition-colors ${
                activeTab === "nitrogen" ? "bg-blue-600 text-white shadow-md" : "text-gray-700 font-bold hover:bg-gray-100 hover:text-gray-900"
              }`}
            >
              Layanan Nitrogen
            </button>
            <button
              onClick={() => setActiveTab("retail")}
              className={`flex-1 py-2.5 md:py-3 text-sm md:text-lg font-bold rounded-lg transition-colors ${
                activeTab === "retail" ? "bg-blue-600 text-white shadow-md" : "text-gray-700 font-bold hover:bg-gray-100 hover:text-gray-900"
              }`}
            >
              Ritel & Aksesoris
            </button>
          </div>

          {/* Produk Grid */}
          <div className="flex-1 bg-white rounded-xl shadow-sm border p-3 md:p-4">
            {activeTab === "nitrogen" && (
              <div className="flex flex-col h-full">
                {vehicleType === null ? (
                  <div className="grid grid-cols-2 gap-4 md:gap-6 h-full p-2">
                    <button 
                      onClick={() => setVehicleType("motor")}
                      className="bg-[#EFF6FD] border-2 border-slate-100 rounded-3xl hover:border-blue-500 hover:shadow-xl transition-all flex flex-col justify-between p-5 md:p-6 text-left group cursor-pointer"
                    >
                      <div className="w-full flex-1 flex items-center justify-center py-2 sm:py-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img 
                          src="/images/motor-nitrogen.png" 
                          alt="Layanan Motor" 
                          className="w-full max-w-[200px] sm:max-w-[240px] md:max-w-[260px] h-auto object-contain group-hover:scale-105 transition-transform duration-300" 
                        />
                      </div>
                      <div className="flex items-center justify-between w-full mt-2">
                        <div>
                          <h3 className="font-black text-xl sm:text-2xl text-slate-900 tracking-tight">Motor</h3>
                          <p className="text-slate-500 font-semibold text-xs sm:text-sm mt-0.5">Pilih layanan Motor</p>
                        </div>
                        <div className="w-10 h-10 rounded-full bg-[#E1EEFD] group-hover:bg-blue-600 text-blue-600 group-hover:text-white flex items-center justify-center transition-all shrink-0 shadow-sm">
                          <ChevronRight size={20} strokeWidth={2.5} />
                        </div>
                      </div>
                    </button>
                    
                    <button 
                      onClick={() => setVehicleType("mobil")}
                      className="bg-[#EFF6FD] border-2 border-slate-100 rounded-3xl hover:border-blue-500 hover:shadow-xl transition-all flex flex-col justify-between p-5 md:p-6 text-left group cursor-pointer"
                    >
                      <div className="w-full flex-1 flex items-center justify-center py-2 sm:py-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img 
                          src="/images/mobil-nitrogen.png" 
                          alt="Layanan Mobil" 
                          className="w-full max-w-[200px] sm:max-w-[240px] md:max-w-[260px] h-auto object-contain group-hover:scale-105 transition-transform duration-300" 
                        />
                      </div>
                      <div className="flex items-center justify-between w-full mt-2">
                        <div>
                          <h3 className="font-black text-xl sm:text-2xl text-slate-900 tracking-tight">Mobil</h3>
                          <p className="text-slate-500 font-semibold text-xs sm:text-sm mt-0.5">Pilih layanan Mobil</p>
                        </div>
                        <div className="w-10 h-10 rounded-full bg-[#E1EEFD] group-hover:bg-blue-600 text-blue-600 group-hover:text-white flex items-center justify-center transition-all shrink-0 shadow-sm">
                          <ChevronRight size={20} strokeWidth={2.5} />
                        </div>
                      </div>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center space-x-3 mb-4 bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                      <button 
                        onClick={() => setVehicleType(null)} 
                        className="px-3 py-2 bg-white border border-gray-200 shadow-sm rounded-lg hover:bg-gray-100 font-bold text-gray-700 transition-all text-sm flex items-center space-x-1 cursor-pointer"
                      >
                        <ChevronLeft size={16} strokeWidth={2.5} />
                        <span>Kembali</span>
                      </button>
                      <div className="font-black text-gray-900 text-base sm:text-lg flex items-center">
                        <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 mr-2.5 bg-blue-50 border border-blue-100 flex items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img 
                            src={vehicleType === 'motor' ? '/images/motor-nitrogen.png' : '/images/mobil-nitrogen.png'} 
                            alt={vehicleType} 
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <span>Varian Layanan {vehicleType.charAt(0).toUpperCase() + vehicleType.slice(1)}</span>
                      </div>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto space-y-3 pr-1 pb-4">
                      {products
                        .filter(p => {
                          if (p.category !== 'nitrogen' && !p.category?.startsWith('nitrogen')) return false;
                          const name = (p.name || '').toLowerCase();
                          const cat = (p.category || '').toLowerCase();
                          const vTag = ((p as any).vehicle || '').toLowerCase();

                          if (p.barcode === 'NITRO-CEK-01' || name.includes('cek bocor')) return true;

                          if (vehicleType === 'motor') {
                            if (vTag === 'motor') return true;
                            if (vTag === 'mobil') return false;
                            return name.includes('motor') || cat.includes('motor') || (!name.includes('mobil') && !cat.includes('mobil'));
                          }
                          if (vehicleType === 'mobil') {
                            if (vTag === 'mobil') return true;
                            if (vTag === 'motor') return false;
                            return name.includes('mobil') || cat.includes('mobil');
                          }
                          return true;
                        })
                        .map((product) => (
                          <button
                            key={product.id}
                            onClick={() => addToCart(product)}
                            className="w-full p-4 md:p-5 border-2 border-gray-100 rounded-2xl hover:border-blue-500 hover:bg-blue-50 bg-white transition-all flex items-center justify-between group shadow-sm hover:shadow-md cursor-pointer"
                          >
                            <div className="flex items-center space-x-4">
                              <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                                 {product.name.toLowerCase().includes('baru') ? <Plus size={24} /> : product.name.toLowerCase().includes('tambah') ? <RefreshCcw size={24} /> : <Wrench size={24} />}
                              </div>
                              <div className="text-left">
                                <span className="font-bold text-gray-800 text-lg md:text-xl block">{product.name}</span>
                                <span className="text-gray-600 text-sm font-semibold">
                                  {product.name.toLowerCase().includes('baru') 
                                    ? 'Pengurasan & Isi Ulang' 
                                    : product.name.toLowerCase().includes('tambah') 
                                    ? 'Penambahan Tekanan' 
                                    : product.name.toLowerCase().includes('tambal')
                                    ? 'Perbaikan Ban Bocor'
                                    : 'Layanan Nitrogen Kendaraan'}
                                </span>
                              </div>
                            </div>
                            <span className="text-blue-600 font-black text-xl whitespace-nowrap ml-4">Rp {product.harga.toLocaleString('id-ID')}</span>
                          </button>
                        ))}
                      {products.filter(p => {
                        if (p.category !== 'nitrogen' && !p.category?.startsWith('nitrogen')) return false;
                        const name = (p.name || '').toLowerCase();
                        const cat = (p.category || '').toLowerCase();
                        const vTag = ((p as any).vehicle || '').toLowerCase();
                        if (vehicleType === 'motor') {
                          if (vTag === 'motor') return true;
                          if (vTag === 'mobil') return false;
                          return name.includes('motor') || cat.includes('motor') || (!name.includes('mobil') && !cat.includes('mobil'));
                        }
                        if (vehicleType === 'mobil') {
                          if (vTag === 'mobil') return true;
                          if (vTag === 'motor') return false;
                          return name.includes('mobil') || cat.includes('mobil');
                        }
                        return true;
                      }).length === 0 && (
                        <div className="text-center p-8 text-gray-600 font-bold border-2 border-dashed border-gray-300 rounded-2xl">
                          Belum ada layanan untuk {vehicleType}.
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === "retail" && (
              <div className="space-y-4">
                <div className="bg-gray-50 p-3 md:p-4 rounded-xl border space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                      <ScanLine size={20} className="text-blue-600" />
                      <span className="font-bold text-gray-800 text-sm md:text-base">Scan Barcode Produk</span>
                    </div>
                    <button 
                      onClick={() => setCameraActive(!cameraActive)}
                      className="bg-gray-800 hover:bg-gray-700 text-white px-3.5 py-1.5 md:px-4 md:py-2 rounded-lg flex items-center space-x-1.5 text-xs md:text-sm font-bold transition-all cursor-pointer"
                    >
                      <ScanLine size={16} />
                      <span>{cameraActive ? "Tutup Scanner" : "Buka Scanner"}</span>
                    </button>
                  </div>

                  {cameraActive && (
                    <div className="bg-slate-900 p-4 rounded-xl text-white space-y-3 animate-in fade-in duration-150">
                      <div className="flex space-x-2">
                        <input
                          type="text"
                          autoFocus
                          value={barcodeInput}
                          onChange={(e) => setBarcodeInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const trimmed = barcodeInput.trim();
                              if (!trimmed) return;
                              const match = products.find(p => 
                                (p.barcode && p.barcode.toLowerCase() === trimmed.toLowerCase()) || 
                                String(p.id) === trimmed || 
                                p.name.toLowerCase() === trimmed.toLowerCase()
                              );
                              if (match) {
                                addToCart(match);
                                setBarcodeInput("");
                                alert(`✅ ${match.name} berhasil ditambahkan ke keranjang!`);
                              } else {
                                alert(`⚠️ Produk dengan barcode "${trimmed}" tidak ditemukan.`);
                              }
                            }
                          }}
                          placeholder="Tembak scanner gun atau ketik barcode produk..."
                          className="flex-1 bg-slate-800 border-2 border-slate-700 focus:border-blue-500 rounded-lg px-3 py-2 text-white font-mono font-bold text-sm outline-none placeholder:text-slate-500 placeholder:font-sans"
                        />
                        <button
                          onClick={() => {
                            const trimmed = barcodeInput.trim();
                            if (!trimmed) return;
                            const match = products.find(p => 
                              (p.barcode && p.barcode.toLowerCase() === trimmed.toLowerCase()) || 
                              String(p.id) === trimmed || 
                              p.name.toLowerCase() === trimmed.toLowerCase()
                            );
                            if (match) {
                              addToCart(match);
                              setBarcodeInput("");
                              alert(`✅ ${match.name} berhasil ditambahkan ke keranjang!`);
                            } else {
                              alert(`⚠️ Produk dengan barcode "${trimmed}" tidak ditemukan.`);
                            }
                          }}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-lg transition-colors cursor-pointer"
                        >
                          Scan
                        </button>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-slate-400 block mb-1">⚡ Barcode Terdaftar (Klik untuk scan cepat):</span>
                        <div className="flex flex-wrap gap-1.5">
                          {products.filter(p => p.barcode).map(p => (
                            <button
                              key={p.id}
                              onClick={() => {
                                addToCart(p);
                                alert(`✅ ${p.name} berhasil ditambahkan ke keranjang!`);
                              }}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md text-xs font-mono text-blue-300 transition-colors cursor-pointer"
                            >
                              {p.barcode} ({p.name})
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 mt-4">
                  {products.filter(p => p.category === 'ritel').map((product) => (
                    <button
                      key={product.id}
                      onClick={() => addToCart(product)}
                      className="p-3 border border-gray-100 rounded-2xl hover:border-gray-800 hover:shadow-lg hover:-translate-y-1 bg-white transition-all flex flex-col items-center overflow-hidden"
                    >
                      <div className="w-full aspect-square bg-gray-50 rounded-xl mb-3 overflow-hidden flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={product.img || "https://placehold.co/200x200/eff6ff/2563eb?text=No+Image"} alt={product.name} className="object-cover w-full h-full" />
                      </div>
                      <span className="text-xs md:text-sm font-bold text-gray-800 text-center leading-tight mb-1">{product.name}</span>
                      {product.barcode && (
                        <span className="text-[10px] font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded mb-1">
                          {product.barcode}
                        </span>
                      )}
                      <span className="text-gray-800 font-black text-sm md:text-base">Rp {product.harga.toLocaleString('id-ID')}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Kanan: Cart / Struk - Always visible on Desktop & Tablet */}
        <div className="w-[340px] xl:w-[410px] bg-white shadow-xl flex flex-col border-l z-10 relative shrink-0 h-full">
          <div className="p-3 md:p-4 bg-gray-800 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2 md:space-x-3">
              
              <ShoppingCart size={20} className="md:w-5 md:h-5" />
              <h2 className="text-base md:text-lg font-bold">Pesanan Saat Ini</h2>
            </div>
            <div className="bg-gray-700 px-2.5 py-1 rounded-full text-xs md:text-sm font-bold">
              {cart.reduce((s, i) => s + i.qty, 0)} Item
            </div>
          </div>
          
          {/* Cart List */}
          <div className="flex-1 overflow-y-auto p-2 min-h-0">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-500 font-bold space-y-3 py-10 md:py-16">
                <ShoppingCart size={48} className="mb-2 md:w-16 md:h-16" />
                <p className="text-base md:text-lg font-medium">Keranjang Kosong</p>
              </div>
            ) : (
              <div className="space-y-2 p-1 md:p-2">
                {cart.map((item) => (
                  <div key={item.id} className="flex justify-between items-center p-2.5 md:p-3 bg-white border border-gray-100 shadow-sm rounded-xl shrink-0">
                    <div className="flex-1 pr-2">
                      <div className="font-bold text-gray-800 text-sm md:text-base leading-tight">{item.name}</div>
                      <div className="text-xs md:text-sm text-gray-700 font-bold mt-0.5 md:mt-1">Rp {item.harga.toLocaleString('id-ID')} / item</div>
                    </div>
                    
                    <div className="flex items-center space-x-1.5 md:space-x-2 shrink-0">
                      <div className="flex items-center bg-gray-50 rounded-xl p-1 border border-gray-200">
                        <button onClick={() => updateQty(item.id, -1)} className="p-2.5 text-gray-800 hover:bg-gray-200 active:bg-gray-300 rounded-lg transition-colors cursor-pointer">
                          <Minus size={16} className="stroke-[3]" />
                        </button>
                        <span className="font-black w-8 text-center text-base text-gray-900">{item.qty}</span>
                        <button onClick={() => updateQty(item.id, 1)} className="p-2.5 text-gray-800 hover:bg-gray-200 active:bg-gray-300 rounded-lg transition-colors cursor-pointer">
                          <Plus size={16} className="stroke-[3]" />
                        </button>
                      </div>
                      <button onClick={() => removeItem(item.id)} className="p-2.5 text-red-600 hover:bg-red-50 active:bg-red-100 rounded-xl border border-transparent hover:border-red-200 transition-colors cursor-pointer">
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment Panel - Ultra Compact Professional POS Style */}
          <div className="bg-white border-t shadow-[0_-4px_10px_rgba(0,0,0,0.03)] p-3 md:p-4 shrink-0 z-20">
            {/* Top Bar: Actions */}
            <div className="flex justify-between items-center mb-3">
              <div className="flex space-x-1.5 md:space-x-2">
                <button 
                  onClick={clearCart} 
                  disabled={cart.length === 0}
                  className="p-1.5 md:px-3 md:py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 font-semibold text-xs md:text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  title="Batalkan Transaksi"
                >
                  <XCircle size={18} className="md:w-5 md:h-5" />
                  <span className="inline ml-1.5">Batal</span>
                </button>
                <button 
                  onClick={reprintLastReceipt}
                  disabled={!lastCart}
                  className="p-1.5 md:px-3 md:py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-semibold text-xs md:text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  title="Cetak Ulang Struk"
                >
                  <RefreshCcw size={18} className="md:w-5 md:h-5" />
                  <span className="inline ml-1.5">Reprint</span>
                </button>
              </div>
            </div>

            {/* Main Checkout Button */}
            <button
              onClick={handleStartPengerjaan}
              disabled={cart.length === 0 || isProcessing}
              className={`w-full p-3.5 md:p-4 rounded-xl flex justify-between items-center transition-all shadow-md group ${
                cart.length === 0 
                ? "bg-gray-300 shadow-none cursor-not-allowed" 
                : "bg-blue-600 hover:bg-blue-700 active:bg-blue-800 hover:shadow-blue-500/30"
              }`}
            >
              <div className="flex items-center space-x-2 text-white/90 group-hover:text-white">
                {isProcessing ? (
                  <span className="animate-pulse flex items-center space-x-2"><Video size={20} className="md:w-[24px] md:h-[24px]" /> <span>Memulai...</span></span>
                ) : (
                  <>
                    <Wrench size={20} className="md:w-[24px] md:h-[24px]" />
                    <span className="text-sm md:text-base font-bold uppercase tracking-wider">
                      PROSES PENGERJAAN
                    </span>
                  </>
                )}
              </div>
              <div className="text-white text-xl md:text-2xl font-black text-right leading-none">
                <span className="text-xs md:text-sm font-medium opacity-80 block mb-0.5 text-right uppercase tracking-wider">Total</span>
                Rp {totalAmount.toLocaleString('id-ID')}
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Secure Post-Paid Workflow: Layar Pengerjaan & Pembayaran */}
      {checkoutStep === "payment" && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-[2rem] p-6 md:p-8 w-full max-w-md max-h-[92vh] overflow-y-auto my-auto shadow-2xl flex flex-col items-center space-y-5 animate-in zoom-in-95 duration-200">
            
            <div className="flex flex-col items-center text-center space-y-1 mb-2">
              <div className="w-16 h-16 rounded-full flex items-center justify-center shadow-inner border-4 bg-green-50 text-green-600 border-green-100 mb-2">
                <CheckCircle size={32} strokeWidth={3} />
              </div>
              <h2 className="text-xl md:text-2xl font-black text-gray-800 tracking-tight">Sedang Dikerjakan...</h2>
              <p className="text-gray-700 font-semibold text-xs md:text-sm">Data tercatat di server. Selesaikan pengerjaan, lalu minta pembayaran ke pelanggan.</p>
            </div>

            {/* Tombol Penghenti Katup Cepat (Dual-Cutoff Safety) */}
            <div className="w-full">
              {isValveStoppedManually ? (
                <div className="w-full py-2.5 px-4 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 shadow-sm">
                  <CheckCircle size={15} className="text-emerald-600" />
                  <span>Katup Solenoid Sudah Ditutup</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleMatikanKatupCepat}
                  className="w-full py-2.5 px-4 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 transition-all shadow-sm active:scale-98 cursor-pointer"
                >
                  <XCircle size={15} className="text-amber-700" />
                  <span>🛑 Selesai Isi / Matikan Katup Sekarang</span>
                </button>
              )}
            </div>
            
            {/* Panel Khusus Cek Bocor (Rp 0) - Bisa langsung Upgrade ke Tambal Ban jika ternyata bocor */}
            {isCekBocorCart && (
              <div className="w-full bg-sky-50 border border-sky-200 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-sky-900 uppercase tracking-wide">Hasil Cek Kebocoran Ban</span>
                  <span className="text-[10px] font-bold bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full">Audit PSI Aktif</span>
                </div>
                <p className="text-[11px] text-sky-800 font-medium leading-snug">
                  Jika ban <b>beneran bocor</b>, klik tombol upgrade di bawah. Jika <b>tidak bocor</b>, langsung selesaikan sebagai Cek Gratis (Rp 0).
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleUpgradeCekBocorToTambal("motor")}
                    className="py-2 px-2.5 bg-white hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                  >
                    Bocor → Tambal Motor
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpgradeCekBocorToTambal("mobil")}
                    className="py-2 px-2.5 bg-white hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                  >
                    Bocor → Tambal Mobil
                  </button>
                </div>
              </div>
            )}

            {/* Payment Collection Form */}
            <div className="w-full bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-4">
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm font-bold text-gray-700 uppercase">Tagihan Pelanggan</span>
                <span className="text-2xl font-black text-blue-600">
                  {totalAmount === 0 && isCekBocorCart ? "Rp 0 (Gratis)" : `Rp ${totalAmount.toLocaleString('id-ID')}`}
                </span>
              </div>
              
              {/* Input Plat Nomor Pelanggan (Loyalti Poin) */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-gray-700">Plat Kendaraan (Loyalti Poin)</label>
                  <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-black">+10 Poin</span>
                </div>
                <input 
                  type="text" 
                  value={customerPlat}
                  onChange={(e) => setCustomerPlat(e.target.value.toUpperCase())}
                  placeholder="Misal: B 1234 ABC (Opsional)" 
                  className="w-full px-3.5 py-2.5 border-2 border-gray-200 rounded-xl text-sm font-mono font-bold uppercase focus:border-blue-500 focus:outline-none bg-white text-gray-900 placeholder:normal-case placeholder:font-sans placeholder:font-normal"
                />
              </div>

              <div className="flex bg-gray-200 p-1 rounded-xl">
                <button
                  onClick={() => setPaymentMethod("CASH")}
                  className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                    paymentMethod === "CASH" ? "bg-white text-blue-700 shadow-sm font-black" : "text-gray-700 font-bold hover:text-gray-900"
                  }`}
                >
                  TUNAI
                </button>
                <button
                  onClick={() => setPaymentMethod("QRIS")}
                  className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                    paymentMethod === "QRIS" ? "bg-white text-blue-700 shadow-sm font-black" : "text-gray-700 font-bold hover:text-gray-900"
                  }`}
                >
                  QRIS
                </button>
              </div>

              {paymentMethod === "CASH" && (
                <div className="space-y-3">
                  <div className="flex space-x-2">
                    <div className="flex-1 relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-700 font-bold text-sm">Rp</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cashReceived ? cashReceived.toLocaleString('id-ID') : ''}
                        onChange={handleCashChange}
                        placeholder="0"
                        className="w-full text-right text-xl font-bold pl-8 pr-3 py-3 rounded-xl border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none text-gray-900 bg-white transition-all"
                      />
                    </div>
                    <div className="w-[120px] flex flex-col justify-center px-3 bg-gray-200 rounded-xl shrink-0">
                      <span className="text-xs text-gray-700 font-extrabold uppercase">Kembali</span>
                      <span className={`font-bold text-base leading-none mt-1 ${kembalian > 0 ? 'text-green-600' : 'text-gray-600'}`}>
                        Rp {kembalian.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <button onClick={() => setCashReceived(totalAmount)} className="flex-1 py-3 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 hover:bg-blue-50 hover:border-blue-300 active:scale-95 transition-all shadow-sm cursor-pointer">Uang Pas</button>
                    <button onClick={() => setCashReceived(50000)} className="flex-1 py-3 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 hover:bg-blue-50 hover:border-blue-300 active:scale-95 transition-all shadow-sm cursor-pointer">50rb</button>
                    <button onClick={() => setCashReceived(100000)} className="flex-1 py-3 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 hover:bg-blue-50 hover:border-blue-300 active:scale-95 transition-all shadow-sm cursor-pointer">100rb</button>
                  </div>
                </div>
              )}
            </div>
            
            <button 
              onClick={handleSelesaikanPembayaran} 
              disabled={isProcessing || (totalAmount > 0 && paymentMethod === "CASH" && cashReceived < totalAmount)} 
              className="w-full py-4 bg-gray-900 hover:bg-black text-white rounded-2xl font-black text-lg shadow-xl shadow-gray-900/20 transition-all flex justify-center items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? (
                <span className="animate-pulse">Menyimpan...</span>
              ) : (
                <>
                  <Printer size={20} />
                  <span>{totalAmount === 0 && isCekBocorCart ? "SELESAI (CEK BOCOR GRATIS Rp 0)" : "LUNASI & CETAK STRUK"}</span>
                </>
              )}
            </button>
            
          </div>
        </div>
      )}

      {/* Menu Khusus Pengeluaran & Ceklist Harian SPV */}
      <SpvExpenseChecklistModal
        isOpen={showSpvMenuModal}
        onClose={() => setShowSpvMenuModal(false)}
        spvName={operator?.name || "Supervisor"}
        defaultBranch={branchName || "Graha Prima"}
        branches={branchesList}
      />
    </div>
  );
}
