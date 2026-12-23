import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { CategoryBar } from "@/components/CategoryBar";
import { AlertsRunner } from "@/components/alerts/AlertsRunner";
import { ShortcutsProvider } from "@/components/shortcuts/ShortcutsProvider";
import { Header } from "@/components/Header";
import { WalletProvider } from "@/components/wallet/WalletProvider";
import { getAccountMode } from "@/server/account/context";
import { APP_DESCRIPTION, APP_NAME, APP_SHORT_NAME } from "@/lib/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_SHORT_NAME}` },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
};

// `cover` lets the bottom bars pad for the iPhone home indicator; zooming stays allowed.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0e1216" };

// Mode comes from the env at request time; the page is dynamic because of it.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <WalletProvider mode={getAccountMode()}>
          <Header />
          <Suspense fallback={null}>
            <CategoryBar />
          </Suspense>
          <AlertsRunner />
          <ShortcutsProvider />
          <main className="main" data-slot="main">{children}</main>
        </WalletProvider>
      </body>
    </html>
  );
}
