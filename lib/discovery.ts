import { parseDiscoveryConversation, type DiscoveryOverrides } from "@/lib/discovery-input";
import { analyzeRecommendations } from "@/lib/decision-recommendation";
import { prepareMemoryRequest } from "@/lib/memory-recommendation";
import { recipesForRequest } from "@/lib/mixology";
import type { Memory } from "@/types/ecosystem";
import type { Drink, TasteIntent } from "@/types/drink";

type Options = {
  feeling?: TasteIntent;
  overrides?: DiscoveryOverrides;
  previousOptions?: DiscoveryOverrides[];
  memory?: Memory;
};

// All natural-language entry points share parsing and selection. No implicit
// access to storage: the caller must provide an explicitly enabled profile.
export function prepareDiscovery(turns: string[], options: Options = {}) {
  const parsed = parseDiscoveryConversation(turns,options.overrides,options.previousOptions);
  if (options.feeling) {
    parsed.input.taste_intent=options.feeling;
    // The card itself is the predicate. Do not turn its generated copy into extra AND conditions.
    if(turns.length===1 && !options.overrides?.flavors)parsed.input.required_flavors=[];
    parsed.missing=parsed.missing.filter(item=>item!=="direction");
  }
  const explicitLevel = parsed.input.experience_level;
  if (options.memory) {
    // Clearing a cap in the confirmation form also declines the saved fallback.
    const memory=options.overrides?.budget===null || parsed.input.natural_intent?.budget_cancelled ? {...options.memory,user_preferences:{...options.memory.user_preferences,budget_range:undefined}} : options.memory;
    prepareMemoryRequest(turns.join("。"),memory,parsed);
  }
  if (options.overrides?.experience) parsed.input.experience_level = explicitLevel;
  return parsed;
}

export function selectDiscovery(parsed: ReturnType<typeof prepareDiscovery>, catalog?: Drink[]) {
  if (parsed.missing.length || parsed.input.natural_intent?.recipe) return undefined;
  return analyzeRecommendations(parsed.input,catalog);
}

export function evaluateDiscovery(turns: string[], options: Options = {}) {
  const parsed = prepareDiscovery(turns,options);
  const recipes = parsed.input.natural_intent?.recipe ? recipesForRequest(turns.at(-1) ?? "") : [];
  return { parsed, recipes, outcome: selectDiscovery(parsed) };
}
