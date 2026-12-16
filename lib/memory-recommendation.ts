import { tasteWeights, feedback } from "./taste-profile";
import { recommendDrinks } from "@/lib/recommendation";
import { drinkCatalog } from "@/lib/drink-catalog";
import { parseDiscoveryRequest } from "@/lib/discovery-input";
import { parseCategoryIntent } from "@/lib/category-intent";
import { emptyMemory, isExcluded } from "@/lib/ecosystem-storage";
import type { Memory } from "@/types/ecosystem";
import type { Drink, RecommendationInput } from "@/types/drink";
export function applyMemory(input: RecommendationInput, memory: Memory, usePreferences = true): RecommendationInput {
  if (!usePreferences) return input;
  const p = memory.user_preferences;
  if(input.named_id) {
    const saved=memory.drinking_history.find(h=>h.drink_id===input.named_id);
    return {...input,previously_disliked:!!saved && feedback(saved)==="dislike"};
  }
  const explicit = !!input.preferred_categories?.length || !!input.liked_drinks?.length;
  const categories = explicit || input.allow_cross_category ? input.preferred_categories : p.preferred_categories;
  const unique = (values: string[]) => [...new Set(values)];
  const blocked = memory.respect_exclusions===false ? [] : memory.drinking_history.filter(isExcluded);
  const history = memory.drinking_history;
  const dislikes = p.disliked_taste_tags.filter(tag => !input.taste_preference.some(t =>
    t === tag || (t === "甜润" && tag === "甜") || (t === "苦味" && tag === "高苦")));
  return {
    ...input, preferred_categories: categories?.length ? categories : input.preferred_categories,
    preferred_subcategories: input.preferred_subcategories?.length ? input.preferred_subcategories :
      !explicit && !input.allow_cross_category && p.preferred_styles.length ? p.preferred_styles : undefined,
    liked_drinks: input.liked_drinks?.length ? input.liked_drinks : history.filter(h=>feedback(h)==="like" && !blocked.includes(h) && (input.mode!=="discovery" || h.exclude_from_recommend!==false)).map(h=>h.drink_id),
    excluded_drink_ids: unique([...(input.excluded_drink_ids ?? []), ...blocked.map(h=>h.drink_id)]),
    drinking_history: unique([...(input.drinking_history ?? []), ...history.filter(h=>h.exclude_from_recommend!==false && (h.status==="tried"||h.status==="liked")).map(h=>h.drink_id)]),
    disliked_brands: unique([...(input.disliked_brands ?? []), ...p.disliked_brands.filter(b => !input.preferred_brands?.includes(b))]),
    user_preference: {
      ...input.user_preference,
      taste_weights:tasteWeights(memory),
      preferred_flavors: input.taste_preference.length ? [] : p.preferred_taste_tags.filter(t=>!input.excluded_flavors?.includes(t)),
      disliked_flavors: unique([...(input.user_preference?.disliked_flavors ?? []), ...dislikes]),
    }
  };
}
// prepareDiscovery already applies the authorised memory (including budget).
// Pass raw memory only for callers starting from unprepared input.
export function recommendWithMemory(input:RecommendationInput,memory?:Memory,catalog:Drink[]=drinkCatalog) {
  return recommendDrinks(memory?applyMemory(input,memory):input, catalog);
}
export function prepareMemoryRequest(text:string,memory:Memory,parsed=parseDiscoveryRequest(text)){
 const p=memory.user_preferences;
 if(!/新手|初次|第一次|老饕|资深|经常喝|老酒友|expert|懂酒/.test(text)&&p.experience_level)parsed.input.experience_level=p.experience_level;
 // Saved budget is a visible fallback, never a replacement for an explicit current budget.
 if(!parsed.input.named_id && parsed.input.natural_intent?.budget==="unknown" &&
    !parsed.input.natural_intent.budget_cancelled && !parsed.input.natural_intent.clarify_budget && p.budget_range){parsed.input.saved_budget=true;parsed.input.natural_intent.budget="explicit";parsed.input.budget={...p.budget_range,currency:"CNY"};parsed.missing=parsed.missing.filter(x=>x!=="budget");}
 parsed.input=applyMemory(parsed.input,memory);
 if(parsed.missing.includes("direction")&&(parsed.input.preferred_categories?.length||parsed.input.liked_drinks?.length||parsed.input.user_preference?.taste_weights?.length))parsed.missing=parsed.missing.filter(x=>x!=="direction");
 return parsed;
}
export function proposeMemory(text:string):Memory {
 const m=emptyMemory(),intent=parseCategoryIntent(text);
 m.user_preferences.preferred_categories=intent.preferred_categories??[];
 m.user_preferences.preferred_styles=intent.preferred_subcategories??[];
 if(/酒花/.test(text))m.user_preferences.preferred_taste_tags.push("酒花");
 if(/(?:喜欢|偏好)[^，。；]{0,8}烟熏/.test(text) && !/不喜欢[^，。；]{0,8}烟熏/.test(text))m.user_preferences.preferred_taste_tags.push("烟熏");
 if(/不喜欢.*甜|不要.*甜|不.*太甜/.test(text))m.user_preferences.disliked_taste_tags.push("甜");
 if(/苦.*不要太重|不喜欢.*苦|低苦/.test(text))m.user_preferences.disliked_taste_tags.push("高苦");
 const parsed=parseDiscoveryRequest(text);if(parsed.input.budget.max)m.user_preferences.budget_range={min:parsed.input.budget.min??0,max:parsed.input.budget.max};
 const ids=[...(parsed.input.liked_drinks??[]),...(parsed.input.disliked_drinks??[])];
 if(/喝过|买了|喜欢/.test(text))for(const d of drinkCatalog.filter(d=>ids.includes(d.id)||[d.name,...d.aliases].some(a=>a.length>1&&text.toLowerCase().includes(a.toLowerCase())))){
  m.drinking_history.push({drink_id:d.id,drink_name:d.name,status:parsed.input.disliked_drinks?.includes(d.id)?"disliked":/喝过/.test(text)?"tried":/买了/.test(text)?"want_to_try":"liked",notes:/买了/.test(text)?"已购买（尚未确认喝过）":"",updated_at:""});
 }
 return m;
}
