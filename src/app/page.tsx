import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Gauge,
  MapPin,
  MessageCircle,
  Phone,
  Receipt,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
} from "lucide-react";
import Link from "next/link";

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
    badge: "Buka",
  },
  {
    name: "Cabang Graha Melasty",
    area: "Tambun Selatan, Kab. Bekasi",
    hours: "Setiap Hari • 07.00 – 21.00 WIB",
    badge: "Buka",
  },
  {
    name: "Cabang Buwek",
    area: "Sumberjaya, Tambun Selatan",
    hours: "Setiap Hari • 07.00 – 21.00 WIB",
    badge: "Buka",
  },
];

const SERVICE_STANDARDS = [
  {
    step: "01",
    title: "Cek Kondisi & Pilih Layanan",
    desc: "Teknisi memeriksa tekanan dan kondisi ban kendaraan Anda sebelum memberikan rekomendasi layanan yang tepat.",
    icon: Gauge,
  },
  {
    step: "02",
    title: "Pengisian Nitrogen Presisi",
    desc: "Peralatan terkalibrasi otomatis memastikan tekanan angin sesuai standar pabrikan motor maupun mobil.",
    icon: Zap,
  },
  {
    step: "03",
    title: "Standar Keamanan & Kualitas",
    desc: "Proses pengerjaan bersih, rapi, dan diawasi langsung oleh standar mutu outlet Al-Kahfi.",
    icon: ShieldCheck,
  },
  {
    step: "04",
    title: "Transparan & Struk Resmi",
    desc: "Harga jelas tanpa biaya tersembunyi, disertai bukti transaksi resmi untuk setiap layanan kendaraan Anda.",
    icon: Receipt,
  },
];

const WHATSAPP_URL =
  "https://wa.me/6281313907843?text=Halo%20Al-Kahfi%2C%20saya%20ingin%20bertanya%20mengenai%20layanan%20atau%20kemitraan.";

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
              Layanan &amp; Harga
            </a>
            <a href="#keunggulan" className="hover:text-[#012B89] transition-colors">
              Standar Layanan
            </a>
            <a href="#cabang" className="hover:text-[#012B89] transition-colors">
              Lokasi Cabang
            </a>
            <a href="#kontak" className="hover:text-[#012B89] transition-colors">
              Hubungi Kami
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <a
              href="#cabang"
              className="px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-bold text-[#012B89] bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors whitespace-nowrap"
            >
              <span className="sm:hidden">Cabang</span>
              <span className="hidden sm:inline">Lokasi Cabang</span>
            </a>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm flex items-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
        {/* Mobile Section Quick Nav */}
        <nav className="md:hidden border-t border-slate-100 px-3 py-1.5 flex items-center justify-around gap-2 text-xs font-semibold text-slate-600 bg-slate-50/80">
          <a href="#layanan" className="hover:text-[#012B89] whitespace-nowrap py-0.5">
            Layanan
          </a>
          <a href="#keunggulan" className="hover:text-[#012B89] whitespace-nowrap py-0.5">
            Standar
          </a>
          <a href="#cabang" className="hover:text-[#012B89] whitespace-nowrap py-0.5">
            Cabang
          </a>
          <a href="#kontak" className="hover:text-[#012B89] whitespace-nowrap py-0.5">
            Kontak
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
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Perawatan Ban &amp; Nitrogen Terpercaya</span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-[42px] xl:text-5xl font-black leading-[1.15] tracking-tight">
                Layanan Pengisian Nitrogen &amp; Perawatan Ban Profesional{" "}
                <span className="text-yellow-300">untuk Kendaraan Anda</span>
              </h1>

              <p className="text-blue-100 text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl">
                Al-Kahfi menghadirkan layanan pengisian angin nitrogen murni,
                tambal ban tubeless, dan penggantian oli dengan{" "}
                <strong className="text-white">standar tekanan presisi</strong>,{" "}
                <strong className="text-white">harga transparan</strong>, serta
                pelayanan cepat di seluruh cabang kami.
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                <a
                  href="#layanan"
                  className="px-5 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-red-900/30 flex items-center justify-center gap-2 transition-all"
                >
                  <span>Lihat Layanan &amp; Harga</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#cabang"
                  className="px-5 py-3 rounded-xl bg-white text-[#012B89] hover:bg-slate-100 font-bold text-sm sm:text-base shadow-lg flex items-center justify-center gap-2 transition-all"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Cari Cabang Terdekat</span>
                </a>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>Hubungi Kami</span>
                </a>
              </div>
            </div>

            {/* Right Executive Showcase Card */}
            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl sm:rounded-3xl p-4 sm:p-5 lg:p-6 shadow-2xl space-y-3.5 sm:space-y-4">
                <div className="flex items-center justify-between border-b border-white/15 pb-3.5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-yellow-300">
                      Mengapa Memilih Al-Kahfi
                    </p>
                    <h2 className="text-lg font-extrabold text-white mt-0.5">
                      Standar Kualitas &amp; Kenyamanan
                    </h2>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    Buka Setiap Hari
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-start gap-3.5 bg-white/10 rounded-2xl p-3.5 border border-white/10">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/30 flex items-center justify-center shrink-0">
                      <Gauge className="w-5 h-5 text-yellow-300" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">
                        Nitrogen Murni &amp; Tekanan Akurat
                      </h3>
                      <p className="text-xs text-blue-100 mt-0.5">
                        Menjaga ban lebih dingin, mencegah oksidasi velg, dan membuat tarikan kendaraan lebih ringan.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 bg-white/10 rounded-2xl p-3.5 border border-white/10">
                    <div className="w-10 h-10 rounded-xl bg-red-500/30 flex items-center justify-center shrink-0">
                      <Award className="w-5 h-5 text-yellow-300" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">
                        Teknisi Berpengalaman &amp; Ramah
                      </h3>
                      <p className="text-xs text-blue-100 mt-0.5">
                        Pengerjaan cepat, teliti, dan menggunakan peralatan standar bengkel modern.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 bg-white/10 rounded-2xl p-3.5 border border-white/10">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/30 flex items-center justify-center shrink-0">
                      <Receipt className="w-5 h-5 text-yellow-300" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">
                        Pembayaran Tunai &amp; QRIS + Struk Resmi
                      </h3>
                      <p className="text-xs text-blue-100 mt-0.5">
                        Transaksi tercatat rapi dengan harga standar yang sama di seluruh cabang Al-Kahfi.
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
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 text-center lg:text-left">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-xl sm:text-3xl font-black text-[#012B89]">
                4 Cabang
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600 mt-1">
                Melayani wilayah Bekasi &amp; Tambun
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-xl sm:text-3xl font-black text-[#012B89]">
                99% Murni
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600 mt-1">
                Kualitas gas nitrogen terfilter optimal
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-xl sm:text-3xl font-black text-[#012B89]">
                Tunai &amp; QRIS
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600 mt-1">
                Kemudahan pembayaran non-tunai
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-xl sm:text-3xl font-black text-red-600">
                Presisi Tinggi
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-600 mt-1">
                Tekanan angin aman &amp; stabil untuk ban
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="layanan" className="py-12 sm:py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <span className="text-xs font-extrabold uppercase tracking-widest text-red-600">
            Layanan &amp; Tarif Resmi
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
              Tersedia kebutuhan pelumas dan perlindungan ban kendaraan berkualitas untuk perjalanan Anda.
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

      {/* Standards Section */}
      <section id="keunggulan" className="bg-slate-900 text-white py-12 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
            <div className="max-w-2xl">
              <span className="text-xs font-extrabold uppercase tracking-widest text-yellow-400">
                Standar Operasional Al-Kahfi
              </span>
              <h2 className="text-2xl sm:text-3xl font-black mt-2">
                Proses Pelayanan Cepat, Rapi &amp; Terstandarisasi
              </h2>
              <p className="text-slate-300 text-sm sm:text-base mt-3">
                Setiap kendaraan ditangani melalui prosedur pelayanan yang konsisten untuk menjamin keamanan berkendara Anda.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-emerald-300 shrink-0 self-start md:self-auto">
              <ShieldCheck className="w-4 h-4" />
              <span>Jaminan Kualitas &amp; Harga Resmi</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {SERVICE_STANDARDS.map((item) => {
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
      <section id="cabang" className="py-12 sm:py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <span className="text-xs font-extrabold uppercase tracking-widest text-red-600">
            Lokasi Outlet
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
            Jaringan Cabang Resmi Al-Kahfi
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-3">
            Kunjungi outlet terdekat kami untuk perawatan ban dan pengisian nitrogen kendaraan Anda.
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

      {/* Contact & Partnership Section */}
      <section id="kontak" className="bg-blue-50/70 border-t border-blue-100 py-12 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="max-w-xl">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#012B89]">
                Layanan Pelanggan &amp; Informasi
              </span>
              <h2 className="text-2xl font-black text-slate-900 mt-1">
                Butuh Bantuan atau Informasi Kemitraan?
              </h2>
              <p className="text-sm text-slate-600 mt-2">
                Tim Al-Kahfi siap membantu pertanyaan seputar lokasi cabang, layanan kendaraan, maupun kerja sama bisnis.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2.5 shadow-sm transition-colors"
              >
                <MessageCircle className="w-5 h-5 shrink-0" />
                <span>Chat WhatsApp (0813-1390-7843)</span>
              </a>
              <a
                href="#layanan"
                className="px-6 py-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>Cek Tarif Layanan</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Professional Footer */}
      <footer className="bg-slate-950 text-slate-400 py-8 sm:py-10 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-center sm:text-left">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center">
            <span className="font-black text-white tracking-wide">AL-KAHFI</span>
            <span>•</span>
            <span>Smart Nitrogen &amp; Automotive Care</span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 flex-wrap justify-center">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <Phone className="w-3.5 h-3.5 text-yellow-400" />
              0813-1390-7843
            </span>
            <span className="hidden sm:inline">|</span>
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
