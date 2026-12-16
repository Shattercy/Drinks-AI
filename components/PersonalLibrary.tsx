"use client";

import { useState } from "react";
import Link from "next/link";
import { scopes, type Scope } from "@/lib/taste-questions";
import { MemoryManager } from "./MemoryManager";
import { useLocalMemory } from "./QuickRecord";
import { TasteDiscovery } from "./TasteDiscovery";
import { FlavorArt } from "./FlavorArt";
import { scopeName, dimensionNames, tasteEvidence, type Evidence } from "@/lib/taste-profile";
import { recordEvent, recordTaste } from "@/lib/ecosystem-storage";
import type { TasteIntent } from "@/types/drink";

function Findings({title,art,items}:{title:string;art:TasteIntent;items:Evidence[]}) {
  const groups=new Map<string,Set<string>>();
  for(const item of items) {
    const label=(item.scope!=="全部"?scopeName(item.scope)+" · ":"通用 · ")+item.value;
    const sources=groups.get(label)??new Set<string>();
    sources.add(item.basis);groups.set(label,sources);
  }
  const sorted=[...groups.entries()].sort((a,b)=>b[1].size-a[1].size);
  return <section className="finding">
    <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-bold">{title}</h3><span data-art={art}><FlavorArt kind={art}/></span></div>
    {!items.length && <p className="py-3 text-sm text-stone-500">暂无线索</p>}
    {sorted.map(([label,sources])=><details key={label}>
      <summary>{label}<small>{sources.size} 条依据</small></summary>
      {[...sources].map(source=><p key={source}>{source}</p>)}
    </details>)}
  </section>;
}
function MyTaste(){
  const memory=useLocalMemory();
  const [scope,setScope]=useState<Scope>("全部");
  const all=tasteEvidence(memory);
  const evidence=all.filter(s=>scope==="全部"||s.scope===scope);
  const distinct=new Set(evidence.map(s=>s.id)).size;
  const flavors=evidence.filter(s=>["tag","aroma","style","finish","cask"].includes(s.dimension));
  return <>
    <TasteDiscovery onSelect={(scope,q,value)=>recordTaste(scope,q.dimension,value)}
      saved={(scope,dimension)=>memory.taste_signals?.find(s=>s.dimension===dimension&&s.scope===scope)?.value}/>
    <section id="taste-summary" className="mt-8 scroll-mt-24">
      <h2 className="text-xl font-black text-teal-950">我的口味线索</h2>
      <p className="my-3 text-sm leading-6 text-stone-600">{distinct<3?"还需要更多真实评价，才能准确了解你的口味。":"点开每个倾向，可以看到它的来源。"} 酒款标签说明你评价过的酒有什么特点，单个标签未必就是喜欢或不喜欢的原因。</p>
      <div className="mb-4 flex flex-wrap gap-2">{scopes.filter(s=>s!=="其他" || all.some(e=>e.scope===s)).map(s=>
        <button key={s} className="guide-chip" aria-pressed={scope===s} onClick={()=>setScope(s)}>{scopeName(s)}</button>)}</div>
      {distinct>0 && <Link className="dg-primary mb-4 inline-flex" href={"/ai?source=profile&q="+encodeURIComponent("推荐几款"+(scope==="全部"||scope==="其他"?"酒":scope))}
        onClick={()=>recordEvent("taste_profile_recommendation_click",{recommendation_source:"profile"})}>按我的口味找酒 →</Link>}
      <div className="grid grid-cols-2 items-start gap-3">
        <Findings title="喜欢的风味" art="bloom" items={flavors.filter(s=>s.preference==="like")}/>
        <Findings title="不喜欢的风味" art="bitter" items={flavors.filter(s=>s.preference==="dislike")}/>
        {(["body","sweetness","bitterness","alcohol_feel","intensity","fruitiness"] as const).map((key,i)=>
          <Findings key={key} title={dimensionNames[key]+"倾向"} art={artwork[i]} items={evidence.filter(s=>s.preference==="like"&&s.dimension===key)}/>)}
      </div>
    </section>
  </>;
}
const artwork:TasteIntent[]=["rich","soft","bitter","malt","fresh","bloom"];
export function PersonalLibrary() {
  const [taste,setTaste]=useState(false);
  return <>
    <div className="library-tabs">
      <button aria-pressed={!taste} onClick={()=>setTaste(false)}>我的酒款</button>
      <button aria-pressed={taste} onClick={()=>setTaste(true)}>我的口味</button>
    </div>
    {taste?<MyTaste/>:<MemoryManager/>}
  </>;
}
