import Link from "next/link";
import { catalogAbvLabel, drinkCatalog, priceInfo, displayPrice } from "@/lib/drink-catalog";

// Curated demo values are deliberately separate from reviews and user events.
const picks = [
  ["jinga-white",98], ["whisky-glendronach-12",94], ["fenjiu-20",91],
  ["dupont-saison",87], ["wine-cloudy-bay",85], ["bombay-sapphire",82],
] as const;

export function WeeklyPicks() {
  return <section aria-labelledby="weekly-title" className="mt-8 sm:mt-11">
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <h2 id="weekly-title" className="text-xl font-black tracking-tight text-teal-950 sm:text-2xl">本周热门酒款</h2>
      <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900">测试期模拟榜</span>
    </div>
    <ol className="grid overflow-hidden rounded-3xl border border-teal-950/10 bg-white px-4 md:grid-flow-col md:grid-rows-3 md:gap-x-10 md:px-6">
      {picks.map(([id,heat],index)=>{
        const drink = drinkCatalog.find(d=>d.id===id);
        if (!drink) return null;
        return <li key={id} className="min-w-0 border-b border-stone-100 last:border-0 md:[&:nth-child(3)]:border-0">
          <Link href={"/wine/"+id} className="flex items-center gap-3 py-4 hover:text-teal-700">
            <span className={"w-7 shrink-0 text-xl font-black italic tabular-nums "+(index<3?"text-amber-700":"text-stone-500")}>0{index+1}</span>
            <div className="min-w-0 flex-1">
              <h3 className="font-bold text-teal-950">{drink.name}</h3>
              <p className="text-xs leading-5 text-stone-600">酒精度 · {catalogAbvLabel(drink)}</p>
              <p className="mt-1 text-xs leading-5 text-stone-600">{drink.subcategory} · {drink.taste_profile.flavor_tags.filter(tag=>tag!==drink.subcategory).slice(0,2).join("、")}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-stone-600">{priceInfo(drink).packs.length ? priceInfo(drink).caption : "参考价"} <strong className="text-sm">{displayPrice(drink)}</strong></span>
              <p className="mt-1 text-xs text-amber-800">模拟热度 {heat}</p>
            </div>
          </Link>
        </li>;
      })}
    </ol>
    <p className="mt-2 text-xs leading-5 text-stone-500">由编辑选出，热度为演示数据，与用户评分无关。</p>
  </section>;
}
