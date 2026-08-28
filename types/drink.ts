export type DrinkCategory = "啤酒" | "白酒" | "威士忌" | "洋酒" | "红酒" | "白葡萄酒" | "其他" | "beer" | "baijiu" | "whisky" | "spirits" | "red_wine" | "white_wine" | "other";
export type RecommendationMode = "normal" | "discovery";
export type ExperienceLevel = "beginner" | "intermediate" | "expert";
export type DrinkUserLevel = "新手" | "入门" | "熟悉" | "资深爱好者";

export type DrinkProfile = {
  body: "轻盈" | "中等" | "饱满";
  sweetness: "干" | "微甜" | "甜";
  intensity: "清爽" | "平衡" | "浓郁";
  bitterness?: "低" | "中" | "高";
  alcohol_feel: "低" | "中" | "高";
  flavor_tags: string[];
};

export type Scenario = {
  occasion: "party" | "dinner" | "bbq" | "hotpot" | "gift" | "business" | "date" | "solo";
  people: string;
  atmosphere?: "casual" | "formal" | "celebration" | "exploration";
  timing?: "lunch" | "dinner" | "late_night" | "party";
};

export type Drink = {
  id: string; name: string; brand: string; category: DrinkCategory; subcategory: string;
  country: string; region?: string; price_min: number; price_max: number;
  taste_profile: DrinkProfile; suitable_scenes: string[]; food_pairing: string[];
  user_level: DrinkUserLevel[]; value_score: number; rarity_score: number; surprise_score: number;
  similar_drinks: string[]; alternative_drinks: string[]; avoid_tags: string[];
  volume_ml?: number; package_size?: number; reference_unit_price?: number;
  brand_recognition_score?: number; easy_drinking_score?: number; presentation_score?: number;
  complexity_score?: number; availability_score?: number;
};

export type UserPreference = {
  favorite_categories?: DrinkCategory[]; disliked_flavors?: string[]; preferred_flavors?: string[];
  alcohol_tolerance?: "低" | "中" | "高"; price_sensitivity?: "性价比优先" | "平衡" | "品质优先";
  discovery_openness?: "保守" | "适中" | "乐于探索";
};

export type RecommendationInput = {
  scene: Scenario; budget: { min?: number; max: number; currency: "CNY" }; people: Scenario["people"];
  food?: string[]; purpose: "easy_drinking" | "pairing" | "value" | "impressive" | "exploration" | "gift" | "celebration";
  experience_level: ExperienceLevel; taste_preference: DrinkProfile["flavor_tags"];
  mode: RecommendationMode; user_preference?: UserPreference;
  preferred_categories?: DrinkCategory[]; disliked_categories?: DrinkCategory[];
  /** A specific style (for example IPA) is an equally explicit constraint. */
  preferred_subcategories?: string[];
  gender?: "male" | "female" | "other" | "prefer_not_to_say";
  favorite_drinks?: string[]; drinking_history?: string[]; preferred_brands?: string[]; disliked_brands?: string[];
  total_budget?: number; budget_type?: "per_item" | "total"; allow_cross_category?: boolean;
  recipient?: { relationship?: "friend" | "partner" | "family" | "leader" | "client" | "elder" | "other"; experience_level?: ExperienceLevel };
  priority?: ("value" | "taste" | "brand" | "novelty" | "easy_drinking" | "impressive")[];
};

export type RecommendationType = "safe_choice" | "best_value" | "hidden_gem";
export type RecommendationResult = {
  recommendation_type: RecommendationType; drink: Drink; score: number; reason: string;
  why_this: string[]; alternative?: Drink; pairing: { food: string[]; serving_tip: string };
  debug?: { scenarioScore: number; tasteScore: number; budgetScore: number; profileScore: number; discoveryScore: number };
  decision_reason: string; tradeoff: string; suggested_quantity: number; estimated_total_price: number; estimated_per_person: number;
  category_affinity_score: number; novelty_score: number;
  candidate_counts?: { initial: number; after_category: number; after_budget: number; after_scenario: number; after_taste: number; final: number };
};
