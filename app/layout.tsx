import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./discovery.css";
import { AppNavigation } from "@/components/AppNavigation";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#faf9f4" };

export const metadata: Metadata = {
  title: "选酒指南AI | 从发现好酒到喝好每一杯",
  description: "精准找酒、宝藏发现、购买渠道与调酒体验；只记住你确认的口味。"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body><AppNavigation/><div className="pb-24 sm:pb-0">{children}</div></body>
    </html>
  );
}
