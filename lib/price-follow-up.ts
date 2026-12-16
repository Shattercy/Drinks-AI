import { drinkCatalog } from "./drink-catalog";
import { purchaseEstimate } from "./decision-recommendation";
import type { RecommendationInput } from "@/types/drink";

const positions = ["一", "二", "三", "1", "2", "3"];
export function cheaperReference(message:string,previous:string[]) {
  if (!/价格低|价格再低|更便宜|便宜(?:一些|一点|点|的)|便宜.*替代|再便宜|实惠点|太贵了/.test(message) || /不要太便宜|别太便宜/.test(message)) return undefined;
  const index = positions.indexOf(message.match(/第([一二三123])款/)?.[1] ?? "");
  if (index < 0 && (!previous.length || /改成|换成|改喝/.test(message))) return undefined;
  const bottles=previous.flatMap(id=>drinkCatalog.filter(d=>d.id===id));
  if(index<0 && !bottles.length)return;
  return {drink:index>=0?bottles[index%3]:undefined,bottles,ordinal:index>=0};
}


export function applyFollowUp(input:RecommendationInput,message:string,previousIds:string[],reference=cheaperReference(message,previousIds)){
  const previous=reference?.drink;
  const unresolved=!!reference?.ordinal && !previous;
  if(reference && !unresolved && input.natural_intent) {
    // An ordinal references one card. Otherwise compare with the median of
    // the previous purchase estimates, never just the first (or cheapest).
    const peers=previous?[previous]:reference.bottles;
    const costs=peers.map(d=>purchaseEstimate(d,input).total).sort((a,b)=>a-b);
    const i=Math.floor(costs.length/2);
    input.cheaper_than=costs.length%2?costs[i]:(costs[i-1]+costs[i])/2;
    input.previous_ids=reference.bottles.map(d=>d.id);
    input.natural_intent.price="neutral";
    if(input.natural_intent.budget==="target"){
      input.natural_intent.budget="explicit";
    }
    input.natural_intent.target_price=undefined;
    if(previous || /类似|相似/.test(message)){
      input.liked_drinks=peers.map(d=>d.id);
      input.novelty_intent="similar";
    }
  }
  if(!reference && /还有|换一批|换几款|再来/.test(message) && /性价比|划算|实惠/.test(message)){
    input.previous_ids=previousIds;
    if(input.natural_intent)input.natural_intent.price="value";
  }

  return {previous,unresolved};
}
