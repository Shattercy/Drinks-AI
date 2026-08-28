import Link from "next/link";
import { TasteProfile } from "@/components/TasteProfile";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { WineCard } from "@/components/WineCard";
import { featuredDrinks } from "@/data/wines";
import { HomeV3 } from "@/components/HomeV3";

const categories = [["🍺", "啤酒", "拉格、IPA、精酿"], ["🥃", "白酒", "宴请与送礼"], ["🍸", "洋酒", "威士忌与调饮"], ["🍷", "红酒", "正式晚餐"], ["🥂", "白葡萄酒", "轻食与海鲜"]];
const scenes = ["朋友聚会", "夜宵烧烤", "商务宴请", "送礼", "独自小酌", "配餐"];

function LegacyHomePage() {
  return <main className="min-h-screen"><SiteHeader /><section className="mx-auto max-w-5xl px-6 py-14 sm:py-20"><div className="rounded-[2rem] bg-gradient-to-br from-amber-100 via-orange-50 to-teal-50 px-7 py-12 sm:px-12"><p className="text-sm font-bold tracking-[0.2em] text-amber-700">DRINK GUIDE AI</p><h1 className="mt-4 max-w-3xl text-4xl font-black leading-tight tracking-tight text-teal-800 sm:text-6xl">懂场景，更懂<br />你的这一杯。</h1><p className="mt-5 max-w-xl text-lg leading-8 text-stone-600">选酒指南AI以啤酒为主，覆盖白酒、洋酒和葡萄酒；从聚会到送礼，为你找到恰好合适的选择。</p><Link className="mt-8 inline-block" href="/ai"><Button>开始智能选酒</Button></Link></div><section className="mt-12"><div className="flex items-end justify-between"><div><p className="text-sm font-bold text-amber-700">从品类开始</p><h2 className="mt-1 text-2xl font-black">今天想喝什么？</h2></div></div><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">{categories.map(([emoji, label, detail]) => <Link className="rounded-2xl border border-white bg-white/80 p-4 shadow-sm transition hover:border-amber-300 hover:shadow-md" href="/ai" key={label}><span className="text-2xl">{emoji}</span><strong className="mt-2 block">{label}</strong><span className="mt-1 block text-xs text-stone-500">{detail}</span></Link>)}</div></section><section className="mt-12"><p className="text-sm font-bold text-teal-600">热门场景</p><div className="mt-4 flex flex-wrap gap-3">{scenes.map((scene) => <Link className="rounded-full border border-amber-100 bg-white px-4 py-2 text-sm font-semibold text-stone-700 hover:border-amber-400" href="/ai" key={scene}>{scene}</Link>)}</div></section><section className="mt-12"><div className="flex items-end justify-between"><div><p className="text-sm font-bold text-amber-700">啤酒专区</p><h2 className="mt-1 text-2xl font-black">热门推荐</h2></div><Link className="text-sm font-semibold text-teal-600" href="/ai">让 AI 帮我挑 →</Link></div><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{featuredDrinks.map((drink) => <WineCard key={drink.id} wine={drink} />)}</div></section><section className="mt-12"><TasteProfile /></section></section></main>;
}

export default function HomePage() { return <HomeV3 />; }
