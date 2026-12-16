import { readCards, cardSignal } from "./taste-profile";
import type { Scope } from "./taste-questions";
import { createId } from "@/lib/utils";
import { drinkCatalog } from "@/lib/drink-catalog";
import type { RecommendationTrace, Memory, Preferences, Region, EventName, TestEvent, HistoryItem, RecipeCollection } from "@/types/ecosystem";
const MEMORY="drink-guide-memory-v41";
export const emptyMemory = ():Memory=>({user_preferences:{preferred_categories:[],preferred_styles:[],preferred_taste_tags:[],disliked_taste_tags:[],favorite_brands:[],disliked_brands:[]},drinking_history:[]});
export function readLocal<T>(key:string,fallback:T):T {if(typeof window==="undefined")return fallback;try{return JSON.parse(window.localStorage.getItem(key)??"null")??fallback;}catch{return fallback;}}
export function writeLocal(key:string,value:unknown):boolean {if(typeof window==="undefined")return false;try{window.localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
export function currentSession():string {
 if(typeof window==="undefined")return "";
 const stored=readLocal<unknown>("drink-guide-active-session",null);
 if(stored&&typeof stored==="object"&&"id" in stored&&typeof stored.id==="string"&&"at" in stored&&typeof stored.at==="number"&&Date.now()-stored.at<24*3600000)return stored.id;
 const id=createId();
 const saved=writeLocal("drink-guide-active-session",{id,at:Date.now()});
 if(saved && stored && !readLocal("drink-guide-returned",false) && writeLocal("drink-guide-returned",true)) recordEvent("second_session");
 return id;
}
export function recordEvent(type:EventName,fields:Partial<Pick<TestEvent,keyof RecommendationTrace|"review_mode"|"drink_id"|"channel_id"|"link_type"|"region"|"detail">>={}):boolean {
 const event:TestEvent={...(fields.drink_id && !fields.recommendation_id?detailTrace(fields.drink_id):{}),...fields,id:createId(),type,session_id:currentSession(),timestamp:new Date().toISOString()};
 const old=readLocal<unknown>("ecosystem_events",[]);
 const ok=writeLocal("ecosystem_events",[...(Array.isArray(old)?old:[]),event].slice(-3000));
 if(type==="purchase_channel_clicked"){const clicks=readLocal<unknown>("purchase_click_events",[]);return writeLocal("purchase_click_events",[...(Array.isArray(clicks)?clicks:[]),event].slice(-3000))&&ok;}
 return ok;
}
const strings=(v:unknown):string[]=>Array.isArray(v)?v.filter((s):s is string=>typeof s==="string").slice(0,40).map(s=>s.slice(0,100)):[];
export function sanitizeMemory(value:unknown):Memory {
 const clean=emptyMemory();if(!value||typeof value!=="object")return clean;
 const raw=value as Record<string,unknown>;const p=raw.user_preferences;
 if(Array.isArray(raw.taste_signals))clean.taste_signals=readCards(raw.taste_signals);
 if(typeof raw.respect_exclusions==="boolean")clean.respect_exclusions=raw.respect_exclusions;
 if(p&&typeof p==="object"){
  const pref=p as Record<string,unknown>;const categories=new Set(drinkCatalog.map(d=>d.category));
  clean.user_preferences.preferred_categories=strings(pref.preferred_categories).filter((s):s is Preferences["preferred_categories"][number]=>categories.has(s as Preferences["preferred_categories"][number]));
  for(const key of ["preferred_styles","preferred_taste_tags","disliked_taste_tags","favorite_brands","disliked_brands"] as const)clean.user_preferences[key]=strings(pref[key]);
  if(["beginner","intermediate","expert"].includes(String(pref.experience_level)))clean.user_preferences.experience_level=pref.experience_level as Preferences["experience_level"];
  const b=pref.budget_range as {min?:unknown;max?:unknown}|undefined;
  if(b&&typeof b.min==="number"&&typeof b.max==="number"&&Number.isFinite(b.min)&&Number.isFinite(b.max)&&b.min>=0&&b.max>=b.min&&b.max<=100000)clean.user_preferences.budget_range={min:b.min,max:b.max};
 }
 if(Array.isArray(raw.drinking_history))for(const item of raw.drinking_history.slice(0,250)){
  if(!item||typeof item!=="object")continue;const d=drinkCatalog.find(d=>d.id===item.drink_id);
  if(!d||!["liked","tried","disliked","want_to_try"].includes(item.status))continue;
  const review = item.review && typeof item.review.text==="string" ? {
    text:item.review.text.slice(0,180),
    tags:strings(item.review.tags).filter(t=>d.taste_profile.flavor_tags.includes(t))
  } : undefined;
  clean.drinking_history.push({...(review ? {review}:{}),drink_id:d.id,drink_name:d.name,status:item.status,
   exclude_from_recommend:typeof item.exclude_from_recommend==="boolean" ? item.exclude_from_recommend : undefined,
   notes:typeof item.notes==="string"?item.notes.slice(0,300):"",updated_at:typeof item.updated_at==="string"?item.updated_at:"",rating:typeof item.rating==="number"&&item.rating>=1&&item.rating<=5?item.rating:undefined});
 }
 return clean;
}
export const readMemory=()=>sanitizeMemory(readLocal(MEMORY,null));
export function saveMemory(memory:Memory,type:"memory_created"|"memory_corrected"|"memory_deleted"="memory_corrected"):boolean {const clean=sanitizeMemory(memory);clean.drinking_history=clean.drinking_history.map(h=>({...h,updated_at:h.updated_at||new Date().toISOString()}));const ok=writeLocal(MEMORY,clean);if(ok){recordEvent(type);notifyMemoryChange();}return ok;}
export function clearMemory():boolean {if(typeof window==="undefined")return false;try{window.localStorage.removeItem(MEMORY);window.localStorage.removeItem("drink-guide-discovery-profile");recordEvent("memory_deleted");notifyMemoryChange();return true;}catch{return false;}}
export const memoryEvent = "drink-guide-memory-change";
function notifyMemoryChange() {
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") window.dispatchEvent(new Event(memoryEvent));
}
export function isExcluded(item: HistoryItem) {
  return item.exclude_from_recommend ?? (item.status==="disliked" || (item.status==="tried" && !!item.rating && item.rating<=2));
}

export function setDrinkStatus(drink_id: string, status: HistoryItem["status"], notes?: string, rating?: number, review?: HistoryItem["review"]): boolean {
  const drink = drinkCatalog.find(d => d.id === drink_id);
  if (!drink) return false;
  const memory = readMemory();
  const old = memory.drinking_history.find(h => h.drink_id === drink_id);
  const entry: HistoryItem = {
    review:review ?? old?.review, drink_id, drink_name: drink.name, status, notes: notes ?? old?.notes ?? "", rating: rating ?? old?.rating,
    updated_at: new Date().toISOString(),
    exclude_from_recommend: status === old?.status ? old.exclude_from_recommend : undefined,
  };
  memory.drinking_history = [...memory.drinking_history.filter(h=>h.drink_id!==drink_id), entry];
  return saveMemory(memory, old ? "memory_corrected" : "memory_created");
}

export function recordTaste(scope:Scope,dimension:string,value:string) {
  const signal=cardSignal(scope,dimension,value,new Date().toISOString());
  if(!signal)return false;
  const memory=readMemory();
  const taste_signals=[...(memory.taste_signals??[]).filter(s=>s.id!==signal.id),signal];
  return saveMemory({...memory,taste_signals});
}

export function saveRating(id:string, stars:number, review?:HistoryItem["review"]) {
  if(!Number.isInteger(stars) || stars<1 || stars>5) return false;
  return setDrinkStatus(id, stars>=4 ? "liked" : stars<=2 ? "disliked" : "tried", undefined, stars, review);
}

export function setExclusionsEnabled(enabled:boolean) {
  return saveMemory({...readMemory(),respect_exclusions:enabled});
}
export function readRegion():Region {const v=readLocal<Partial<Region>|null>("delivery_region",null);return {province:typeof v?.province==="string"?v.province:"",city:typeof v?.city==="string"?v.city:""};}
export const emptyRecipes=():RecipeCollection=>({saved:[],tried:[],custom:[]});
export function readRecipes():RecipeCollection {const v=readLocal<Partial<RecipeCollection>|null>("mixology_collection",null);return {saved:strings(v?.saved),tried:strings(v?.tried),custom:Array.isArray(v?.custom)?v.custom.filter(r=>r&&r.kind==="experimental"&&typeof r.name==="string"&&Array.isArray(r.ingredients)&&Array.isArray(r.steps)).slice(0,30):[]};}
export function exportTestData(){return {schema_version:"4.4",exported_at:new Date().toISOString(),note:"本设备测试记录；跳转不是订单，购买状态是用户自报。",user_test_sessions:readLocal("user_test_sessions",[]),events:readLocal("ecosystem_events",[]),purchase_click_events:readLocal("purchase_click_events",[]),memory:readMemory(),recipes:readRecipes()};}

const discoveryEvents=new Set<EventName>([
  "home_taste_card_view","home_taste_card_click","beginner_route_click","taste_exploration_start",
  "taste_card_select","taste_exploration_complete","drink_detail_view","drink_action_click",
  "mixology_action_click","review_section_view","review_expand","review_write_click","review_submit",
  "recommendation_impression","recommended_drink_click","recommendation_explanation_view","taste_profile_recommendation_click","purchase_channel_clicked",
  "review_scroll_depth","second_session"
]);
export function exportDiscoveryEvents() {
  const events=readLocal<TestEvent[]>("ecosystem_events",[]);
  return {schema_version:"4.4",exported_at:new Date().toISOString(),
    events:Array.isArray(events)?events.filter(e=>e && discoveryEvents.has(e.type))
      .map(({id,type,session_id,timestamp,drink_id,review_mode,detail,recommendation_id,recommendation_source,result_position,channel_id,link_type})=>({id,type,session_id,timestamp,drink_id,review_mode,detail,recommendation_id,recommendation_source,result_position,channel_id,link_type})):[]};
}

export function traceAt(id:string, source:RecommendationTrace["recommendation_source"], index:number):RecommendationTrace{
  return {recommendation_id:id,recommendation_source:source,result_position:index+1};
}
export function recordList(id:string,source:RecommendationTrace["recommendation_source"],ids:string[]){
  ids.forEach((drink_id,i)=>recordEvent("recommendation_impression",{...traceAt(id,source,i),drink_id}));
}
export function drinkHref(drink:string,trace:RecommendationTrace) {
  return "/wine/"+encodeURIComponent(drink)+"?rid="+encodeURIComponent(trace.recommendation_id);
}
function savedEvents(){
  const list=readLocal<TestEvent[]>("ecosystem_events",[]);
  return Array.isArray(list)?list.filter(e=>e?.type==="recommendation_impression").reverse():[];
}
// Never copy arbitrary URL text to telemetry. Resolve only IDs already shown on this device.
function detailTrace(drink:string){
  if(typeof window==="undefined" || !window.location?.pathname.startsWith("/wine/"))return;
  const rid=new URLSearchParams(window.location.search).get("rid");
  if(!rid)return;
  const row=savedEvents().find(e=>e.drink_id===drink && e.recommendation_id===rid);
  if(row?.recommendation_source && row.result_position)return traceAt(rid,row.recommendation_source,row.result_position-1);
}
export function recentLeaders(){
  return savedEvents().filter(e=>e.result_position===1 && e.drink_id && e.recommendation_source!=="starter")
    .slice(0,4).map(e=>e.drink_id!);
}
