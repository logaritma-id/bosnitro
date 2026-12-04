import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  Cpu,
  Lock,
  MapPin,
  Phone,
  Printer,
  ShieldCheck,
  Smartphone,
  Wrench,
  Zap,
} from "lucide-react";

const BRANCHES = [
  {
    name: "Cabang Graha Prima",
    area: "Tambun Selatan, Kab. Bekasi",
    hours: "Setiap Hari • 07.00 – 21.00 WIB",
    badge: "Outlet Utama",
  },
  {
    name: "Cabang Regency",
    area: "Bekasi Timur / Regency",
    hours: "Setiap Hari • 07.00 – 21.00 WIB",
    badge: "Aktif",
  },
  {
    name: "Cabang Graha Melasty",
    area: "Tambun Selatan, Kab. Bekasi",
    hours: "Setiap Hari • 07.00 – 21.00 WIB",
    badge: "Aktif",
  },
  {
    name: "Cabang Buwek",
    area: "Sumberjaya, Tambun Selatan",
    hours: "Setiap Hari • 07.00 – 21.00 WIB",
    badge: "Aktif",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Pencatatan Digital (Web POS)",
    desc: "Operator memilih layanan kendaraan dan mencatat transaksi langsung melalui tablet kasir terhubung cloud.",
    icon: Smartphone,
  },
  {
    step: "02",
    title: "Aktivasi Konsul Box (IoT)",
    desc: "Sistem otomatis mengirim perintah ke Konsul Box (ESP32) untuk membuka katup solenoid sesuai layanan tercatat.",
    icon: Cpu,
  },
  {
    step: "03",
    title: "Audit Visual CCTV & Struk",
    desc: "Kamera pengawas mengambil snapshot transaksi secara otomatis dan printer thermal mencetak bukti resmi.",
    icon: Camera,
  },
  {
    step: "04",
    title: "Laporan Real-Time Owner",
    desc: "Seluruh omzet, stok, dan laporan shift terkirim seketika ke Dashboard Owner dan notifikasi Telegram.",
    icon: BarChart3,
  },
];

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" className="flex items-center gap-2 sm:gap-3 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Logo Al-Kahfi"
              className="h-8 sm:h-10 w-auto object-contain shrink-0"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-black text-sm sm:text-lg tracking-tight text-[#012B89] leading-none truncate">
                AL-KAHFI
              </span>
              <span className="hidden sm:block text-[11px] font-semibold text-slate-500 tracking-wide uppercase mt-0.5 truncate">
                Nitrogen &amp; Automotive Care
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-semibold text-slate-600">
            <a href="#layanan" className="hover:text-[#012B89] transition-colors">
              Layanan
            </a>
            <a href="#teknologi" className="hover:text-[#012B89] transition-colors">
              Teknologi &amp; Alur Kerja
            </a>
            <a href="#cabang" className="hover:text-[#012B89] transition-colors">
              Jaringan Cabang
            </a>
            <a href="#portal" className="hover:text-[#012B89] transition-colors">
              Portal Sistem
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <Link
              href="/kasir"
              className="px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-bold text-[#012B89] bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors whitespace-nowrap"
            >
              <span className="sm:hidden">Kasir</span>
              <span className="hidden sm:inline">Portal Kasir</span>
            </Link>
            <Link
              href="/owner"
              className="px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-bold text-white bg-[#012B89] hover:bg-blue-900 shadow-sm flex items-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap"
            >
              <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span>Owner</span>
            </Link>
          </div>
        </div>
        {/* Mobile Section Quick Nav */}
        <nav className="md:hidden border-t border-slate-100 px-3 py-1.5 flex items-center justify-around gap-2 text-xs font-semibold text-slate-600 bg-slate-50/80">
          <a href="#layanan" className="hover:text-[#012B89] whitespace-nowrap py-0.5">
            Layanan
          </a>
          <a href="#teknologi" className="hover:text-[#012B89] whitespace-nowrap py-0.5">
            Alur Kerja
          </a>
          <a href="#cabang" className="hover:text-[#012B89] whitespace-nowrap py-0.5">
            Cabang
          </a>
          <a href="#portal" className="hover:text-[#012B89] whitespace-nowrap py-0.5">
            Portal
          </a>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#011c5c] via-[#012B89] to-[#0f3ea8] text-white">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-yellow-400 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-red-500 blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8 sm:pt-5 sm:pb-10 lg:pt-6 lg:pb-12 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-3.5 sm:space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-yellow-300 text-[11px] sm:text-xs font-bold uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>Otomatisasi &amp; Standar Layanan Modern</span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-[42px] xl:text-5xl font-black leading-[1.15] tracking-tight">
                Layanan Pengisian Nitrogen &amp; Perawatan Ban Profesional{" "}
                <span className="text-yellow-300">Berbasis Teknologi IoT</span>
              </h1>

              <p className="text-blue-100 text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl">
                Al-Kahfi menghadirkan standar baru pelayanan otomotif cepat,
                presisi, dan transparan. Didukung integrasi{" "}
                <strong className="text-white">Konsul Box IoT</strong>,{" "}
                <strong className="text-white">Web POS Kasir</strong>, serta{" "}
                <strong className="text-white">Audit CCTV Real-Time</strong> di
                seluruh jaringan cabang kami.
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                <Link
                  href="/kasir"
                  className="px-5 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-red-900/30 flex items-center justify-center gap-2 transition-all"
                >
                  <span>Buka Aplikasi Kasir</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/owner"
                  className="px-5 py-3 rounded-xl bg-white text-[#012B89] hover:bg-slate-100 font-bold text-sm sm:text-base shadow-lg flex items-center justify-center gap-2 transition-all"
                >
                  <Lock className="w-4 h-4" />
                  <span>Dashboard Owner</span>
                </Link>
                <Link
                  href="/status"
                  className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                >
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <span>Status Sistem</span>
                </Link>
              </div>
            </div>

            {/* Right Executive Showcase Card */}
            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl sm:rounded-3xl p-4 sm:p-5 lg:p-6 shadow-2xl space-y-3.5 sm:space-y-4">
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-yellow-300">
                      Arsitektur Terintegrasi
                    </p>
                    <h2 className="text-lg font-extrabold text-white mt-0.5">
                      Al-Kahfi Smart Outlet System
                    </h2>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Cloud Active
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-start gap-3.5 bg-white/10 rounded-2xl p-3.5 border border-white/10">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/30 flex items-center justify-center shrink-0">
                      <Cpu className="w-5 h-5 text-yellow-300" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">
                        Konsul Box (ESP32 Controller)
                      </h3>
                      <p className="text-xs text-blue-100 mt-0.5">
                        Kontrol katup solenoid otomatis yang sinkron langsung dengan transaksi kasir.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 bg-white/10 rounded-2xl p-3.5 border border-white/10">
                    <div className="w-10 h-10 rounded-xl bg-red-500/30 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5 text-yellow-300" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">
                        Verifikasi CCTV &amp; Telegram AI
                      </h3>
                      <p className="text-xs text-blue-100 mt-0.5">
                        Pengambilan foto otomatis setiap transaksi dan pelaporan langsung ke Owner.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 bg-white/10 rounded-2xl p-3.5 border border-white/10">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/30 flex items-center justify-center shrink-0">
                      <Printer className="w-5 h-5 text-yellow-300" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">
                        Kasir Digital &amp; Struk Resmi
                      </h3>
                      <p className="text-xs text-blue-100 mt-0.5">
                        Mendukung pembayaran Tunai &amp; QRIS dengan cetak struk thermal Bluetooth.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Metrics Strip */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center lg:text-left">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-2xl sm:text-3xl font-black text-[#012B89]">
                4 Cabang
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600 mt-1">
                Melayani wilayah Bekasi &amp; Tambun
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-2xl sm:text-3xl font-black text-[#012B89]">
                100% Digital
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600 mt-1">
                Pencatatan transaksi &amp; shift otomatis
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-2xl sm:text-3xl font-black text-[#012B89]">
                Real-Time
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600 mt-1">
                Audit CCTV &amp; notifikasi Telegram Owner
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-2xl sm:text-3xl font-black text-red-600">
                Presisi Tinggi
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600 mt-1">
                Tekanan angin optimal &amp; aman bagi ban
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="layanan" className="py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-extrabold uppercase tracking-widest text-red-600">
            Layanan Kami
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
            Standar Pelayanan Cepat &amp; Terukur untuk Kendaraan Anda
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-3">
            Harga transparan dengan kualitas pengerjaan profesional untuk sepeda motor maupun mobil.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Motor Card */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow p-6 flex flex-col">
            <div className="h-44 bg-[#EFF6FD] rounded-2xl flex items-center justify-center p-4 mb-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/motor-nitrogen.png"
                alt="Layanan Sepeda Motor"
                className="h-36 w-auto object-contain"
              />
            </div>
            <h3 className="text-xl font-black text-slate-900">
              Layanan Sepeda Motor
            </h3>
            <p className="text-sm text-slate-600 mt-1 mb-4">
              Pengisian nitrogen murni untuk menjaga suhu ban tetap stabil dan hemat bahan bakar.
            </p>
            <ul className="space-y-2.5 text-sm mt-auto pt-4 border-t border-slate-100">
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Isi Baru Nitrogen
                </span>
                <span className="font-bold text-[#012B89]">Rp 5.000</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Tambah Angin Nitrogen
                </span>
                <span className="font-bold text-[#012B89]">Rp 2.000</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Tambal Ban Tubeless
                </span>
                <span className="font-bold text-[#012B89]">Rp 15.000</span>
              </li>
            </ul>
          </div>

          {/* Mobil Card */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow p-6 flex flex-col">
            <div className="h-44 bg-[#EFF6FD] rounded-2xl flex items-center justify-center p-4 mb-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/mobil-nitrogen.png"
                alt="Layanan Mobil"
                className="h-36 w-auto object-contain"
              />
            </div>
            <h3 className="text-xl font-black text-slate-900">Layanan Mobil</h3>
            <p className="text-sm text-slate-600 mt-1 mb-4">
              Tekanan nitrogen terkalibrasi untuk kenyamanan berkendara dan umur ban lebih panjang.
            </p>
            <ul className="space-y-2.5 text-sm mt-auto pt-4 border-t border-slate-100">
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Isi Baru Nitrogen
                </span>
                <span className="font-bold text-[#012B89]">Rp 10.000</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Tambah Angin Nitrogen
                </span>
                <span className="font-bold text-[#012B89]">Rp 5.000</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Tambal Ban Mobil
                </span>
                <span className="font-bold text-[#012B89]">Rp 25.000</span>
              </li>
            </ul>
          </div>

          {/* Ritel & Perawatan Card */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow p-6 flex flex-col">
            <div className="h-44 bg-gradient-to-br from-slate-900 to-[#012B89] rounded-2xl flex flex-col items-center justify-center p-6 mb-5 text-white text-center">
              <Wrench className="w-12 h-12 text-yellow-300 mb-3" />
              <span className="font-extrabold text-lg">
                Ritel &amp; Perawatan Rutin
              </span>
              <span className="text-xs text-blue-200 mt-1">
                Produk Pilihan Terjamin Keasliannya
              </span>
            </div>
            <h3 className="text-xl font-black text-slate-900">
              Oli, Cairan Tubeless &amp; Aksesoris
            </h3>
            <p className="text-sm text-slate-600 mt-1 mb-4">
              Tersedia kebutuhan pelumas dan perlindungan ban kendaraan dengan stok terpantau otomatis.
            </p>
            <ul className="space-y-2.5 text-sm mt-auto pt-4 border-t border-slate-100">
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Ganti Oli Mesin
                </span>
                <span className="font-bold text-[#012B89]">Tersedia</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Cairan Anti Bocor Tubeless
                </span>
                <span className="font-bold text-[#012B89]">Tersedia</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Pentil &amp; Tutup Ban
                </span>
                <span className="font-bold text-[#012B89]">Tersedia</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Workflow & IoT Architecture Section */}
      <section id="teknologi" className="bg-slate-900 text-white py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <span className="text-xs font-extrabold uppercase tracking-widest text-yellow-400">
                Workflow Sistem Perusahaan
              </span>
              <h2 className="text-2xl sm:text-3xl font-black mt-2">
                Alur Operasional Otomatisasi Al-Kahfi
              </h2>
              <p className="text-slate-300 text-sm sm:text-base mt-3">
                Setiap transaksi di lapangan melewati 4 tahap kendali mutu digital untuk menjamin pelayanan prima bagi pelanggan dan transparansi penuh bagi manajemen.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-emerald-300 shrink-0">
              <ShieldCheck className="w-4 h-4" />
              <span>Zero Leakage &amp; Dual-Cutoff Safety</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6 flex flex-col justify-between hover:border-blue-500/60 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-11 h-11 rounded-xl bg-[#012B89] border border-blue-500/40 flex items-center justify-center text-yellow-300">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-2xl font-black text-slate-600">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Branches Section */}
      <section id="cabang" className="py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-extrabold uppercase tracking-widest text-red-600">
            Lokasi Outlet
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
            Jaringan Cabang Resmi Al-Kahfi
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-3">
            Seluruh cabang terhubung dalam satu sistem manajemen pusat secara real-time.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {BRANCHES.map((branch) => (
            <div
              key={branch.name}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#012B89] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {branch.badge}
                  </span>
                </div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  {branch.name}
                </h3>
                <p className="text-xs text-slate-600 font-medium mt-1">
                  {branch.area}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-500">
                {branch.hours}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Portal Access Section */}
      <section id="portal" className="bg-blue-50/70 border-t border-blue-100 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#012B89]">
                Akses Internal &amp; Operasional
              </span>
              <h2 className="text-2xl font-black text-slate-900 mt-1">
                Portal Aplikasi Al-Kahfi
              </h2>
              <p className="text-sm text-slate-600 mt-2">
                Pilih portal sesuai peran Anda. Portal Owner dilindungi Master PIN demi menjaga kerahasiaan data keuangan perusahaan.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 w-full lg:w-auto">
              <Link
                href="/kasir"
                className="px-5 py-4 rounded-2xl bg-[#012B89] hover:bg-blue-900 text-white font-bold text-sm flex items-center justify-between gap-3 shadow-sm transition-colors"
              >
                <div>
                  <div className="text-xs text-blue-200 font-medium">Operator</div>
                  <div>Portal Kasir POS</div>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>

              <Link
                href="/owner"
                className="px-5 py-4 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center justify-between gap-3 shadow-sm transition-colors"
              >
                <div>
                  <div className="text-xs text-red-100 font-medium">Manajemen</div>
                  <div>Owner Dashboard</div>
                </div>
                <Lock className="w-4 h-4 shrink-0" />
              </Link>

              <Link
                href="/status"
                className="px-5 py-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold text-sm flex items-center justify-between gap-3 transition-colors"
              >
                <div>
                  <div className="text-xs text-slate-500 font-medium">Monitoring</div>
                  <div>Status Sentinel</div>
                </div>
                <Activity className="w-4 h-4 text-emerald-600 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Professional Footer */}
      <footer className="bg-slate-950 text-slate-400 py-10 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-3">
            <span className="font-black text-white tracking-wide">AL-KAHFI</span>
            <span>•</span>
            <span>Smart Nitrogen &amp; Automotive Care</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <Phone className="w-3.5 h-3.5 text-yellow-400" />
              0813-1390-7843
            </span>
            <span>|</span>
            <span>
              Technology Partner:{" "}
              <strong className="text-white">Logaritma ID</strong>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
