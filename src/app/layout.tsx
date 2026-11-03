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
  title: "POS Kasir Al-Kahfi",
  description: "Aplikasi Kasir Lapangan & IoT Nitrogen Al-Kahfi",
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
                  var ua = navigator.userAgent || '';
                  var sw = Math.min(screen.width, screen.height);
                  var isTablet = /(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk)/i.test(ua) ||
                                 (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
                                 (sw >= 600);
                  
                  function applyTabletViewport() {
                    if (isTablet) {
                      var meta = document.querySelector('meta[name="viewport"]');
                      if (!meta) {
                        meta = document.createElement('meta');
                        meta.name = 'viewport';
                        document.head.appendChild(meta);
                      }
                      meta.setAttribute('content', 'width=1024, user-scalable=yes');
                    }
                  }

                  applyTabletViewport();
                  window.addEventListener('orientationchange', applyTabletViewport);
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
