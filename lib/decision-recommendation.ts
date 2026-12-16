import { meetsStrength, supportsFlavor, tasteEvidenceLabel, strengthNote } from "./taste-evidence";
import { tasteAdjustment } from "./taste-profile";
import { matchesFeeling } from "@/lib/taste-intent";
import { categoryCode, drinkCatalog, findKnownDrink, matchesStyle, priceInfo, priceLabel, priceTierLabels, sceneLabels } from "@/lib/drink-catalog";
import { inferPreference } from "@/lib/preference-inference";
import { baseForDrink, recipesForDrink } from "@/lib/mixology";
import type { Drink, InferredPreference, PriceIntent, RecommendationInput, RecommendationResult, RecommendationType } from "@/types/drink";

const sceneAliases: Record<string, string[]> = {
  party: ["朋友聚会", "观赛派对", "派对", "轻松聚餐"], dinner: ["家庭宴席", "轻松聚餐", "商务晚餐"],
  bbq: ["烧烤夜宵", "夜宵"], hotpot: ["火锅"], gift: ["送礼", "重要送礼"],
  business: ["商务", "商务宴请", "商务晚餐"], date: ["约会"], solo: ["独饮放松", "独饮探索", "入门探索"],
};
const levels = { beginner: ["新手", "入门"], intermediate: ["入门", "熟悉"], expert: ["熟悉", "资深爱好者"] };
const roles: RecommendationType[] = ["safe_choice", "best_value", "hidden_gem"];
const clamp = (n: number) => Math.max(0, Math.min(100, n));

export function peopleCount(value: string): number {
  // Legacy ranges use their upper end; 8+ is conservatively estimated as 9.
  if (value.includes("+")) return Math.max(9, Number(value.replace("+", "")) + 1);
  const numbers = value.match(/\d+/g)?.map(Number) ?? [];
  return numbers.length ? Math.max(...numbers) : 1;
}
export function purchaseEstimate(drink: Drink, input: RecommendationInput) {
  const people = peopleCount(input.people), code = categoryCode(drink.category);
  const portion = code === "beer" ? 330 : ["red_wine", "white_wine", "other"].includes(code) ? 150 : 30;
  // A tasting-purchase estimate, NOT a recommended alcohol intake.
  const shared = input.budget_type === "total" || input.budget_type === "per_person";
  const quantity = input.quantity ?? (shared ? Math.max(1, Math.ceil(people * portion / (drink.volume_ml ?? 330))) : 1);
  // Upper bound avoids pretending a promotional minimum is guaranteed.
  const unit = Math.max(drink.reference_unit_price ?? 0, drink.price_max);
  return { quantity, unit, total: Math.round(quantity * unit * 100) / 100, people };
}
function hasScene(drink: Drink, input: RecommendationInput) {
  return drink.suitable_scenes.some(s => s === input.scene.occasion || sceneAliases[input.scene.occasion]?.includes(s));
}
function tasteMatch(drink: Drink, input: RecommendationInput, inferred: InferredPreference): number {
  const explicit = [...input.taste_preference, ...(input.user_preference?.preferred_flavors ?? [])];
  const synonyms: Record<string, string[]> = { 果香: ["果香", "柑橘", "果干", "香蕉"], 苦味: ["酒花", "苦味"], 浓郁: ["浓郁", "醇厚", "复杂"], 甜润: ["甜润", "果干", "香草"], 木桶: ["木桶", "香草"], 橡木: ["木桶", "香草"] };
  const score = explicit.length ? 100 * explicit.filter(t => t==="雪莉桶" ? supportsFlavor(drink,t) : (synonyms[t] ?? [t]).some(x => drink.taste_profile.flavor_tags.includes(x))).length / explicit.length : 60;
  if (!inferred.profile) return score;
  const p = inferred.profile, d = drink.taste_profile;
  const dimensions = [d.body === p.body, d.sweetness === p.sweetness, d.bitterness === p.bitterness,
    d.fruitiness === p.fruitiness, d.alcohol_feel === p.alcohol_feel, d.intensity === p.intensity];
  const dimensionScore = dimensions.filter(Boolean).length / dimensions.length * 65;
  const shared = p.flavor_tags.filter(t => d.flavor_tags.includes(t)).length;
  const tags = Math.min(25, shared / Math.max(1, Math.min(4, p.flavor_tags.length)) * 25);
  const related = inferred.matched_drinks.some(k => k.similar_drinks.includes(drink.id)) ? 10 : 0;
  return explicit.length ? (score + dimensionScore + tags + related) / 2 : dimensionScore + tags + related;
}
const isKnown = (drink: Drink, names: string[], catalog: Drink[]) => names.some(name => findKnownDrink(name, catalog)?.id === drink.id);
const matchesBrand = (drink: Drink, brand: string) => drink.brand.toLocaleLowerCase().includes(brand.toLocaleLowerCase());

export function passesPriceTierGate(drink: Drink, input: RecommendationInput): boolean {
  if (input.natural_intent?.budget === "unknown" && input.budget.max === 0) return true;
  if (!["gift", "business"].includes(input.scene.occasion) || input.value_override || input.purpose === "value") return true;
  const estimate = purchaseEstimate(drink, input);
  const limit = budgetLimit(input);
  const perBottleBudget = input.budget_type === "per_item" ? limit : limit / estimate.quantity;
  if (perBottleBudget < 500) return true;
  const tiers = perBottleBudget >= 1000 ? ["premium", "luxury"] : ["mid", "premium", "luxury"];
  // Absolute price and tier both matter, not category-relative "premium" marketing.
  return tiers.includes(drink.price_tier) && estimate.unit >= perBottleBudget * .4;
}
export function passesSafeGate(drink: Drink, input: RecommendationInput): boolean {
  if (!["gift", "business"].includes(input.scene.occasion)) return true;
  const recognition = drink.brand_recognition_score ?? 0, presentation = drink.presentation_score ?? 0;
  const formalRecipient = ["leader", "client", "elder"].includes(input.recipient?.relationship ?? "");
  if (input.scene.occasion === "gift") {
    return drink.gift_score >= 70 && presentation >= 65 && recognition >= (formalRecipient ? 70 : 60)
      && (!formalRecipient || drink.prestige_score >= 65)
      && (input.recipient?.experience_level !== "beginner" || !drink.avoid_tags.includes("不喜欢烟熏"));
  }
  return drink.business_score >= 75 && drink.prestige_score >= 70 && recognition >= 70 && presentation >= 70;
}
type Candidate = {
  drink: Drink; scenario: number; taste: number; budget: number; profile: number; discovery: number;
  priceRank: number; quality: number; novelty: number; quantity: number; total: number; safe_choice: number; best_value: number; hidden_gem: number; scene_match: number;
};
type PriceWindow = { min: number; max: number };
type CategoryTrace = {
  category: Drink["category"]; initial: number; after_constraints: number; after_price: number; qualified: number; selected: number;
  price_sample?: number; price_window?: PriceWindow; rejected: { id: string; name: string; upper_price: number; reason: string }[];
};
function violatesTaste(drink: Drink, input: RecommendationInput) {
  const p = drink.taste_profile;
  const excluded = [...(input.excluded_flavors ?? []), ...(input.user_preference?.disliked_flavors ?? [])];
  if (!meetsStrength(drink,input)) return true;
  // A positive taste is a ranking signal unless the user requires it explicitly.
  if (input.required_flavors?.some(tag => !supportsFlavor(drink,tag))) return true;
  return excluded.some(tag => {
    if (tag === "甜") return p.sweetness === "甜";
    if (tag === "高苦") return p.bitterness === "高";
    if (tag === "烟熏" || tag === "泥煤") return p.flavor_tags.some(t => /烟熏|泥煤/.test(t)) || /peat|smok/.test(drink.style) || /烟熏|泥煤/.test(drink.name + drink.subcategory + drink.avoid_tags.join(""));
    return supportsFlavor(drink,tag) || p.flavor_tags.some(t => t.includes(tag));
  });
}

function budgetLimit(input: RecommendationInput) {
  if (input.budget_type === "per_person") return input.budget.max * peopleCount(input.people);
  return input.budget_type === "total" ? input.total_budget ?? input.budget.max : input.budget.max;
}


function categoryPriceWindow(prices: number[], intent: PriceIntent, formal: boolean): PriceWindow | undefined {
  if (!prices.length) return undefined;
  const sorted = [...prices].sort((a,b) => a-b);
  const at = (p: number) => sorted[Math.floor((sorted.length - 1) * p)];
  if (intent === "premium_value") return { min: at(.35), max: at(.85) };
  // Compare within the eligible category and ceiling. A step up deliberately
  // avoids the extreme tail, whereas a superlative sorts all admissible rows.
  if (intent === "step_up") return { min: at(.60), max: at(.85) };
  if (intent === "premium") return { min: at(.89), max: at(1) };
  if (intent === "high_end") return { min: at(.93), max: at(1) };
  if (intent === "top") return { min: at(.97), max: at(1) };
  if (intent === "most_expensive") return undefined;
  if (intent === "economical") return { min: at(0), max: at(.4) };
  if (intent === "balanced") return { min: at(.15), max: at(.65) };
  if (formal) return { min: at(.25), max: at(.85) };
}

/** Return the same recommendation pipeline used by the product, plus per-drink filter decisions. */
export function analyzeRecommendations(input: RecommendationInput, catalog: Drink[] = drinkCatalog) {
  const open = !!input.allow_cross_category && !input.preferred_categories?.length && !input.preferred_subcategories?.length;
  const natural = input.natural_intent;
  const knownLimit = budgetLimit(input);
  const target = natural?.target_price ? natural.target_price * (!natural.target_is_unit && input.budget_type === "per_person" ? peopleCount(input.people) : 1) : undefined;
  const highBand = ["premium","high_end","top"].includes(natural?.price ?? "");
  const quantityBudget = !!natural && natural.budget === "explicit" && input.budget_type !== "per_person"
    && (input.quantity ?? 0)>1 && !target && !natural.assortment && natural.price === "neutral" && !input.value_override;
  // A target can affect closeness, never raise the user's ceiling.
  const limit = natural?.budget === "unknown" && knownLimit === 0 ? undefined : knownLimit;
  const invalidBudget = natural?.clarify_budget || (input.quantity!=null && (!Number.isSafeInteger(input.quantity) || input.quantity<1)) ||
    limit !== undefined && (!Number.isFinite(limit) || limit <= 0 || (input.budget.min ?? 0) > limit) ||
    !Number.isFinite(input.budget.min ?? 0) || (input.budget.min ?? 0) < 0 || peopleCount(input.people) < 1;
  const formal = ["gift", "business"].includes(input.scene.occasion);
  const liked = [...(input.liked_drinks ?? []), ...(input.favorite_drinks ?? [])];
  const history = [...liked, ...(input.drinking_history ?? [])];
  const compatibleLikes = input.preferred_categories?.length ? liked.filter(name=>{
    const known = findKnownDrink(name,catalog);
    return known && input.preferred_categories?.map(categoryCode).includes(categoryCode(known.category));
  }) : liked;
  const inferred = inferPreference(compatibleLikes, catalog);
  const scopedLikes=new Map<string,InferredPreference>();
  function forCategory(drink:Drink){
    if(!open || !compatibleLikes.length)return inferred;
    if(!scopedLikes.has(drink.category))scopedLikes.set(drink.category,inferPreference(
      compatibleLikes.filter(name=>findKnownDrink(name,catalog)?.category===drink.category),catalog));
    return scopedLikes.get(drink.category)!;
  }
  // Explicit choices override inferred ones. Never cross categories to pad three cards.
  const categories = input.preferred_categories?.length ? input.preferred_categories : open ? [] : inferred.categories;
  const excluded = (input.disliked_categories ?? []).map(categoryCode);
  const traces = new Map<string, CategoryTrace>();
  for (const drink of catalog) {
    const code = categoryCode(drink.category);
    const trace = traces.get(code) ?? { category: drink.category, initial: 0, after_constraints: 0, after_price: 0, qualified: 0, selected: 0, rejected: [] };
    trace.initial++;
    traces.set(code, trace);
  }
  function drop(drink: Drink, reason: string) {
    traces.get(categoryCode(drink.category))!.rejected.push({
      id: drink.id, name: drink.name, upper_price: purchaseEstimate(drink, input).unit, reason,
    });
    return false;
  }
  function eligible(drink: Drink, drop: (drink: Drink, reason: string) => boolean) {
    if (input.named_id && drink.id!==input.named_id) return drop(drink,"非点名酒款");
    if(input.previous_ids?.includes(drink.id) || (input.cheaper_than!=null && purchaseEstimate(drink,input).total>=input.cheaper_than))return drop(drink,"未低于上轮价格或已展示");
    if (input.niche==="exclude_popular" && (drink.brand_recognition_score??100)>=75)return drop(drink,"不符合小众程度");
    if (input.taste_intent && !matchesFeeling(drink,input.taste_intent)) return drop(drink,"不符合所选风味卡");
    const code = categoryCode(drink.category);
    if (excluded.includes(code) || (categories.length && !categories.map(categoryCode).includes(code))) return drop(drink,"品类不符或已排除");
    if ((input.preferred_subcategories?.length && !input.preferred_subcategories.some(style => matchesStyle(drink, style))) ||
        input.disliked_subcategories?.some(style => matchesStyle(drink, style))) return drop(drink,"风格不符或已排除");
    if ((input.preferred_brands?.length && !input.preferred_brands.some(brand => matchesBrand(drink, brand))) ||
        input.disliked_brands?.some(brand => matchesBrand(drink, brand))) return drop(drink,"品牌不符或已排除");
    const inRegion=(region:string)=>region==="苏格兰" ? drink.region?.startsWith("苏格兰") : drink.region===region;
    if ((input.region && !inRegion(input.region)) || input.excluded_regions?.some(inRegion))
      return drop(drink,"产区不符");
    if (input.origin && (input.origin === "进口" ? drink.country === "中国" : drink.country !== input.origin)) return drop(drink,"产地不符");
    if (input.excluded_drink_ids?.includes(drink.id)) return drop(drink,"个人酒库已排除");
    if (isKnown(drink, input.disliked_drinks ?? [], catalog) ||
        ((input.mode === "discovery" || input.novelty_intent?.startsWith("similar")) && isKnown(drink, history, catalog))) return drop(drink,"已喝过或不喜欢");
    if (violatesTaste(drink, input)) return drop(drink,"口味或酒精感不符");
    if (!input.named_id && ["liqueur","vermouth"].includes(drink.style) && !input.preferred_subcategories?.includes(drink.style)) return drop(drink,"调酒辅料仅在明确指定时推荐");
    if (natural?.cocktail && !["liqueur","vermouth"].includes(drink.style) && !recipesForDrink(drink).length) return drop(drink,"没有匹配的现存调酒配方");
    return true;
  }
  const categoryPool = catalog.filter(drink => {
    if (!eligible(drink, drop)) return false;
    traces.get(categoryCode(drink.category))!.after_constraints++;
    return true;
  });
  function withinAmount(drink: Drink) {
    const estimate = purchaseEstimate(drink,input);
    const spend = input.budget_type === "per_item" ? estimate.unit : estimate.total;
    const min=(input.budget.min??0)*(input.budget_type==="per_person"?estimate.people:1);
    // Use the unrounded case fraction at a boundary, e.g. ¥109/12 is
    // greater than ¥9.08. A rounded display value must not buy eligibility.
    if(limit!==undefined || natural?.unit_limit!=null){
      const units=input.budget_type==="per_item"?1:estimate.quantity;
      if(priceInfo(drink).packs.some(p=>
        (limit!==undefined && Math.round(p.max*100)*units>Math.round(limit*100)*p.count) ||
        (natural?.unit_limit!=null && Math.round(p.max*100)>Math.round(natural.unit_limit*100)*p.count)))return false;
    }
    return !invalidBudget && Number.isFinite(spend) && spend>0 && spend>=min &&
      (natural?.unit_limit==null || estimate.unit<=natural.unit_limit) &&
      (limit===undefined || spend<=limit);
  }
  function affordable(drink: Drink, drop: (drink: Drink, reason: string) => boolean) {
    if (!withinAmount(drink)) return drop(drink,"超出金额范围");
    if (target && !natural?.assortment && natural?.budget==="target") {
      const estimate=purchaseEstimate(drink,input);
      const amount=natural.target_is_unit || input.budget_type==="per_item" ? estimate.unit : estimate.total;
      if(amount < target*.75)return drop(drink,"参考价偏离目标金额");
    }
    if (!natural && !input.named_id && !passesPriceTierGate(drink, input)) return drop(drink,"未达到原有礼宴预算档位");
    return true;
  }
  const priced = categoryPool.filter(drink => affordable(drink, drop));
  // For an economical gift the comparison set must itself be gift-ready.
  // Otherwise cheap everyday products can push every suitable gift over the cutoff.
  const economicalGift = natural?.price === "economical" && natural.budget === "unknown" && input.scene.occasion === "gift";
  const pricesByCategory = new Map<string, number[]>();
  // Stable price benchmark: same category within the monetary bounds, before
  // filtering by taste, style or history. Gift and scene pairings retain their own comparison set.
  const categoryBasis = highBand || natural?.price === "step_up";
  for (const drink of categoryBasis ? catalog.filter(withinAmount) : priced) {
    if (economicalGift && (!hasScene(drink,input) || !passesSafeGate(drink,input))) continue;
    const code = categoryCode(drink.category);
    const prices = pricesByCategory.get(code) ?? [];
    prices.push(purchaseEstimate(drink, input).unit);
    pricesByCategory.set(code, prices);
  }
  for (const [code, prices] of pricesByCategory) {
    prices.sort((a,b)=>a-b);
    traces.get(code)!.price_sample = prices.length;
  }
  if (natural && !input.named_id && !input.value_override && !(natural.price==="premium_value" && natural.social_impression && limit!==undefined) && (!target && (natural.budget === "unknown" || natural.price !== "neutral"))) {
    for (const [code,prices] of pricesByCategory) {
      traces.get(code)!.price_window = categoryPriceWindow(prices, natural.price, formal && natural.budget === "unknown");
    }
  }
  // Rank fit inside the immutable hard pool. A missing preference must never
  // erase the last otherwise eligible option or introduce a more expensive one.
  const fit = (drink: Drink) => {
    const estimate = purchaseEstimate(drink,input);
    const amount = natural?.target_is_unit || input.budget_type === "per_item" ? estimate.unit : estimate.total;
    const window = traces.get(categoryCode(drink.category))!.price_window;
    const rare = drink.rarity_score, reach=drink.brand_recognition_score??100;
    const distinctive = input.niche==="rare" ? rare>=75 :
      input.niche==="obscure" ? rare>=65 && reach<65 :
      input.niche==="niche" ? rare>=55 && reach<80 :
      input.niche!=="distinct" || (rare>=45 && drink.surprise_score>=60);
    const giftReady = hasScene(drink,input) && drink.style!=="industrial_lager" &&
      (passesSafeGate(drink,input) || (limit!=null && input.scene.occasion==="gift" &&
        ((drink.gift_score>=60 && (drink.presentation_score??0)>=60) ||
         ((drink.brand_recognition_score??0)>=85 && !["budget","entry"].includes(drink.price_tier)))));
    if (input.named_id) return 0;
    let penalty = 0;
    if (!distinctive) penalty+=4;
    if (target && !natural?.assortment && (amount<target*.75 || amount>target)) penalty+=8;
    if (window && (estimate.unit < window.min || estimate.unit > window.max)) penalty+=2;
    if (economicalGift && open && (pricesByCategory.get(categoryCode(drink.category))?.length??0)<2)penalty+=1;
    if (formal && natural && !giftReady) penalty+=4;
    if (formal && natural && !passesPriceTierGate(drink,input)) penalty+=2;
    if (!formal && open && input.scenario_explicit && !natural?.cocktail && !hasScene(drink,input)) penalty+=2;
    return penalty;
  };
  const compatible = priced.filter(drink=>{
    traces.get(categoryCode(drink.category))!.after_price++;
    if (natural && input.novelty_intent?.startsWith("similar") && inferred.profile &&
        tasteMatch(drink,input,inferred) < 55) return drop(drink,"与熟悉酒款的风味差异过大");
    return true;
  });
  const penalties = new Map(compatible.map(d=>[d,fit(d)]));
  const closest=Math.min(...penalties.values());
  const budgetPool = compatible.filter(drink => {
    const trace = traces.get(categoryCode(drink.category))!;
    if(penalties.get(drink)!==closest)return drop(drink,"预算内有更贴合偏好的候选");
    trace.qualified++;
    return true;
  });
  const afterPrice = [...traces.values()].reduce((sum, trace) => sum + trace.after_price, 0);
  const candidates: Candidate[] = budgetPool.map(drink => {
    const foodMatch = (input.food ?? []).some(f => drink.food_pairing.some(pair => pair.includes(f) || f.includes(pair)));
    const scenario = clamp((input.scenario_explicit === false ? 70 : hasScene(drink, input) ? 85 : 25) + (foodMatch ? 15 : 0));
    // Only ranking uses personal affinity. Keep the original eligibility threshold for gems.
    const preferCask=input.taste_preference.includes("雪莉桶") && !input.required_flavors?.includes("雪莉桶");
    const baseTaste = input.taste_intent ? 85 : input.required_flavors?.length && !preferCask ? 100 : tasteMatch(drink, input, forCategory(drink));
    const affinity=tasteAdjustment(drink,input.user_preference?.taste_weights);
    const taste = baseTaste===0 ? 0 : clamp(baseTaste + affinity);
    const profile = drink.user_level.some(level => levels[input.experience_level].includes(level)) ? 90 : 35;
    const estimate = purchaseEstimate(drink, input), known = isKnown(drink, history, catalog);
    const novelty = known ? 0 : clamp(drink.rarity_score * .5 + drink.surprise_score * .5);
    const discovery = (drink.rarity_score + drink.surprise_score + drink.value_score) / 3;
    const safety = formal ? ((drink.brand_recognition_score ?? 0) + (drink.presentation_score ?? 0) +
      (input.scene.occasion === "gift" ? drink.gift_score : drink.business_score) + drink.prestige_score) / 4 :
      ((drink.easy_drinking_score ?? 50) + (drink.availability_score ?? 50)) / 2;
    const beginnerBoost=input.beginner_pick && open ? (drink.category==="啤酒"?30:["白酒","洋酒","威士忌"].includes(drink.category)?8:0):0;
    const frequent=input.recent_leaders?.filter(id=>id===drink.id).length??0;
    const repeatPenalty=natural && !input.named_id && natural.price==="neutral"?Math.min(10,frequent*4):0;
    const tasteSpecific=input.taste_intent==="malt" && drink.taste_profile.flavor_tags.some(t=>/烘烤|焦香|焦糖/.test(t))?12:0;
    const savings=input.cheaper_than && estimate.total<=.85*input.cheaper_than?6:0;
    // Editorial proxies only. Prestige is not a consumer rating, and a
    // higher selling price earns no extra presentation or recognition points.
    const occasionFit = input.scene.occasion==="gift" ? drink.gift_score : drink.business_score;
    const recognition=drink.brand_recognition_score??0, presentation=drink.presentation_score??0;
    const gift=recognition*.25+occasionFit*.25+drink.prestige_score*.20+presentation*.15+drink.value_score*.15;
    const preference=(natural?.brand_priority ? (recognition-50)*.18:0)
      +(natural?.packaging_priority ? (presentation-50)*.12:0);
    const safe = natural && !formal ? scenario*.25+taste*.3+safety*.2+profile*.15+drink.value_score*.1+beginnerBoost+tasteSpecific+savings-repeatPenalty
      : scenario * .2 + taste * .25 + safety * .25 + profile * .15 + drink.value_score * .15;
    const value = scenario * .2 + taste * .25 + drink.value_score * .45 + profile * .1 + savings - repeatPenalty;
    const midpoint = (drink.price_min + drink.price_max) / 2 * (natural?.target_is_unit || input.budget_type === "per_item" ? 1 : estimate.quantity);
    const prices = pricesByCategory.get(categoryCode(drink.category)) ?? [];
    const priceRank = 100 * prices.filter(p=>p<=estimate.unit).length / Math.max(1,prices.length);
    // A ceiling is not a spending target. Reward a broad, practical band with a
    // plateau, rather than a linear incentive to exhaust the budget.
    const spendRatio = limit ? (input.budget_type === "per_item" ? estimate.unit : estimate.total) / limit : 0;
    const quality = (drink.value_score + (drink.brand_recognition_score ?? 50) + (drink.prestige_score ?? 50)) / 3;
    const unitEvidence = priceInfo(drink).packs.length ? 65 : 100;
    const purchaseFit = .55 * clamp(100 * spendRatio / .45) + .25 * quality + .20 * unitEvidence;
    const priceFit = target && !natural?.assortment
      ? clamp(100 - 100 * Math.abs(midpoint - target) / target) : quantityBudget ? purchaseFit : 100;
    // Independent gem eligibility. No "third overall result" fallback.
    const gemEligible = !known && scenario >= 60 && baseTaste >= 55 && drink.value_score >= 78 &&
      drink.rarity_score >= 55 && drink.surprise_score >= 65 &&
      (input.experience_level !== "beginner" || (drink.easy_drinking_score ?? 0) >= 65);
    const gem = !gemEligible ? -1 : input.mode === "discovery"
      ? taste * .25 + drink.value_score * .2 + drink.rarity_score * .2 + drink.surprise_score * .2 + scenario * .1 + profile * .05
      : taste * .3 + drink.value_score * .2 + drink.rarity_score * .08 + drink.surprise_score * .12 + scenario * .2 + profile * .1;
    // For upper-tail requests, rank the entire price band. A high price is not
    // evidence of value or rarity, so do not require a value or hidden-gem slot.
    const premiumFit = priceRank * .65 + taste * .20 + scenario * .1 + quality * .05;
    return { drink, scenario, taste, budget: priceFit, priceRank, quality, profile, discovery, novelty, quantity: estimate.quantity, total: estimate.total,
      safe_choice: passesSafeGate(drink,input) ? ((formal && natural ? gift*.75+safe*.25 : safe)+preference) * priceFitMultiplier(priceFit) : -1,
      best_value: ((formal && natural ? value*.65+gift*.35:value)+preference) * priceFitMultiplier(priceFit),
      hidden_gem: gemEligible ? ((formal && natural ? gem*.7+gift*.3:gem)+preference)*priceFitMultiplier(priceFit) : -1,
      scene_match: highBand ? premiumFit : ((formal && natural ? gift:(safe+value)/2)+preference)*priceFitMultiplier(priceFit) };
  });
  // Prefer qualifying gems. When unavailable, disclose the compromise and
  // retain the actual role rather than relabelling an ordinary bottle as rare.
  const gemOnly=natural?.gem_only && candidates.some(c=>c.hidden_gem>=0);
  if (gemOnly) {
    for (let index = candidates.length - 1; index >= 0; index--) {
      const candidate = candidates[index];
      if (candidate.hidden_gem >= 0) continue;
      traces.get(categoryCode(candidate.drink.category))!.qualified--;
      drop(candidate.drink, "未达到宝藏的风味、稀有度、惊喜与价值门槛");
      candidates.splice(index, 1);
    }
  }
  const used = new Set<string>(), results: RecommendationResult[] = [];
  const group = (c: Candidate) => natural?.cocktail ? baseForDrink(c.drink) : categoryCode(c.drink.category);
  const covered = new Set<string>();
  const assortmentLimit = natural?.assortment ? limit : undefined;
  const cheapestByGroup = new Map<string,number>();
  for (const candidate of candidates) cheapestByGroup.set(group(candidate), Math.min(cheapestByGroup.get(group(candidate)) ?? Infinity, candidate.total));
  const cheapestFirst = [...cheapestByGroup].sort((a,b)=>a[1]-b[1]);
  let basketSpent = 0;
  let desiredCount = 3;
  if (assortmentLimit !== undefined) {
    let subtotal = 0;
    desiredCount = cheapestFirst.slice(0,3).filter(([,price]) => (subtotal += price) <= assortmentLimit).length;
  }
  // Use the same tie-breaker on the server and in browsers regardless of locale.
  const stableId = (a: Candidate,b: Candidate) => a.drink.id < b.drink.id ? -1 : a.drink.id > b.drink.id ? 1 : 0;
  const ranked = (pool: Candidate[], role: RecommendationType) => pool.filter(candidate => candidate[role] >= 0)
    .sort((a,b)=> b[role] - a[role] || stableId(a,b));
  // A superlative orders the whole eligible set. No role or category can jump the price queue.
  const descending = natural?.price === "most_expensive";
  const byPrice = descending ? [...candidates].sort((a,b) =>
    b.drink.price_max - a.drink.price_max ||
    b.drink.price_min - a.drink.price_min || b.scene_match - a.scene_match || stableId(a,b)) : [];
  const priceFirst = highBand && !natural?.gem_only && !input.value_override && !target;
  // A very loose cap offers an optional step up. It never raises the price floor.
  const upgrade = !open && natural?.budget==="explicit" && natural.price==="neutral" && !target &&
    !input.value_override && !input.quantity && candidates.length>=6 && !input.named_id &&
    (limit??0)>=2*Math.max(...candidates.map(c=>c.total)) && !input.beginner_pick;
  const requestedRoles: RecommendationType[] = input.named_id ? ["scene_match"] : input.beginner_pick ? ["safe_choice"] :
    upgrade ? ["safe_choice","best_value","scene_match"] : descending || priceFirst ? ["scene_match","scene_match","scene_match"] :
    natural?.price === "value" && !natural.gem_only ? ["best_value","safe_choice","hidden_gem"] : gemOnly ? ["hidden_gem"] :
    natural && input.mode === "discovery" && candidates.some(c => c.hidden_gem >= 0)
      ? ["hidden_gem", "safe_choice", "best_value"] : roles;
  for (const originalRole of requestedRoles.slice(0, desiredCount)) {
    let role = originalRole;
    const remaining = candidates.filter(c => !used.has(c.drink.id));
    const fresh = remaining.filter(c => !covered.has(group(c)) && (assortmentLimit === undefined ||
      basketSpent + c.total + cheapestFirst.filter(([key]) => !covered.has(key) && key !== group(c))
        .slice(0, desiredCount - results.length - 1).reduce((sum,[,price])=>sum+price,0) <= assortmentLimit));
    // Work across eligible categories before taking another from an already represented category.
    let chosen = descending ? byPrice.find(candidate => (assortmentLimit === undefined ? remaining : fresh).includes(candidate))
      : open ? ranked(fresh, role)[0] : undefined;
    // A directly matching taste can beat a new category. If there is no
    // matching tag, the regular eligible pool remains available with a disclosure.
    if (open && !descending && !natural?.gem_only && !natural?.assortment && input.taste_preference.length) {
      const matching = remaining.filter(c=>input.taste_preference.some(t=>supportsFlavor(c.drink,t)));
      if (matching.length && (!chosen || !matching.includes(chosen))) {
        const best = ranked(matching,role)[0];
        if (best) chosen = best;
        else {
          role = "scene_match";
          chosen = ranked(matching,role)[0];
        }
      }
    }
    if (open && !chosen && fresh.length) {
      role = "scene_match";
      chosen = ranked(fresh, role)[0];
    }
    if(upgrade && role==="scene_match") {
      const upper=remaining.filter(c=>c.priceRank>=89 && c.quality>=55);
      chosen=ranked(upper.length?upper:remaining.filter(c=>c.priceRank>=89),role)[0];
    }
    if (!chosen && assortmentLimit === undefined) chosen = ranked(remaining, role)[0];
    if(!chosen && natural && !results.length && remaining.length && assortmentLimit===undefined && !gemOnly){
      role="scene_match";
      chosen=ranked(remaining,role)[0];
    }
    if (!chosen) continue;
    // Revalidate after diversity, price and role ordering. Never refill from an unfiltered pool.
    const reject = () => false;
    const passesFinal = (d:Drink) => eligible(d,reject) && affordable(d,reject) &&
      (assortmentLimit===undefined || basketSpent+purchaseEstimate(d,input).total<=assortmentLimit);
    if (!passesFinal(chosen.drink)) continue;
    used.add(chosen.drink.id);
    covered.add(group(chosen));
    basketSpent += chosen.total;
    const { drink } = chosen;
    const trace = traces.get(categoryCode(drink.category))!;
    trace.selected++;
    // Alternatives respect the same budget/category/formal gates as the chosen role.
    const alternative = candidates.filter(c => c.drink.id !== drink.id && c[role] >= 0 && assortmentLimit===undefined && passesFinal(c.drink) &&
      (drink.similar_drinks.includes(c.drink.id) || drink.alternative_drinks.includes(c.drink.id)))
      .sort((a,b) => b[role]-a[role])[0]?.drink;
    const familiar = forCategory(drink).matched_drinks.filter(k => k.style === drink.style || k.similar_drinks.includes(drink.id) ||
      (["wheat","witbier","hefeweizen"].includes(k.style) && ["wheat","witbier","hefeweizen"].includes(drink.style)))
      .map(k => k.name);
    const sceneName = input.scene.occasion === "business" && input.recipient?.relationship === "leader" ? "请领导吃饭" : sceneLabels[input.scene.occasion];
    const roleReason = descending ? "按符合条件的单瓶或单罐参考价上限从高到低排列，价格不代表品质。" : priceFirst
      ? `同品类高价段为 ¥${trace.price_window?.min ?? drink.price_min}–${trace.price_window?.max ?? drink.price_max}，再结合口味和场景比较。`
      : role === "scene_match" ? `这款${drink.subcategory}也值得比较。`
      : role === "safe_choice" ? (formal
      ? (limit === undefined ? "优先考虑品牌认知和呈现方式。" : "符合这次预算档位，兼顾品牌认知和呈现方式。") + "对方的口味仍建议确认。"
      : `如果想选一款容易接受的${drink.subcategory}，可以先试它。搭配${drink.food_pairing.slice(0,2).join("或")}也合适。`)
      : role === "best_value" ? `看重风味和参考价的平衡，可以考虑这款${drink.subcategory}。`
      : `想试些少见的风格，可以从这款${drink.subcategory}开始。`;
    const limited = natural && (closest>0 || (natural.gem_only && !gemOnly) || (formal && (!passesSafeGate(drink,input) || budgetPool.length<3)));
    const baseReason = limited
      ? "符合偏好的选择有限。"+drink.brand+"这款的特点是"+drink.taste_profile.flavor_tags.slice(0,2).join("、")+"。"+
        (formal ? (hasScene(drink,input)?((drink.brand_recognition_score??0)>=85?"编辑资料中品牌辨识度较高，":"")+"可考虑用于"+sceneName+"，但礼盒规格和对方口味还需确认。":"缺少"+sceneName+"适配依据，请先确认包装和对方口味。") :
        "未完全匹配偏好，请核对风格和价格。")
      : natural && formal
      ? `适合${sceneName}。${drink.brand}这款在库中标为${priceTierLabels[drink.price_tier]}档。${roleReason}`
      : natural?.cocktail && ["liqueur","vermouth"].includes(drink.style) ? "可用作调酒辅料，请按配方核对具体种类。"
        : natural?.cocktail
        ? `可用作${baseForDrink(drink)}基酒，已有配方包括${recipesForDrink(drink).slice(0,2).map(recipe=>recipe.name).join("、")}。`
        : natural && input.scenario_explicit && hasScene(drink,input) ? `适合${sceneName}。${roleReason}` : roleReason;
    const matched=tasteEvidenceLabel(drink,input);
    const exploration = input.niche==="distinct" || input.niche==="niche"
      ? "这款"+drink.subcategory+"的稀有度为 "+drink.rarity_score+"、惊喜度为 "+drink.surprise_score+"（酒库编辑判断，非市场销量）。"
      : "";
    const reason = input.named_id ? "这是你点名的"+drink.name+"。"+(input.previously_disliked?"你曾标记不喜欢，已按本次要求保留。":"") :
      (input.region?"酒库产区为"+drink.region+"。":"") + exploration +
      strengthNote(drink,input) + (matched?"匹配依据为"+matched+"。":"") +
      (upgrade && role==="scene_match" && chosen.priceRank>=89 ? "这是同品类中较高价的升级选项，可以和前面的日常款比较。":baseReason);
    const peers = catalog.filter(d => categoryCode(d.category) === categoryCode(drink.category));
    const above = peers.filter(d => d.price_max > drink.price_max).length;
    const position = `按单品参考价上限，库内${trace.category}从高到低第 ${above+1} 位（共 ${peers.length} 款）。`;
    const priceReason = target ? "优先接近目标 ¥"+target+"，按参考价上沿核算，不超过"+(input.budget_type==="total"?"总预算":"上限")+" ¥"+limit+"。" : limit === undefined
      ? trace.price_window ? `未提供预算，按该品类参考价分布筛选，上限价落在 ¥${trace.price_window.min}–${trace.price_window.max}。`
        : "按酒库参考价比较，购买前请核对包装和实际售价。"
      : (!natural && formal ? "没有用低价日常酒填补高预算：已通过场景档位与金额门槛。" :
      "更便宜不一定在风格或价值上更符合你，也无需为了花满预算而升级。") +
      "按参考价格上限估算，超过¥" + limit + "的候选不参与排序。";
    results.push({
      recommendation_type: role, drink, score: Math.round(chosen[role]), reason,
      why_this: [
        familiar.length ? "从你熟悉的" + familiar.join("、") + "延伸；这款的侧重点是" + drink.taste_profile.flavor_tags.slice(0,3).join("、") + "，并非完全相同的口味。" : "主要风味是" + drink.taste_profile.flavor_tags.slice(0,3).join("、") + "。",
        input.scenario_explicit === false ? "本次没有限定场景，可按口味和配餐选择。" : (hasScene(drink,input) ? "适合" : "需再确认是否适合") + sceneLabels[input.scene.occasion] + "，配餐可参考" + drink.food_pairing.slice(0,2).join("、") + "。",
        priceReason,
      ], alternative, pairing: { food: drink.food_pairing, serving_tip: categoryCode(drink.category)==="beer" ? "按风格适度冷藏；浓郁风格不必过度冰镇。" : "少量品尝，按实际标签与个人接受度选择饮用方式。" },
      decision_reason: input.quantity || input.budget_type === "total" || input.budget_type === "per_person"
        ? `按${priceInfo(drink).basis}上限估算，${chosen.quantity} 瓶 / 罐合计 ¥${chosen.total}` +
          (input.budget_type === "per_person" ? `，人均约 ¥${Math.ceil(chosen.total / peopleCount(input.people))}` : "") + "。"
        : `${priceInfo(drink).basis} ${priceLabel(drink)}。`,
      tradeoff: input.named_id ? "本次只核对指定酒款，建议再确认包装和实际售价。" : descending || priceFirst || role==="scene_match" ? "参考价会随商家和包装变化，请核对实际售价。" : role==="safe_choice" ? "更稳妥，未必最有新鲜感。" : role==="best_value" ? "优先参考价值，品牌或包装未必最出众。" : "探索性更强；供应、口味与主观评分仍需你验证。",
      suggested_quantity: chosen.quantity, estimated_total_price: chosen.total, estimated_per_person: Math.ceil(chosen.total/peopleCount(input.people)),
      category_affinity_score: categories.length?100:70, novelty_score: Math.round(chosen.novelty),
      debug: { scenarioScore: Math.round(chosen.scenario),tasteScore:Math.round(chosen.taste),budgetScore:chosen.budget,profileScore:chosen.profile,discoveryScore:Math.round(chosen.discovery) },
      candidate_counts: {initial:catalog.length,after_category:categoryPool.length,after_budget:afterPrice,after_scenario:budgetPool.length,after_taste:budgetPool.length,final:candidates.length},
      suits: drink.user_level.join(" / ") + "，愿意接受" + drink.taste_profile.flavor_tags.slice(0,2).join("、") + "的人。",
      not_for: drink.avoid_tags.length ? drink.avoid_tags.join("；") : "不接受这种酒类或价格区间的人；不要只因为评分而购买。",
      price_reason: priceReason, price_position: position, familiar_drinks: familiar,
      quality_reason: ((drink.brand_recognition_score ?? 0) >= 80 && (drink.presentation_score ?? 0) >= 70
          ? "在酒库的编辑评估中，品牌辨识度和包装表现都较好。"
          : `可搭配${drink.food_pairing.slice(0,2).join("、")}，品牌和包装请以实物为准。`),
      value_reason: `${priceInfo(drink).basis} ${priceLabel(drink)} / ${drink.volume_ml ?? "待核对"} ml。` +
        (drink.value_score >= 85 ? "结合风味和参考价，编辑评价偏高。" : "适合更看重这种风格的人，可先对比同类的价格。"),
    });
  }
  const stages = [
    "不符合所选风味卡","产区不符","不符合小众程度","非点名酒款","未低于上轮价格或已展示","品类不符或已排除","风格不符或已排除","品牌不符或已排除","产地不符","个人酒库已排除","已喝过或不喜欢",
    "口味或酒精感不符","调酒辅料仅在明确指定时推荐","没有匹配的现存调酒配方","超出金额范围","参考价偏离目标金额",
    "预算内有更贴合偏好的候选","未达到原有礼宴预算档位","同类合格礼品不足，无法判断相对低价","超出该品类价格分布","酒库场景不匹配",
    "礼宴品牌认知、包装或场景评分不足","与熟悉酒款的风味差异过大","未达到宝藏的风味、稀有度、惊喜与价值门槛",
  ];
  const rejected = [...traces.values()].flatMap(t=>t.rejected);
  let left = catalog.length;
  // Include new filter reasons without changing eligibility or role ordering.
  const funnel = [...new Set([...stages,...rejected.map(r=>r.reason)])].map(reason=>{
    const removed = rejected.filter(r=>r.reason===reason).length;
    left -= removed;
    return { reason, removed, remaining:left };
  });
  // Fail closed even if a future role, fallback or basket path bypasses selection.
  for (const result of results) {
    for (const d of [result.drink,result.alternative]) {
      if (d && (!eligible(d,()=>false) || !affordable(d,()=>false)))
        throw new Error("Recommendation violates hard constraint");
    }
  }
  if(assortmentLimit!==undefined && basketSpent>assortmentLimit)
    throw new Error("Assortment violates total budget");
  const ordering = descending ? "按单品参考价上限降序，同价按下限、综合分、ID"
    : priceFirst ? "按同品类价格分位 65%、口味 20%、场景 10%、编辑指标 5% 综合排序"
    : (natural && formal ? "预算内按品牌认知25%、场景25%、编辑定位20%、呈现15%、价值15%计算礼宴分，再结合角色与偏好。" : "") + (quantityBudget ? (input.budget_type==="total"?"合计":"单品")+"不超上限，优先预算适配、编辑指标与单品报价依据。达到上限的 45% 后不再加价加分。" : "")
      + (open ? "优先匹配口味，再考虑品类多样性。" : "") + "按角色依次选择，已选 ID 不再入选。";
  const ranking = candidates.map(c=>{
    const index = results.findIndex(r=>r.drink.id===c.drink.id);
    return { id:c.drink.id,name:c.drink.name,category:c.drink.category, unit:c.drink.price_max, total:c.total,
      price_percentile:Math.round(c.priceRank*10)/10, taste:c.taste, budget:Math.round(c.budget), quality:Math.round(c.quality),
      roles:Object.fromEntries(requestedRoles.map(r=>[r,c[r]<0 ? null : Number(c[r].toFixed(3))])),
      position:index<0?null:index+1, decision:index<0 ? "合格未入选，按排序或角色名额落选" : results[index].recommendation_type };
  });
  return { results, categories: [...traces.values()], limit, funnel, ranking, ordering, categoryBasis, assortmentTotal: assortmentLimit === undefined ? undefined : basketSpent };
}

const priceFitMultiplier = (fit: number) => .25 + fit * .0075;

export function recommendDrinks(input: RecommendationInput, catalog: Drink[] = drinkCatalog): RecommendationResult[] {
  return analyzeRecommendations(input, catalog).results;
}
