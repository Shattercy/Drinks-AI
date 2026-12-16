require("./register-typescript.cjs");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { nlpTestCases } = require("../data/nlp-test-cases.ts");
const { drinkCatalog, categoryCode } = require("../lib/drink-catalog.ts");
const { classicRecipes } = require("../data/cocktails.ts");
const { baseForDrink } = require("../lib/mixology.ts");
const { analyzeRecommendations, passesSafeGate } = require("../lib/decision-recommendation.ts");
const { parseDiscoveryRequest, parseDiscoveryConversation } = require("../lib/discovery-input.ts");
const { emptyMemory } = require("../lib/ecosystem-storage.ts");
const { applyMemory } = require("../lib/memory-recommendation.ts");

const {regressionCases}=require("../data/nlp-regression.ts");
const {runDiscoveryCase}=require("../lib/nlp-regression.ts");
regressionCases.forEach((example, index) => test("专项 " + (index+1) + " " + example.turns.join(" → "), () => {
  const { errors } = runDiscoveryCase(example);
  assert.deepEqual(errors, []);
}));

test("常见金额和规格分别解析", () => {
  for (const text of ["预算300","不超过300","300以内","三百元以内","上限300","预算上限300"]) assert.equal(parseDiscoveryRequest(text).input.budget.max,300);
  for (const text of ["人均50","每人50元"]) assert.equal(parseDiscoveryRequest(text).input.budget_type,"per_person");
  assert.equal(parseDiscoveryRequest("一千元左右").input.natural_intent.target_price,1000);
  assert.equal(parseDiscoveryRequest("一瓶500ml的12年40度威士忌，买6瓶").input.natural_intent.budget,"unknown");
});

const expectedScenes = [
  "business", "party", "gift", "dinner", "solo", "solo", "solo", "gift",
  "solo", "bbq", "gift", "gift", "solo", "hotpot", "solo",
];
const catalogById = new Map(drinkCatalog.map(drink => [drink.id, drink]));
const categories = entries => new Set(entries.map(({ drink }) => categoryCode(drink.category)));
const isCategory = code => ({ drink }) => categoryCode(drink.category) === code;
const cases = [
  ({ input, outcome }) => {
    assert.equal(input.recipient.relationship, "leader");
    assert.equal(input.natural_intent.budget, "unknown");
    assert.equal(input.natural_intent.price, "premium_value");
    assert.equal(outcome.limit, undefined);
    assert(input.allow_cross_category);
    assert(outcome.categories.every(row => row.after_constraints === row.initial -
      drinkCatalog.filter(d => d.category===row.category && ["liqueur","vermouth"].includes(d.style)).length));
    assert.equal(categories(outcome.results).size, 3);
    assert(outcome.results.every(({ drink, reason }) =>
      categoryCode(drink.category) !== "beer" && drink.price_tier !== "luxury" &&
      passesSafeGate(drink, input) && reason.includes("请领导")));
    const suited = outcome.categories.filter(row => row.qualified);
    assert(suited.length >= 3);
    assert(new Set(suited.map(row => row.price_window.max)).size >= 3);
  },
  ({ input }) => assert.equal(input.natural_intent.price, "economical"),
  ({ input }) => assert.equal(input.recipient.relationship, "elder"),
  ({ outcome }) => assert.equal(categories(outcome.results).size, 3),
  ({ input }) => assert.equal(input.natural_intent.price, "balanced"),
  ({ outcome }) => assert(outcome.results.some(r => r.recommendation_type === "hidden_gem")),
  ({ outcome }) => assert(outcome.results.every(isCategory("beer"))),
  ({ input, outcome }) => {
    assert.equal(input.experience_level, "beginner");
    assert(outcome.results.every(isCategory("whisky")));
    assert(outcome.results.every(({ drink }) => drink.price_tier !== "luxury"));
  },
  ({ outcome }) => {
    const bases = outcome.results.map(({ drink }) => baseForDrink(drink));
    assert.equal(new Set(bases).size, 3);
    assert(bases.every(base => classicRecipes.some(recipe => recipe.base === base)));
  },
  ({ input, outcome }) => {
    assert(input.allow_cross_category);
    assert(outcome.results.every(({ drink }) => drink.suitable_scenes.includes("bbq")));
  },
  ({ input, outcome }) => {
    assert.equal(input.recipient.relationship, "elder");
    assert.equal(input.natural_intent.price, "economical");
    assert(outcome.results.every(({ drink }) => passesSafeGate(drink, input)));
  },
  ({ input, outcome }) => {
    assert.equal(input.mode, "discovery");
    assert(outcome.results.some(r => r.recommendation_type === "hidden_gem"));
  },
  ({ input, outcome }) => {
    assert(input.natural_intent.assortment);
    assert.equal(categories(outcome.results).size, 3);
    assert.equal(outcome.assortmentTotal, outcome.results.reduce((sum, result) => sum + result.estimated_total_price, 0));
    assert(outcome.assortmentTotal <= 500);
  },
  ({ outcome }) => assert(outcome.results.every(({ drink }) => drink.suitable_scenes.includes("hotpot"))),
  ({ outcome }) => assert(outcome.results.every(({ drink }) => drink.taste_profile.alcohol_feel !== "高")),
];

nlpTestCases.forEach((text, index) => {
  test(`NLP ${index + 1} ${text}`, () => {
    const { input, missing } = parseDiscoveryRequest(text);
    assert.deepEqual(missing, []);
    assert.equal(input.scene.occasion, expectedScenes[index]);
    const outcome = analyzeRecommendations(input);
    assert(outcome.results.length > 0);
    assert(outcome.results.length <= 3);
    assert.equal(new Set(outcome.results.map(r => r.drink.id)).size, outcome.results.length);
    assert.equal(outcome.categories.reduce((sum, row) => sum + row.initial, 0), drinkCatalog.length);
    for (const row of outcome.categories) assert.equal(row.initial, row.rejected.length + row.qualified);
    for (const result of outcome.results) {
      assert.equal(result.drink, catalogById.get(result.drink.id));
      assert(result.reason && result.quality_reason && result.value_reason && result.suits && result.not_for);
      if (outcome.limit !== undefined) assert(result.estimated_total_price <= outcome.limit);
    }
    cases[index]({ input, outcome });
  });
});

test("open categories are not narrowed by saved or inferred favorites", () => {
  const memory = emptyMemory();
  memory.user_preferences.preferred_categories = ["啤酒"];
  memory.user_preferences.preferred_styles = ["ipa"];
  const { input } = parseDiscoveryRequest(nlpTestCases[0]);
  const outcome = analyzeRecommendations(applyMemory(input, memory));
  assert.equal(categories(outcome.results).size, 3);
});

test("an explicit whisky request remains strict with unknown budget and an empty pool reports why", () => {
  const whisky = parseDiscoveryRequest("明天请领导吃饭，只推荐威士忌，有面子一点。");
  assert.deepEqual(whisky.missing, []);
  const output = analyzeRecommendations(whisky.input);
  assert(output.results.length && output.results.every(isCategory("whisky")));
  const scarce = analyzeRecommendations(whisky.input, drinkCatalog.filter(drink => drink.category === "啤酒"));
  assert.deepEqual(scarce.results, []);
  assert(scarce.categories[0].rejected.every(item => item.reason === "品类不符或已排除"));
});

test("没有标点的换品类与改金额分别生效", () => {
  const {input} = parseDiscoveryConversation(["只要威士忌", "不要威士忌了换成金酒", "预算换成200"]);
  const {results} = analyzeRecommendations(input);
  assert.deepEqual(input.disliked_categories, ["威士忌"]);
  assert(results.length && results.every(({drink}) => drink.style === "gin" && drink.price_max <= 200));
});

test("不喜欢烟熏味的威士忌只排除风味，包含官方标注烟熏的调和款", () => {
  const {input} = parseDiscoveryRequest("不喜欢烟熏味的威士忌");
  const {results, categories} = analyzeRecommendations(input);
  assert(results.length && results.every(isCategory("whisky")));
  assert(results.every(({drink:d}) => !d.taste_profile.flavor_tags.some(t=>/烟熏|泥煤/.test(t))));
  assert(categories.flatMap(c => c.rejected).some(d => d.id === "walker-black" && d.reason === "口味或酒精感不符"));
});

test("不要太甜偏果香与酒精度低是不同的偏好", () => {
  const {input} = parseDiscoveryRequest("不要太甜偏果香，酒精度低一点");
  assert.deepEqual(input.excluded_flavors, ["甜"]);
  assert.deepEqual(input.taste_preference, ["果香"]);
  const {results} = analyzeRecommendations(input);
  assert(results.length && results.every(({drink:d}) => d.alcohol_percent <= 5 && d.taste_profile.sweetness !== "甜"));
});

test("手选条件在追问时保留，也允许明确清空或修正预算", () => {
  const options = [{budget:300, category:"威士忌", scene:"solo"}];
  const turns = ["想选一款酒","不喜欢泥煤"];
  const kept = parseDiscoveryConversation(turns, {}, options).input;
  assert.equal(kept.budget.max,300);
  assert.deepEqual(kept.preferred_categories,["威士忌"]);
  assert(kept.scenario_explicit);
  assert.equal(parseDiscoveryConversation(turns,{budget:null},options).input.natural_intent.budget,"unknown");
  assert.equal(parseDiscoveryConversation([...turns,"上限400"],{},options).input.budget.max,400);
});

test("目标价远超指定品类时不拿廉价款补位", () => {
  const {input} = parseDiscoveryRequest("给我选一款800元左右的啤酒");
  assert.deepEqual(analyzeRecommendations(input).results, []);
});

test("送长辈又要适中价位时，在适合送礼的候选中比较价格", () => {
  for (const index of [2,10]) {
    const {input}=parseDiscoveryRequest(nlpTestCases[index]);
    const {results}=analyzeRecommendations(input);
    assert.equal(categories(results).size,3);
    assert(results.some(isCategory("baijiu")));
    assert(results.every(({drink})=>passesSafeGate(drink,input) && drink.price_tier!=="luxury"));
    assert(results.every(({drink})=>drink.price_max <= 500), "当前酒库有三种体面且适中的选择");
  }
});
