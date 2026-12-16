import { drinkCatalog, findKnownDrink } from "@/lib/drink-catalog";
import type { Drink, DrinkProfile, InferredPreference } from "@/types/drink";

export function inferPreference(names: string[], catalog: Drink[] = drinkCatalog): InferredPreference {
  const matched = [...new Map(names.map((name) => findKnownDrink(name, catalog)).filter((drink): drink is Drink => !!drink).map((drink) => [drink.id, drink])).values()];
  const mode = <T extends string>(values: T[]): T => [...values].sort((a, b) =>
    values.filter((v) => v === b).length - values.filter((v) => v === a).length)[0];
  const profile: DrinkProfile | null = matched.length ? {
    body: mode(matched.map((d) => d.taste_profile.body)),
    sweetness: mode(matched.map((d) => d.taste_profile.sweetness)),
    bitterness: mode(matched.map((d) => d.taste_profile.bitterness ?? "中")),
    fruitiness: mode(matched.map((d) => d.taste_profile.fruitiness ?? "中")),
    intensity: mode(matched.map((d) => d.taste_profile.intensity)),
    alcohol_feel: mode(matched.map((d) => d.taste_profile.alcohol_feel)),
    flavor_tags: [...new Set(matched.flatMap((d) => d.taste_profile.flavor_tags))],
  } : null;
  return {
    matched_drinks: matched, unmatched_names: names.filter((name) => !findKnownDrink(name, catalog)),
    categories: [...new Set(matched.map((d) => d.category))],
    styles: [...new Set(matched.map((d) => d.style))], profile,
    easy_drinking: matched.length ? Math.round(matched.reduce((n, d) => n + (d.easy_drinking_score ?? 50), 0) / matched.length) : 50,
    summary: profile ? `根据 ${matched.map((d) => d.name).join("、")}，暂时推测你偏好${profile.body}酒体、${profile.bitterness}苦味、${profile.fruitiness}果香。这是可修改的推测，不是永久标签。` : "尚未识别熟悉的酒款；不会据此猜测你的口味。",
  };
}
