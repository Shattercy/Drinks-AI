"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { catalogAbvLabel, categoryLabel, displayPrice, priceInfo, priceNote, priceTierLabels, sceneLabels } from "@/lib/drink-catalog";
import type { DiscoveryOverrides } from "@/lib/discovery-input";
import { feelings } from "@/lib/taste-intent";
import { recommendWithMemory } from "@/lib/memory-recommendation";
import { TastingFacts } from "./TastingFacts";
import { applyFollowUp } from "@/lib/price-follow-up";
import { prepareDiscovery } from "@/lib/discovery";
import { createId } from "@/lib/utils";
import { saveSession, updateSession, type UserTestSession } from "@/lib/user-test-storage";
import type { DrinkCategory, RecommendationInput, RecommendationResult } from "@/types/drink";
import { DrinkActions } from "@/components/DrinkActions";
import { ExclusionSwitch, useMemoryState, type DrinkStatus } from "@/components/QuickRecord";
import { recipesForRequest } from "@/lib/mixology";
import { matchingPreference } from "@/lib/taste-profile";
import { RequestSummary, RequestControls } from "./RequestSummary";
import { currentSession,recordEvent,traceAt,drinkHref,recentLeaders,recordList } from "@/lib/ecosystem-storage";


const control = "mt-2 w-full min-w-0 rounded-xl border border-stone-200 bg-white p-3 text-base outline-none focus:ring-2 focus:ring-teal-700";
const splitNames = (value: string) => value.split(/[,，、;\n；]/).map(s=>s.trim()).filter(Boolean);
const roles = {
  safe_choice:{title:"稳妥首选",subtitle:"最符合需求，少一点踩雷"},
  best_value:{title:"高性价比",subtitle:"兼顾风味与参考价"},
  hidden_gem:{title:"宝藏发现",subtitle:"熟悉的方向，不一样的惊喜"},
  scene_match:{title:"场景备选",subtitle:"试着比较另一种酒类"},
} as const;
type ActiveSession = UserTestSession & {input: RecommendationInput};

export function UserTestingAssistant() {
  const params = useSearchParams();
  const initialQuery = params.get("q") ?? "";
  const [text,setText] = useState(initialQuery);
  const [extra,setExtra]=useState("");
  const query=[text,extra.trim()].filter(Boolean).join("，");
  const [previous,setPrevious] = useState<string[]>([]);
  const [previousOptions,setPreviousOptions] = useState<DiscoveryOverrides[]>([]);
  const [lastIds,setLastIds]=useState<string[]>([]);
  const [addition,setAddition] = useState("");
  const [continueRequest,setContinueRequest] = useState(false);
  const [overrides,setOverrides] = useState<DiscoveryOverrides>(()=>({
    mode: params.get("mode")==="discovery"?"discovery":undefined,
    scene: Object.keys(sceneLabels).includes(params.get("scenario")??"") ? params.get("scenario") as DiscoveryOverrides["scene"] : undefined,
  }));
  const [likedText,setLikedText]=useState(""), [dislikedText,setDislikedText]=useState("");
  const [results,setResults]=useState<RecommendationResult[]>([]), [session,setSession]=useState<ActiveSession|null>(null);
  const [attempted,setAttempted]=useState(false), [busy,setBusy]=useState(false), [error,setError]=useState("");
  const [profileNotice,setProfileNotice]=useState(""), [storageNotice,setStorageNotice]=useState("");
  const [feedback,setFeedback]=useState("");
  const start=useRef<number|null>(null), questions=useRef(0), mounted=useRef(false);
  const sentInitialQuery=useRef(false);
  const [ready,setReady]=useState(false);
  const [useMemory,setUseMemory]=useState(false);
  const {memory,ready:memoryReady}=useMemoryState(useMemory);
  const [editing,setEditing]=useState(true);
  const [recipeQuery,setRecipeQuery]=useState("");
  const recipes=useMemo(()=>recipesForRequest(recipeQuery),[recipeQuery]);
  // Hand editing or replacing the seed starts a normal text request.
  const feeling=feelings.find(f=>f.id===params.get("taste") && f.query===(previous[0]??text));
  const parsed=useMemo(()=>{
    const prepared=prepareDiscovery([...previous,query],{
      feeling:feeling?.id,overrides,previousOptions,memory:useMemory ? memory : undefined,
    });
    if(lastIds.length){
      const ref=applyFollowUp(prepared.input,query,lastIds);
      if(ref.unresolved)prepared.input.cheaper_than=0;
      if(ref.previous && !prepared.input.preferred_categories?.length){
        prepared.input.preferred_categories=[ref.previous.category];
        prepared.input.preferred_subcategories=[ref.previous.style];
      }
    }
    return prepared;
  },[query,previous,previousOptions,overrides,memory,useMemory,feeling,lastIds]);
  const source=feeling?"taste":params.get("source")==="profile"?"profile":"natural";
  const setOption=<K extends keyof DiscoveryOverrides>(key:K,value:DiscoveryOverrides[K])=>setOverrides(current=>({...current,[key]:value}));
  useEffect(()=>{
    if(mounted.current)return;
    mounted.current=true; start.current=Date.now();
    // Browser-only, optional storage; old V3 preference keys remain intact.
    try {
      const enabled = localStorage.getItem("drink-guide-use-profile")!=="off";
      setUseMemory(enabled);
      const raw=enabled && localStorage.getItem("drink-guide-discovery-profile");
      if(raw) {
        const saved: unknown=JSON.parse(raw);
        if(saved && typeof saved==="object" && "liked" in saved && Array.isArray(saved.liked) &&
          saved.liked.every((s:unknown)=>typeof s==="string")) {
          const liked=saved.liked as string[];
          const disliked="disliked" in saved&&Array.isArray(saved.disliked)?saved.disliked.filter((s:unknown):s is string=>typeof s==="string"):[];
          // An explicit query always takes precedence over a persisted profile.
          if(!initialQuery){setLikedText(liked.join("、"));setDislikedText(disliked.join("、"));setOverrides(v=>({...v,liked,disliked}));}
        }
      }
    } catch {setStorageNotice("浏览器未允许读取偏好；不影响本次推荐。");}
    setReady(true);
  },[initialQuery]);
  const saveProfile=()=>{
    try {
      localStorage.setItem("drink-guide-discovery-profile",JSON.stringify({liked:splitNames(likedText),disliked:splitNames(dislikedText)}));
      setProfileNotice("已保存在这台设备；下次可随时修改或清空。");
    } catch {setProfileNotice("当前浏览器无法保存偏好，但仍可继续找酒。");}
  };
  const run=useCallback(()=>{
    setAttempted(true);setError("");setResults([]);setSession(null);
    setRecipeQuery("");
    if(parsed.missing.length){setEditing(true);questions.current+=parsed.missing.length;return;}
    if(parsed.input.natural_intent?.recipe){setRecipeQuery(text);setEditing(false);return;}
    setBusy(true);
    window.setTimeout(()=>{
      try {
        const output=recommendWithMemory({...parsed.input,recent_leaders:useMemory?recentLeaders():[]});
        if(useMemory&&(memory.drinking_history.length||memory.user_preferences.preferred_categories.length))recordEvent("recommendation_from_memory");
        const now=Date.now();
        const record:ActiveSession={
          session_id:createId(),journey_session_id:currentSession(),started_at:new Date(start.current??now).toISOString(),completed_at:new Date(now).toISOString(),
          scenario:parsed.input.scene.occasion,raw_user_input:[...previous,query].join(" · "),input:parsed.input,recommendation_results:output,
          number_of_questions:questions.current,time_to_result:Math.round((now-(start.current??now))/1000),
          clicked_drinks:[],liked_drinks:[],want_to_try_drinks:[],tried_drinks:[],disliked_drinks:[],
          selected_category:parsed.input.preferred_categories?.[0]??parsed.inferred.categories[0],
          selected_subcategory:parsed.input.preferred_subcategories?.[0],selected_scenario:parsed.input.scenario_explicit?parsed.input.scene.occasion:undefined,
          category_intent_detected:!!parsed.input.preferred_categories?.length,
          category_constraint_applied:!!parsed.input.disliked_categories?.length||!!parsed.input.disliked_subcategories?.length||
            !!parsed.input.preferred_categories?.length||!!parsed.input.preferred_subcategories?.length||
            (!parsed.input.allow_cross_category&&!!parsed.inferred.categories.length),
          recommendation_category_distribution:output.reduce<Record<string,number>>((a,r)=>({...a,[r.drink.category]:(a[r.drink.category]??0)+1}),{}),
        };
        recordList(record.session_id,source,output.map(r=>r.drink.id));
        if(!saveSession(record))setStorageNotice("推荐已生成，但浏览器未保存本次测试记录（可能禁用了存储或空间不足）。");
        setResults(output);setSession(record);setEditing(!output.length);setFeedback("");
      } catch {setError("这次推荐没有完成，请稍后重试。");}
      finally {setBusy(false);}
    },0);
  },[memory,parsed,text,previous,useMemory,source,query]);
  useEffect(()=>{
    if (!continueRequest) return;
    setContinueRequest(false);
    run();
  },[continueRequest,run]);
  useEffect(()=>{
    if(!ready || !feeling || sentInitialQuery.current || (useMemory && !memoryReady))return;
    sentInitialQuery.current=true;
    run();
  },[feeling,ready,run,useMemory,memoryReady]);
  // Refresh after an explicit change to exclusions without creating a new session for every rating.
  const exclusions=JSON.stringify([useMemory,memory.respect_exclusions,memory.drinking_history.filter(h=>h.status==="disliked"||h.exclude_from_recommend).map(h=>[h.drink_id,h.exclude_from_recommend])]);
  const seenExclusions=useRef(exclusions);
  useEffect(()=>{
    const changed=seenExclusions.current!==exclusions;
    seenExclusions.current=exclusions;
    if(changed && session && !busy && (!editing || !results.length))run();
  },[exclusions,session,busy,editing,results.length,run]);
  const resultTop=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    if(!session?.session_id)return;
    // An expanded confirmation form can be taller than the result list.
    const frame=requestAnimationFrame(()=>{
      const anchor=results.length ? resultTop.current : document.getElementById("no-matches");
      anchor?.focus({preventScroll:true});
      anchor?.scrollIntoView({block:"start"});
    });
    return ()=>cancelAnimationFrame(frame);
  },[session?.session_id,results.length]);
  const patchSession=(patch:Partial<Omit<ActiveSession,"input">>)=>{
    if(!session)return;setSession({...session,...patch});
    if(!updateSession(session.session_id,patch))setStorageNotice("反馈未能保存到本设备；请保留页面后再试。");
  };
  const action=(id:string,status:DrinkStatus)=>{
    if(!session)return;
    const update=(ids:string[],match:boolean)=>match ? [...new Set([...ids,id])] : ids.filter(x=>x!==id);
    patchSession({
      liked_drinks:update(session.liked_drinks,status==="liked"),
      tried_drinks:update(session.tried_drinks,status==="tried"),
      disliked_drinks:update(session.disliked_drinks,status==="disliked"),
      want_to_try_drinks:update(session.want_to_try_drinks??[],status==="want_to_try"),
    });
  };
  const clicked=(r:RecommendationResult)=>{
    if(session)patchSession({clicked_drinks:[...new Set([...session.clicked_drinks,r.drink.id])],hidden_gem_clicked:session.hidden_gem_clicked||r.recommendation_type==="hidden_gem"});
  };
  return <main className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8">
    <h1 ref={resultTop} tabIndex={-1} className="outline-none mb-4 text-2xl font-black tracking-tight text-teal-950 sm:text-3xl">{editing ? "想找怎样的一杯？" : recipeQuery ? "看看能调什么" : session?.input.named_id?"你点的这款酒":results.length===1?"为你选了这一款":"为你选了这几款"}</h1>
    {!editing && <div className="flex items-center justify-between gap-3 rounded-2xl bg-teal-950 p-4 text-white">
      <p className="min-w-0 whitespace-pre-line break-words text-sm leading-6">{session?.raw_user_input || recipeQuery || "发现宝藏酒"}</p>
      <button className="min-h-11 shrink-0 rounded-xl bg-white/15 px-3 text-sm font-bold" onClick={()=>setEditing(true)}>改条件</button>
    </div>}
    {session && !editing && <form className="mt-3 flex gap-2" onSubmit={e=>{
      e.preventDefault();
      if (!addition.trim()) return;
      setLastIds(results.map(r=>r.drink.id));
      setPrevious(history=>[...history,query]);setExtra("");
      setPreviousOptions(history=>[...history,overrides]);
      setOverrides({});
      setText(addition.trim());
      setAddition("");
      setContinueRequest(true);
    }}>
      <input aria-label="补充条件" className="min-w-0 flex-1 rounded-xl border px-3 text-base" placeholder="补充一句，比如改成 300 以内" value={addition} onChange={e=>setAddition(e.target.value)}/>
      <button className="guide-chip px-4" disabled={!addition.trim()||busy}>补充条件</button>
    </form>}
    <div className="my-2 flex flex-wrap items-center justify-between gap-1">
      {useMemory && <ExclusionSwitch/>}
      {source==="profile" && !useMemory && <p className="text-sm text-amber-900">口味偏好已关闭。展开「熟悉的酒与口味偏好」可启用。</p>}
      {!editing && <button disabled={busy} onClick={run} className="min-h-11 px-2 text-sm font-bold text-teal-800">重新筛选 ↻</button>}
    </div>
    <form hidden={!editing} className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6" onSubmit={e=>{e.preventDefault();run();}}>
      {previous.length > 0 && <div className="mb-4 text-sm leading-6 text-teal-900">{previous.join(" · ")} <button type="button" className="ml-2 underline" onClick={()=>{setLastIds([]);setPrevious([]);setPreviousOptions([]);setOverrides({});}}>清除前文</button></div>}
      <label htmlFor="drink-request" className="font-bold text-stone-800">说说你的想法</label>
      <textarea id="drink-request" className={control+" min-h-28"} value={text} onChange={e=>{setText(e.target.value);setOverrides({});setLikedText("");setDislikedText("");}} placeholder="例如：500左右想找一瓶不那么大众的威士忌"/>
      <fieldset className="mt-4"><legend className="text-sm font-semibold">这次想要</legend><div className="mt-2 flex flex-wrap gap-2">
        <button type="button" aria-pressed={parsed.input.mode==="normal"} onClick={()=>setOption("mode","normal")} className={"rounded-full border px-4 py-2 text-sm "+(parsed.input.mode==="normal"?"border-teal-700 bg-teal-50 font-bold text-teal-900":"border-stone-200")}>合适、稳妥一点</button>
        <button type="button" aria-pressed={parsed.input.mode==="discovery"} onClick={()=>setOption("mode","discovery")} className={"rounded-full border px-4 py-2 text-sm "+(parsed.input.mode==="discovery"?"border-amber-700 bg-amber-50 font-bold text-amber-900":"border-stone-200")}>发现没试过的宝藏</button>
      </div></fieldset>
      <details className="mt-4 rounded-2xl bg-stone-50 p-3">
        <summary className="text-sm font-semibold">熟悉的酒与口味偏好</summary>
        <label className="mt-2 flex min-h-11 gap-2 text-sm text-teal-900"><input type="checkbox" checked={useMemory} onChange={e=>{
          const enabled=e.target.checked;
          setUseMemory(enabled);
          try { localStorage.setItem("drink-guide-use-profile",enabled?"on":"off"); }
          catch { setStorageNotice("偏好开关只在当前页面生效。"); }
          if (!enabled) {
            const clearProfile=(o:DiscoveryOverrides)=>({...o,liked:undefined,disliked:undefined});
            setOverrides(clearProfile);
            setPreviousOptions(old=>old.map(clearProfile));
            setLikedText("");setDislikedText("");
          }
        }}/>使用本设备口味偏好</label>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm" htmlFor="liked-drinks">特别喜欢的酒<input id="liked-drinks" value={likedText} onChange={e=>{setLikedText(e.target.value);setOption("liked",splitNames(e.target.value));}} className={control} placeholder="1664、福佳（用逗号分隔）"/></label>
          <label className="text-sm" htmlFor="disliked-drinks">不喜欢的酒<input id="disliked-drinks" value={dislikedText} onChange={e=>{setDislikedText(e.target.value);setOption("disliked",splitNames(e.target.value));}} className={control} placeholder="告诉我你想避开的酒"/></label>
        </div><button type="button" onClick={saveProfile} className="mt-3 text-sm font-bold text-teal-800">记住这些偏好</button>
        {profileNotice&&<p className="mt-2 text-xs text-stone-600" role="status">{profileNotice}</p>}
      </details>
      {parsed.inferred.matched_drinks.length>0&&<p className="mt-4 rounded-2xl bg-teal-50 p-4 text-sm leading-6 text-teal-900">{parsed.inferred.summary}</p>}
      <label className="mt-4 block text-sm font-semibold">还有什么想补充的？<input value={extra} className={control} placeholder="选填，例如不要烟熏味" onChange={e=>setExtra(e.target.value)}/></label>
      <RequestSummary unrecognized={parsed.unrecognized} input={parsed.input} feeling={feeling?.title}/>
      <details className="mt-4" open={attempted&&parsed.missing.some(k=>k!=="direction")?true:undefined}>
        <summary className="cursor-pointer text-sm font-bold text-teal-900">调整识别条件</summary>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <label className="text-sm">预算上限（元）<input aria-label="预算上限" type="number" min="1" max="100000" className={control} value={parsed.input.natural_intent?.budget==="target"?"":parsed.input.budget.max||""} onChange={e=>setOption("budget",e.target.value?Number(e.target.value):null)}/></label>
          <label className="text-sm">预算方式<select aria-label="预算方式" className={control} value={parsed.input.budget_type} onChange={e=>setOption("budgetType",e.target.value as RecommendationInput["budget_type"])}><option value="per_item">单瓶预算</option><option value="total">本次总预算</option><option value="per_person">人均预算</option></select></label>
          <label className="text-sm">酒类<select aria-label="酒类偏好" className={control} value={overrides.category==="any"?"":overrides.category??parsed.input.preferred_categories?.[0]??""} onChange={e=>setOption("category",e.target.value as DrinkCategory || "any")}><option value="">不限定，比较不同酒类</option>{(["啤酒","白酒","威士忌","洋酒","红酒","白葡萄酒","其他"] as const).map(v=><option key={v}>{v}</option>)}</select></label>
          <label className="text-sm">人数<input aria-label="人数" type="number" min="1" max="100" className={control} placeholder="未指定" value={parsed.input.people_specified?parsed.input.people:""} onChange={e=>setOption("people",e.target.value)}/></label>
          <label className="text-sm">场景（可选）<select aria-label="场景" className={control} value={parsed.input.scenario_explicit?parsed.input.scene.occasion:""} onChange={e=>setOption("scene",e.target.value as DiscoveryOverrides["scene"] || "none")}><option value="">不指定</option>{Object.entries(sceneLabels).map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label>
          <label className="text-sm">饮酒经验<select aria-label="饮酒经验" className={control} value={parsed.input.experience_specified?parsed.input.experience_level:""} onChange={e=>setOption("experience",e.target.value as DiscoveryOverrides["experience"]||undefined)}><option value="">未指定</option><option value="beginner">刚开始尝试</option><option value="intermediate">有些熟悉的酒</option><option value="expert">经常探索新酒</option></select></label>
          <label className="text-sm">目标价（元）<input className={control} type="number" min={1} placeholder="未指定" value={parsed.input.natural_intent?.target_price??""} onChange={e=>setOption("target",Number(e.target.value)||null)}/></label>
          <label className="text-sm">数量（瓶 / 罐）<input className={control} type="number" min={1} placeholder="未指定" value={parsed.input.quantity??""} onChange={e=>setOption("quantity",Number(e.target.value)||null)}/></label>
          <RequestControls input={parsed.input} change={setOption}/>
        </div>
      </details>
      {parsed.warnings.map(w=><p key={w} className="mt-2 text-xs leading-5 text-stone-500">{w}</p>)}
      {attempted&&parsed.missing.length>0&&<div role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-950"><p className="font-bold">只需再补充：</p>
        {parsed.missing.includes("budget")&&<p className="mt-1">{parsed.input.natural_intent?.clarify_budget?"你最多能接受多少元？确认前先保留原预算。":"请确认预算范围，上限应大于零且不低于下限。"}</p>}
        {parsed.missing.includes("direction")&&<>
          <p className="mt-1">你更想喝啤酒、威士忌，还是让我帮你探索一下？</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["啤酒","威士忌","探索一下"] as const).map(choice=><button type="button" className="guide-chip px-4" key={choice}
              onClick={()=>{
                if(choice==="探索一下") setOption("mode","discovery");
                else setOption("category",choice);
                setContinueRequest(true);
              }}>{choice}</button>)}
          </div>
        </>}
        {parsed.missing.includes("people")&&<p className="mt-1">这笔总预算供几个人使用？</p>}
      </div>}
      <button disabled={busy} className="mt-5 w-full rounded-xl bg-teal-800 px-6 py-3.5 font-bold text-white disabled:opacity-60">{busy?"正在筛选合适的候选…":"按这些条件帮我找酒 →"}</button>
      <p className="mt-3 text-xs leading-5 text-stone-500">测试反馈仅保存在当前设备；不会上传服务器。清理浏览器数据会丢失记录。</p>
    </form>
    {storageNotice&&<p className="mt-3 rounded-xl bg-amber-100 p-3 text-sm" role="status">{storageNotice}</p>}
    {error&&<p className="mt-5 text-red-800" role="alert">{error}</p>}
    {recipeQuery && <section className="mt-4 rounded-2xl border bg-white p-5">
      {recipes.length ? recipes.map(r=><Link className="block py-2 font-bold text-teal-900" href={"/mixology?recipe="+r.id+"&q="+encodeURIComponent(recipeQuery)} key={r.id}>{r.name} · 查看做法 →</Link>)
        : <p>这些材料暂时搭不出现有经典配方。请核对基酒和缺少的配料。</p>}
      <Link className="mt-3 inline-block text-teal-800 underline" href={"/mixology?q="+encodeURIComponent(recipeQuery)}>去调酒台匹配材料</Link>
    </section>}
    {session && (!editing || results.length===0) && <section aria-live="polite" aria-label="选酒结果"><p className="mt-2 text-xs leading-5 text-stone-500">{priceNote}</p>
      {!!session.input.cheaper_than && <p className="text-sm text-teal-900">保留此前条件，比较低于 ¥{+session.input.cheaper_than.toFixed(2)} 的新选择。</p>}
      {session.input.unknown_name && <p>酒库暂未收录这款酒，以下仅为替代建议。</p>}

      <p className="mt-2 text-sm font-semibold text-teal-900">本次推荐 {results.length} 款{results.length < 3 && "，仅展示符合条件的选择"}</p>
      {!!session.input.disliked_categories?.length && <p className="mt-1 text-sm text-stone-600">已排除{session.input.disliked_categories.map(categoryLabel).join("、")}</p>}
      {session.input.natural_intent?.assortment&&results.length>0&&<p className="mt-2 text-sm font-semibold text-teal-900">各选一瓶，合计参考上限 ¥{results.reduce((sum,result)=>sum+result.estimated_total_price,0)}</p>}
      {results.length===0&&<p id="no-matches" tabIndex={-1} className="mt-4 rounded-xl bg-amber-50 p-4 text-sm">{session.input.preferred_brands?.length?"当前酒库中，"+session.input.preferred_brands.join("、")+"没有同时符合预算和其他条件的酒款。":session.input.cheaper_than===0?"上一轮没有这个位置的酒款。":session.input.cheaper_than?"保留上轮条件后没有更便宜的新选择。":session.input.abv_range?"当前酒库中，没有装瓶版酒精度已核实且同时符合全部条件的酒款。":session.input.strength?"酒库暂时没有足够的度数或入口感受依据来满足这些条件。":session.input.natural_intent?.gem_only?"暂时没有同时符合条件的宝藏酒。":session.input.natural_intent?.price==="premium"?"现有酒库中没有符合条件的高价段酒款。":"暂时没有同时符合条件的酒款。"}可以调整价格、口味或场景再试。</p>}
      <div className="mt-5 space-y-5">{results.map((result,index)=>{
        const trace=traceAt(session.session_id,source,index);
        const d=result.drink;
        const role=roles[result.recommendation_type];
        return <article data-drink-id={d.id} key={d.id} className={"rounded-3xl border bg-white p-5 shadow-sm sm:p-7 "+(result.recommendation_type==="hidden_gem"?"border-amber-300":"border-stone-200")}>
          <p className="text-xs font-bold tracking-wider text-amber-800">{session.input.named_id?"按酒名精确匹配":session.input.natural_intent?.price==="most_expensive" ? "按参考价从高到低" : result.recommendation_type==="scene_match" ? "条件匹配" : role.title+" · "+role.subtitle}</p>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-2xl font-black text-teal-900">{d.name}</h3><p className="mt-2 text-sm text-stone-600">{d.brand} · {categoryLabel(d.category)} · {d.subcategory}</p></div><p className="text-xl font-black">{displayPrice(d)}<span className="mt-1 block text-xs font-normal text-stone-500">{priceTierLabels[d.price_tier]}档</span></p></div>
          <p className="mt-2 text-xs leading-5 text-stone-600">{priceInfo(d).caption}</p>
          <p className="mt-1 text-xs leading-5 text-stone-700" data-abv={d.id}>酒精度 · {catalogAbvLabel(d)}</p>
          <div className="mt-4 rounded-2xl bg-[#f0f5ee] p-4 text-sm leading-6 text-teal-950">
            <strong className="mb-1 block">喝起来怎么样</strong><TastingFacts drink={d}/>
          </div>
          {session.input.natural_intent?.price!=="most_expensive" && <p className="mt-4 text-sm leading-6 text-stone-700">{result.reason}</p>}
          {useMemory && !session.input.named_id && <p className="mt-1 text-xs leading-5 text-teal-800">{matchingPreference(d,memory)}</p>}
          {(session.input.quantity || session.input.budget_type!=="per_item") && <p className="mt-2 text-sm font-bold text-teal-900">{result.decision_reason}</p>}
          <dl className="mt-4 grid grid-cols-[5rem_1fr] gap-2 text-sm leading-6">
            <dt className="font-bold">选购参考</dt><dd>{result.quality_reason}</dd>
            <dt className="font-bold">性价比</dt><dd>{result.value_reason}</dd>
            <dt className="font-bold">适合</dt><dd>{result.suits}</dd>
            <dt className="font-bold">不适合</dt><dd>{result.not_for}</dd>
          </dl>
          <details className="mt-4" onToggle={e=>{if(e.currentTarget.open)recordEvent("recommendation_explanation_view",{...trace,drink_id:d.id});}}><summary className="cursor-pointer text-sm font-bold text-teal-900">更多依据和替代选择</summary><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-stone-700">{result.why_this.map(t=><li key={t}>{t}</li>)}</ul><p className="mt-3 text-sm leading-6"><strong>取舍：</strong>{result.tradeoff}<br/><strong>配餐：</strong>{result.pairing.food.join("、")}</p>
          {result.alternative?<Link href={"/wine/"+result.alternative.id} className="mt-3 inline-block text-sm font-semibold text-teal-800">替代选择：{result.alternative.name} · {displayPrice(result.alternative)} · {priceInfo(result.alternative).caption} · 酒精度 {catalogAbvLabel(result.alternative)} →</Link>:<p className="mt-3 text-sm text-stone-500">当前没有满足同样约束的相似替代品。</p>}</details>
          <Link href={drinkHref(d.id,trace)} onClick={()=>{recordEvent("recommended_drink_click",{...trace,drink_id:d.id});clicked(result);}} className="mt-5 block rounded-xl bg-teal-900 px-4 py-3 text-center text-sm font-bold text-white">查看详情 →</Link>
          <DrinkActions trace={trace} drink={d} onRecord={status=>action(d.id,status)}/>
        </article>;
      })}</div>
      <section className="mt-6 rounded-2xl bg-white p-5"><h3 className="font-bold">比自己搜索省事吗？</h3><div className="mt-3 flex flex-wrap gap-2">{([["helpful","有帮助"],["neutral","一般"],["not_helpful","没帮助"]] as const).map(([v,l])=><button key={v} aria-pressed={session.helpful===v} onClick={()=>patchSession({helpful:v,feedback_helpful:v})} className={"rounded-full border px-4 py-2 text-sm "+(session.helpful===v?"border-teal-700 bg-teal-50":"border-stone-200")}>{l}</button>)}</div>
        <label className="mt-5 block text-sm font-semibold">是否愿意进一步了解 / 购买？<select aria-label="购买意愿" value={session.purchase_intent??""} onChange={e=>patchSession({purchase_intent:e.target.value as UserTestSession["purchase_intent"]})} className={control}><option value="">还没选择</option><option value="yes">愿意</option><option value="unsure">不确定</option><option value="no">不愿意</option></select></label>
        <label className="mt-4 block text-sm">哪里不够准确？<textarea className={control} value={feedback} onChange={e=>setFeedback(e.target.value)} placeholder="例如：酒款太熟悉 / 价格不准 / 不符合口味"/></label><button onClick={()=>patchSession({feedback_reason:feedback})} className="mt-2 text-sm font-bold text-teal-800">保存反馈</button>{session.feedback_reason&&<span className="ml-3 text-xs text-stone-500">已保存</span>}
      </section>
    </section>}
    <p className="mt-8 text-xs leading-6 text-stone-500">仅面向成年人。所有评分是测试编辑假设，不是购买保证；理性选择，适量饮酒。</p>
  </main>;
}
