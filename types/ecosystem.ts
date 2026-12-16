import type { DrinkCategory, ExperienceLevel } from "./drink";
export type Region = {province:string;city:string};
export type PurchaseOption = {channel_id:string;product_id?:string;product_url?:string;link_type:"product"|"search"|"platform_home";last_verified_at?:string;verification_status:"verified"|"unverified"|"unavailable"};
export type PurchaseChannel = {id:string;name:string;region:string[];search_url?:string; product_host?:string;enabled:boolean;last_verified_at?:string;description:string};
export type Preferences = {preferred_categories:DrinkCategory[];preferred_styles:string[];preferred_taste_tags:string[];disliked_taste_tags:string[];favorite_brands:string[];disliked_brands:string[];budget_range?:{min:number;max:number};experience_level?:ExperienceLevel};
export type PrivateReview = {tags:string[];text:string};
export type ReviewMode = "off" | "demo";
export type HistoryItem = {review?:PrivateReview;exclude_from_recommend?:boolean;drink_id:string;drink_name:string;status:"liked"|"tried"|"disliked"|"want_to_try";rating?:number;notes:string;updated_at:string};
export type TastePreferenceSignal = {
  id:string; dimension:string; value:string; scope:import("@/lib/taste-questions").Scope;
  preference:"like"|"dislike"|"neutral"; source:"taste_card"|"drink_rating"|"drink_review"|"manual";
  confidence:number; updated_at:string;
};
export type Memory = {taste_signals?:TastePreferenceSignal[];respect_exclusions?:boolean;user_preferences:Preferences;drinking_history:HistoryItem[]};
export type RecommendationTrace = {
  recommendation_id: string;
  recommendation_source:"natural"|"taste"|"starter"|"profile"|"assistant";
  result_position:number;
};
export type EventName =
  | "recommendation_impression" | "recommended_drink_click" | "recommendation_explanation_view" | "taste_profile_recommendation_click"
  | "drink_detail_view" | "drink_action_click" | "mixology_action_click"
  | "review_section_view" | "review_expand" | "review_write_click" | "review_submit" | "review_scroll_depth"
  | "home_taste_card_view" | "home_taste_card_click" | "beginner_route_click"
  | "taste_exploration_start" | "taste_card_select" | "taste_exploration_complete"
  | "second_session"
  | "purchase_channel_clicked"|"purchase_intent"|"mixology_started"|"mixology_completed"|"recipe_saved"|"recipe_tried"|"assistant_started"|"assistant_message_count"|"memory_created"|"memory_corrected"|"memory_deleted"|"recommendation_from_memory";
export type TestEvent = Partial<RecommendationTrace> & {review_mode?:ReviewMode;id:string;type:EventName;session_id:string;timestamp:string;drink_id?:string;channel_id?:string;link_type?:"product"|"search";region?:Region;detail?:string};
export type BaseSpirit = "威士忌"|"金酒"|"朗姆"|"伏特加"|"龙舌兰"|"白兰地"|"白酒"|"其他";
export type Ingredient = {name:string;amount:string;ml?:number;abv?:number;optional?:boolean};
export type Recipe = {id:string;name:string;base:BaseSpirit;kind:"classic"|"experimental";ingredients:Ingredient[];steps:string[];glass:string;garnish:string;flavors:string[];substitutions:string[];difficulty:"简单"|"中等"|"进阶";source?:string;note?:string};
export type RecipeCollection = {saved:string[];tried:string[];custom:Recipe[]};
