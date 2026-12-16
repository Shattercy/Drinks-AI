export type DrinkCategory = "啤酒" | "白酒" | "洋酒" | "红酒" | "白葡萄酒";

export type Drink = {
  id: string; name: string; category: DrinkCategory; subCategory: string; brand: string;
  country: string; price: number; priceRange: string; alcohol: string; volume: string;
  flavorTags: string[]; scenes: string[]; foodPairings: string[]; description: string;
  image: string; isFeatured: boolean; priority: number; servingTemperature: string;
};

export type RecommendationInput = {
  category: "不限" | "啤酒优先" | DrinkCategory; scene: string; budget: string;
  people: string; flavors: string[]; preferences: string[];
};

export type Recommendation = Drink & { score: number; reason: string };
