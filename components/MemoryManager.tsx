"use client";

import Link from "next/link";
import { useState } from "react";
import { drinkCatalog } from "@/lib/drink-catalog";
import { clearMemory, isExcluded, readMemory, saveMemory, saveRating, setDrinkStatus } from "@/lib/ecosystem-storage";
import { proposeMemory } from "@/lib/memory-recommendation";
import { ExclusionSwitch, statusLabels, useMemoryState, type DrinkStatus } from "@/components/QuickRecord";
import type { HistoryItem, Memory, Preferences } from "@/types/ecosystem";

const panel = "rounded-3xl border border-stone-200 bg-white p-4 sm:p-6";
const control = "block mt-1 min-h-11 w-full min-w-0 rounded-xl border bg-white px-3 text-base";
const tags = {
  preferred_categories: ["啤酒","白酒","威士忌","洋酒","红酒","白葡萄酒","其他"],
  preferred_styles: ["ipa","小麦","拉格","stout","单一麦芽","bourbon","gin","rum"],
  preferred_taste_tags: ["清爽","果香","麦香","烟熏","酒花","甜润","木桶","花香"],
  disliked_taste_tags: ["甜","高苦","烟熏","泥煤","辛香","浓郁"],
  favorite_brands: [],
  disliked_brands: [],
};
const tagTitles = {preferred_categories:"酒类",preferred_styles:"风格",preferred_taste_tags:"喜欢的味道",disliked_taste_tags:"避开的味道",favorite_brands:"喜欢的品牌",disliked_brands:"避开的品牌"};
const styleName: Record<string,string> = { ipa:"IPA", stout:"世涛", bourbon:"波本", gin:"金酒", rum:"朗姆酒" };
const brands = [...new Set(drinkCatalog.map(d=>d.brand))].sort();

export function MemoryManager({suggestion=""}:{suggestion?:string}) {
  const {memory,ready} = useMemoryState();
  const [notice,setNotice] = useState("");
  const [confirmClear,setConfirmClear] = useState(false);
  const [search,setSearch] = useState("");
  const [filter,setFilter] = useState<DrinkStatus|"">("");
  const [draft,setDraft] = useState<Memory>();
  const p = memory.user_preferences;
  const items = [...memory.drinking_history].reverse().filter(h=>!filter || h.status===filter);

  function save(next:Memory, remove=false) {
    const ok = saveMemory(next,remove?"memory_deleted":"memory_corrected");
    setNotice(ok?"已保存到本机":"保存失败，请检查浏览器存储。");
    return ok;
  }
  function preferences(patch:Partial<Preferences>) {
    const current = readMemory();
    save({...current,user_preferences:{...current.user_preferences,...patch}});
  }
  function edit(id:string, patch:Partial<HistoryItem>) {
    const current = readMemory();
    const history = current.drinking_history.map(h=> h.drink_id===id ? {
      ...h,...patch,updated_at:new Date().toISOString(),
      ...(patch.status && patch.status!==h.status ? {exclude_from_recommend:undefined} : {}),
    } : h);
    save({...current,drinking_history:history});
  }
  function confirmDraft() {
    if (!draft) return;
    const current = readMemory();
    const next = {...current.user_preferences};
    for (const key of Object.keys(tags) as (keyof typeof tags)[]) {
      Object.assign(next, {[key]:[...new Set([...next[key], ...draft.user_preferences[key]])]});
    }
    if (draft.user_preferences.budget_range) next.budget_range=draft.user_preferences.budget_range;
    const history = [...current.drinking_history];
    for (const h of draft.drinking_history) {
      const old = history.find(item=>item.drink_id===h.drink_id);
      if (old) Object.assign(old,{status:h.status,exclude_from_recommend:undefined,updated_at:new Date().toISOString()});
      else history.push(h);
    }
    if(save({...current,user_preferences:next,drinking_history:history})) setDraft(undefined);
  }
  const draftLabels = draft ? [
    ...Object.entries(draft.user_preferences).flatMap(([key,values]) => Array.isArray(values) && values.length ? [tagTitles[key as keyof typeof tags]+" · "+values.join("、")] : []),
    ...draft.drinking_history.map(h=>h.drink_name+" · "+statusLabels[h.status]),
    ...(draft.user_preferences.budget_range ? ["预算上限 ¥"+draft.user_preferences.budget_range.max] : []),
  ] : [];
  if(!ready)return <p className="py-8 text-sm text-teal-900" role="status">正在读取本机酒库…</p>;
  return <section id="memory" className="mt-5 space-y-4">
    {suggestion && <div className="rounded-2xl bg-amber-50 p-4">
      <p className="text-sm">{suggestion}</p>
      <button onClick={()=>setDraft(proposeMemory(suggestion))} className="mt-2 min-h-11 font-bold text-teal-800">预览可保存的偏好</button>
      {draft && <div className="space-y-2 text-sm">
        {draftLabels.map(label=><p key={label}>{label}</p>)}
        {draftLabels.length ? <button onClick={confirmDraft} className="guide-cta">确认保存记忆</button> : <p>这句话里暂未识别出可保存的偏好。</p>}
        <button className="ml-3 p-2" onClick={()=>setDraft(undefined)}>取消</button>
      </div>}
    </div>}
    <section className={panel}>
      <div className="flex items-center justify-between gap-2"><h2 className="text-xl font-bold text-teal-950">我的记录</h2>
        <Link className="py-2 text-sm font-bold text-teal-800" href="/#catalog">浏览酒库 →</Link></div>
      <input className={control} value={search} type="search" aria-label="搜索酒款添加记录" placeholder="搜酒名或品牌" onChange={e=>setSearch(e.target.value)}/>
      {search.trim() && <div className="mt-2 max-h-52 overflow-y-auto">
        {drinkCatalog.filter(d=>[d.name,d.brand,...d.aliases].join(" ").toLowerCase().includes(search.trim().toLowerCase())).map(d=>
          <div key={d.id} className="flex items-center justify-between gap-2 border-b py-2 text-sm">
            <Link href={"/wine/"+d.id}>{d.name}</Link>
            {memory.drinking_history.some(h=>h.drink_id===d.id) ? <span className="shrink-0">已记录</span> :
              <button className="guide-chip shrink-0" onClick={()=>{if(setDrinkStatus(d.id,"tried")){setSearch("");setFilter("");}else setNotice("保存失败");}}>+ 喝过</button>}
          </div>)}
      </div>}
      <div className="mt-3 flex flex-wrap gap-1.5">
        <button className="guide-chip" aria-pressed={!filter} onClick={()=>setFilter("")}>全部 {memory.drinking_history.length}</button>
        {(Object.keys(statusLabels) as DrinkStatus[]).map(s=><button className="guide-chip" key={s} aria-pressed={filter===s} onClick={()=>setFilter(s)}>{statusLabels[s]}</button>)}
      </div>
      {!items.length && <p className="pt-5 text-sm text-stone-600">还没有这类记录。看到感兴趣的酒，点「想喝」就能保存在这里。</p>}
      {items.map(item=><article key={item.drink_id} className="mt-4 rounded-2xl bg-stone-50 p-4">
        <div className="flex items-center justify-between gap-3">
          <Link className="font-bold text-teal-900" href={"/wine/"+item.drink_id}>{item.drink_name} ↗</Link>
          <select className="min-h-11 shrink-0 rounded-xl bg-white p-2 text-sm" aria-label={item.drink_name+"状态"} value={item.status}
            onChange={e=>edit(item.drink_id,{status:e.target.value as DrinkStatus})}>
            {Object.entries(statusLabels).map(([v,label])=><option value={v} key={v}>{label}</option>)}
          </select>
        </div>
        {item.rating && <p className="my-2 text-sm font-bold text-amber-800">{item.rating} 星 · 我的评分</p>}
        {item.review && <p className="break-words text-sm leading-6">{item.review.tags.join(" · ")} {item.review.text}</p>}
        <button className="min-h-11 text-sm font-bold text-teal-800" onClick={()=>edit(item.drink_id,{exclude_from_recommend:!isExcluded(item)})}>{isExcluded(item)?"恢复推荐":"不再推荐这款"}</button>
        <details><summary className="py-2 text-sm font-semibold text-teal-800">评分、备注与管理</summary>
          <label className="block text-sm">评分（可选）<select className={control} value={item.rating??""} onChange={e=>{
            if(!e.target.value)edit(item.drink_id,{rating:undefined});
            else if(!saveRating(item.drink_id,Number(e.target.value)))setNotice("评分保存失败");
          }}>
            <option value="">未评分</option>{[1,2,3,4,5].map(v=><option key={v}>{v}</option>)}</select></label>
          <label className="mt-2 block text-sm">备注（可选）<input className={control} value={item.notes} maxLength={300} onChange={e=>edit(item.drink_id,{notes:e.target.value})}/></label>
          <button className="mt-2 min-h-11 text-sm text-red-800" onClick={()=>save({...memory,drinking_history:memory.drinking_history.filter(h=>h.drink_id!==item.drink_id)},true)}>移除这条记录</button>
        </details>
      </article>)}
    </section>
    <details className={panel}>
      <summary className="cursor-pointer text-sm font-bold text-teal-800">管理旧版偏好与推荐设置</summary>
      <div className="mt-4">
      <ExclusionSwitch/>
      <p className="text-sm leading-6 text-stone-600">普通推荐保留想喝、喝过和喜欢的酒。发现新酒时会避开喝过的酒。点名时仍可查看不喜欢的酒，也可逐款恢复推荐。</p>
    </div>
    <section className="mt-4">
      <h2 className="text-xl font-bold text-teal-950">我的口味偏好</h2>
      {(Object.keys(tags) as (keyof typeof tags)[]).map(key=>{
        const selected:string[]=p[key];
        function toggle(v:string) {
          preferences({[key]:selected.includes(v) ? selected.filter(x=>x!==v) : [...selected,v]});
        }
        return <fieldset key={key} className="mt-4">
          <legend className="mb-2 text-sm font-semibold">{tagTitles[key]}</legend>
          <div className="flex flex-wrap gap-2">{[...new Set([...tags[key],...selected])].map(v=>
            <button className="guide-chip" key={v} aria-pressed={selected.includes(v)} onClick={()=>toggle(v)}>{styleName[v]??v}</button>)}</div>
          {key.endsWith("brands") && <select className={control} value="" aria-label={tagTitles[key]} onChange={e=>{if(e.target.value)toggle(e.target.value);}}>
            <option value="">选择品牌</option>{brands.filter(b=>!selected.includes(b)).map(b=><option key={b}>{b}</option>)}</select>}
        </fieldset>;
      })}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {(["min","max"] as const).map(bound=><label className="min-w-0 text-sm" key={bound}>常用预算{bound==="min"?"下":"上"}限
          <input className={control} type="number" min="0" max="100000" placeholder="不限" value={p.budget_range?.[bound]??""}
            onChange={e=>{
              const value = Number(e.target.value);
              const range = {min:p.budget_range?.min??0,max:p.budget_range?.max??Math.max(500,value),[bound]:value};
              if (!e.target.value && bound==="max") preferences({budget_range:undefined});
              else if (range.min>=0&&range.max>0&&range.max>=range.min&&range.max<=100000) preferences({budget_range:range});
              else setNotice("请检查预算范围，当前金额未保存。");
            }}/>
        </label>)}
      </div>
      <label className="mt-4 block text-sm">经验<select className={control} value={p.experience_level??""} onChange={e=>preferences({experience_level:e.target.value as Preferences["experience_level"]||undefined})}>
        <option value="">未设置</option><option value="beginner">新手</option><option value="intermediate">熟悉</option><option value="expert">资深爱好者</option>
      </select></label>
    </section>
    </details>
    <div className="text-sm leading-6 text-stone-600">记录和偏好自动保存在当前浏览器。聊天中的提及需要你另行确认。
      <p role="status" className="text-teal-900">{notice}</p>
      <button onClick={()=>setConfirmClear(true)} className="py-3 text-red-800">清除我的记忆</button>
      {confirmClear && <div className="rounded-xl bg-red-50 p-4">确认清除本机酒库和口味偏好？
        <button className="m-2 rounded-xl bg-red-800 p-3 text-white" onClick={()=>{setNotice(clearMemory()?"已清除推荐记忆。":"清除失败。");setConfirmClear(false);}}>确认清除</button>
        <button className="p-3" onClick={()=>setConfirmClear(false)}>取消</button></div>}
    </div>
  </section>;
}
