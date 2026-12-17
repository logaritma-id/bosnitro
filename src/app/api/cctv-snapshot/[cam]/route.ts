import { NextRequest } from 'next/server';

/**
 * Snapshot realtime dari kamera CCTV (ISAPI `/ISAPI/Streaming/channels/101/picture`),
 * dipakai sebagai bukti transaksi saat tombol "Mulai Pengerjaan" ditekan.
 *
 * Endpoint ini memanggil "jembatan" di outlet (Raspberry Pi/NVR/box lain) yang bisa
 * menjangkau kamera di jaringan lokal — kamera tidak bisa dihubungi langsung dari
 * Vercel karena Telkomsel Orbit memakai CGNAT.
 *
 * Env:
 *   CCTV_SNAPSHOT_URL  = "http://192.168.1.50:8080/snapshot"   (tanpa /<kamera>)
 *   CCTV_SNAPSHOT_USER / CCTV_SNAPSHOT_PASS   (opsional, Basic auth)
 *   CCTV_TOKEN                          (gerbang sederhana, sama seperti proxy HLS)
 */

const SNAPSHOT_BASE = process.env.CCTV_SNAPSHOT_URL || "";
const SNAPSHOT_USER = process.env.CCTV_SNAPSHOT_USER || "";
const SNAPSHOT_PASS = process.env.CCTV_SNAPSHOT_PASS || "";
const PROXY_TOKEN = process.env.CCTV_TOKEN || "";

const CAM_RE = /^[A-Za-z0-9._-]+$/;

function authHeaders(): Record<string, string> {
  if (!SNAPSHOT_USER) return {};
  return { Authorization: "Basic " + Buffer.from(`${SNAPSHOT_USER}:${SNAPSHOT_PASS}`).toString("base64") };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ cam: string }> }
) {
  if (PROXY_TOKEN && request.nextUrl.searchParams.get("t") !== PROXY_TOKEN) {
    return new Response(JSON.stringify({ error: "Token CCTV tidak valid" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!SNAPSHOT_BASE) {
    return new Response(
      JSON.stringify({ error: "CCTV_SNAPSHOT_URL belum diset (jembatan di outlet belum ada)" }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  const { cam } = await params;
  if (!CAM_RE.test(cam) || cam === "." || cam === "..") {
    return new Response(JSON.stringify({ error: "Nama kamera tidak valid" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const upstream = await fetch(`${SNAPSHOT_BASE.replace(/\/+$/, "")}/${cam}`, {
      headers: { ...authHeaders(), Accept: "image/jpeg,image/*" },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!upstream.ok) {
      return new Response(JSON.stringify({ error: `Kamera tidak merespons (${upstream.status})` }), {
        status: upstream.status === 401 || upstream.status === 403 ? 403 : 502,
        headers: { "Content-Type": "application/json" },
      });
    }

    const bytes = await upstream.arrayBuffer();
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "image/jpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Jembatan CCTV tidak bisa dihubungi" }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }
}