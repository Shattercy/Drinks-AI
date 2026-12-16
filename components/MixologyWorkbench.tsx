"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { useSearchParams } from "next/navigation";
import { classicRecipes } from "@/data/cocktails";
import { drinkCatalog } from "@/lib/drink-catalog";
import { bases,baseForDrink,parseMixology,findRecipes,recipeAbv,missingIngredients,ingredientsList,noRecipeMessage,recipesForDrink,mentionedBottle } from "@/lib/mixology";
import { createId } from "@/lib/utils";
import { emptyRecipes,readRecipes,writeLocal,recordEvent } from "@/lib/ecosystem-storage";
import type { BaseSpirit,Recipe } from "@/types/ecosystem";
const control="mt-2 w-full min-w-0 rounded-xl border border-stone-200 bg-white p-3";
export function MixologyWorkbench(){
 const params=useSearchParams(),drink=drinkCatalog.find(d=>d.id===params.get("drink"));
 const initialText = params.get("q") ?? "";
 const initial = parseMixology(initialText);
 const initialBase = drink ? baseForDrink(drink) : initial.base ?? "金酒";
 const [base,setBase]=useState<BaseSpirit>(initialBase);
 const [flavor,setFlavor]=useState("清爽");
 const [ingredients,setIngredients]=useState<string[]>(initial.ingredients);
 const [text,setText]=useState(initialText);
 const [results,setResults]=useState<Recipe[]>(()=> drink ? recipesForDrink(drink) : classicRecipes.filter(r=>r.id===params.get("recipe")));
 const [collection,setCollection]=useState(emptyRecipes);
 const [notice,setNotice]=useState(()=> drink && !recipesForDrink(drink).length ? noRecipeMessage(initialBase) : "");
 const [customName,setCustomName]=useState(""),[customIngredients,setCustomIngredients]=useState(""),[customSteps,setCustomSteps]=useState("");
 useEffect(()=>{setCollection(readRecipes());recordEvent("mixology_started",{drink_id:drink?.id});},[drink?.id]);
 const generate = () => {
   const parsed = parseMixology(text);
   const named = mentionedBottle(text);
   const kind = named ? baseForDrink(named) : parsed.base ?? base;
   const bottle = named ?? (drink && baseForDrink(drink)===kind ? drink : undefined);
   const available = [...new Set([...ingredients,...parsed.ingredients])];
   const matches = findRecipes(kind,flavor,available,bottle,text);
   setBase(kind);
   setIngredients(available);
   setResults(matches.map(m=>m.recipe));
   setNotice(!matches.length ? noRecipeMessage(kind) : !matches[0].missing.length ?
     "材料齐了，可以先试试"+matches[0].recipe.name+"。" : "还差几样材料，已按缺少的种类从少到多排列。");
   recordEvent("mixology_completed",{drink_id:bottle?.id,detail:matches.map(m=>m.recipe.id).join(",")});
 };
 const mark=(id:string,field:"saved"|"tried")=>{const next={...collection,[field]:collection[field].includes(id)?collection[field].filter(x=>x!==id):[...collection[field],id]};if(writeLocal("mixology_collection",next)){setCollection(next);recordEvent(field==="saved"?"recipe_saved":"recipe_tried",{detail:id});setNotice("已保存在本设备。");}else setNotice("保存失败，浏览器可能禁用了存储。");};
 const saveCustom=()=>{if(!customName.trim()||!customIngredients.trim()||!customSteps.trim()){setNotice("请填写名称、每种配料的用量和步骤。");return;}
 const recipe:Recipe={id:createId(),name:customName.slice(0,80),base,kind:"experimental",ingredients:customIngredients.split("\n").filter(Boolean).map(line=>({name:line.slice(0,120),amount:"以本行填写的用量为准"})),steps:customSteps.split("\n").filter(Boolean).map(s=>s.slice(0,300)),glass:"按个人配方选择",garnish:"可选",flavors:[flavor],substitutions:[],difficulty:"中等",note:"用户自创 / 实验配方，未经经典标准核验；不估算未知酒精度。"};
 const next={...collection,custom:[...collection.custom,recipe],saved:[...collection.saved,recipe.id]};if(writeLocal("mixology_collection",next)){setCollection(next);setResults([recipe]);recordEvent("recipe_saved",{detail:recipe.id});setNotice("已保存自创实验配方。");}else setNotice("保存失败。");};
 return <main className="mx-auto max-w-4xl px-5 py-8"><header className="rounded-3xl bg-teal-950 p-6 text-white">
   <h1 className="text-3xl font-black">调酒台</h1>
   <p className="mt-3 text-sm leading-6 text-teal-50">选手头的基酒和配料，看看 {classicRecipes.length} 款经典配方里能调哪一杯。</p>
   {drink && <p className="mt-4 font-semibold text-amber-200">{drink.name} · {drink.subcategory}</p>}
 </header>
 {notice && <p role="status" className="mt-4 rounded-2xl bg-amber-100 p-4 text-sm text-amber-950">{notice}</p>}
 <div className="mt-5 flex flex-wrap gap-2">{["根据家里的酒调酒","根据口味创作","经典鸡尾酒","我的收藏"].map((s,i)=><button className="guide-chip" key={s} onClick={()=>{if(i===2){setResults(classicRecipes);setNotice("全部经典配方，请按各自指定的基酒准备。");}else if(i===3){setResults([...classicRecipes,...collection.custom].filter(r=>collection.saved.includes(r.id)));setNotice(collection.saved.length?"我的收藏":"还没有收藏的配方。");}else {setNotice(i===0?"填写手头的酒与配料，再匹配做法。":"选择口味匹配经典做法；也可在下方填写并保存实验配方。");if(i===1){const panel=document.getElementById("custom-editor") as HTMLDetailsElement|null;if(panel)panel.open=true;}document.getElementById(i===1?"custom-recipe":"mix-input")?.focus();}}}>{s}</button>)}</div>
 <section className="mt-6 rounded-3xl border bg-white p-5"><label className="font-semibold">家里的酒和材料<textarea id="mix-input" className={control} value={text} onChange={e=>setText(e.target.value)} placeholder="我有一瓶金酒、青柠和汤力水，帮我调一杯。"/></label>
 <div className="mt-4 grid grid-cols-2 gap-3"><label>基酒<select className={control} value={base} onChange={e=>{setBase(e.target.value as BaseSpirit);setResults([]);setNotice("");setText("");}}>{bases.map(b=><option key={b}>{b}</option>)}</select></label><label>口味方向<select className={control} value={flavor} onChange={e=>setFlavor(e.target.value)}>{["清爽","酸甜","果香","苦感","浓郁","烟熏","咖啡","草本"].map(f=><option key={f}>{f}</option>)}</select></label></div>
 <fieldset className="mt-4"><legend>我有的配料</legend><div className="mt-2 flex flex-wrap gap-2">{ingredientsList.map(i=><button key={i} aria-pressed={ingredients.includes(i)} className="guide-chip" onClick={()=>setIngredients(v=>v.includes(i)?v.filter(x=>x!==i):[...v,i])}>{i}</button>)}</div></fieldset>
 <button className="guide-cta mt-5 w-full" onClick={generate}>匹配一杯做法</button></section>

 <div className="mt-6 space-y-5">{results.map(recipe=>{const abv=recipeAbv(recipe);const missing=missingIngredients(recipe,ingredients);return <article className="rounded-3xl border bg-white p-5" key={recipe.id}><p className="text-xs font-bold text-amber-800">{recipe.kind==="classic"?"经典配方 · 已整理来源":"用户自创 / 实验配方"} · {recipe.difficulty}</p><h2 className="mt-2 text-2xl font-bold">{recipe.name}</h2><ul className="mt-3 space-y-1">{recipe.ingredients.map((i,n)=><li key={n}>{i.name}：{i.amount}</li>)}</ul>{missing.length>0&&<p className="mt-3 text-sm text-amber-900">尚未确认拥有：{missing.map(i=>i.name).join("、")}。补齐后再制作。</p>}<ol className="mt-4 list-decimal space-y-2 pl-5">{recipe.steps.map(s=><li key={s}>{s}</li>)}</ol><p className="mt-4 text-sm leading-6">杯型：{recipe.glass}<br/>装饰：{recipe.garnish}<br/>风味：{recipe.flavors.join("、")}<br/>酒精度：{abv===null?"实际配料酒精度或体积不完整，暂不估算":abv+"%（原液估算，未计融冰）"}</p><p className="mt-3 text-sm text-stone-600">{recipe.note} {recipe.substitutions.join(" ")}</p>{recipe.source&&<a className="mt-3 inline-block text-sm text-teal-800 underline" href={recipe.source} target="_blank" rel="noreferrer">查看配方来源</a>}<div className="mt-4 flex flex-wrap gap-2"><button className="rounded-xl border p-3" onClick={()=>mark(recipe.id,"saved")}>{collection.saved.includes(recipe.id)?"取消收藏":"收藏配方"}</button><button className="rounded-xl border p-3" onClick={()=>mark(recipe.id,"tried")}>{collection.tried.includes(recipe.id)?"已尝试 ✓":"记录已尝试"}</button><Link className="rounded-xl border p-3 text-teal-800" href={"/ai?q="+encodeURIComponent("想找适合调酒的"+(recipe.id==="manhattan"?"黑麦威士忌":recipe.id==="whiskey-sour"?"波本威士忌":recipe.base))}>寻找这类基酒</Link></div></article>;})}</div>
 <details id="custom-editor" className="mt-6 rounded-2xl border bg-white p-5"><summary className="cursor-pointer font-bold">保存自己的实验配方</summary><label className="mt-3 block">名称<input id="custom-recipe" className={control} value={customName} onChange={e=>setCustomName(e.target.value)} maxLength={80}/></label><label className="mt-3 block">配料和用量（每行一种）<textarea className={control} value={customIngredients} onChange={e=>setCustomIngredients(e.target.value)} maxLength={2000}/></label><label className="mt-3 block">制作步骤（每行一步）<textarea className={control} value={customSteps} onChange={e=>setCustomSteps(e.target.value)} maxLength={2000}/></label><button onClick={saveCustom} className="mt-3 rounded-xl bg-teal-800 p-3 text-white">保存自创配方</button></details>
 <p className="mt-6 text-xs leading-6 text-stone-500">仅供成年人。含气饮料不要放进密闭摇壶摇晃；留意过敏原，避免使用未经处理的生蛋。记录仅在本设备保存。</p></main>;
}
