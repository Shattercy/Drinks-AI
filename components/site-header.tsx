import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-amber-100 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link className="text-xl font-black tracking-tight text-teal-800" href="/"><span className="mr-1">🍻</span>选酒指南AI</Link>
        <span className="text-xs text-stone-500 sm:text-sm">懂场景，更懂你的这一杯</span>
      </div>
    </header>
  );
}
