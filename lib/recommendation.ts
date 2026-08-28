import { drinks } from "@/data/wines";
import type { Drink, Recommendation, RecommendationInput } from "@/types/wine";
import v2Drinks from "@/data/drinks.json";
import type { Drink as DecisionDrink, RecommendationInput as DecisionInput, RecommendationResult, RecommendationType } from "@/types/drink";

const budgetCeilings: Record<string, number> = { "50 元以内": 50, "50–150 元": 150, "150–300 元": 300, "300–500 元": 500, "500 元以上": Number.POSITIVE_INFINITY };
const beerScenes = ["烧烤夜宵", "火锅", "观赛 / 派对"];
const occasionBoosts: Record<string, string[]> = { "商务": ["白酒", "洋酒"], "送礼": ["白酒", "洋酒"], "约会": ["白葡萄酒", "红酒", "啤酒"], "配餐": ["白葡萄酒", "红酒", "啤酒"] };

function recommendationReason(drink: Drink, input: RecommendationInput) {
  const scene = drink.scenes.includes(input.scene) ? `很适合${input.scene}` : "能轻松融入这次聚饮";
  const flavor = input.flavors.find((item) => drink.flavorTags.includes(item));
  return `${scene}${flavor ? `，它的${flavor}风味也贴合你的偏好` : "，风味与预算都很均衡"}。`;
}

// 规则优先保证场景匹配；在用户未指定类别时，为啤酒保留业务优先级。
export function getRecommendations(input: RecommendationInput): Recommendation[] {
  const ceiling = budgetCeilings[input.budget] ?? Number.POSITIVE_INFINITY;
  return drinks.map((drink) => {
    let score = 30 + Math.min(30, drink.priority / 4);
    if (drink.price <= ceiling) score += 20; else score -= 28;
    if (drink.scenes.includes(input.scene)) score += 28;
    if (input.category === drink.category || (input.category === "啤酒优先" && drink.category === "啤酒")) score += 38;
    if (input.category === "不限" && drink.category === "啤酒") score += 20;
    if (input.category === "不限" && beerScenes.includes(input.scene) && drink.category === "啤酒") score += 25;
    if (input.category === "不限" && (occasionBoosts[input.scene] ?? []).includes(drink.category)) score += 18;
    score += input.flavors.filter((flavor) => drink.flavorTags.includes(flavor)).length * 9;
    if (input.preferences.includes("无醇") && drink.subCategory.includes("无醇")) score += 30;
    if (input.preferences.includes("精酿") && drink.category === "啤酒" && !drink.subCategory.includes("拉格")) score += 12;
    if (input.preferences.includes("高度酒") && ["白酒", "洋酒"].includes(drink.category)) score += 12;
    return { ...drink, score: Math.min(99, Math.max(1, Math.round(score))), reason: recommendationReason(drink, input) };
  }).sort((a, b) => b.score - a.score).slice(0, 3);
}

const recommendationTypes: RecommendationType[] = ["safe_choice", "best_value", "hidden_gem"];
const sceneAliases: Record<DecisionInput["scene"]["occasion"], string[]> = { party: ["朋友聚会", "观赛派对", "派对", "轻松聚餐"], dinner: ["家庭宴席", "轻松聚餐", "商务晚餐"], bbq: ["烧烤夜宵", "夜宵"], hotpot: ["火锅"], gift: ["送礼", "重要送礼"], business: ["商务", "商务宴请", "商务晚餐"], date: ["约会"], solo: ["独饮放松", "独饮探索", "入门探索"] };
const categoryCode: Record<string, string> = { 啤酒: "beer", 白酒: "baijiu", 威士忌: "whisky", 洋酒: "spirits", 红酒: "red_wine", 白葡萄酒: "white_wine", 其他: "other" };
const experienceAliases = { beginner: ["新手", "入门"], intermediate: ["入门", "熟悉"], expert: ["熟悉", "资深爱好者"] };
type Parts = { scenarioScore: number; tasteScore: number; budgetScore: number; profileScore: number; discoveryScore: number; categoryAffinityScore: number; noveltyScore: number; quantity: number; total: number; safe: number; value: number; gem: number };
function scoreDrink(drink: DecisionDrink, input: DecisionInput): Parts {
  const people = Number(input.people.replace("+", "")) || 1; const unit = drink.reference_unit_price ?? drink.price_min; const isBeer = categoryCode[drink.category] === "beer";
  const quantity = input.budget_type === "total" ? Math.max(1, isBeer ? Math.ceil(people * 1.5) : Math.ceil(people / 4)) : 1; const total = unit * quantity; const limit = input.budget_type === "total" ? (input.total_budget ?? input.budget.max) : input.budget.max;
  const scenarioScore = drink.suitable_scenes.some((item) => sceneAliases[input.scene.occasion].includes(item)) ? 30 : 4; const tasteScore = input.taste_preference.length ? Math.min(25, input.taste_preference.filter((tag) => drink.taste_profile.flavor_tags.includes(tag)).length * 12) : 10;
  const budgetScore = total <= limit ? 25 : -50; const profileScore = drink.user_level.some((level) => experienceAliases[input.experience_level].includes(level)) ? 15 : 3;
  const code = categoryCode[drink.category] ?? drink.category;
  const preferred = input.preferred_categories?.map((item) => categoryCode[item] ?? item);
  const requestedSubcategory = input.preferred_subcategories?.some((item) => drink.subcategory.toLowerCase().includes(item.toLowerCase()));
  // Explicit category/style is a hard constraint. A different category never becomes a hidden fallback.
  const categoryAffinityScore = preferred?.length
    ? (preferred.includes(code) && (input.preferred_subcategories?.length ? requestedSubcategory : true) ? 25 : input.allow_cross_category ? 6 : -60)
    : 14;
  const history = [...(input.drinking_history ?? []), ...(input.favorite_drinks ?? [])].map((item) => item.toLowerCase()); const known = history.includes(drink.id.toLowerCase()) || history.includes(drink.name.toLowerCase()); const familiarBrand = input.preferred_brands?.some((brand) => drink.brand.includes(brand)) ?? false;
  const noveltyScore = known ? -100 : Math.round(drink.rarity_score * .45 + drink.surprise_score * .35 + (familiarBrand ? -10 : 12)); const disliked = input.disliked_categories?.map((item) => categoryCode[item] ?? item).includes(code) || input.disliked_brands?.some((brand) => drink.brand.includes(brand));
  const extreme = input.experience_level === "beginner" && (drink.taste_profile.bitterness === "高" || drink.taste_profile.alcohol_feel === "高" || drink.taste_profile.intensity === "浓郁") ? 20 : 0; const easy = drink.easy_drinking_score ?? (isBeer ? 78 : 55); const brand = drink.brand_recognition_score ?? (drink.price_min > 400 ? 75 : 50); const presentation = drink.presentation_score ?? brand;
  const food = input.food?.some((item) => drink.food_pairing.some((pairing) => item.includes(pairing) || pairing.includes(item))) ? 10 : 0; const discoveryScore = input.mode === "discovery" ? Math.round((drink.rarity_score + drink.surprise_score + Math.max(0, noveltyScore)) / 10) : 0;
  const strategy = input.scene.occasion === "gift" || input.scene.occasion === "business" ? brand + presentation : input.scene.occasion === "party" || input.scene.occasion === "bbq" || input.scene.occasion === "hotpot" ? easy + drink.value_score : drink.complexity_score ?? drink.surprise_score;
  const safe = scenarioScore + budgetScore + profileScore + categoryAffinityScore + easy * .22 + strategy * .15 + food - extreme - (disliked ? 80 : 0);
  const value = scenarioScore + budgetScore + profileScore + categoryAffinityScore + drink.value_score * .5 + tasteScore + food - extreme - (disliked ? 80 : 0);
  const gated = budgetScore >= 0 && scenarioScore >= 20 && tasteScore >= 10 && categoryAffinityScore >= 10 && drink.value_score >= 60 && noveltyScore > 0;
  const gem = gated ? tasteScore * .2 + drink.value_score * .2 + drink.rarity_score * .15 + drink.surprise_score * .15 + noveltyScore * .2 + scenarioScore * .1 + (input.mode === "discovery" ? 15 : 0) + (input.experience_level === "expert" ? 8 : 0) : -999;
  return { scenarioScore, tasteScore, budgetScore, profileScore, discoveryScore, categoryAffinityScore, noveltyScore, quantity, total, safe, value, gem };
}
export function recommendDrinks(input: DecisionInput): RecommendationResult[] {
  const catalog = v2Drinks as DecisionDrink[]; const candidates = catalog.map((drink) => ({ drink, parts: scoreDrink(drink, input) })); const used = new Set<string>();
  const counts = { initial: candidates.length, after_category: candidates.filter((item) => item.parts.categoryAffinityScore >= 0).length, after_budget: candidates.filter((item) => item.parts.categoryAffinityScore >= 0 && item.parts.budgetScore >= 0).length, after_scenario: candidates.filter((item) => item.parts.categoryAffinityScore >= 0 && item.parts.budgetScore >= 0 && item.parts.scenarioScore >= 20).length, after_taste: candidates.filter((item) => item.parts.categoryAffinityScore >= 0 && item.parts.budgetScore >= 0 && item.parts.scenarioScore >= 20 && item.parts.tasteScore >= 10).length, final: 0 };
  const keys: Record<RecommendationType, keyof Parts> = { safe_choice: "safe", best_value: "value", hidden_gem: "gem" };
  const eligible = candidates.filter((item) => item.parts.budgetScore >= 0 && item.parts.categoryAffinityScore >= 0);
  const results: RecommendationResult[] = [];
  for (const recommendation_type of recommendationTypes) {
    const key = keys[recommendation_type];
    const available = eligible.filter((item) => !used.has(item.drink.id));
    if (!available.length) break;
    const gemPool = recommendation_type === "hidden_gem" ? available.filter((item) => item.parts.gem > 0) : available;
    // A gem may be unavailable in a small catalog; still stay within the explicit category.
    const candidate = [...(gemPool.length ? gemPool : available)].sort((a, b) => b.parts[key] - a.parts[key])[0];
    used.add(candidate.drink.id); counts.final = eligible.length;
    const p = candidate.parts; const alternative = catalog.find((item) => candidate.drink.alternative_drinks.includes(item.id));
    const reason = `针对${input.scene.occasion}场景，已同时评估总价、人数、口味和${input.mode === "discovery" ? "探索意愿" : "稳妥程度"}。`;
    results.push({ recommendation_type, drink: candidate.drink, score: Math.round(Math.max(1, p[key])), reason, why_this: [`场景 ${p.scenarioScore} 分，品类亲和 ${p.categoryAffinityScore} 分`, `口味 ${p.tasteScore} 分，价值 ${candidate.drink.value_score}`, `新鲜感 ${p.noveltyScore} 分`], alternative, pairing: { food: candidate.drink.food_pairing, serving_tip: categoryCode[candidate.drink.category] === "beer" ? "建议冰镇后饮用。" : "建议按酒款风格控制温度。" }, debug: { scenarioScore: p.scenarioScore, tasteScore: p.tasteScore, budgetScore: p.budgetScore, profileScore: p.profileScore, discoveryScore: p.discoveryScore }, decision_reason: `你们 ${input.people} 人，${input.budget_type === "total" ? `总预算 ¥${input.total_budget ?? input.budget.max}` : `单品预算 ¥${input.budget.max}`}，因此优先考虑可实际购买的方案。`, tradeoff: recommendation_type === "safe_choice" ? "复杂度可能较低，但整体接受度和场景稳妥性更高。" : recommendation_type === "hidden_gem" ? "品牌认知可能较低，正式送礼时应优先选择稳妥首选。" : "未必最稀有，但在预算内的综合价值更高。", suggested_quantity: p.quantity, estimated_total_price: p.total, estimated_per_person: Math.round(p.total / (Number(input.people.replace("+", "")) || 1)), category_affinity_score: p.categoryAffinityScore, novelty_score: p.noveltyScore, candidate_counts: { ...counts, final: eligible.length } });
  }
  return results;
}
