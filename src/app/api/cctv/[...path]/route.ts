import { NextRequest } from 'next/server';

/**
 * Proxy HLS dari MediaMTX (CCTV Alkahfi) supaya kredensial kamera tidak pernah
 * ikut ke bundle browser.
 *
 *   Browser : /api/cctv/kasir/index.m3u8
 *   Server  : http://<mediamtx>:8888/kasir/index.m3u8   (Basic auth dari env)
 *
 * Playlist .m3u8 ditulis ulang supaya segmennya juga lewat proxy ini.
 */

const MTX_URL = (process.env.CCTV_MTX_URL || 'http://127.0.0.1:8888').replace(/\/+$/, '');
const MTX_USER = process.env.CCTV_USER || '';
const MTX_PASS = process.env.CCTV_PASS || '';
const PROXY_TOKEN = process.env.CCTV_TOKEN || '';

const SEGMENT_RE = /^[A-Za-z0-9._-]+$/;

function upstreamAuth(): Record<string, string> {
  if (!MTX_USER) return {};
  const basic = Buffer.from(`${MTX_USER}:${MTX_PASS}`).toString('base64');
  return { Authorization: `Basic ${basic}` };
}

function badRequest(msg: string, status = 400) {
  return new Response(JSON.stringify({ error: msg }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Tulis ulang isi playlist supaya URI segmen mengarah ke proxy ini. */
function rewritePlaylist(body: string, request: NextRequest, segments: string[]): string {
  const proxyDir = `/api/cctv/${segments.slice(0, -1).join('/')}${segments.length > 1 ? '/' : ''}`;
  const token = request.nextUrl.searchParams.get('t');

  // URI relatif -> lewat proxy, query asli (?session=... dari MediaMTX) dipertahankan
  const rewriteUri = (uri: string): string => {
    if (/^https?:\/\//i.test(uri)) return uri;
    const [file, query] = uri.split('?');
    const params = new URLSearchParams(query || '');
    if (token) params.set('t', token);
    const qs = params.toString();
    return `${proxyDir}${file}${qs ? `?${qs}` : ''}`;
  };

  return body
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        // #EXT-X-MEDIA / #EXT-X-KEY / #EXT-X-MAP / #EXT-X-I-FRAME-STREAM-INF juga punya URI="..."
        return line.replace(/URI="([^"]+)"/g, (_m, uri: string) => `URI="${rewriteUri(uri)}"`);
      }
      return rewriteUri(trimmed);
    })
    .join('\n');
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  // Gerbang sederhana (opsional). Aktif kalau CCTV_TOKEN diset.
  if (PROXY_TOKEN && request.nextUrl.searchParams.get('t') !== PROXY_TOKEN) {
    return badRequest('Token CCTV tidak valid', 401);
  }

  const { path } = await params;
  if (!path?.length || path.some((seg) => !SEGMENT_RE.test(seg) || seg === '.' || seg === '..')) {
    return badRequest('Path CCTV tidak valid');
  }

  // Teruskan query upstream (?session=... dari MediaMTX) tapi buang token proxy kita
  const upstreamParams = new URLSearchParams(request.nextUrl.searchParams);
  upstreamParams.delete('t');
  const upstreamQs = upstreamParams.toString();
  const upstreamUrl = `${MTX_URL}/${path.join('/')}${upstreamQs ? `?${upstreamQs}` : ''}`;
  const isPlaylist = path[path.length - 1].endsWith('.m3u8');

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      headers: { ...upstreamAuth(), Accept: '*/*' },
      cache: 'no-store',
      signal: AbortSignal.timeout(isPlaylist ? 8000 : 15000),
    });
  } catch {
    return badRequest('Media server CCTV tidak bisa dihubungi', 502);
  }

  if (!upstream.ok) {
    // 404 = kamera belum ada stream-nya (mati / salah channel). Diteruskan apa adanya
    // supaya dashboard bisa membedakan "mati" vs "server mati".
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { 'Content-Type': upstream.headers.get('content-type') || 'text/plain' },
    });
  }

  if (isPlaylist) {
    const text = await upstream.text();
    return new Response(rewritePlaylist(text, request, path), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.apple.mpegurl',
        'Cache-Control': 'no-store',
      },
    });
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': upstream.headers.get('content-type') || 'video/mp4',
      'Content-Length': upstream.headers.get('content-length') || '',
      'Cache-Control': 'public, max-age=5',
    },
  });
}