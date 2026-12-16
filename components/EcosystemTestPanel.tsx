"use client";
import { useEffect,useState } from "react";
import { readLocal } from "@/lib/ecosystem-storage";
import { TestDataExport } from "@/components/TestDataExport";
import type { TestEvent } from "@/types/ecosystem";
export function EcosystemTestPanel(){
 const [events,setEvents]=useState<TestEvent[]>([]);
 useEffect(()=>{const value=readLocal<unknown>("ecosystem_events",[]);if(Array.isArray(value))setEvents(value.filter(e=>e&&typeof e.type==="string"&&typeof e.session_id==="string"));},[]);
 const counts=events.reduce<Record<string,number>>((a,e)=>({...a,[e.type]:(a[e.type]??0)+1}),{});
 return <section className="mt-8 rounded-2xl bg-stone-50 p-5 text-stone-800"><h2 className="text-xl font-bold">V4.3 使用记录</h2><p className="mt-2 text-sm">渠道点击不是订单；购买意愿是用户自报。journey_session_id 关联推荐记录，事件 session_id 关联同一次使用旅程。</p><dl className="mt-4 grid gap-2 sm:grid-cols-2">{Object.entries(counts).map(([key,n])=><div className="min-w-0 rounded-xl bg-white p-3" key={key}><dt className="break-all text-sm">{key}</dt><dd className="font-bold">{n}</dd></div>)}</dl>{!events.length&&<p className="mt-3">此浏览器尚无使用记录。</p>}<TestDataExport/></section>;
}
