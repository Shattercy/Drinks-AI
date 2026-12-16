import { categoryCode, drinkCatalog } from "@/lib/drink-catalog";
import { classicRecipes } from "@/data/cocktails";
import type { Drink } from "@/types/drink";
import type { BaseSpirit, Recipe } from "@/types/ecosystem";

export const bases: BaseSpirit[] = ["威士忌", "金酒", "朗姆", "伏特加", "龙舌兰", "白兰地", "白酒", "其他"];
export const ingredientsList = ["青柠", "柠檬", "糖浆", "苏打水", "汤力水", "果汁", "咖啡", "苦精", "薄荷", "姜汁啤酒", "甜红味美思", "干味美思", "橙味利口酒", "香槟", "方糖", "白蔗糖", "细砂糖", "金巴利", "甘露咖啡利口酒"];

export function baseForDrink(drink: Drink): BaseSpirit {
  const code = categoryCode(drink.category);
  if (code === "whisky") return "威士忌";
  if (code === "baijiu") return "白酒";
  if (code !== "spirits") return "其他";
  const spirits: Record<string, BaseSpirit> = { gin: "金酒", rum: "朗姆", vodka: "伏特加", tequila: "龙舌兰", cognac: "白兰地", brandy: "白兰地" };
  return spirits[drink.style] ?? "其他";
}

export function parseMixology(text: string) {
  const normalized = text.replace(/姜汁啤酒/g, "");
  const base = bases.find(b => normalized.includes(b)) ??
    (/干邑/.test(text) ? "白兰地" : /波本|黑麦/.test(text) ? "威士忌" : /啤酒|葡萄酒|红酒|白啤|IPA/i.test(normalized) ? "其他" : undefined);
  return { base, ingredients: ingredientsList.filter(x => (x === "咖啡" ? text.replace(/甘露咖啡利口酒/g, "") : text).includes(x)) };
}

// A specific bottle must satisfy the style of the first ingredient.
function matchesBaseStyle(recipe: Recipe, style: string) {
  switch (recipe.id) {
    case "manhattan": return /黑麦|\brye\b/i.test(style);
    case "whiskey-sour": return /波本|bourbon/i.test(style);
    case "old-fashioned": return /波本|黑麦|bourbon|\brye\b/i.test(style);
    case "daiquiri":
    case "mojito": return /白朗姆|white_rum/i.test(style);
    case "sidecar": return /干邑|cognac/i.test(style);
    case "margarita": return /100%|100％|培恩/.test(style);
    default: return true;
  }
}
export function recipesForDrink(drink: Drink) {
  const base = baseForDrink(drink);
  return classicRecipes.filter(recipe => recipe.base === base &&
    matchesBaseStyle(recipe, [drink.style, drink.subcategory, drink.brand].join(" ")));
}

export function missingIngredients(recipe: Recipe, ingredients: string[]) {
  return recipe.ingredients.slice(1).filter(item => !item.optional &&
    !ingredients.some(x => item.name.includes(x) && !(x === "咖啡" && item.name.includes("利口酒"))));
}

export function findRecipes(base: BaseSpirit, flavor: string, ingredients: string[], selected?: Drink, text = "") {
  const pool = selected ? recipesForDrink(selected) : classicRecipes.filter(r => r.base === base);
  const specific = /黑麦|波本|单一麦芽|苏格兰|(?:白|深色|陈年|黑|金)朗姆|干邑/.test(text);
  return pool.filter(recipe => selected || !specific || matchesBaseStyle(recipe, text))
    .map(recipe => ({ recipe, missing: missingIngredients(recipe, ingredients), score: recipe.flavors.includes(flavor) ? 1 : 0 }))
    .sort((a,b) => a.missing.length - b.missing.length || b.score - a.score).slice(0, 3);
}

export function mentionedBottle(text: string) {
  return drinkCatalog.find(d => [d.name, ...d.aliases].some(name => name.length >= 2 && text.toLowerCase().includes(name.toLowerCase())));
}

export function recipesForRequest(text: string): Recipe[] {
  const {base, ingredients} = parseMixology(text);
  const drink = mentionedBottle(text);
  const kind = drink ? baseForDrink(drink) : base;
  if (!kind) return [];
  return findRecipes(kind, "", ingredients, drink, text)
    .filter(match => !/能做什么|能调什么|能调出/.test(text) || !match.missing.length)
    .map(match => match.recipe);
}

export function noRecipeMessage(base: BaseSpirit) {
  if (base === "其他") return "现有经典配方没有适合这款酒的做法。啤酒和葡萄酒不能直接代替烈酒基酒。";
  if (base === "威士忌") return "现有威士忌配方指定了波本或黑麦，这款酒的风格不匹配。";
  return "现有经典配方暂时没有匹配这款酒的做法，请核对基酒风格和材料。";
}

// No dilution guess: only exact liquid amounts AND known ABV for every ingredient permit an estimate.
export function recipeAbv(recipe:Recipe):number|null {if(!recipe.ingredients.length||recipe.ingredients.some(i=>i.ml===undefined||i.abv===undefined||i.ml<=0||i.abv<0||i.abv>100))return null;const total=recipe.ingredients.reduce((n,i)=>n+i.ml!,0);return Math.round(recipe.ingredients.reduce((n,i)=>n+i.ml!*i.abv!/100,0)/total*1000)/10;}
