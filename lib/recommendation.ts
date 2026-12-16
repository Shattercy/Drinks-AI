import { drinks } from "@/data/wines";
import type { Drink, Recommendation, RecommendationInput } from "@/types/wine";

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

// V1 API remains stable; V4 decision engine is independently testable.
export { recommendDrinks } from "@/lib/decision-recommendation";
