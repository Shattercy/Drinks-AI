"use client";

import { useEffect, useRef, useState } from "react";
import { sampleReviews } from "@/data/demo-reviews";
import { recordEvent, saveRating } from "@/lib/ecosystem-storage";
import { Stars, useLocalMemory } from "./QuickRecord";
import type { Drink } from "@/types/drink";
import type { ReviewMode } from "@/types/ecosystem";

export function TastingReviews({drink,mode}:{drink:Drink;mode:ReviewMode}) {
  const ref=useRef<HTMLElement>(null);
  const end=useRef<HTMLSpanElement>(null);
  const viewed=useRef("");
  const [expanded,setExpanded]=useState(false);
  const [editing,setEditing]=useState(false);
  const [stars,setStars]=useState(0);
  const [tags,setTags]=useState<string[]>([]);
  const [note,setNote]=useState("");
  const [feedback,setFeedback]=useState("");
  const mine=useLocalMemory().drinking_history.find(h=>h.drink_id===drink.id);
  useEffect(()=>{
    const info={drink_id:drink.id,review_mode:mode};
    if(viewed.current!==drink.id+mode){
      recordEvent("drink_detail_view",info);
      viewed.current=drink.id+mode;
    }
    if(!ref.current || !end.current || typeof IntersectionObserver==="undefined") return;
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        if(entry.target===end.current) recordEvent("review_scroll_depth",{...info,detail:"end"});
        else recordEvent("review_section_view",info);
        observer.unobserve(entry.target);
      }
    },{rootMargin:"0px 0px -105px"});
    observer.observe(ref.current);
    observer.observe(end.current);
    return ()=>observer.disconnect();
  },[drink.id,mode]);
  const samples=mode==="demo"?sampleReviews(drink):[];
  function track(type:"review_write_click"|"review_submit"|"review_expand"){
    recordEvent(type,{drink_id:drink.id,review_mode:mode});
  }
  return <section className="dg-panel tasting-reviews" ref={ref}>
    <h2>{mode==="demo"?"大家怎么评价这款酒？":"我的品饮记录"}</h2>
    <div className="my-4 rounded-2xl bg-teal-50 p-4">
      <div className="flex items-center justify-between gap-1">
        <strong className="text-sm text-teal-950">我的评价 · 仅本机</strong>
        <button className="dg-primary" onClick={()=>{
          if(!editing){
            track("review_write_click");setNote(mine?.review?.text??"");setStars(mine?.rating??0);
            setTags(mine?.review?.tags??[]);setFeedback("");
          }
          setEditing(!editing);
        }}>{editing?"取消":mine?.review?"修改评价":"写一条评价"}</button>
      </div>
      {!editing && mine?.rating && <div className="mt-2 break-words text-sm leading-7">
        <Stars value={mine.rating}/> {mine.review?.tags.join(" · ")}<p>{mine.review?.text}</p>
      </div>}
      {editing && <form onSubmit={e=>{
        e.preventDefault();
        if(!saveRating(drink.id,stars,{text:note.trim(),tags})){setFeedback("保存失败，请检查浏览器存储。");return;}
        track("review_submit");setEditing(false);setFeedback("已同步到我的酒库");
      }}>
        <Stars value={stars} select={setStars}/>
        <p className="text-xs text-teal-900">评分会同步更新酒库状态。4–5 星为喜欢，1–2 星为不喜欢，3 星为喝过。</p>
        <div className="my-2 flex flex-wrap gap-2">{[...new Set(drink.taste_profile.flavor_tags)].map(tag=>
          <button type="button" key={tag} className="dg-chip" aria-pressed={tags.includes(tag)}
            onClick={()=>setTags(tags.includes(tag)?tags.filter(t=>t!==tag):[...tags,tag])}>{tag}</button>)}</div>
        <textarea className="mb-2 w-full rounded-xl p-3" aria-label="我的短评" value={note} onChange={e=>setNote(e.target.value)} maxLength={180} placeholder="记下一口的感受（选填）"/>
        <button className="dg-primary" disabled={!stars}>保存评价</button>
      </form>}
      <p className="text-sm text-teal-900" role="status">{feedback}</p>
    </div>
    {samples.length>0 && <>
      <p className="flex items-center gap-2 text-xs font-medium text-amber-900"><b className="rounded-lg bg-amber-100 px-2 py-1">体验样例</b>模拟用户，非真实评价</p>
      {samples.slice(0,expanded?undefined:2).map(item=><article className="sample" key={item.name}>
        <div className="flex items-center gap-3"><i aria-hidden>{item.name[0]}</i><div><b>{item.name}</b><br/><Stars value={item.stars}/></div><span className="ml-auto text-xs text-stone-500">{item.date}</span></div>
        <p className="my-2 leading-6">{item.text}</p>
        {item.tags.map(tag=><span key={tag} className="mr-2 inline-block rounded-md bg-stone-100 px-2 py-1 text-xs text-stone-700">{tag}</span>)}
      </article>)}
      <button className="min-h-11 w-full rounded-xl bg-stone-50 text-sm font-bold text-teal-900" aria-expanded={expanded}
        onClick={()=>{if(!expanded)track("review_expand");setExpanded(!expanded);}}>{expanded?"收起样例 ↑":"展开更多样例 ↓"}</button>
    </>}
    <span className="block h-px" ref={end}/>
  </section>;
}
