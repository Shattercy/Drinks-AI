import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "选酒指南AI | 懂场景，更懂你的这一杯",
  description: "以啤酒为主，覆盖白酒、洋酒与葡萄酒的 AI 选酒助手。"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
