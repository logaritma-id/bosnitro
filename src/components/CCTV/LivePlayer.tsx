"use client";

import { useEffect, useRef, useState } from "react";
import { cctvConfigured, cctvPlaylistUrl } from "@/lib/cctv";

type Status = "connecting" | "live" | "offline" | "denied" | "unconfigured";

const STATUS_LABEL: Record<Status, string> = {
  connecting: "menghubungkan…",
  live: "LIVE",
  offline: "offline",
  denied: "akses ditolak",
  unconfigured: "belum disetel",
};

const STATUS_STYLE: Record<Status, string> = {
  connecting: "bg-amber-500",
  live: "bg-emerald-500 animate-pulse",
  offline: "bg-slate-500",
  denied: "bg-red-600",
  unconfigured: "bg-slate-600",
};

export default function LivePlayer({
  cam,
  label,
  className = "",
  muted = true,
  showBar = true,
  videoRef: externalRef,
}: {
  cam: string;
  label?: string;
  className?: string;
  muted?: boolean;
  showBar?: boolean;
  /** Ref opsional: dipakai halaman kasir untuk mengambil frame bukti transaksi. */
  videoRef?: React.RefObject<HTMLVideoElement | null>;
}) {
  const internalRef = useRef<HTMLVideoElement | null>(null);
  // Callback ref: mengisi ref internal sekaligus ref dari luar (kalau ada).
  const attachRef = (el: HTMLVideoElement | null) => {
    internalRef.current = el;
    if (externalRef) externalRef.current = el;
  };
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<Status>(cctvConfigured() ? "connecting" : "unconfigured");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!cctvConfigured()) return;

    // Cache-buster: setiap mount bikin sesi HLS baru di MediaMTX, jadi tidak
    // nyangkut di sesi lama yang segmennya sudah kedaluwarsa.
    const base = cctvPlaylistUrl(cam);
    const src = `${base}${base.includes("?") ? "&" : "?"}_=${Date.now()}`;
    let destroyed = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let hls: any = null;

    const scheduleRetry = () => {
      if (destroyed) return;
      retryTimer = setTimeout(() => {
        if (!destroyed) setAttempt((a) => a + 1);
      }, 8000);
    };

    const video = internalRef.current;
    if (!video) return;

    (async () => {
      setStatus("connecting");

      try {
        const { default: HlsCtor } = await import("hls.js");
        if (destroyed) return;

        if (HlsCtor.isSupported()) {
          hls = new HlsCtor({
            lowLatencyMode: true,
            liveSyncDurationCount: 2,
            maxLiveSyncPlaybackRate: 1.5,
            backBufferLength: 0,
            maxBufferLength: 8,
            manifestLoadingTimeOut: 8000,
            manifestLoadingMaxRetry: 0,
            levelLoadingMaxRetry: 0,
            fragLoadingMaxRetry: 2,
          });
          hls.loadSource(src);
          hls.attachMedia(video);

          hls.on(HlsCtor.Events.MANIFEST_PARSED, () => {
            setStatus("live");
            video.play().catch(() => {});
          });

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          hls.on(HlsCtor.Events.ERROR, (_event: unknown, data: any) => {
            if (!data?.fatal) return;
            const code = data?.response?.code;
            if (code === 401 || code === 403) {
              setStatus("denied");
              return; // jangan retry: kredensial salah, retry tidak akan menolong
            }
            if (data.type === HlsCtor.ErrorTypes.MEDIA_ERROR) {
              try {
                hls.recoverMediaError();
                return;
              } catch {
                /* jatuh ke retry di bawah */
              }
            }
            setStatus("offline");
            hls?.destroy();
            hls = null;
            scheduleRetry();
          });
        } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
          // Safari / iOS: HLS native
          video.src = src;
          video.addEventListener("loadedmetadata", () => {
            setStatus("live");
            video.play().catch(() => {});
          });
          video.addEventListener("error", () => {
            setStatus("offline");
            scheduleRetry();
          });
        } else {
          setStatus("offline");
        }
      } catch {
        setStatus("offline");
        scheduleRetry();
      }
    })();

    return () => {
      destroyed = true;
      if (retryTimer) clearTimeout(retryTimer);
      hls?.destroy();
      video.removeAttribute("src");
      video.load?.();
    };
  }, [cam, attempt]);

  return (
    <div
      ref={wrapRef}
      className={`relative overflow-hidden rounded-xl bg-slate-900 group ${className}`}
      onDoubleClick={() => wrapRef.current?.requestFullscreen?.()}
    >
      <video
        ref={attachRef}
        muted={muted}
        playsInline
        autoPlay
        controls={false}
        className="w-full h-full object-contain bg-black"
      />

      {status !== "live" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 text-xs gap-2 px-4 text-center">
          <span className={`w-2 h-2 rounded-full ${STATUS_STYLE[status]}`} />
          <span className="font-semibold">
            {status === "unconfigured"
              ? "CCTV belum disetel — isi NEXT_PUBLIC_CCTV_CAMERAS"
              : `Kamera ${label || cam} ${STATUS_LABEL[status]}`}
          </span>
          {status === "offline" && <span className="text-slate-500">mencoba lagi otomatis…</span>}
        </div>
      )}

      {showBar && (
        <div className="absolute bottom-0 inset-x-0 flex items-center gap-2 px-2.5 py-1.5 bg-gradient-to-t from-black/80 to-transparent">
          <span className={`w-1.5 h-1.5 rounded-full ${STATUS_STYLE[status]}`} />
          <span className="text-[11px] font-bold text-white drop-shadow">
            {label || cam.charAt(0).toUpperCase() + cam.slice(1)}
          </span>
          <span className="ml-auto text-[10px] font-semibold text-slate-300">{STATUS_LABEL[status]}</span>
        </div>
      )}
    </div>
  );
}