"use client";
import type { RecommendationTrace } from "@/types/ecosystem";

import { useEffect, useState } from "react";
import { saveRating, recordEvent, emptyMemory, memoryEvent, readMemory, setDrinkStatus, setExclusionsEnabled } from "@/lib/ecosystem-storage";
import type { Drink } from "@/types/drink";
import type { ReviewMode, HistoryItem } from "@/types/ecosystem";

export const statusLabels = { want_to_try:"想喝", tried:"喝过", liked:"喜欢", disliked:"不喜欢" };
export type DrinkStatus = HistoryItem["status"];

export function useLocalMemory(enabled = true) {
  return useMemoryState(enabled).memory;
}
export function useMemoryState(enabled = true) {
  const [ready,setReady]=useState(false);
  const [memory, setMemory] = useState(emptyMemory);
  useEffect(()=>{
    if (!enabled) { setMemory(emptyMemory());setReady(false); return; }
    const update = () => { setMemory(readMemory()); setReady(true); };
    update();
    window.addEventListener(memoryEvent,update);
    window.addEventListener("storage",update);
    window.addEventListener("pageshow",update);
    return () => {
      window.removeEventListener(memoryEvent,update);
      window.removeEventListener("storage",update);
      window.removeEventListener("pageshow",update);
    };
  },[enabled]);
  return {memory,ready};
}

export function ExclusionSwitch() {
  const memory = useLocalMemory();
  const [failed,setFailed] = useState(false);
  return <div>
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-teal-900">
      <input type="checkbox" className="size-4" checked={memory.respect_exclusions !== false}
        onChange={e=>setFailed(!setExclusionsEnabled(e.target.checked))}/>排除不喜欢和手动隐藏的酒
    </label>
    {failed && <p role="alert" className="text-sm text-red-800">浏览器暂时无法保存设置。</p>}
  </div>;
}

const paths = {
  want_to_try:"M6 3h12v18l-6-4-6 4z M9 9h6m-3-3v6",
  tried:"M8 3h8l2 6a6 6 0 1 1-12 0z M12 16v5m-4 0h8M7 8h10",
  liked:"M12 21 3.7 12a5.6 5.6 0 1 1 8.3-7 5.6 5.6 0 1 1 8.3 7z",
  disliked:"M4 4h12v10l-5 7c-3 0-2-4-1-7H5c-2 0-3-2-2-4z M16 4h5v10h-5"
};

export function Stars({value,select}:{value:number;select?:(stars:number)=>void}) {
  return <span className="dg-stars" role={select?"group":"img"} aria-label={select?"为酒款评分":value+" 星"}>
    {[1,2,3,4,5].map(n=>select
      ? <button type="button" key={n} aria-label={n+" 星"} aria-pressed={n===value} data-lit={value>=n} onClick={()=>select(n)}>★</button>
      : <span key={n} data-lit={value>=n}>★</span>)}
  </span>;
}

export function QuickRecord({ trace, drink, onChange, mode }: {trace?:RecommendationTrace; drink:Drink; mode?:ReviewMode; onChange?:(status:DrinkStatus)=>void}) {
  const memory = useLocalMemory();
  const entry = memory.drinking_history.find(h=>h.drink_id===drink.id);
  const [notice, setNotice] = useState("");
  const [rate,setRate] = useState(false);
  useEffect(()=>{ if(!notice)return;const timer=setTimeout(()=>setNotice(""),2300);return ()=>clearTimeout(timer); },[notice]);
  function record(status: DrinkStatus) {
    if (!setDrinkStatus(drink.id,status)) {
      setNotice("保存失败，请检查浏览器存储空间。");
      return;
    }
    recordEvent("drink_action_click",{...trace,drink_id:drink.id,detail:status,review_mode:mode});
    setRate(!!mode && status==="tried");
    onChange?.(status);
    setNotice("已记入我的酒库 · "+statusLabels[status]);
  }
  return <div className={mode?"record-dock":"mt-4 border-t border-stone-100 pt-3"}>
    {rate && <div className="flex items-center justify-between text-sm">
      <span>打个分吧</span>
      <Stars value={entry?.rating??0} select={n=>{
        if(saveRating(drink.id,n)){recordEvent("drink_action_click",{...trace,drink_id:drink.id,detail:"rating"});setRate(false);setNotice("已保存 "+n+" 星评分");}
        else setNotice("无法保存评分");
      }}/>
      <button className="min-h-11 text-teal-800" onClick={()=>setRate(false)}>跳过</button>
    </div>}
    <div className="grid grid-cols-4 gap-1.5" role="group" aria-label={"记录"+drink.name}>
      {(Object.keys(statusLabels) as DrinkStatus[]).map(key=>
        <button key={key} type="button" aria-pressed={entry?.status===key} onClick={()=>record(key)}
          className="min-h-11 rounded-xl bg-stone-50 text-sm font-medium text-stone-700 hover:bg-teal-50 aria-pressed:bg-teal-900 aria-pressed:text-white">
          {mode && <svg width="23" height="23" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={paths[key]}/></svg>}
          {statusLabels[key]}
        </button>)}
    </div>
    {notice && !rate && <p className="mt-2 text-xs text-teal-800" role="status">{notice}</p>}
  </div>;
}
