import type { Drink } from "@/types/drink";

const required: (keyof Drink)[] = ["id", "name", "brand", "category", "subcategory", "country", "price_min", "price_max", "taste_profile", "suitable_scenes", "food_pairing", "user_level", "value_score", "rarity_score", "surprise_score", "similar_drinks", "alternative_drinks", "avoid_tags"];
const scores: (keyof Drink)[] = ["value_score", "rarity_score", "surprise_score", "brand_recognition_score", "easy_drinking_score", "presentation_score", "complexity_score", "availability_score"];

export function validateDrinks(drinks: Drink[]): string[] {
  const errors: string[] = []; const ids = new Set<string>(); const available = new Set(drinks.map((drink) => drink.id));
  for (const drink of drinks) {
    if (ids.has(drink.id)) errors.push(`${drink.id}: duplicate id`); ids.add(drink.id);
    for (const field of required) if (drink[field] === undefined || drink[field] === null || drink[field] === "") errors.push(`${drink.id}: missing ${field}`);
    if (drink.price_min > drink.price_max || drink.price_min < 0) errors.push(`${drink.id}: invalid price range`);
    if (!drink.taste_profile?.flavor_tags?.length) errors.push(`${drink.id}: missing taste profile`);
    for (const score of scores) { const value = drink[score]; if (typeof value === "number" && (value < 0 || value > 100)) errors.push(`${drink.id}: ${score} outside 0–100`); }
    for (const related of [...drink.similar_drinks, ...drink.alternative_drinks]) if (!available.has(related)) errors.push(`${drink.id}: unknown related id ${related}`);
  }
  return errors;
}
