import { categoryCode, beerStyleLabels } from "@/lib/drink-catalog";
import type { Drink } from "@/types/drink";

const required: (keyof Drink)[] = ["id","name","brand","category","subcategory","style","country","region","price_min","price_max","price_tier","taste_profile","suitable_scenes","food_pairing","user_level","value_score","rarity_score","surprise_score","similar_drinks","alternative_drinks","avoid_tags","source_url","source_checked_at","data_note","volume_ml","reference_unit_price"];
const scores: (keyof Drink)[] = ["value_score","rarity_score","surprise_score","brand_recognition_score","easy_drinking_score","presentation_score","complexity_score","availability_score","gift_score","business_score","prestige_score"];
export function validateDrinks(drinks: Drink[]): string[] {
  const errors:string[]=[], ids=new Set<string>(), names=new Set<string>(), available=new Map(drinks.map(d=>[d.id,d]));
  for(const drink of drinks) {
    if(ids.has(drink.id))errors.push(drink.id+": duplicate id");ids.add(drink.id);
    if(names.has(drink.name))errors.push(drink.id+": duplicate product name");names.add(drink.name);
    for(const field of required)if(drink[field]===undefined||drink[field]===null||drink[field]==="")errors.push(drink.id+": missing "+field);
    if(!Number.isFinite(drink.price_min)||!Number.isFinite(drink.price_max)||drink.price_min>drink.price_max||drink.price_min<=0)errors.push(drink.id+": invalid price");
    const tier=drink.price_max<30?"budget":drink.price_max<150?"entry":drink.price_max<500?"mid":drink.price_max<1500?"premium":"luxury";
    if(drink.price_tier!==tier)errors.push(drink.id+": inconsistent absolute price tier");
    if(!drink.taste_profile?.flavor_tags?.length||!drink.suitable_scenes.length||!drink.user_level.length||!drink.food_pairing.length)errors.push(drink.id+": incomplete profile");
    for(const score of scores){const value=drink[score];if(typeof value!=="number"||!Number.isFinite(value)||value<0||value>100)errors.push(drink.id+": invalid "+score);}
    if(!drink.volume_ml||drink.volume_ml<=0||!drink.reference_unit_price||drink.reference_unit_price<drink.price_min||drink.reference_unit_price>drink.price_max)errors.push(drink.id+": invalid purchase assumptions");
    if(!/^https:\/\//.test(drink.source_url)||! /^\d{4}-\d{2}-\d{2}$/.test(drink.source_checked_at))errors.push(drink.id+": missing source provenance");
    for(const relation of [drink.similar_drinks,drink.alternative_drinks]) {
      if(new Set(relation).size!==relation.length)errors.push(drink.id+": duplicate relation");
      for(const id of relation){const other=available.get(id);
        if(!other||id===drink.id)errors.push(drink.id+": invalid related id "+id);
        else if(categoryCode(other.category)!==categoryCode(drink.category))errors.push(drink.id+": cross-category relation "+id);
      }
    }
  }
  return errors;
}
export function libraryCoverage(drinks:Drink[]) {
  const counts=(key:"category"|"price_tier"|"style")=>drinks.reduce<Record<string,number>>((a,d)=>({...a,[d[key]]:(a[d[key]]??0)+1}),{});
  return {total:drinks.length,categories:counts("category"),tiers:counts("price_tier"),
    beer_styles:drinks.filter(d=>categoryCode(d.category)==="beer").reduce<Record<string,number>>((a,d)=>({...a,[d.style]:(a[d.style]??0)+1}),{}),
    missing_required_beer_styles:Object.keys(beerStyleLabels).filter(style=>!drinks.some(d=>categoryCode(d.category)==="beer"&&d.style===style)),
    relation_groups:drinks.filter(d=>d.similar_drinks.length>=2).length};
}
