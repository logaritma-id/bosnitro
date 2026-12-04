import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  subsets: ["latin"],
  variable: "--font-poppins",
});

export const viewport: Viewport = {
  themeColor: "#012B89",
  width: "device-width",
  initialScale: 1,
  userScalable: true
};

export const metadata: Metadata = {
  title: "Al-Kahfi | Smart Nitrogen & Automotive Care",
  description: "Layanan Pengisian Nitrogen & Perawatan Ban Profesional Berbasis Teknologi IoT Al-Kahfi",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "POS Al-Kahfi"
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${poppins.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  function applyViewport() {
                    var ua = navigator.userAgent || '';
                    var path = window.location.pathname || '';
                    var isAppPortal = path.indexOf('/kasir') === 0 || path.indexOf('/owner') === 0;
                    var isPhone = /iphone|ipod|android.*mobile|windows phone/i.test(ua);
                    var sw = Math.min(window.innerWidth || screen.width, window.innerHeight || screen.height);
                    var isTablet = !isPhone && (
                      /(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk)/i.test(ua) ||
                      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
                      (sw >= 600 && sw <= 1024)
                    );

                    var meta = document.querySelector('meta[name="viewport"]');
                    if (!meta) {
                      meta = document.createElement('meta');
                      meta.name = 'viewport';
                      document.head.appendChild(meta);
                    }

                    if (isAppPortal && isTablet) {
                      meta.setAttribute('content', 'width=1024, user-scalable=yes');
                    } else {
                      meta.setAttribute('content', 'width=device-width, initial-scale=1, user-scalable=yes');
                    }
                  }

                  applyViewport();
                  window.addEventListener('orientationchange', applyViewport);
                  window.addEventListener('popstate', applyViewport);
                  var origPushState = history.pushState;
                  history.pushState = function() {
                    origPushState.apply(this, arguments);
                    setTimeout(applyViewport, 50);
                  };
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body className={`${poppins.className} min-h-full flex flex-col`}>{children}</body>
    </html>
  );
}
