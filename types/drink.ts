export type DrinkCategory = "啤酒" | "白酒" | "威士忌" | "洋酒" | "红酒" | "白葡萄酒" | "其他" | "beer" | "baijiu" | "whisky" | "spirits" | "red_wine" | "white_wine" | "other";
export type RecommendationMode = "normal" | "discovery";
export type ExperienceLevel = "beginner" | "intermediate" | "expert";
export type DrinkUserLevel = "新手" | "入门" | "熟悉" | "资深爱好者";
export type PriceTier = "budget" | "entry" | "mid" | "premium" | "luxury";
export type PriceIntent = "neutral" | "economical" | "balanced" | "premium" | "premium_value"
  | "value" | "step_up" | "high_end" | "top" | "most_expensive";

export type DrinkProfile = {
  body: "轻盈" | "中等" | "饱满";
  sweetness: "干" | "微甜" | "甜";
  intensity: "清爽" | "平衡" | "浓郁";
  bitterness?: "低" | "中" | "高";
  alcohol_feel: "低" | "中" | "高";
  flavor_tags: string[];
  fruitiness?: "低" | "中" | "高";
};

export type Scenario = {
  occasion: "party" | "dinner" | "bbq" | "hotpot" | "gift" | "business" | "date" | "solo";
  people: string;
  atmosphere?: "casual" | "formal" | "celebration" | "exploration";
  timing?: "lunch" | "dinner" | "late_night" | "party";
};

export type Drink = {
  purchase_options?: import("./ecosystem").PurchaseOption[];
  id: string; name: string; brand: string; category: DrinkCategory; subcategory: string;
  country: string; region?: string; price_min: number; price_max: number;
  taste_profile: DrinkProfile; suitable_scenes: string[]; food_pairing: string[];
  user_level: DrinkUserLevel[]; value_score: number; rarity_score: number; surprise_score: number;
  similar_drinks: string[]; alternative_drinks: string[]; avoid_tags: string[];
  volume_ml?: number; package_size?: number; reference_unit_price?: number;
  brand_recognition_score?: number; easy_drinking_score?: number; presentation_score?: number;
  complexity_score?: number; availability_score?: number;
  /** Absolute CNY per-bottle tier, never a category-relative marketing tier. */
  price_tier: PriceTier;
  gift_score: number; business_score: number; prestige_score: number;
  style: string;
  aliases: string[];
  abv_status?: "verified_pack"|"verified_product"|"legacy_unverified"|"unknown";
  alcohol_percent?: number;
  alcohol_is_minimum?: boolean;
  source_url: string;
  source_checked_at: string;
  data_note: string;
};

export type UserPreference = {
  taste_weights?: import("@/lib/taste-profile").TasteWeight[];
  favorite_categories?: DrinkCategory[]; disliked_flavors?: string[]; preferred_flavors?: string[];
  alcohol_tolerance?: "低" | "中" | "高"; price_sensitivity?: "性价比优先" | "平衡" | "品质优先";
  discovery_openness?: "保守" | "适中" | "乐于探索";
};

export type TasteIntent = "fresh"|"bloom"|"malt"|"rich"|"bitter"|"soft";
export type RecommendationInput = {
  taste_intent?: TasteIntent;
  named_id?:string; unknown_name?:string; previously_disliked?:boolean;
  recent_leaders?:string[];
  people_specified?:boolean; experience_specified?:boolean; saved_budget?:boolean;
  abv_range?: { approximate_text?: string; min?:number; max?:number; exclusive_min?:boolean; exclusive_max?:boolean };
  strength?: "low_abv"|"lower_proof"|"gentle"|"low_burn"|"mild";
  niche?: "distinct"|"niche"|"obscure"|"rare"|"exclude_popular";
  beginner_pick?:boolean;
  cheaper_than?:number; previous_ids?:string[];
  scene: Scenario; budget: { min?: number; max: number; currency: "CNY" }; people: Scenario["people"];
  food?: string[]; purpose: "easy_drinking" | "pairing" | "value" | "impressive" | "exploration" | "gift" | "celebration";
  experience_level: ExperienceLevel; taste_preference: DrinkProfile["flavor_tags"];
  mode: RecommendationMode; user_preference?: UserPreference;
  preferred_categories?: DrinkCategory[]; disliked_categories?: DrinkCategory[];
  /** A specific style (for example IPA) is an equally explicit constraint. */
  preferred_subcategories?: string[];
  disliked_subcategories?: string[];
  gender?: "male" | "female" | "other" | "prefer_not_to_say";
  favorite_drinks?: string[]; drinking_history?: string[]; preferred_brands?: string[]; disliked_brands?: string[];
  liked_drinks?: string[]; disliked_drinks?: string[];
  novelty_intent?: "similar" | "similar_adventure" | "new";
  /** Explicit permission to spend well below a formal occasion's budget. */
  value_override?: boolean;
  scenario_explicit?: boolean;
  total_budget?: number;
  budget_type?: "per_item" | "total" | "per_person";
  quantity?: number;
  origin?: string;
  region?: string; // 产区可与国家/进口条件同时存在
  excluded_regions?: string[];
  excluded_flavors?: string[];
  required_flavors?: string[];
  excluded_drink_ids?: string[];
  allow_cross_category?: boolean;
  natural_intent?: {
    clarify_budget?:boolean; budget_cancelled?:boolean; unit_limit?:number;
    social_impression?:boolean; brand_priority?:boolean; packaging_priority?:boolean;
    budget: "unknown" | "target" | "explicit";
    price: PriceIntent;
    cocktail: boolean;
    mild: boolean;
    assortment: boolean;
    low_abv?: boolean;
    gem_only?: boolean;
    recipe?: boolean;
    target_price?: number;
    target_is_unit?: boolean;
    explicit_unit?: boolean;
  };
  recipient?: { relationship?: "friend" | "partner" | "family" | "leader" | "client" | "elder" | "other"; experience_level?: ExperienceLevel };
  priority?: ("value" | "taste" | "brand" | "novelty" | "easy_drinking" | "impressive")[];
};

export type RecommendationType = "safe_choice" | "best_value" | "hidden_gem" | "scene_match";
export type RecommendationResult = {
  recommendation_type: RecommendationType; drink: Drink; score: number; reason: string;
  why_this: string[]; alternative?: Drink; pairing: { food: string[]; serving_tip: string };
  debug?: { scenarioScore: number; tasteScore: number; budgetScore: number; profileScore: number; discoveryScore: number };
  decision_reason: string; tradeoff: string; suggested_quantity: number; estimated_total_price: number; estimated_per_person: number;
  category_affinity_score: number; novelty_score: number;
  suits?: string;
  not_for?: string;
  quality_reason?: string;
  value_reason?: string;
  price_reason?: string;
  price_position?: string;
  familiar_drinks?: string[];
  candidate_counts?: { initial: number; after_category: number; after_budget: number; after_scenario: number; after_taste: number; final: number };
};

export type InferredPreference = {
  matched_drinks: Drink[];
  unmatched_names: string[];
  categories: DrinkCategory[];
  styles: string[];
  profile: DrinkProfile | null;
  easy_drinking: number;
  summary: string;
};
