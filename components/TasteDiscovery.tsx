"use client";

import { useState } from "react";
import { recordEvent } from "@/lib/ecosystem-storage";
import { questionsFor, scopes, type Question, type Scope } from "@/lib/taste-questions";
import { FlavorArt } from "./FlavorArt";

type Props={
  onSelect:(scope:Scope,question:Question,value:string)=>boolean;
  saved:(scope:Scope,dimension:string)=>string|undefined;
};
export function TasteDiscovery({onSelect,saved}:Props) {
  const [scope,setScope]=useState<Scope>("全部");
  const [step,setStep]=useState(0);
  const [answers,setAnswers]=useState<string[]>([]);
  const [error,setError]=useState(false);
  const group=questionsFor(scope);
  const current=group[step];
  const valid=answers.flatMap((value,i)=>group[i].choices.filter(c=>c.value===value).map(c=>c.label));
  const previous=current && saved(scope,current.dimension);
  function restart(next:Scope) {
    setScope(next);setStep(0);setAnswers([]);setError(false);
  }
  function choose(value:string){
    if(value!=="跳过" && !onSelect(scope,current,value)){setError(true);return;}
    setError(false);
    if(step===0)recordEvent("taste_exploration_start",{detail:scope});
    const next=[...answers,value];
    recordEvent("taste_card_select",{detail:[scope,current.dimension,value].join("/")});
    setAnswers(next);setStep(step+1);
    if(next.length===group.length)recordEvent("taste_exploration_complete",{detail:scope});
  }
  return <section className="dg-panel exploration">
    <div className="flex items-center justify-between gap-2">
      <h2>探索你的口味</h2>
      <span className="text-sm font-medium text-teal-800">{Math.min(step+1,group.length)} / {group.length}</span>
    </div>
    <div className="scope-row" aria-label="选择探索酒类">
      {scopes.map(s=><button className="dg-chip" key={s} aria-pressed={s===scope} onClick={()=>restart(s)}>{s}</button>)}
    </div>
    {current?<div key={scope+step}>
      <div className="flex gap-1" aria-hidden>{group.map((q,i)=><i key={q.dimension} className={"h-1 flex-1 rounded-full "+(i<=step?"bg-teal-800":"bg-stone-100")}/>)}</div>
      <h3 className="mb-4 mt-5 text-lg font-bold">{current.title}</h3>
      <div className="grid grid-cols-2 gap-3">
        {current.choices.map(c=><button key={c.value} className="taste-choice" data-art={c.art} aria-pressed={previous===c.value} onClick={()=>choose(c.value)}>
          <FlavorArt kind={c.art}/><b>{c.label}</b>
        </button>)}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1 text-sm">
        {["都可以","不确定","跳过"].map(v=><button key={v} className="min-h-11 rounded-xl bg-stone-50 aria-pressed:bg-teal-100" aria-pressed={previous===v} onClick={()=>choose(v)}>{v}</button>)}
      </div>
      {error && <p role="alert">没有保存成功，请检查浏览器存储空间。</p>}
      <p className="mt-3 text-xs leading-5 text-stone-600">选择会自动保存在本机，跳过会保留原有答案。{group.length<4?"这个品类只问酒库能区分的口味。":""}</p>
      {valid.length>=3 && <a href="#taste-summary" className="dg-primary mt-3">先看初步画像 ↓</a>}
    </div>:<div className="py-4">
      <h3 className="text-xl font-bold">{valid.length?"这一组探索完成":"还没想好也没关系"}</h3>
      <p className="my-3 text-sm">{valid.length?"这次选了 "+valid.join("、")+"。":"随时可以回来再试。"}</p>
      <button className="dg-primary" onClick={()=>restart(scopes[(scopes.indexOf(scope)+1)%scopes.length])}>再探索一组</button>
      <a className="ml-3 text-sm font-bold" href="#taste-summary">查看画像 ↓</a>
    </div>}
  </section>;
}
