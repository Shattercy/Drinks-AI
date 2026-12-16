"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { strictAbv } from "@/lib/drink-evidence";
import { catalogAbvLabel, drinkCatalog, displayPrice, priceInfo, priceNote } from "@/lib/drink-catalog";
import { baseForDrink } from "@/lib/mixology";
import { QuickRecord } from "@/components/QuickRecord";
import type { Drink } from "@/types/drink";

const defaults = { subcategory:"", brand:"", region:"", country:"", level:"", price:"", value:"", rarity:"", abv:"" };
type Filters = typeof defaults;

function groupFor(d: Drink) {
  if (["liqueur","vermouth"].includes(d.style)) return "调酒辅料";
  if (["红酒","白葡萄酒"].includes(d.category)) return "葡萄酒";
  if (d.category !== "洋酒") return d.category;
  const base = baseForDrink(d);
  return base === "朗姆" ? "朗姆酒" : base === "其他" ? "其他烈酒" : base;
}
const groups = ["全部", ...new Set(drinkCatalog.map(groupFor))];
const counts = new Map(groups.map(group => [group, drinkCatalog.filter(d=>group === "全部" || groupFor(d) === group).length]));
const seen = new Map<string,number>();
const sorted = drinkCatalog.map(drink => {
  const rank = seen.get(drink.brand) ?? 0;
  seen.set(drink.brand,rank+1);
  return {drink, rank};
}).sort((a,b) => a.rank-b.rank).map(row=>row.drink);

function searchable(drink: Drink) {
  return [drink.name, drink.brand, drink.country, drink.region, drink.country === "中国" ? "国产" : "进口",
    groupFor(drink), drink.category, drink.style, drink.subcategory, ...drink.aliases].join(" ").toLowerCase();
}
const keywords = new Map(sorted.map(d=>[d.id,searchable(d)]));
function filterDrinks(pool: Drink[], filters: Filters) {
  return pool.filter(d => {
    if (filters.abv) {
      const abv=strictAbv(d);
      if (abv==null || (filters.abv==="high"?abv<30:abv>Number(filters.abv)))return false;
    }
    return (!filters.subcategory || d.subcategory === filters.subcategory) && (!filters.brand || d.brand === filters.brand)
      && (!filters.region || d.region === filters.region) && (!filters.country || d.country === filters.country)
      && (!filters.level || d.user_level.some(l=>l===filters.level)) && (!filters.price || d.price_max <= Number(filters.price))
      && d.value_score >= Number(filters.value) && d.rarity_score >= Number(filters.rarity);
  });
}

const labels: Record<keyof Filters,string> = {
  price: "单瓶参考价", subcategory: "风格", country: "国家", region: "产地", brand: "品牌", abv: "酒精度",
  rarity: "探索价值", value: "性价比", level: "饮酒经验",
};
const preset: Partial<Record<keyof Filters,string[][]>> = {
  price:[5,10,30,50,150,300,500,800,1500].map(v=>[String(v),"¥"+v+" 以内"]),
  abv:[["0","0.0%"],["5","5% 以内"],["15","15% 以内"],["high","30% 及以上"]],
  level:["新手","入门","熟悉","资深爱好者"].map(v=>[v,v]),
  rarity:[["55","较小众"],["70","罕见风格"]],
  value:[["85","优选"],["90","高性价比"]],
};

function CatalogCard({drink}: {drink:Drink}) {
  const profile = drink.taste_profile;
  const group = groupFor(drink);
  return <article className="flex min-w-0 flex-col rounded-[22px] border border-stone-200 bg-white p-4 transition-colors hover:border-teal-700/40 sm:p-5">
    <Link className="group flex flex-1 flex-col" href={"/wine/"+drink.id}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={"rounded-lg px-2.5 py-1 text-xs font-bold "+(group==="啤酒" ? "bg-amber-100 text-amber-950" :
          group==="威士忌" ? "bg-orange-100 text-orange-950" : group==="葡萄酒" ? "bg-rose-100 text-rose-900" : "bg-teal-50 text-teal-900")}>
          {group}{drink.subcategory !== group && " · "+drink.subcategory}
        </span>
        <span className="text-xs text-stone-500">{[drink.volume_ml ? drink.volume_ml+" ml" : "容量未知",catalogAbvLabel(drink)].filter(Boolean).join(" · ")}</span>
      </div>
      <h3 className="mt-4 text-xl font-extrabold leading-snug text-teal-950 group-hover:underline">{drink.name}</h3>
      <p className="mt-1 text-xs leading-5 text-stone-600">{drink.brand} · {drink.country}</p>
      <p className="mt-3 text-sm font-medium leading-6">{profile.flavor_tags.slice(0,3).join("、")} · {profile.body}酒体</p>
      <p className="mb-4 text-sm leading-6 text-stone-600">适合喜欢{profile.intensity}口感的{drink.user_level.includes("新手")?"入门者":"爱好者"}</p>
      <div className="mt-auto flex items-center justify-between gap-2">
        <strong className="text-xl font-extrabold tracking-tight text-stone-900">{displayPrice(drink)}</strong>
        <span className="text-sm font-bold text-teal-800">看详情 →</span>
      </div>
      <p className="mt-2 text-xs leading-5 text-stone-500">{priceInfo(drink).caption}</p>
    </Link>
    <QuickRecord drink={drink}/>
  </article>;
}

export function DrinkBrowser({embedded=false}:{embedded?:boolean}) {
  const [group,setGroup] = useState("全部");
  const [search,setSearch] = useState("");
  const [sort,setSort] = useState("");
  const [filters,setFilters] = useState(defaults);
  const [draft,setDraft] = useState(defaults);
  const [visible,setVisible] = useState(12);
  const dialog = useRef<HTMLDialogElement>(null);
  const [ready,setReady] = useState(false);
  const size = 12;
  // Reflect browsing state in browser history so Back from a detail restores it.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("category");
    if (requested && groups.includes(requested)) setGroup(requested);
    setSearch(params.get("q") ?? "");
    setSort(params.get("sort") ?? "");
    setVisible(Math.min(sorted.length,Math.max(12,Number(params.get("n")) || 12)));
    const saved = {...defaults};
    for (const key of Object.keys(defaults) as (keyof Filters)[]) saved[key] = params.get(key) ?? "";
    setFilters(saved);
    setReady(true);
  },[]);
  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(window.location.search);
    for (const [key,value] of Object.entries({...filters,q:search,sort,category:group==="全部"?"":group,n:visible>12?String(visible):""})) {
      if(value) params.set(key,value); else params.delete(key);
    }
    window.history.replaceState(window.history.state,"",window.location.pathname+(params.size ? "?"+params.toString() : "")+window.location.hash);
  },[ready,group,search,sort,filters,visible]);

  const tokens = search.toLowerCase().trim().replace(/国产|进口/g, " $& ").trim().split(/\s+/);
  const pool = sorted.filter(d => (group==="全部" || groupFor(d)===group) && tokens.every(t=>keywords.get(d.id)?.includes(t)));
  const shown = filterDrinks(pool, filters);
  if (sort) shown.sort((a,b)=>sort==="asc" ? a.price_max-b.price_max : b.price_max-a.price_max);
  const active = (Object.keys(filters) as (keyof Filters)[]).filter(k=>filters[k]);
  const clear = () => {
    setFilters(defaults); setSearch(""); setGroup("全部"); setSort(""); setVisible(size);
  };
  const choices = (key:keyof Filters) => preset[key] ?? [...new Set(pool.map(d=>d[key as "brand"|"country"|"region"|"subcategory"]).filter((s):s is string=>!!s))].sort().map(s=>[s,s]);
  return <section id="catalog" className="mt-8 sm:mt-11" aria-labelledby="browse-title">
    <div className="flex items-center justify-between gap-3">
      {embedded ? <h2 id="browse-title" className="text-xl font-black text-teal-950 sm:text-2xl">酒库探索</h2> :
        <h1 id="browse-title" className="text-3xl font-black tracking-tight text-teal-950">酒库探索</h1>}
      <span className="text-sm text-stone-500">{sorted.length} 款已收录</span>
    </div>
    <div className="mt-4 flex gap-2">
      <input type="search" aria-label="搜索酒款" className="min-w-0 flex-1 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-base"
        placeholder="搜酒名、品牌或风格" value={search} onChange={e=>{setSearch(e.target.value); setVisible(size);}}/>
      <button className="rounded-2xl bg-teal-900 px-5 text-sm font-bold text-white" onClick={()=>{setDraft(filters);dialog.current?.showModal();}}>筛选{active.length ? " · "+active.length : ""}</button>
    </div>
    <div aria-label="酒类分类" className="mt-4 flex gap-2 overflow-x-auto pb-2 md:flex-wrap">
      {groups.map(g=><button key={g} className="guide-chip shrink-0 whitespace-nowrap px-3" aria-pressed={group===g}
        onClick={e=>{setGroup(g);setFilters(defaults);setVisible(size);e.currentTarget.scrollIntoView({block:"nearest",inline:"nearest"});}}>
        {g} <span className="ml-1 text-xs font-normal opacity-80">{counts.get(g)}</span>
      </button>)}
    </div>
    <div className="my-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2 text-sm"><span aria-live="polite">找到 {shown.length} 款</span>
        {active.map(key=><button className="rounded-full bg-teal-50 px-3 py-1 text-xs text-teal-900" key={key} onClick={()=>{setFilters({...filters,[key]:""});setVisible(size);}}>{labels[key]} · {choices(key).find(([v])=>v===filters[key])?.[1]??filters[key]} ×</button>)}
      </div>
      <select className="min-h-10 bg-transparent text-sm font-semibold text-teal-900" aria-label="价格排序" value={sort} onChange={e=>{setSort(e.target.value);setVisible(size);}}>
        <option value="">默认排序</option><option value="asc">价格从低到高</option><option value="desc">价格从高到低</option>
      </select>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {shown.slice(0,visible).map(drink => <CatalogCard key={drink.id} drink={drink}/>)}
    </div>
    {!shown.length && <div className="rounded-2xl border border-dashed p-7 text-center">没有同时符合条件的酒款。<button className="p-2 font-bold text-teal-900" onClick={clear}>清除条件</button></div>}
    {visible<shown.length && <button className="guide-chip mx-auto mt-5 flex w-fit px-5" onClick={()=>setVisible(visible+12)}>再看 {Math.min(12,shown.length-visible)} 款 ↓</button>}
    <p className="mt-4 text-xs leading-5 text-stone-500">{priceNote} 按参考价上限排序。</p>
    <dialog ref={dialog} aria-label="筛选酒款" className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[88dvh] w-full max-w-xl rounded-t-3xl bg-white p-5 text-stone-800 sm:inset-0 sm:m-auto sm:rounded-3xl">
      <div className="flex items-center justify-between"><h2 className="text-xl font-bold">筛选酒款</h2><button aria-label="关闭筛选" className="size-11 text-xl" onClick={()=>dialog.current?.close()}>×</button></div>
      <div className="grid grid-cols-2 gap-3">{(Object.keys(labels) as (keyof Filters)[]).map(key=>
        <label key={key} className="min-w-0 text-sm">{labels[key]}
          <select className="mt-1 block min-h-11 w-full rounded-xl border bg-stone-50 px-2" value={draft[key]} onChange={e=>setDraft({...draft,[key]:e.target.value})}>
            <option value="">不限</option>{choices(key).map(([v,t])=><option key={v} value={v}>{t}</option>)}
          </select>
        </label>)}</div>
      <p className="mt-3 text-xs leading-5 text-stone-500">酒精度仅筛选有明确数值的酒款。探索价值和性价比来自编辑判断。</p>
      <div className="sticky bottom-0 flex gap-3 bg-white pb-[env(safe-area-inset-bottom)] pt-4">
        <button className="guide-chip px-4" onClick={()=>setDraft(defaults)}>重置</button>
        <button className="flex-1 rounded-xl bg-teal-900 py-3 font-bold text-white" onClick={()=>{setFilters(draft);setVisible(size);dialog.current?.close();}}>查看 {filterDrinks(pool,draft).length} 款</button>
      </div>
    </dialog>
  </section>;
}
