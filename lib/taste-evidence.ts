import { strictAbv } from "./drink-evidence";
import type { Drink, RecommendationInput } from "@/types/drink";
import { verifiedNotes } from "@/data/verified-notes";

export function supportsFlavor(d:Drink,tag:string){
  const p=d.taste_profile;
  if(p.flavor_tags.includes(tag))return true;
  // 桶型证据同时存在于酒库风格和明确的风味标签，不能用果干香推断。
  if(tag==="雪莉桶")return d.style==="single_malt_sherry" || d.subcategory.includes("雪莉桶");
  switch(tag){
    case "甜润":return p.sweetness==="甜";
    case "微苦":return p.bitterness==="中";
    case "苦味":return p.bitterness==="高";
    case "清爽":return p.intensity==="清爽";
    case "浓郁":return p.intensity==="浓郁";
    case "麦香":return p.flavor_tags.includes("麦芽");
    default:return false;
  }
}

export function meetsStrength(d:Drink,input:RecommendationInput){
  const range=input.abv_range;
  const abv=strictAbv(d);
  if(range){
    if(abv==null)return false;
    if(range.min!=null && (range.exclusive_min?abv<=range.min:abv<range.min))return false;
    if(range.max!=null && (range.exclusive_max?abv>=range.max:abv>range.max))return false;
  }
  if(input.natural_intent?.low_abv && (abv==null || abv>5))return false;
  const whisky=d.category==="威士忌" && input.preferred_categories?.some(c=>c==="威士忌"||c==="whisky");
  const cask=/桶强|原酒|cask strength/i.test(d.name+d.subcategory);
  switch(input.strength){
    case "low_abv":return abv!=null && abv<=5;
    case "lower_proof":return abv!=null && abv<=(whisky?40:15) && !cask;
    case "low_burn":return d.taste_profile.alcohol_feel==="低";
    case "gentle":return !cask && (!!verifiedNotes[d.id]?.smooth || d.taste_profile.flavor_tags.some(t=>/柔和|顺滑|柔顺/.test(t)));
    case "mild":return !cask && (whisky ? abv!=null && abv<=40 : d.taste_profile.alcohol_feel!=="高");
    default:return !input.natural_intent?.mild || d.taste_profile.alcohol_feel!=="高";
  }
}
export function tasteEvidenceLabel(d:Drink,input:RecommendationInput){
  const p=d.taste_profile;
  switch(input.taste_intent){
    case "fresh":return "清爽，酒体"+p.body+"，酒精感"+p.alcohol_feel;
    case "bloom":return p.flavor_tags.filter(t=>/花香|果香|柑橘|桃子/.test(t)).join("、");
    case "malt":return p.flavor_tags.filter(t=>/麦香|麦芽|烘烤|焦香|焦糖/.test(t)).join("、");
    case "rich":return "整体浓郁，"+(p.body==="饱满"?"酒体饱满":p.flavor_tags.filter(t=>/复杂|醇厚/.test(t)).join("、"));
    case "bitter":return "库内苦度适中，"+p.flavor_tags.slice(0,2).join("、");
    case "soft":{
      // The fruit variant is part of the product name. Don't infer an intensity difference.
      const fruit=d.name.match(/^林德曼(.+)兰比克$/)?.[1];
      const notes=fruit?fruit+"款，"+p.flavor_tags.join("、"):p.flavor_tags.slice(0,2).join("、");
      return notes+"，甜度为"+p.sweetness+"，酒精感"+p.alcohol_feel;
    }
  }
  return input.taste_preference.filter(t=>supportsFlavor(d,t)).map(t=>t==="甜润"&&!p.flavor_tags.includes(t)?p.sweetness:t).join("、");
}
export function strengthNote(d:Drink,input:RecommendationInput){
  if(input.strength==="gentle")return "有顺滑或柔和的品饮笔记，仍可能有酒精刺激。";
  if(input.strength==="low_burn")return "酒库的入口酒精感标为低。";
  if(input.strength==="mild" && d.category==="威士忌")return "入口刺激感缺少可比资料，按同类中已核实的 "+d.alcohol_percent+"% 酒精度给出相近选择，仍是烈酒。";
  if(input.abv_range || input.strength==="lower_proof" || input.strength==="low_abv")return "按已核对包装的酒精度 "+strictAbv(d)+"% 筛选，请核对当地版本。";
  return "";
}
