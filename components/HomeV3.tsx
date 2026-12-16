"use client";

import Link from "next/link";
import { useState } from "react";
import { drinkCatalog } from "@/lib/drink-catalog";
import { WeeklyPicks } from "@/components/WeeklyPicks";
import { HomeDiscovery } from "./HomeDiscovery";
import { DrinkBrowser } from "@/components/DrinkBrowser";

const ideas = [
  ["请领导吃饭", "我要请领导，给我整一个有排面性价比高的酒。"],
  ["换款小麦啤酒", "平时喜欢1664，有没有更值得尝试的小麦啤酒？"],
  ["送礼 800 元左右", "想买一款800元左右适合送礼的酒"],
];
const scenes = [
  ["烧烤夜宵", "烧烤聚会想买点酒，啤酒和其他酒都可以。"],
  ["火锅聚会", "我不太懂酒，想买点适合吃火锅的酒。"],
  ["商务宴请", ideas[0][1]],
  ["独自小酌", "晚上想一个人喝点酒，最好口感好一点，不要太烈。"],
];

export function HomeV3() {
  const [query, setQuery] = useState("");
  return <main className="guide-shell pb-10">
    <section className="guide-hero">
      <div className="guide-hero-copy">
        <h1>今晚喝什么<span>？</span></h1>
        <p>说说和谁喝、吃什么，或者你喜欢的味道。</p>
      </div>
      <form action="/ai" className="guide-search">
        <label htmlFor="home-search" className="sr-only">你想找什么酒？</label>
        <textarea id="home-search" name="q" value={query} maxLength={500} onChange={e=>setQuery(e.target.value)}
          placeholder="比如，周末 6 个人烧烤，总预算 300，想喝点不一样的…" />
        <div className="flex items-center justify-between gap-2">
          <button name="mode" value="discovery" className="order-last min-h-11 px-2 text-sm font-bold text-teal-900 sm:order-first">✦ 发现宝藏酒</button>
          <button name="mode" value="normal" className="guide-cta order-first sm:order-last">帮我找酒 <span aria-hidden="true">↗</span></button>
        </div>
      </form>
      <div className="guide-ideas" aria-label="填入示例">
        {ideas.map(([title, example]) => <button key={title} onClick={() => {setQuery(example); document.getElementById("home-search")?.focus();}}>{title}</button>)}
      </div>
    </section>
    <HomeDiscovery/>
    <DrinkBrowser embedded/>
    <section className="mt-8 sm:mt-11">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-xl font-black tracking-tight text-teal-950 sm:text-2xl">按场景找酒</h2>
        <Link href="#catalog" className="py-2 text-sm font-semibold text-teal-800">逛全部 {drinkCatalog.length} 款 →</Link>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {scenes.map(([title,text],index)=><Link key={title} href={"/ai?q="+encodeURIComponent(text)} className={"scene-link scene-"+index}><span>{title}</span></Link>)}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {[["朋友聚会","周末和朋友聚会，想买几种好喝的酒"],["吃饭配酒","想给今晚聚餐配酒"],["送礼","想送朋友一瓶有品质的酒"],["约会","想找一款适合约会的酒"]].map(([label,q])=>
          <Link key={label} href={"/ai?q="+encodeURIComponent(q)} className="guide-chip justify-center">{label}</Link>)}
      </div>
    </section>
    <WeeklyPicks/>

    <footer className="mt-10 border-t pt-5 text-xs leading-6 text-stone-500">仅供成年人选品参考。适量饮酒，不酒后驾车。</footer>
  </main>;
}
