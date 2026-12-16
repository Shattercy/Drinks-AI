import { strictAbv } from "./drink-evidence";
import type { DiscoveryCase } from "@/data/nlp-regression";
import { drinkCatalog, matchesStyle } from "@/lib/drink-catalog";
import { evaluateDiscovery } from "@/lib/discovery";
import { recipesForDrink } from "@/lib/mixology";
export { evaluateDiscovery };

export function runDiscoveryCase(example: DiscoveryCase) {
  const evaluation = evaluateDiscovery(example.turns);
  const { parsed: { input, missing }, outcome, recipes } = evaluation;
  const results = outcome?.results ?? [];
  const errors: string[] = [];
  function expect(condition: unknown, message: string) { if (!condition) errors.push(message); }
  const { category, style, scene, price, amount, basis, quantity, check } = example;
  if (example.preferFlavor) expect(input.taste_preference.includes(example.preferFlavor),"正向风味丢失");
  for (const blocked of example.excludeCategories ?? []) {
    expect(input.disliked_categories?.some(c=>c===blocked),"未识别排除品类 "+blocked);
    expect(!input.preferred_categories?.some(c=>c===blocked),"排除品类被误认为指定品类 "+blocked);
    expect(!outcome?.ranking.some(row=>row.category===blocked),"候选池含已排除品类 "+blocked);
    expect(!results.some(r=>r.drink.category===blocked || r.alternative?.category===blocked),"结果或替代项含已排除品类 "+blocked);
  }
  if (category) expect(input.preferred_categories?.includes(category as typeof drinkCatalog[number]["category"]), "品类识别");
  if (style) expect(input.preferred_subcategories?.includes(style), "风格识别");
  if (scene) expect(input.scene.occasion === scene && input.scenario_explicit, "场景识别");
  if (price) expect(input.natural_intent?.price === price, "价格倾向");
  if (amount) expect(input.budget.max === amount, "预算识别");
  if (basis) expect(input.budget_type === basis, "预算单位");
  if (quantity) expect(input.quantity === quantity, "数量");
  if (check === "tonic" || check === "unsupported") {
    expect(input.natural_intent?.recipe && !results.length, "配方分流");
    expect(check === "tonic" ? recipes[0]?.id === "gin-tonic" : !recipes.length, "配方匹配");
  } else if(input.required_flavors?.includes("花香") && input.preferred_categories?.includes("威士忌") &&
      !drinkCatalog.some(d=>d.category==="威士忌"&&d.taste_profile.flavor_tags.includes("花香"))){
    expect(!missing.length && outcome?.ranking.length===0 && !results.length,"无花香证据必须空结果");
  } else if (check === "clarify") {
    expect(missing.length === 1 && missing[0] === "direction" && !results.length, "仅问方向");
  } else {
    expect(!missing.length && outcome && results.length > 0, "未生成酒款");
  }
  if (check === "soft_flower") {
    expect(!input.required_flavors?.length && input.taste_preference.includes("花香"),"花香必须为软偏好");
    expect(outcome?.ranking.some(r=>r.taste===0),"未标花香的候选被误删");
  }
  if (check === "required_flower") expect(!!input.required_flavors?.includes("花香") && results.every(r=>r.drink.taste_profile.flavor_tags.includes("花香")),"强制花香未执行");
  if (check === "two_units") expect(results[0]?.drink.style!=="industrial_lager","默认首选不应为低价工业拉格");
  if (check === "familiar") expect(input.liked_drinks?.includes("beer-1664"), "保留熟悉酒款");
  if (check === "excluded") expect(input.disliked_categories?.includes("白酒"), "排除白酒");
  if (check === "switch") expect(input.disliked_categories?.includes("威士忌"), "替换旧品类");
  if (check === "value") expect(input.value_override && input.purpose === "value", "价值优先");
  if (check === "target") {
    expect(input.natural_intent?.target_price === 800, "目标价");
    const d = results[0]?.drink;
    expect(d && Math.abs((d.price_min + d.price_max) / 2 - 800) <= 160, "首选偏离目标");
  }
  if (price === "most_expensive") {
    const sorted = drinkCatalog.filter(d=>d.category===category).map(d=>d.price_max).sort((a,b)=>b-a);
    expect(results.length===Math.min(3,sorted.length) && results.every((r,i)=>r.drink.price_max===sorted[i]), "最高参考价或降序排列不符");
  }
  for (const { drink, reason, recommendation_type, suggested_quantity, estimated_total_price } of results) {
    expect(drinkCatalog.includes(drink) && reason && drink.price_min > 0 && drink.price_max >= drink.price_min, "酒款、价格或理由缺失");
    if (category) expect(drink.category === category, "跨品类");
    if (style) expect(matchesStyle(drink, style), "风格不符");
    if (scene) expect(drink.suitable_scenes.includes(scene), "场景不符");
    if (quantity) expect(suggested_quantity === quantity, "采购量错误");
    if (amount) expect((basis === "per_item" ? drink.price_max : estimated_total_price) <= amount, "超预算");
    if (price) {
      const sorted = drinkCatalog.filter(d => d.category === drink.category && (!amount || d.price_max <= amount)).map(d => d.price_max).sort((a,b) => a-b);
      const at = (p: number) => sorted[Math.floor((sorted.length-1)*p)];
      const minimum = price === "top" ? .97 : price === "high_end" ? .93 : price === "premium" ? .89 : price === "step_up" ? .6 : 0;
      const maximum = price === "economical" ? .4 : price === "step_up" ? .85 : 1;
      expect(drink.price_max >= at(minimum) && drink.price_max <= at(maximum), "偏离品类价格段");
    }
    const profile = drink.taste_profile;
    if (input.excluded_flavors?.includes("甜")) expect(profile.sweetness !== "甜", "过甜");
    if (check === "floral") expect(profile.flavor_tags.includes("花香") && drink.category!=="白酒", "花香或排除条件未满足");
    if (check === "target200") expect(input.natural_intent?.target_price===200 && drink.price_max>=150 && drink.price_max<=200, "目标价偏离");
    if (check === "fruity") expect(profile.sweetness !== "甜" && profile.alcohol_feel !== "高" && (profile.fruitiness === "高" || profile.flavor_tags.some(t => /果|柑橘|香蕉/.test(t))), "果香或酒精感");
    if (check === "familiar") expect(drink.id !== "beer-1664", "重复熟悉款");
    if (check === "domestic") expect(drink.country === "中国", "产地");
    if (check === "excluded") expect(drink.category !== "白酒", "排除失效");
    if(check==="exclude_popular")expect(drink.brand_recognition_score!=null && drink.brand_recognition_score<75,"排除大众品牌");
    if(check==="distinct")expect(drink.rarity_score>=45&&drink.surprise_score>=60,"特色必须有依据");
    if (check === "gem" || recommendation_type==="hidden_gem") expect(recommendation_type === "hidden_gem" && drink.rarity_score >= 55 && drink.surprise_score >= 65 && drink.value_score >= 78, "宝藏门槛");
    if (check === "gin") expect(recipesForDrink(drink).length, "不适合调酒");
    if (check === "mild") expect((strictAbv(drink)??Infinity)<=5, "低度酒需有度数依据");
    if (check === "smoke") expect(!profile.flavor_tags.some(t => /烟熏|泥煤/.test(t)), "烟熏未排除");
  }
  return { ...evaluation, errors, example };
}
