"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "找酒", icon: "M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M10 7v6M7 10h6" },
  { href: "/mixology", label: "调酒台", icon: "M2 5h20L12 15 2 5ZM7 10h10m-5 5v6m-5 0h10M18 2l-7 9" },
  { href: "/assistant", label: "AI 酒友", icon: "M20.5 12a8 8 0 0 1-9 8L4 21l1-5a8 8 0 0 1 6-13M18 1l1.5 4L23 6.5 19.5 8 18 12l-1.5-4L13 6.5 16.5 5ZM9 13h5" },
  { href: "/profile", label: "我的酒库", icon: "M4 21a8 8 0 0 1 16 0M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0" },
];

export function AppNavigation() {
  const path = usePathname();
  if (path.startsWith("/dev/")) return null;
  const active = path === "/ai" ? "/" : path.startsWith("/wine/") || path === "/catalog" ? "/" : path;
  return <header className="guide-header">
    <div className="guide-shell flex h-16 items-center justify-between md:h-[76px]">
      <Link className="flex items-center gap-2 text-xl font-black tracking-tight text-teal-950" href="/">
        <span className="guide-mark" aria-hidden="true"><i/></span>选酒指南<span className="-ml-1 text-amber-700">AI</span>
      </Link>
      {path.startsWith("/wine/") && <Link href="/profile" className="text-sm font-bold text-teal-900 md:hidden">我的酒库 →</Link>}
      <nav aria-label="主导航" className={"guide-nav"+(path.startsWith("/wine/")?" detail-nav":"")}>
        {links.map(({ href, label, icon }) => <Link key={href} href={href} aria-current={active === href ? "page" : undefined}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round"><path d={icon}/></svg>
          {label}
        </Link>)}
      </nav>

    </div>
  </header>;
}
