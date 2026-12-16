import { drinkCatalog } from "./drink-catalog";
import { questionsFor, scopes, inScope, type Scope } from "./taste-questions";
import type { HistoryItem, Memory, TastePreferenceSignal as Signal } from "@/types/ecosystem";
import type { Drink } from "@/types/drink";

const index=new Map(drinkCatalog.map(d=>[d.id,d]));
export function cardSignal(scope:Scope,dimension:string,value:string,updated_at:string):Signal|undefined {
  const q=questionsFor(scope).find(q=>q.dimension===dimension);
  const neutral=value==="都可以" || value==="不确定";
  if(!q || (!neutral && !q.choices.some(c=>c.value===value)))return;
  return {id:scope+":"+dimension,scope,dimension,value,preference:neutral?"neutral":"like",source:"taste_card",confidence:neutral?0:1,updated_at};
}
export function readCards(raw:unknown) {
  const cards=new Map<string,Signal>();
  if(Array.isArray(raw))for(const item of raw.slice(-60)){
    if(!item || item.source!=="taste_card" || !scopes.includes(item.scope) || typeof item.updated_at!=="string")continue;
    const s=cardSignal(item.scope,item.dimension,item.value,item.updated_at);
    if(s)cards.set(s.id,s);
  }
  return [...cards.values()];
}
export function feedback(h:HistoryItem):Signal["preference"] {
  if(h.status==="want_to_try")return "neutral";
  if(h.status==="liked")return "like";
  if(h.status==="disliked")return "dislike";
  return (h.rating??0)>=4?"like":h.rating && h.rating<=2?"dislike":"neutral";
}

export const dimensions=["body","sweetness","bitterness","alcohol_feel","intensity","fruitiness"] as const;
export const dimensionNames:Record<string,string>={body:"酒体",sweetness:"甜度",bitterness:"苦度",alcohol_feel:"酒精感",intensity:"浓郁度",fruitiness:"果香强度",aroma:"香气",style:"香型",finish:"尾韵",cask:"香气",tag:"风味"};
export type Evidence=Signal & {basis:string};
const dated=(date:string)=>!Number.isNaN(Date.parse(date))?" · 更新于 "+new Date(date).toLocaleDateString("zh-CN"):" · 时间未记录";
export const scopeName=(s:Scope)=>s==="洋酒"?"其他烈酒":s;
function cardBasis(s:Signal){
  const question=questionsFor(s.scope).find(q=>q.dimension===s.dimension);
  const label=question?.choices.find(c=>c.value===s.value)?.label??s.value;
  return scopeName(s.scope)+" · 口味探索卡 · "+(question?.title??dimensionNames[s.dimension])+" 你选择了「"+label+"」"+dated(s.updated_at);
}

// Derive from the latest single record per bottle, never count events, impressions or sample reviews.
export function tasteEvidence(memory:Memory) {
  const evidence:Evidence[]=(memory.taste_signals??[]).filter(s=>s.preference!=="neutral").map(s=>({...s,basis:cardBasis(s)}));
  for(const h of new Map(memory.drinking_history.map(item=>[item.drink_id,item])).values()){
    const drink=index.get(h.drink_id), preference=feedback(h);
    if(!drink || preference==="neutral")continue;
    const scope=scopes.find(s=>s!=="全部" && inScope(drink,s))??"其他";
    const p=drink.taste_profile;
    const stars=h.rating && (preference==="like"?h.rating>=4:h.rating<=2) ? h.rating+" 星" : preference==="like"?"喜欢":"不喜欢";
    const add=(dimension:string,value:string)=>evidence.push({id:drink.id,scope,dimension,value,preference,
      source:h.review?"drink_review":"drink_rating",confidence:dimension==="tag"?.7:.35,updated_at:h.updated_at,basis:drink.name+" · "+stars+(h.review?" · 由短评与酒款资料推断":" · 由评价和酒款资料推断")+dated(h.updated_at)});
    for(const tag of new Set(h.review?.tags.length?h.review.tags:p.flavor_tags))add("tag",tag);
    for(const key of dimensions)if(p[key])add(key,p[key]);
  }
  const prefs=memory.user_preferences;
  for(const [preference,values] of [["like",prefs.preferred_taste_tags],["dislike",prefs.disliked_taste_tags]] as const){
    for(const value of new Set(values))evidence.push({id:"manual:"+value,scope:"全部",dimension:"tag",value,preference,source:"manual",confidence:1,updated_at:"",basis:"手动保存的偏好"});
  }
  return evidence.sort((a,b)=>b.confidence-a.confidence || b.updated_at.localeCompare(a.updated_at));
}

export type TasteWeight=Pick<Signal,"scope"|"dimension"|"value"> & {weight:number};
// Only aggregate preferences enter the scorer. No personal notes, timestamps or review text.
export function tasteWeights(memory:Memory):TasteWeight[] {
  const weights=new Map<string,TasteWeight>();
  const evidence=tasteEvidence(memory);
  const explicit=new Set(evidence.filter(s=>s.source==="taste_card").map(s=>s.scope+"/"+s.dimension));
  // An explicit answer wins over ratings for that dimension. Keep both sources visible.
  const latest=new Set<string>();
  for(const s of evidence){
    if(s.source!=="taste_card" && explicit.has(s.scope+"/"+s.dimension))continue;
    if(s.source!=="manual" && s.dimension!=="tag"){
      const key=s.scope+"/"+s.dimension;
      if(latest.has(key))continue;
      latest.add(key);
    }
    if(s.source==="manual")continue; // Already processed by the existing memory filters.
    const {scope,dimension,value}=s, key=[scope,dimension,value].join("/");
    const total=(weights.get(key)?.weight??0)+s.confidence*(s.preference==="like"?1:-1);
    weights.set(key,{scope,dimension,value,weight:total});
  }
  return [...weights.values()].filter(s=>s.weight!==0);
}
export function tasteAdjustment(drink:Drink,weights?:TasteWeight[]) {
  if(!weights?.length)return 0;
  let sum=0;
  const specific=new Set(weights.filter(w=>w.scope!=="全部" && inScope(drink,w.scope)).map(w=>w.dimension));
  for(const {dimension,value,scope,weight} of weights){
    if(!inScope(drink,scope) || (scope==="全部" && specific.has(dimension)))continue;
    const q=questionsFor(scope).find(q=>q.dimension===dimension);
    const choice=q?.choices.find(c=>c.value===value);
    const matched=dimension==="tag"?drink.taste_profile.flavor_tags.includes(value)
      :choice?choice.match(drink):drink.taste_profile[dimension as typeof dimensions[number]]===value;
    if(matched)sum+=Math.min(2,Math.max(-2,weight));
  }
  return Math.round(Math.max(-16,Math.min(16,sum*5)));
}

export function matchingPreference(drink:Drink,memory:Memory) {
  const weights=tasteWeights(memory);
  const basis=tasteEvidence(memory).find(s=>s.preference==="like" && weights.some(w=>
    w.scope===s.scope && w.dimension===s.dimension && w.value===s.value && w.weight>0 &&
    !(w.scope==="全部" && weights.some(k=>k.scope!=="全部" && inScope(drink,k.scope) && k.dimension===w.dimension)) &&
    tasteAdjustment(drink,[w])>0));
  if(!basis || tasteAdjustment(drink,weights)<=0)return;
  const label=questionsFor(basis.scope).find(q=>q.dimension===basis.dimension)?.choices.find(c=>c.value===basis.value)?.label??basis.value;
  return basis.source==="taste_card"?"参考你在"+scopeName(basis.scope)+"口味探索中选择的「"+label+"」。":
    "与曾经好评的「"+index.get(basis.id)?.name+"」有共同特点 · "+basis.value+"。";
}
