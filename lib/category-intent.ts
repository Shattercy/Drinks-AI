import type { DrinkCategory } from "@/types/drink";

export type CategoryIntent = {
  preferred_categories?: DrinkCategory[];
  preferred_subcategories?: string[];
  allow_cross_category: boolean;
};

// This is intentionally a small, transparent parser for the beta. An AI parser can replace it later.
const rules: Array<{ category: DrinkCategory; subcategory?: string; keywords: string[] }> = [
  { category: "啤酒", subcategory: "IPA", keywords: ["ipa"] },
  { category: "啤酒", subcategory: "拉格", keywords: ["拉格"] },
  { category: "啤酒", subcategory: "小麦", keywords: ["小麦", "白啤"] },
  { category: "啤酒", subcategory: "世涛", keywords: ["世涛", "黑啤"] },
  { category: "啤酒", keywords: ["啤酒", "精酿"] },
  { category: "白酒", subcategory: "酱香", keywords: ["酱香"] },
  { category: "白酒", subcategory: "浓香", keywords: ["浓香"] },
  { category: "白酒", subcategory: "清香", keywords: ["清香"] },
  { category: "白酒", keywords: ["白酒"] },
  { category: "威士忌", subcategory: "单一麦芽", keywords: ["单一麦芽"] },
  { category: "威士忌", subcategory: "波本", keywords: ["波本"] },
  { category: "威士忌", keywords: ["威士忌", "whisky", "whiskey"] },
  { category: "红酒", keywords: ["红酒", "红葡萄酒"] },
  { category: "白葡萄酒", keywords: ["白葡萄酒"] },
  { category: "洋酒", subcategory: "金酒", keywords: ["金酒", "gin"] },
  { category: "洋酒", subcategory: "朗姆", keywords: ["朗姆", "rum"] },
  { category: "洋酒", subcategory: "白兰地", keywords: ["白兰地", "brandy"] },
  { category: "洋酒", subcategory: "伏特加", keywords: ["伏特加", "vodka"] },
  { category: "洋酒", subcategory: "龙舌兰", keywords: ["龙舌兰", "tequila"] },
];

export function parseCategoryIntent(text: string): CategoryIntent {
  const normalized = text.toLowerCase();
  const matched = rules.find((rule) => rule.keywords.some((keyword) => normalized.includes(keyword)));
  if (!matched) return { allow_cross_category: false };
  return {
    preferred_categories: [matched.category],
    preferred_subcategories: matched.subcategory ? [matched.subcategory] : undefined,
    allow_cross_category: false,
  };
}
