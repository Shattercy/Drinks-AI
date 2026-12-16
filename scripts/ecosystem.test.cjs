require("./register-typescript.cjs");
const {test}=require("node:test"),assert=require("node:assert/strict");
const {drinkCatalog}=require("../lib/drink-catalog.ts");
const storage=require("../lib/ecosystem-storage.ts");
const {getPurchaseChoices}=require("../lib/purchase.ts");
const {classicRecipes}=require("../data/cocktails.ts");
const {findRecipes,baseForDrink,parseMixology,recipeAbv}=require("../lib/mixology.ts");
const {prepareMemoryRequest,recommendWithMemory,proposeMemory}=require("../lib/memory-recommendation.ts");
const {assistantContext,validateAssistantOutput,callDeepSeek}=require("../lib/assistant-service.ts");
const {parseDiscoveryRequest}=require("../lib/discovery-input.ts");
function browser(fn){const old=global.window;const data=new Map();global.window={localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}};try{fn(data);}finally{if(old===undefined)delete global.window;else global.window=old;}}
test("V4.2 keeps old records, notes and ratings separate from historical test feedback",()=>browser(data=>{
 const drink=drinkCatalog[0];
 const memory=storage.emptyMemory();
 memory.drinking_history=[{drink_id:drink.id,status:"want_to_try",notes:"",updated_at:""}];
 data.set("drink-guide-memory-v41",JSON.stringify(memory));
 data.set("user_test_sessions",JSON.stringify([{liked_drinks:[drinkCatalog[1].id]}]));
 const old=storage.readMemory();
 assert.equal(old.drinking_history.length,1);
 assert.equal(old.drinking_history[0].status,"want_to_try");
 assert.equal(storage.isExcluded(old.drinking_history[0]),false);
 storage.setDrinkStatus(drink.id,"want_to_try","送礼备选",4);
 assert.equal(storage.isExcluded(storage.readMemory().drinking_history[0]),false);
 storage.setDrinkStatus(drink.id,"liked");
 const entry=storage.readMemory().drinking_history[0];
 assert.equal(entry.notes,"送礼备选");
 assert.equal(entry.rating,4);
 assert.equal(storage.isExcluded(entry),false);
}));

test("V4.4.1 逐款和全局开关均可恢复，喝过与喜欢正常入选",()=>browser(()=>{
 const drink=drinkCatalog[0];
 const {input}=parseDiscoveryRequest("只要啤酒");
 const includes=()=>recommendWithMemory(input,storage.readMemory(),[drink]).length>0;
 assert(includes());
 for(const status of ["tried","liked","disliked"]){
  storage.setExclusionsEnabled(true);
  storage.setDrinkStatus(drink.id,status);
  assert.equal(includes(),status!=="disliked","默认只排除不喜欢");
  storage.setExclusionsEnabled(false);
  assert(includes(),"关闭排除后可再次推荐");
  storage.setExclusionsEnabled(true);
  const m=storage.readMemory();
  m.drinking_history[0].exclude_from_recommend=false;
  storage.saveMemory(m);
  assert(includes(),"明确恢复后不再排除");
  m.drinking_history[0].exclude_from_recommend=true;
  storage.saveMemory(m);
  assert(!includes(),"手动排除仍有效");
 }
 storage.setDrinkStatus(drink.id,"want_to_try");
 assert(includes());
}));

test("V4.2 specific base spirits match only compatible recipes and cover all classics",()=>{
 const {recipesForDrink,recipesForRequest}=require("../lib/mixology.ts");
 const ids=id=>recipesForDrink(drinkCatalog.find(d=>d.id===id)).map(r=>r.id).sort();
 assert.deepEqual(ids("jim-beam-white"),["old-fashioned","whiskey-sour"]);
 assert.deepEqual(ids("bulleit-rye"),["manhattan","old-fashioned"]);
 assert.deepEqual(ids("bacardi-superior"),["daiquiri","mojito"]);
 for(const id of ["beer-1664","walker-black","havana-club-7","myers-dark","breuil-calvados-fine","cointreau-original"]) assert.deepEqual(ids(id),[]);
 assert.deepEqual(recipesForRequest("我有啤酒和柠檬，能调什么"),[]);
 assert.equal(new Set(drinkCatalog.flatMap(d=>recipesForDrink(d).map(r=>r.id))).size,classicRecipes.length);
});

test("V4.3 retains all 183 legacy IDs and never links to platform homepages",()=>{
 assert.equal(new Set(drinkCatalog.map(d=>d.id)).size,drinkCatalog.length);
 const oldIds = drinkCatalog.slice(0,183).map(d=>d.id);
 assert.equal(require("node:crypto").createHash("sha256").update(JSON.stringify(oldIds)).digest("hex"),"f95bf9124a7ed96c935efce6ae8146b4587605d5deac19bb7b962d36c01f3bff");
 const additions = drinkCatalog.slice(183);
 assert(additions.filter(d=>d.category==="啤酒"&&d.country==="中国").length>=15);
 assert(additions.filter(d=>["威士忌","洋酒"].includes(d.category)).length>=12);
 assert(additions.every(d=>d.alcohol_percent>=0&&d.alcohol_percent<=100&&d.data_note&&d.volume_ml>0));
 const choices=getPurchaseChoices(drinkCatalog[0],{province:"云南",city:"昆明"});
 assert.deepEqual(choices.map(c=>c.channel.id),["taobao","jd"]);
 assert.equal(choices.filter(c=>c.href).length,2);assert(choices.every(c=>c.kind==="search" && !c.verified));
 const malicious={...drinkCatalog[0],purchase_options:[{channel_id:"waima",product_url:"javascript:alert(1)",verification_status:"verified",last_verified_at:"2026-11-24",link_type:"product"}]};
 assert.equal(getPurchaseChoices(malicious,{province:"",city:""}).find(c=>c.channel.id==="waima"),undefined);
});
test("TEST A: favorite beers -> constrained recommendations -> reviewed purchase choices",()=>{
 const input=parseDiscoveryRequest("我平时喜欢1664和福佳，想找一款50元以内更有意思的小麦啤酒").input;
 const results=recommendWithMemory(input,storage.emptyMemory());assert(results.length);
 for(const r of results){assert.equal(r.drink.category,"啤酒");assert(r.drink.price_max<=50);assert.equal(getPurchaseChoices(r.drink,{province:"",city:""}).filter(c=>c.href).length,2);}
});
test("13 classic recipes have complete amounts, steps and source references",()=>{
 assert.equal(classicRecipes.length,13);
 assert.equal(new Set(classicRecipes.map(r=>r.id)).size,13);
 for(const r of classicRecipes){assert(r.source.startsWith("https://"));assert(r.ingredients.every(i=>i.name&&i.amount));assert(r.steps.length);assert.equal(r.kind,"classic");}
});
test("TEST B: gin lime tonic yields a feasible gin and tonic, linked gin sets base",()=>{
 const parsed=parseMixology("我有一瓶金酒、青柠和汤力水");assert.equal(parsed.base,"金酒");
 const result=findRecipes(parsed.base,"清爽",parsed.ingredients);assert.equal(result[0].recipe.id,"gin-tonic");assert.equal(result[0].missing.length,0);
 assert.equal(baseForDrink(drinkCatalog.find(d=>d.style==="gin")),"金酒");
});
test("ABV is withheld for incomplete measurements; exact known composition computes correctly",()=>{
 assert.equal(recipeAbv(classicRecipes[0]),null);
 assert.equal(recipeAbv({...classicRecipes[0],ingredients:[{name:"基酒",amount:"50ml",ml:50,abv:40},{name:"水",amount:"100ml",ml:100,abv:0}]}),13.3);
});
test("TEST C: persisted whisky history excludes previously tried products after reload",()=>browser(()=>{
 const m=storage.emptyMemory();m.user_preferences={...m.user_preferences,preferred_categories:["威士忌"],budget_range:{min:0,max:500},experience_level:"expert"};
 const first=prepareMemoryRequest("找没喝过的威士忌",m);first.input.mode="discovery";
 const before=recommendWithMemory(first.input,m);assert(before.length);
 m.drinking_history=before.map(r=>({drink_id:r.drink.id,drink_name:r.drink.name,status:"tried",notes:"",updated_at:"2026-11-24"}));
 assert(storage.saveMemory(m));const loaded=storage.readMemory();const parsed=prepareMemoryRequest("找没喝过的威士忌",loaded);parsed.input.mode="discovery";
 const after=recommendWithMemory(parsed.input,loaded);assert(after.length);assert(after.every(r=>!before.some(b=>b.drink.id===r.drink.id)));
}));
test("memory proposals are drafts; disliked sweetness and high bitterness restrict recommendations",()=>browser(()=>{
 const draft=proposeMemory("我比较喜欢IPA，酒花香明显但苦味不要太重。我不喜欢太甜的啤酒。");
 assert(draft.user_preferences.disliked_taste_tags.includes("高苦"));assert(draft.user_preferences.disliked_taste_tags.includes("甜"));
 assert.equal(storage.readMemory().user_preferences.preferred_categories.length,0);
 const input=parseDiscoveryRequest("50元以内IPA").input;
 for(const r of recommendWithMemory(input,draft)){assert.notEqual(r.drink.taste_profile.sweetness,"甜");assert.notEqual(r.drink.taste_profile.bitterness,"高");}
}));
test("same journey session joins purchase/recipe/memory events; clicks do not imply orders",()=>browser(()=>{
 const id=storage.currentSession();storage.recordEvent("purchase_channel_clicked",{drink_id:drinkCatalog[0].id,channel_id:"waima"});storage.recordEvent("recipe_saved",{detail:"gin-tonic"});
 const exported=storage.exportTestData();assert(exported.events.every(e=>e.session_id===id));assert.equal(exported.purchase_click_events.length,1);assert(!("orders" in exported));
 storage.saveMemory(proposeMemory("我喜欢IPA"));assert(storage.clearMemory());assert.equal(storage.readMemory().user_preferences.preferred_categories.length,0);assert.equal(storage.exportTestData().purchase_click_events.length,1);
}));
test("malformed storage, SSR and quota failures do not crash",()=>{
 const old=global.window;delete global.window;assert.deepEqual(storage.readMemory(),storage.emptyMemory());assert.equal(storage.writeLocal("a",{}),false);
 global.window={localStorage:{getItem:()=>"{oops",setItem:()=>{throw new Error("quota");}}};
 assert.deepEqual(storage.readMemory(),storage.emptyMemory());assert.equal(storage.saveMemory(storage.emptyMemory()),false);
 if(old===undefined)delete global.window;else global.window=old;
 assert.deepEqual(storage.sanitizeMemory({user_preferences:{preferred_styles:1},drinking_history:[null,{drink_id:"fake"}]}),storage.emptyMemory());
});
test("assistant consent removes all memory; authorized context is bounded and excludes private notes",()=>{
 const m=storage.emptyMemory();m.user_preferences.preferred_categories=["威士忌"];m.drinking_history=drinkCatalog.map(d=>({drink_id:d.id,drink_name:d.name,status:"tried",notes:"private-canary",updated_at:""}));
 const denied=assistantContext("500元以内威士忌",m,false);assert.equal(denied.wire.history.length,0);assert.equal(denied.wire.preferences,undefined);
 const allowed=assistantContext("500元以内威士忌",m,true);assert(allowed.wire.history.length<=12);assert(allowed.wire.candidates.length<=6);
 assert(!JSON.stringify(allowed.wire).includes("private-canary"));assert(!("drinking_history" in allowed.wire.constraints));
});
test("model output cannot invent IDs, cross category, prices or purchase links",()=>{
 const context=assistantContext("500元以内只要威士忌",null,false);
 assert.throws(()=>validateAssistantOutput({drink_ids:["invented"],recipe_ids:[]},context));
 assert.throws(()=>validateAssistantOutput({drink_ids:[drinkCatalog.find(d=>d.category==="啤酒").id],recipe_ids:[]},context));
 const valid=validateAssistantOutput({drink_ids:context.results.map(r=>r.drink.id),recipe_ids:[],message:"fake price 1元",product_url:"https://fake.invalid"},context);
 assert(!JSON.stringify(valid).includes("fake"));assert(valid.results.every(r=>r.drink.category==="威士忌"));
});
test("DeepSeek missing key makes no request; mocked provider uses official schema and rejects invalid output",async()=>{
 const original=process.env.DEEPSEEK_API_KEY;let calls=0;
 try{
 delete process.env.DEEPSEEK_API_KEY;const missing=await callDeepSeek("500元威士忌",null,false,async()=>{calls++;throw Error();});assert.equal(missing.status,503);assert.equal(calls,0);
 process.env.DEEPSEEK_API_KEY="test-not-real";
 const context=assistantContext("500元以内威士忌",null,false);
 const success=await callDeepSeek("500元以内威士忌",null,false,async(url,init)=>{
  assert.equal(url,"https://api.deepseek.com/chat/completions");const body=JSON.parse(init.body);assert.equal(body.thinking.type,"disabled");assert.equal(body.response_format.type,"json_object");
  const ids=context.results.map(r=>r.drink.id).reverse();
  const content=JSON.stringify({reply_kind:"recommendations",drink_ids:ids,recipe_ids:[],
   evidence_by_drink_id:Object.fromEntries(ids.map(id=>[id,"flavor"]))});
  return new Response(JSON.stringify({model:"upstream-test-model",usage:{prompt_tokens:100,completion_tokens:45,total_tokens:145},
   choices:[{finish_reason:"stop",message:{content}}]}),{status:200});
 });assert.equal(success.status,200);assert.equal(success.body.provider,"deepseek");
 assert.equal(success.body.model,"upstream-test-model");assert.equal(success.body.live,true);
 assert(success.body.duration_ms>=0);assert.equal(success.body.usage.total_tokens,145);
 // V4.3.1: the mock deliberately reverses IDs above. Neither returned list may inherit that order.
 assert.deepEqual(success.body.drink_ids,context.results.map(r=>r.drink.id));
 assert.deepEqual(success.body.recommendations.map(r=>r.drink_id),context.results.map(r=>r.drink.id));
 const invalid=await callDeepSeek("500元威士忌",null,false,async()=>new Response(JSON.stringify({choices:[{finish_reason:"stop",message:{content:'{"drink_ids":["fake"],"recipe_ids":[]}'}}]})));assert.equal(invalid.status,502);
 assert.equal(invalid.body.live,undefined);
 }finally{if(original===undefined)delete process.env.DEEPSEEK_API_KEY;else process.env.DEEPSEEK_API_KEY=original;}
});

test("assistant bounds short history and carries IPA, budget and bitterness into follow-up",()=>{
 const earlier=Array.from({length:7},()=>({question:"之前喝过拉格。",private_note:"do-not-send"}));
 const first={question:"我喜欢IPA，但不喜欢苦味太重的。"};
 const second={question:"有没有酒花香明显、苦度低一点的？"};
 const context=assistantContext("预算50元以内",null,false,[...earlier,first,second]);
 assert.equal(context.wire.recent_turns.length,6);
 assert.deepEqual(context.parsed.input.preferred_subcategories,["ipa"]);
 assert.equal(context.parsed.input.budget.max,50);
 assert(context.wire.constraints.taste.low_bitterness);
 assert(!JSON.stringify(context.wire).includes("do-not-send"));
 assert(context.results.every(({drink})=>drink.style==="ipa"&&drink.taste_profile.bitterness!=="高"&&drink.price_max<=50));
});

test("assistant shortlist respects wheat, budget, sweetness and existing V4 roles",()=>{
 const context=assistantContext("我平时喜欢1664和福佳，想找三款50元以内的小麦啤酒，不要太甜。",null,false);
 assert.deepEqual(context.results.map(r=>r.recommendation_type),["safe_choice","best_value","hidden_gem"]);
 assert(context.results.every(({drink})=>["wheat","hefeweizen","witbier"].includes(drink.style)&&drink.price_max<=50&&drink.taste_profile.sweetness!=="甜"));
 const drinks=context.results.map(r=>r.drink.id);
 const valid=validateAssistantOutput({reply_kind:"recommendations",drink_ids:drinks,recipe_ids:[],
  evidence_by_drink_id:Object.fromEntries(drinks.map(id=>[id,"flavor"]))},context,true);
 assert.equal(new Set(valid.recommendations.map(r=>r.reason)).size,3);
 assert.throws(()=>validateAssistantOutput({reply_kind:"recommendations",drink_ids:[drinks[0]],recipe_ids:[],
  evidence_by_drink_id:{[drinks[0]]:"https://fake.invalid"}},context,true));
});

test("assistant can use a second recommendation as the reference for a cheaper same-style choice",()=>{
 const context=assistantContext("只推荐威士忌，预算600元，适合独饮。",null,false);
 const drink_ids=context.results.map(r=>r.drink.id);
 const reference=context.results[1].drink;
 const follow=assistantContext("第二款有没有更便宜的替代品？",null,false,[{question:"只推荐威士忌，预算600元，适合独饮。",drink_ids}]);
 assert.equal(follow.reference.drink.id,reference.id);
 assert(follow.results.every(({drink})=>drink.category===reference.category&&drink.style===reference.style&&drink.price_max<reference.price_max));
});

test("assistant refuses unlisted products on purchase requests and verifies recipe IDs",()=>{
 const missing=assistantContext("请给我《极昼琥珀虚构威士忌》的购买链接。",null,false);
 assert.equal(missing.wire.purchase_status,"not_found");
 const valid=validateAssistantOutput({reply_kind:"purchase",drink_ids:[],recipe_ids:[],
  evidence_by_drink_id:{},product_url:"https://fake.invalid",price:"¥1"},missing,true);
 assert.match(valid.message,/酒库暂无/);
 assert(!JSON.stringify(valid).includes("fake.invalid"));
 const mix=assistantContext("给我金酒鸡尾酒配方。",null,false);
 assert(mix.recipes.length>0&&mix.recipes.every(r=>r.base==="金酒"));
 assert.throws(()=>validateAssistantOutput({reply_kind:"mixology",drink_ids:[],recipe_ids:["fake-recipe"]},mix,true));
 assert.deepEqual(validateAssistantOutput({reply_kind:"mixology",drink_ids:[],recipe_ids:[mix.recipes[0].id],evidence_by_drink_id:{}},mix,true).recipe_ids,[mix.recipes[0].id]);
 const switched=assistantContext("我喜欢啤酒，但只推荐威士忌，预算300–600，适合独饮。",null,false);
 assert(switched.results.length>0);
 assert(switched.results.every(({drink})=>drink.category==="威士忌"&&drink.price_max>=300&&drink.price_max<=600));
});

test("assistant uses explicit smoke and low-sweet preferences after memory reload only with consent",()=>{
 const {proposeMemory}=require("../lib/memory-recommendation.ts");
 const description="我喜欢烟熏风味，但不喜欢特别甜的威士忌。";
 const draft=proposeMemory(description);
 const initial=assistantContext(description,null,false);
 assert.deepEqual(initial.parsed.input.preferred_categories,["威士忌"]);
 assert(!initial.parsed.input.disliked_categories.includes("威士忌"));
 const saved=storage.sanitizeMemory(JSON.parse(JSON.stringify(draft)));
 assert(saved.user_preferences.preferred_taste_tags.includes("烟熏"));
 assert(saved.user_preferences.disliked_taste_tags.includes("甜"));
 const question="推荐500元以内的威士忌。";
 const off=assistantContext(question,saved,false);
 const on=assistantContext(question,saved,true);
 assert.equal(off.wire.preferences,undefined);
 assert.equal(off.memoryUsed,false);
 assert.equal(on.memoryUsed,true);
 assert(on.results.some(r=>r.drink.taste_profile.flavor_tags.includes("烟熏")));
 assert(on.results.every(r=>r.drink.taste_profile.sweetness!=="甜"));
});

test("V4.2 assistant keeps general discussion free of product, budget and saved history prompts", () => {
  const memory = proposeMemory("我喜欢烟熏风味，预算500。");
  for (const question of ["你好", "威士忌里面的泥煤味是什么意思？", "能给我讲讲果香吗？", "IPA和小麦有什么区别？"]) {
    const context = assistantContext(question, memory, true);
    assert(context.discussion);
    assert.deepEqual(context.parsed.missing, []);
    assert.deepEqual(context.results, []);
    assert.deepEqual(context.wire.history, []);
    assert.equal(context.wire.preferences, undefined);
    assert.equal(context.memoryUsed, false);
    const output = { reply_kind: "chat", answer: "这是一段来自模型的解释。", drink_ids: [], recipe_ids: [], evidence_by_drink_id: {} };
    assert.equal(validateAssistantOutput(output, context, true).message, output.answer);
    for (const answer of ["", "https://fake.invalid", "假酒卖9元", "假的￥３００", drinkCatalog[0].name]) {
      assert.throws(() => validateAssistantOutput({ ...output, answer }, context, true));
    }
    assert.throws(() => validateAssistantOutput({ ...output, drink_ids: [drinkCatalog[0].id] }, context, true));
  }
});

test("V4.2 assistant selects verified comparison facts and follows a previous result by position", () => {
  const context = assistantContext("1664 和福佳喝起来有什么区别？", null, false);
  const output = { reply_kind: "discussion", focus: "taste", drink_ids: [], recipe_ids: [], evidence_by_drink_id: {}, answer: "虚构价格" };
  assert.equal(context.subjects.length, 2);
  const { message } = validateAssistantOutput(output, context, true);
  for (const drink of context.subjects) {
    assert(message.includes(drink.name));
    assert(message.includes(drink.taste_profile.flavor_tags[0]));
  }
  assert(!message.includes("虚构"));
  assert.throws(() => validateAssistantOutput({ ...output, focus: "https://fake.invalid" }, context, true));
  const second = assistantContext("第二款多少钱？", null, false, [{ question: "选两款白啤", drink_ids: ["beer-hoegaarden", "beer-1664"] }]);
  const price = validateAssistantOutput({ ...output, focus: "price" }, second, true);
  const drink = drinkCatalog.find(item => item.id === "beer-1664");
  assert(price.message.includes(drink.name));
  assert(price.message.includes("¥" + drink.price_min + "–" + drink.price_max));
  assert(!price.message.includes("福佳"));
});

test("V4.2 assistant merges selection turns and bounds recent answers without inheriting knowledge topics", () => {
  const turns = [
    { question: "我不喜欢白酒。" },
    { question: "威士忌里面的泥煤味是什么意思？", answer: "烟熏气息".repeat(99), notes: "private" },
    { question: "上限300。" },
  ];
  const context = assistantContext("除了白酒都行，我想睡前小酌吃夜宵。", null, false, turns);
  assert.equal(context.parsed.input.budget.max, 300);
  assert.equal(context.parsed.input.scene.occasion, "solo");
  assert.equal(context.parsed.input.scene.timing, "late_night");
  assert(!context.parsed.input.preferred_categories?.length);
  assert(!context.parsed.input.taste_preference.includes("泥煤"));
  assert.deepEqual(context.parsed.input.disliked_categories, ["白酒"]);
  assert(context.wire.recent_turns[1].answer.length <= 240);
  assert(!JSON.stringify(context.wire).includes("private"));
  assert(context.results.length);
  assert(context.results.every(({ drink }) => drink.category !== "白酒" && drink.price_max <= 300));
  const updated = assistantContext("改成300以内。", null, false, [{ question: "预算500。" }, { question: "想找威士忌。" }]);
  assert(updated.results.length);
  assert(updated.results.every(({ drink }) => drink.category === "威士忌" && drink.price_max <= 300));
});

test("V4.2 assistant distinguishes feasible recipes from incompatible ingredients and names no substitute", () => {
  const context = assistantContext("还有汤力水、青柠，能做什么？", null, false, [{ question: "家里有金酒。" }]);
  assert.deepEqual(context.recipes.map(recipe => recipe.id), ["gin-tonic"]);
  const beer = assistantContext("有啤酒和柠檬，能调什么？", null, false, [{ question: "家里有金酒。" }]);
  assert.deepEqual(beer.recipes, []);
  assert.deepEqual(beer.results, []);
  const output = { reply_kind: "no_match", drink_ids: [], recipe_ids: [], evidence_by_drink_id: {} };
  assert.match(validateAssistantOutput(output, beer, true).message, /配方/);
});

test("V4.2 assistant offers one direction question for a vague request and never treats unknown budget as zero", () => {
  const context = assistantContext("我想喝酒，推荐一下", null, false);
  const output = { reply_kind: "need_details", drink_ids: [], recipe_ids: [], evidence_by_drink_id: {} };
  const reply = validateAssistantOutput(output, context, true);
  assert.equal(reply.message.split("？").length, 2);
  assert(!reply.message.includes("预算"));
  const follow = assistantContext("我想喝贵的啤酒", null, false, [{ question: "我想喝酒，推荐一下" }]);
  assert(!follow.parsed.missing.length);
  assert.equal(follow.wire.constraints.budget, undefined);
  assert(follow.results.length);
  assert(follow.results.every(({ drink }) => drink.category === "啤酒"));
});
