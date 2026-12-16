import { drinkCatalog } from "./drink-catalog";
import type { Drink, TasteIntent } from "@/types/drink";

export const scopes=["全部","啤酒","威士忌","白酒","葡萄酒","洋酒","其他"] as const;
export type Scope=typeof scopes[number];
export function inScope(d:Drink,scope:Scope) {
  return scope==="全部" || (scope==="葡萄酒"?d.category==="白葡萄酒"||d.category==="红酒":d.category===scope);
}
type Answer={label:string;value:string;art:TasteIntent;match:(d:Drink)=>boolean};
export type Question={dimension:string;title:string;choices:[Answer,Answer]};
const tags=(rx:RegExp)=>(d:Drink)=>d.taste_profile.flavor_tags.some(t=>rx.test(t));
const questions:Question[]=[
  {dimension:"intensity",title:"第一口，想要哪种感觉？",choices:[
    {label:"清爽利落",art:"fresh",value:"清爽",match:d=>d.taste_profile.intensity==="清爽"},
    {label:"浓郁有层次",art:"rich",value:"浓郁",match:d=>d.taste_profile.intensity==="浓郁"}]},
  {dimension:"aroma",title:"哪一种香气更吸引你？",choices:[
    {label:"果香花香",art:"bloom",value:"果香花香",match:tags(/果香|花香/)},
    {label:"麦芽焦香",art:"malt",value:"麦芽焦香",match:tags(/麦香|麦芽|焦香|焦糖/)}]},
  {dimension:"sweetness",title:"喜欢留一点甜味吗？",choices:[
    {label:"带点甜润",art:"soft",value:"甜润",match:d=>d.taste_profile.sweetness!=="干"},
    {label:"干爽不甜",art:"fresh",value:"干",match:d=>d.taste_profile.sweetness==="干"}]},
  {dimension:"body",title:"口感像水一样轻，还是更厚实？",choices:[
    {label:"轻盈",art:"fresh",value:"轻盈",match:d=>d.taste_profile.body==="轻盈"},
    {label:"厚重饱满",art:"rich",value:"饱满",match:d=>d.taste_profile.body==="饱满"}]},
  {dimension:"bitterness",title:"你能接受明显的苦味吗？",choices:[
    {label:"少苦一点",art:"soft",value:"低",match:d=>d.taste_profile.bitterness==="低"},
    {label:"苦味明显",art:"bitter",value:"高",match:d=>d.taste_profile.bitterness==="高"}]},
  {dimension:"alcohol_feel",title:"更喜欢怎样的酒精感？",choices:[
    {label:"温和一点",art:"bloom",value:"低",match:d=>d.taste_profile.alcohol_feel==="低"},
    {label:"强烈一些",art:"malt",value:"高",match:d=>d.taste_profile.alcohol_feel==="高"}]},
  {dimension:"style",title:"你更想试哪种香型？",choices:[
    {label:"清香型",art:"fresh",value:"清香型",match:tags(/清香型/)},
    {label:"浓香型",art:"malt",value:"浓香型",match:tags(/浓香型/)}]},
  {dimension:"finish",title:"哪种尾韵更有意思？",choices:[
    {label:"清新的酸度",art:"fresh",value:"酸度",match:tags(/酸度/)},
    {label:"单宁的涩感",art:"rich",value:"单宁",match:tags(/单宁/)}]},
  {dimension:"fruitiness",title:"喜欢多明显的果香？",choices:[
    {label:"适中就好",art:"soft",value:"中",match:d=>d.taste_profile.fruitiness==="中"},
    {label:"越浓越好",art:"bloom",value:"高",match:d=>d.taste_profile.fruitiness==="高"}]},
  {dimension:"cask",title:"想先尝到哪种香气？",choices:[
    {label:"果干甜香",art:"rich",value:"果干",match:tags(/果干/)},
    {label:"烟熏气息",art:"malt",value:"烟熏",match:tags(/烟熏|泥煤/)}]}
];
const decks=new Map<Scope,Question[]>();
export function questionsFor(scope:Scope) {
  const cached=decks.get(scope);
  if(cached) return cached;
  const drinks=drinkCatalog.filter(d=>inScope(d,scope));
  // Both sides must have distinct supporting bottles. Don't ask a uniform category to distinguish identical traits.
  const deck=questions.filter(({choices:[a,b]})=>
    drinks.some(d=>a.match(d)&&!b.match(d)) && drinks.some(d=>b.match(d)&&!a.match(d))
  ).slice(0,6);
  decks.set(scope,deck);
  return deck;
}
