require("./register-typescript.cjs");
const {test}=require("node:test"),assert=require("node:assert/strict");
const {drinkCatalog,categoryCode}=require("../lib/drink-catalog.ts");
const {recommendDrinks,passesSafeGate,passesPriceTierGate,purchaseEstimate,peopleCount}=require("../lib/decision-recommendation.ts");
const {parseDiscoveryRequest}=require("../lib/discovery-input.ts");
const {parseCategoryIntent}=require("../lib/category-intent.ts");
const {inferPreference}=require("../lib/preference-inference.ts");
const {validateDrinks,libraryCoverage}=require("../lib/validate-drinks.ts");
const {discoveryTestCases}=require("../data/discovery-test-cases.ts");
const {recommendationTestCases}=require("../data/recommendation-test-cases.ts");
const run=(text,overrides)=>recommendDrinks(parseDiscoveryRequest(text,overrides).input);
test("curated library validates, >150 products, all 21 beer styles, >50 relation groups",()=>{
 assert.deepEqual(validateDrinks(drinkCatalog),[]);
 const c=libraryCoverage(drinkCatalog);assert(c.total>=150);assert.equal(c.missing_required_beer_styles.length,0);assert(c.relation_groups>=50);
});
test("CASE A / B: budget and formal gates cannot be bypassed by taste",()=>{
 for(const tc of discoveryTestCases.slice(0,2)){
  const result=recommendDrinks(tc.input),safe=result.find(r=>r.recommendation_type==="safe_choice");
  assert(safe);assert(passesSafeGate(safe.drink,tc.input));
  for(const r of result){assert(passesPriceTierGate(r.drink,tc.input));assert(r.estimated_total_price<=tc.input.budget.max);assert(r.drink.price_max>=tc.input.budget.max*.4);assert.notEqual(r.drink.style,"industrial_lager");}
 }
});
test("CASE C total budget respects exact headcount",()=>{
 const input=discoveryTestCases[2].input,results=recommendDrinks(input);assert(results.length>=2);
 for(const r of results){assert.equal(categoryCode(r.drink.category),"beer");assert(r.estimated_total_price<=300);assert.equal(r.estimated_total_price,r.suggested_quantity*r.drink.price_max);}
 assert.equal(input.people,"6");assert.equal(peopleCount("5-8"),8);assert.equal(peopleCount("8+"),9);
});
test("CASE D explicit value permission permits cheaper bottles",()=>{
 const input=discoveryTestCases[3].input;assert(input.value_override);
 const results=recommendDrinks(input);assert(results.length>=2);assert(results.some(r=>r.drink.price_max<100));
 const formal={...input,scene:{occasion:"gift",people:"1"}};
 const cheap=drinkCatalog.find(d=>d.id==="beer-tsingtao-1903");
 assert(passesPriceTierGate(cheap,formal));
 assert(!passesPriceTierGate(cheap,{...formal,purpose:"gift",value_override:false}));
 assert(!passesSafeGate(cheap,formal)); // value exception does not waive safe gift suitability
});
test("1664/Hoegaarden aliases infer a real temporary profile",()=>{
 const p=inferPreference(["1664","Hoegaarden"]);
 assert.equal(p.matched_drinks.length,2);assert.equal(p.profile.bitterness,"低");assert.equal(p.profile.fruitiness,"高");assert.equal(p.profile.body,"轻盈");assert(p.easy_drinking>=80);
 const results=recommendDrinks(discoveryTestCases[4].input),gem=results.find(r=>r.recommendation_type==="hidden_gem");
 assert(gem);for(const r of results)assert.equal(categoryCode(r.drink.category),"beer");
 assert(["witbier","hefeweizen","wheat"].includes(gem.drink.style));
 assert(!["beer-1664","beer-hoegaarden"].includes(gem.drink.id));assert(gem.familiar_drinks.length>0);
});
test("only whisky applies to every role and alternative",()=>{
 const results=recommendDrinks(discoveryTestCases[5].input);assert.equal(results.length,3);
 for(const r of results){assert.equal(categoryCode(r.drink.category),"whisky");if(r.alternative)assert.equal(categoryCode(r.alternative.category),"whisky");}
});
test("only IPA is a style gate, not substring matching",()=>{
 const results=recommendDrinks(discoveryTestCases[6].input);assert.equal(results.length,3);
 for(const r of results){assert.equal(r.drink.style,"ipa");if(r.alternative)assert.equal(r.alternative.style,"ipa");}
});
test("substyle alone constrains manual playground input",()=>{
 const input={...discoveryTestCases[5].input,preferred_categories:undefined,preferred_subcategories:["ipa"]};
 assert(recommendDrinks(input).every(r=>r.drink.style==="ipa"));
});
test("negations and explicit latest request beat prior history",()=>{
 assert.deepEqual(parseCategoryIntent("不要啤酒，只要威士忌").preferred_categories,["威士忌"]);
 assert.deepEqual(parseCategoryIntent("平时喝啤酒，这次只要威士忌").preferred_categories,["威士忌"]);
 const input=parseDiscoveryRequest("预算500，我不喜欢1664和福佳，只要威士忌").input;
 assert.equal(input.liked_drinks.length,0);assert(input.disliked_drinks.includes("beer-1664"));
 assert(recommendDrinks(input).every(r=>categoryCode(r.drink.category)==="whisky"));
});
test("natural language examples parse without converting 1664 to a budget",()=>{
 const a=parseDiscoveryRequest("200元左右的小麦啤酒");assert.equal(a.input.budget.max,200);assert.equal(a.missing.length,0);assert.deepEqual(a.input.preferred_subcategories,["小麦"]);
 const b=parseDiscoveryRequest("500左右想找一瓶不那么大众的威士忌");assert.equal(b.input.mode,"discovery");assert.equal(b.input.budget.max,500);assert.equal(b.missing.length,0);
 const c=parseDiscoveryRequest("我平时喝1664和福佳，想找类似但更有意思的");assert.equal(c.missing.length,0);assert.equal(c.input.natural_intent.budget,"unknown");assert.equal(c.inferred.matched_drinks.length,2);
});
test("manual correction takes precedence; blank fields ask only essential questions",()=>{
 const parsed=parseDiscoveryRequest("预算500，只要威士忌",{budget:200,category:"啤酒"});assert.equal(parsed.input.budget.max,200);assert.deepEqual(parsed.input.preferred_categories,["啤酒"]);
 assert.deepEqual(parseDiscoveryRequest("预算300").missing,[]);
 assert.deepEqual(parseDiscoveryRequest("我想喝酒，推荐一下").missing,["direction"]);
 assert(parseDiscoveryRequest("总预算300聚会").missing.includes("people"));
});
test("invalid and insufficient budgets return empty, never fallback outside constraints",()=>{
 const input=discoveryTestCases[5].input;
 for(const n of [-1,0,NaN,1])assert.deepEqual(recommendDrinks({...input,budget:{max:n,currency:"CNY"}}),[]);
 assert.deepEqual(recommendDrinks({...input,budget:{min:600,max:500,currency:"CNY"}}),[]);
});
test("gem must meet gates and cannot be a forced third result",()=>{
 const input=discoveryTestCases[4].input;
 const lowValue=drinkCatalog.filter(d=>d.category==="啤酒").slice(0,4).map(d=>({...d,value_score:10,rarity_score:99,surprise_score:99}));
 assert(!recommendDrinks(input,lowValue).some(r=>r.recommendation_type==="hidden_gem"));
 const wrongTaste=drinkCatalog.filter(d=>d.style==="ipa").map(d=>({...d,value_score:99,rarity_score:99,surprise_score:99}));
 assert(!recommendDrinks({...input,taste_preference:["果香","甜润"]},wrongTaste).some(r=>r.recommendation_type==="hidden_gem"));
});
test("disliked drink and brand excluded from every role",()=>{
 const input={...discoveryTestCases[5].input,disliked_brands:["格兰多纳"],disliked_drinks:["格兰菲迪12"]};
 assert(recommendDrinks(input).every(r=>!r.drink.brand.includes("格兰多纳")&&r.drink.id!=="glenfiddich-12"));
});
test("recognized products are not mislabeled as new hidden gems",()=>{
 const all=drinkCatalog.map(d=>d.id),input={...discoveryTestCases[5].input,drinking_history:all};
 assert(!recommendDrinks(input).some(r=>r.recommendation_type==="hidden_gem"));
});
test("all legacy and V4 cases obey budget, unique slots, finite debug, alternatives",()=>{
 for(const tc of [...recommendationTestCases,...discoveryTestCases]){
  const results=recommendDrinks(tc.input),limit=tc.input.budget_type==="total"?tc.input.total_budget??tc.input.budget.max:tc.input.budget.max;
  assert.equal(new Set(results.map(r=>r.drink.id)).size,results.length,tc.id);
  for(const r of results){
   assert(r.estimated_total_price<=limit,tc.id);assert(Number.isFinite(r.score));assert(Object.values(r.debug).every(Number.isFinite));
   if(r.alternative)assert(purchaseEstimate(r.alternative,tc.input).total<=limit,tc.id);
  }
 }
});
test("browser-only session helpers tolerate SSR and corrupt/quota-restricted storage",()=>{
 const {readSessions,saveSession}=require("../lib/user-test-storage.ts");assert.deepEqual(readSessions(),[]);
 global.window={};global.localStorage={getItem:()=>"{broken",setItem:()=>{throw new Error("quota");}};
 assert.deepEqual(readSessions(),[]);assert.equal(saveSession({session_id:"test",number_of_questions:0}),false);
 delete global.window;delete global.localStorage;
});

test("brand constraints, negatives and cleared overrides remain explicit",()=>{
 const branded=parseDiscoveryRequest("预算500，想找格兰菲迪威士忌").input;
 assert(branded.preferred_brands?.some(b=>b.includes("格兰菲迪")));
 assert(recommendDrinks(branded).every(r=>r.drink.brand.includes("格兰菲迪")));
 const notIPA=parseDiscoveryRequest("预算100，不要IPA，想找小麦啤酒").input;
 assert(notIPA.disliked_subcategories.includes("ipa"));
 const result=recommendDrinks(notIPA);assert(result.length>0);
 assert(result.every(r=>["wheat","witbier","hefeweizen"].includes(r.drink.style)));
 const cleared=parseDiscoveryRequest("预算800，送礼，只要威士忌",{scene:"none",category:"any"});
 assert.equal(cleared.input.scenario_explicit,false);assert.deepEqual(cleared.input.preferred_categories,[]);
});
test("discovery makes a genuine ranking change, while keeping the same hard constraints",()=>{
 const input=discoveryTestCases[3].input;
 const normal=recommendDrinks({...input,mode:"normal"}),discovery=recommendDrinks({...input,mode:"discovery"});
 assert(normal.length>0&&discovery.length>0);
 assert.notDeepEqual(normal.map(r=>r.drink.id),discovery.map(r=>r.drink.id));
 assert(discovery.every(r=>categoryCode(r.drink.category)==="beer"));
});
test("explicit switch from familiar beer to whisky does not import incompatible beer tastes",()=>{
 const input=parseDiscoveryRequest("预算500，我平时喝1664，这次只要威士忌，发现宝藏").input;
 const result=recommendDrinks(input);assert.equal(result.length,3);
 assert(result.every(r=>categoryCode(r.drink.category)==="whisky"));
});
