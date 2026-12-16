"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createId } from "@/lib/utils";
import { verifiedNotes } from "@/data/verified-notes";
import { routes, starterNotes } from "@/data/starter-routes";
import { catalogAbvLabel, drinkCatalog, priceInfo, displayPrice, tasteSummary } from "@/lib/drink-catalog";
import { feelings, matchesFeeling } from "@/lib/taste-intent";
import { recentLeaders, recordList, traceAt, drinkHref, recordEvent, emptyMemory, readMemory } from "@/lib/ecosystem-storage";
import { recommendWithMemory } from "@/lib/memory-recommendation";
import { prepareDiscovery } from "@/lib/discovery";

import { FlavorArt } from "./FlavorArt";
import type { TasteIntent } from "@/types/drink";

const stocked=feelings.filter(f=>drinkCatalog.filter(d=>matchesFeeling(d,f.id)).length>0);
const topics=routes.map(route=>({...route,drinks:route.ids.map(id=>drinkCatalog.find(d=>d.id===id)).filter(d=>!!d)})).filter(r=>r.drinks.length>=3);

export function HomeDiscovery(){
  const [cards,setCards]=useState(stocked);
  const [selected,setSelected]=useState<TasteIntent>();
  const [topic,setTopic]=useState(topics[0]);
  const dialog=useRef<HTMLDialogElement>(null);
  const [routeId,setRouteId]=useState("");
  useEffect(()=>{
    const close=()=>dialog.current?.close();
    window.addEventListener("popstate",close);
    return ()=>window.removeEventListener("popstate",close);
  },[]);
  const grid=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    // Check the actual recommendation pool as exclusions can empty a topic.
    const update=()=>{
      setSelected(undefined);
      let enabled=true;
      try{enabled=localStorage.getItem("drink-guide-use-profile")!=="off";}catch{enabled=false;}
      const memory=enabled?readMemory():emptyMemory();
      if(!memory.drinking_history.length && !memory.user_preferences.budget_range &&
        !memory.user_preferences.disliked_taste_tags.length && !memory.user_preferences.disliked_brands.length &&
        !memory.user_preferences.preferred_categories.length && !memory.user_preferences.preferred_styles.length) {
        setCards(stocked);return;
      }
      setCards(stocked.filter(f=>{
        const parsed=prepareDiscovery([f.query],{feeling:f.id,memory});
        return !parsed.missing.length && recommendWithMemory({...parsed.input,recent_leaders:enabled?recentLeaders():[]}).length>0;
      }));
    };
    update();
    window.addEventListener("pageshow",update);
    return ()=>window.removeEventListener("pageshow",update);
  },[]);
  useEffect(()=>{
    if(!grid.current || !window.IntersectionObserver)return;
    const observer=new IntersectionObserver(items=>items.forEach(item=>{
      if(item.isIntersecting){
        recordEvent("home_taste_card_view",{detail:item.target.getAttribute("data-art")??""});
        observer.unobserve(item.target);
      }
    }),{threshold:.45});
    grid.current.querySelectorAll("a").forEach(card=>observer.observe(card));
    return ()=>observer.disconnect();
  },[cards]);
  return <>
    <section className="discovery-block">
      <h2>不知道喝什么？<span>从感觉开始。</span></h2>
      <div ref={grid} className="feeling-grid">
        {cards.map(f=><Link key={f.id} href={"/ai?taste="+f.id+"&q="+encodeURIComponent(f.query)}
          className="feeling-card" data-art={f.id} data-picked={selected===f.id}
          onClick={()=>{setSelected(f.id);recordEvent("home_taste_card_click",{detail:f.id});}}>
          <strong>{f.title}</strong><small>{f.copy}</small><FlavorArt kind={f.id}/><i aria-hidden>↗</i>
        </Link>)}
      </div>
      {!cards.length && <p>现有偏好下暂时没有合适的风味卡。<Link className="underline" href="/ai">换个条件找酒</Link></p>}
    </section>
    <section className="discovery-block">
      <h2>新手入门路线</h2>
      <p className="mb-3 text-xs text-stone-600 sm:hidden">左右滑动，探索 {topics.length} 条路线</p>
      <div className="starter-rail">
        {topics.map(t=><button type="button" className="starter-card" onClick={()=>{
          const id=createId();
          setRouteId(id);recordList(id,"starter",t.drinks.map(d=>d.id));
          window.history.pushState({...window.history.state,starter:id},"");
          setTopic(t);dialog.current?.showModal();recordEvent("beginner_route_click",{detail:t.title});
        }} key={t.title}>
          <span data-art={t.art}><FlavorArt kind={t.art}/></span>
          <b>{t.title}</b><small>{t.copy}</small><strong>查看全部 {t.drinks.length} 款 →</strong>
        </button>)}
      </div>
    </section>
    <dialog onClose={()=>{if(window.history.state?.starter===routeId)window.history.back();}} className="starter-sheet" ref={dialog} aria-labelledby="starter-heading" onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}>
      <div className="p-5 sm:p-7">
        <button className="sticky top-0 z-10 float-right size-11 rounded-full bg-stone-100 text-2xl" aria-label="关闭专题" onClick={()=>dialog.current?.close()}>×</button>
        <p className="mb-2 text-sm font-bold text-teal-800">新手入门路线</p>
        <h2 id="starter-heading" className="text-xl font-black text-teal-950">{topic.title}</h2>
        <p className="mb-4 mt-2 text-sm text-stone-600">{topic.copy}</p>
        {topic.drinks.map((d,i)=><Link key={d.id} href={drinkHref(d.id,traceAt(routeId,"starter",i))}
          onClick={()=>{recordEvent("recommended_drink_click",{...traceAt(routeId,"starter",i),drink_id:d.id});
            window.history.replaceState({...window.history.state,starter:undefined},"");dialog.current?.close();}} className="block border-t py-4 text-sm">
          <b className="text-base text-teal-900">{d.name} ↗</b>
          <p className="my-1 font-bold text-amber-900">{displayPrice(d)} · {priceInfo(d).caption}</p>
          <p className="text-xs leading-5 text-stone-600">酒精度 · {catalogAbvLabel(d)}</p>
          <p className="leading-6 text-stone-600">{topic.ids.length===4 && d.id==="wine-cloudy-bay"?"整瓶参考价比几款啤酒高，适合想在餐桌上分享酸爽白葡萄酒的朋友。":starterNotes[d.id]??verifiedNotes[d.id]?.note??tasteSummary(d,false)}</p>
        </Link>)}
      </div>
    </dialog>
  </>;
}
