import { namedDrinks } from "./bottle-intent";
import { applyFollowUp, cheaperReference } from "./price-follow-up";
import { prepareDiscovery, selectDiscovery } from "@/lib/discovery";
import { categoryCode, drinkCatalog, priceInfo, findKnownDrink } from "@/lib/drink-catalog";
import { emptyMemory, sanitizeMemory } from "@/lib/ecosystem-storage";
import { mentionedBottle, parseMixology, recipesForRequest } from "@/lib/mixology";
import { ASSISTANT_HISTORY_ANSWER_LIMIT, ASSISTANT_HISTORY_LIMIT, ASSISTANT_HISTORY_QUESTION_LIMIT, type AssistantTurn } from "@/types/assistant";
import type { RecommendationResult } from "@/types/drink";

function recentTurns(raw: unknown): AssistantTurn[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-ASSISTANT_HISTORY_LIMIT).flatMap((item: unknown) => {
    if (!item || typeof item !== "object" || !("question" in item) || typeof item.question !== "string") return [];
    const question = item.question.trim().slice(0, ASSISTANT_HISTORY_QUESTION_LIMIT);
    const ids: unknown[] = "drink_ids" in item && Array.isArray(item.drink_ids) ? item.drink_ids : [];
    const drink_ids = ids.slice(0, 3).filter((id): id is string =>
      typeof id === "string" && drinkCatalog.some(drink => drink.id === id));
    const answer = "answer" in item && typeof item.answer === "string"
      ? item.answer.trim().slice(0, ASSISTANT_HISTORY_ANSWER_LIMIT) : undefined;
    return question ? [{ question, answer, drink_ids }] : [];
  });
}

// Chat and factual questions stay in the dialogue, but must not silently add
// purchase constraints to the next request (e.g. a question about whisky).
function isDiscussion(text: string) {
  if (/^(?:你好|您好|哈[喽啰罗]|嗨|早上好|晚上好|谢谢|多谢|在吗|hi|hello)[！!。？，,\s]*$/i.test(text)) return true;
  if (/价格低|更便宜|便宜点|便宜一点|推荐|帮(?:我)?挑|想找|想买|换成|改成|上限|预算|以内|选哪款|哪款(?:威士忌|啤酒|白酒|金酒|红酒)/.test(text)) return false;
  return /什么意思|是什么|什么是|为什么|为啥|怎么(?:理解|评价|形容|喝)|多少钱|多贵|区别|差别|不同之处|对比|比较一下/.test(text)
    || /哪[个款瓶种杯]|口感如何|怎么样|什么味|正常吗|好喝吗|甜吗|苦吗|解释|介绍|聊聊|说说|讲讲|讲一下|怎么办|怎么回事|想了解|你能做什么|你是谁/.test(text)
    || /第[一二三123]款.*[？?]|^(?:继续讲|然后呢|详细说|谢谢|这两款|这几款|它们)/.test(text);
}

function lastSelection(turns: AssistantTurn[]) {
  for (const turn of [...turns].reverse()) {
    if (turn.drink_ids?.length) return turn.drink_ids;
    if (!isDiscussion(turn.question)) continue;
    const ids = namedDrinks(turn.question).map(drink => drink.id);
    if (ids.length) return ids;
  }
  return [];
}

const positions = ["一", "二", "三", "1", "2", "3"];
function referencedDrinks(message: string, turns: AssistantTurn[]) {
  const found = namedDrinks(message);
  if (found.length) return found;
  const last = lastSelection(turns);
  const ordinals = [...message.matchAll(/第([一二三123])(?:款|瓶|个)/g)];
  const ids = ordinals.length
    ? ordinals.map(match => last[positions.indexOf(match[1]) % 3])
    : /这两款|前两款/.test(message) ? last.slice(0, 2)
    : /这几款|它们|哪款|哪个|这款/.test(message) ? last : [];
  return [...new Set(ids)].flatMap(id => id ? drinkCatalog.filter(drink => drink.id === id) : []);
}

function purchaseSubject(message: string) {
  if (!/购买链接|下单链接|哪里买|在哪买|怎么买|买得到|购买地址/.test(message)) return undefined;
  const quoted = message.match(/[《「“"]([^》」”"]{2,100})[》」”"]/)?.[1];
  const subject = quoted ?? message
    .replace(/^(?:请问|请|能否|能不能|可以|帮我|能|我想|给我|找一下|找|发我|看看)+\s*/, "")
    .split(/的?购买链接|的?下单链接|哪里买|在哪买|怎么买|买得到|的?购买地址/)[0]
    .replace(/[，、,\s]+$/, "").trim();
  return { drink: findKnownDrink(subject) };
}

export function recommendationEvidence(result: RecommendationResult) {
  const { drink } = result;
  const flavors = drink.taste_profile.flavor_tags.slice(0, 3).join("、");
  return {
    role: result.reason,
    ...(flavors ? { flavor: `想先确认口味的话，可以留意这款的${flavors}风味。` } : {}),
    ...(drink.food_pairing.length ? { pairing: `如果想配餐，可以试试${drink.food_pairing.slice(0, 2).join("或")}。` } : {}),
    ...(result.familiar_drinks?.length && flavors ? { familiar: result.why_this[0] } : {}),
  };
}

export function assistantContext(message: string, rawMemory: unknown, consent: boolean, rawTurns?: unknown) {
  const turns = recentTurns(rawTurns);
  const purchase = purchaseSubject(message);
  const reference = cheaperReference(message, lastSelection(turns));
  const memoryHelp = !purchase && /怎么(?:保存|删除|清除|修改|关闭|授权).*记忆|(?:如何|能否|可以|请|帮我)(?:保存|删除|清除|修改|关闭|授权).*记忆/.test(message);
  const requestHistory = turns.map(turn => turn.question)
    .filter(question => !isDiscussion(question) && !purchaseSubject(question));
  const questions = [...requestHistory, message];
  const request = prepareDiscovery(questions);
  const isRecipe = !purchase && !memoryHelp && !/你能做什么|调酒配方解释|配方是什么意思|怎么理解.*配方/.test(message) && !!request.input.natural_intent?.recipe;
  const discussion = !purchase && !memoryHelp && !reference && !isRecipe &&
    (isDiscussion(message) || (request.missing.includes("direction") && !/推荐|想喝|买酒|找酒|选酒|帮我挑/.test(message)));
  const subjects = discussion ? referencedDrinks(message, turns) : [];
  // A general question never needs the user's drinking history.
  const selecting = !purchase && !memoryHelp && !discussion && !isRecipe;
  const useMemory = consent && selecting;
  const memory = useMemory ? sanitizeMemory(rawMemory) : emptyMemory();
  const requestedBudget = request.input.natural_intent?.budget;
  const parsed = useMemory ? prepareDiscovery(questions,{memory}) : request;
  if (!selecting) parsed.missing = [];
  const input = parsed.input;
  input.disliked_categories ??= [];
  const taste = {
    low_bitterness: input.excluded_flavors?.includes("高苦") ?? false,
    low_sweetness: input.excluded_flavors?.includes("甜") ?? false,
    hop_forward: input.taste_preference.includes("酒花"),
    smoky: input.taste_preference.includes("烟熏"),
  };
  const previous=reference?.drink;
  const unresolved=!!reference?.ordinal && !previous;
  applyFollowUp(input,message,lastSelection(turns),reference);
  const pool=previous?drinkCatalog.filter(d=>categoryCode(d.category)===categoryCode(previous.category) && d.style===previous.style):drinkCatalog;
  const results = selecting && !unresolved && !parsed.missing.length ? selectDiscovery(parsed,pool)?.results ?? [] : [];
  let recipeText = message;
  if (isRecipe && !parseMixology(message).base && !mentionedBottle(message)) {
    const lastBase = requestHistory.findLast(text => parseMixology(text).base || mentionedBottle(text));
    if (lastBase) recipeText = lastBase + "。" + message;
  }
  const recipes = isRecipe ? recipesForRequest(recipeText).slice(0, 3) : [];
  const candidates = results.map(result => result.drink);

  // Only opted-in, relevant memory crosses the model boundary. Notes and the full history stay out.
  const preferences = memory.user_preferences;
  const categories = input.preferred_categories?.map(categoryCode) ?? [];
  const history = useMemory ? memory.drinking_history.filter(item => {
    const drink = findKnownDrink(item.drink_id);
    return drink && (candidates.some(candidate => candidate.id === drink.id) || categories.includes(categoryCode(drink.category)));
  }).slice(-12).map(({ drink_id, status }) => ({ drink_id, status })) : [];
  const preferenceFields = {
    preferred_taste_tags: preferences.preferred_taste_tags.slice(0, 6),
    disliked_taste_tags: preferences.disliked_taste_tags.slice(0, 6),
    preferred_categories: preferences.preferred_categories.slice(0, 5),
    preferred_styles: preferences.preferred_styles.slice(0, 5),
  };
  const usesSavedBudget = requestedBudget === "unknown" && input.budget.max > 0;
  const memoryUsed = useMemory && (!!memory.taste_signals?.some(s=>s.preference!=="neutral") || history.length > 0 || usesSavedBudget || !!preferences.experience_level ||
    preferences.disliked_brands.length > 0 || Object.values(preferenceFields).some(values => values.length > 0));
  return {
    parsed, results, candidates, recipes, purchase, reference, memoryHelp, memoryUsed, discussion, subjects, isRecipe,
    wire: {
      question: message,
      recent_turns: turns,
      preferences: useMemory ? preferenceFields : undefined,
      history,
      subjects: subjects.map(({ id, name, subcategory, taste_profile, food_pairing, price_min, price_max }) => ({ id, name, subcategory, taste_profile, food_pairing, price_min, price_max })),
      purchase_status: purchase ? purchase.drink ? "known" : "not_found" : undefined,
      reference_missing: unresolved,
      missing_fields: parsed.missing,
      constraints: {
        cheaper_than:input.cheaper_than,
        budget: input.natural_intent?.budget === "unknown" ? undefined : input.budget,
        unit_limit:input.natural_intent?.unit_limit, abv_range:input.abv_range,
        quantity: input.quantity,
        price_intent: input.natural_intent?.price,
        origin: input.origin, region: input.region, excluded_regions:input.excluded_regions,
        excluded_flavors: input.excluded_flavors,
        required_flavors: input.required_flavors,
        target_price: input.natural_intent?.target_price,
        target_is_unit: input.natural_intent?.target_is_unit,
        taste_preference: input.taste_preference,
        budget_type: input.budget_type,
        scene: input.scene,
        preferred_categories: input.preferred_categories,
        preferred_subcategories: input.preferred_subcategories,
        disliked_categories: input.disliked_categories,
        disliked_subcategories: input.disliked_subcategories,
        taste,
        mode: input.mode,
      },
      candidates: results.map(result => ({
        id: result.drink.id,
        name: result.drink.name,
        style: result.drink.style,
        role: result.recommendation_type,
        category:result.drink.category,
        evidence: recommendationEvidence(result),
        price_basis: priceInfo(result.drink).caption,
        reference_price: [result.drink.price_min, result.drink.price_max],
      })),
      eligible_recommendation_ids: candidates.map(drink => drink.id),
      recipes: recipes.map(({ id, name, ingredients, steps }) => ({ id, name, ingredients, steps })),
    },
  };
}
