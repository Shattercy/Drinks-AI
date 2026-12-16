require("./register-typescript.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const catalog = require("../lib/drink-catalog.ts");
const { drinkCatalog, matchesStyle } = catalog;
const { evaluateDiscovery } = require("../lib/nlp-regression.ts");
const { assistantContext, callDeepSeek, validateAssistantOutput } = require("../lib/assistant-service.ts");
const { getPurchaseChoices } = require("../lib/purchase.ts");
const { classicRecipes } = require("../data/cocktails.ts");
const memory = require("../lib/ecosystem-storage.ts");

const cases = require("../data/nlp-regression.ts").v43Cases.map(item=>item.turns[0]);
const rows = (...turns)=>{
  const { parsed, outcome } = evaluateDiscovery(turns);
  assert.deepEqual(parsed.missing,[]);
  const { results } = outcome;
  return {input:parsed.input,results,drinks:results.map(r=>r.drink),outcome};
};
const quantile = (d,p)=>{
  const prices = drinkCatalog.filter(x=>x.category===d.category).map(x=>x.price_max).sort((a,b)=>a-b);
  return prices[Math.floor((prices.length-1)*p)];
};
const smoke = d=>d.taste_profile.flavor_tags.some(t=>/烟熏|泥煤/.test(t)) || /peat|smok/.test(d.style);

for(const [i,q] of cases.entries()) test("V4.3 自然语言 "+(i+1)+" "+q,()=>{
  const {input,results,drinks,outcome}=rows(q);
  const intent=input.natural_intent;
  assert(results.length>0 && results.length<=3);
  assert.equal(outcome.categories.reduce((n,c)=>n+c.initial,0),218);
  for(const r of results){
    const d=r.drink;
    assert.strictEqual(d,drinkCatalog.find(item=>item.id===d.id));
    assert(d.price_min>0 && d.price_max>=d.price_min && d.category && d.taste_profile.flavor_tags.length);
    assert(r.price_position.includes(d.category) && r.price_position.includes("第"));
    assert(!input.disliked_categories?.includes(d.category));
    if (input.preferred_categories?.length) assert(input.preferred_categories.includes(d.category));
    if (input.preferred_subcategories?.length) assert(input.preferred_subcategories.some(s=>matchesStyle(d,s)));
    if(input.excluded_flavors.includes("烟熏")) assert(!smoke(d));
    if(outcome.limit) assert((input.budget_type==="per_item"?d.price_max:r.estimated_total_price)<=outcome.limit);
    switch(i){
      case 0: assert(intent.price==="step_up" && d.category==="啤酒" && d.price_max>=quantile(d,.60) && d.price_max<=quantile(d,.85));break;
      case 1: assert(intent.price==="most_expensive" && d.category==="威士忌");break;
      case 2: assert(intent.price==="premium" && input.budget.max===9999 && d.category==="威士忌" && d.price_max>=quantile(d,.89));break;
      case 3: assert(input.disliked_categories.includes("白酒") && input.taste_preference.includes("花香") && d.taste_profile.flavor_tags.includes("花香"));break;
      case 4: assert(input.excluded_flavors.includes("烟熏") && intent.price==="high_end" && d.category==="威士忌" && d.price_max>=quantile(d,.8));break;
      case 5: assert(input.liked_drinks.includes("beer-1664") && matchesStyle(d,"小麦") && d.id!=="beer-1664");break;
      case 6: assert(input.disliked_categories.includes("威士忌") && d.style==="gin");break;
      case 7: assert(input.budget_type==="total" && input.quantity===2 && r.estimated_total_price===d.price_max*2 && r.estimated_total_price<=300);break;
      case 8: assert(input.budget_type==="per_item" && intent.target_price===200 && intent.price==="economical" && d.price_max>=150 && d.price_max<=230);break;
      case 9: assert(input.scene.occasion==="gift" && input.niche==="distinct" && d.rarity_score>=45 && d.surprise_score>=60 && d.gift_score>=70 && (r.recommendation_type!=="hidden_gem" || (d.rarity_score>=55 && d.surprise_score>=65 && d.value_score>=78)));break;
    }
  }
  if(i===1) assert.deepEqual(drinks.map(d=>d.price_max),drinkCatalog.filter(d=>d.category==="威士忌").map(d=>d.price_max).sort((a,b)=>b-a).slice(0,3));
  console.log("CASE",i+1,JSON.stringify({category:input.preferred_categories,style:input.preferred_subcategories,exclude:input.disliked_categories,
    taste:input.taste_preference,avoid:input.excluded_flavors,price:intent.price,limit:outcome.limit,target:intent.target_price,basis:input.budget_type,
    results:results.map(({drink:d,estimated_total_price})=>[d.id,d.name,d.category,d.style,d.price_min,d.price_max,d.taste_profile.flavor_tags,estimated_total_price])}));
});

test("V4.3 上限、目标、性价比和价格分位独立",()=>{
  const expected=["economical","value","step_up","premium","high_end","top","most_expensive"];
  ["便宜","性价比高","贵一点","贵","高端","顶级","最贵"].forEach((term,i)=>{
    const {input,drinks}=rows("想喝"+term+"的威士忌");
    assert.equal(input.natural_intent.price,expected[i]); assert(drinks.length);
  });
  assert.equal(rows("预算9999的威士忌").input.natural_intent.price,"neutral");
  const {drinks,input}=rows("每瓶200左右，上限205");
  assert.equal(input.natural_intent.target_price,200);
  assert(drinks.length && drinks.every(d=>d.price_max<=205 && d.price_max>=150));
});
test("V4.3 否定硬过滤覆盖主结果和替代项，零候选不得放宽",()=>{
  for(const [q,ok] of [["不要白酒",d=>d.category!=="白酒"],["不喜欢白酒",d=>d.category!=="白酒"],
    ["除了白酒都行",d=>d.category!=="白酒"],["不要威士忌",d=>d.category!=="威士忌"],["不要烟熏味",d=>!smoke(d)],
    ["只要啤酒",d=>d.category==="啤酒"],["只要IPA",d=>d.style==="ipa"]]){
    const {results}=rows(q);
    assert(results.length && results.every(r=>ok(r.drink)&&(!r.alternative || ok(r.alternative))));
  }
  for(const q of ["只要威士忌，不要威士忌","只要IPA，预算1元以内","只要啤酒，除了啤酒都行"]){
    assert.deepEqual(rows(q).drinks,[]);
  }
});
test("V4.3 逐轮重算金额、价格偏好、风味、品类、排除及数量",()=>{
  const initial="只要威士忌，预算600";
  const revised=rows(initial,"上限300");
  assert(revised.drinks.length && revised.drinks.every(d=>d.price_max<=300 && d.category==="威士忌"));
  const costly=rows(initial,"只看最贵的");
  assert.equal(costly.drinks[0].price_max,Math.max(...drinkCatalog.filter(d=>d.category==="威士忌"&&d.price_max<=600).map(d=>d.price_max)));
  assert.notDeepEqual(costly.drinks,revised.drinks);
  const gin=rows(initial,cases[6],"上限300","买两瓶");
  assert(gin.drinks.length && gin.drinks.every(d=>d.style==="gin" && d.price_max<=150));
  const base=[initial,"不要烟熏味","改成每瓶500","买两瓶","改成六瓶"];
  const bottles=rows(...base);
  assert(bottles.results.length && bottles.results.every(r=>r.suggested_quantity===6 && r.drink.price_max<=500 && !smoke(r.drink)));
  const released=rows(...base,"取消之前的烟熏味排除","喜欢花香","改成果香");
  assert.deepEqual(released.input.excluded_flavors,[]);
  assert.deepEqual(released.input.taste_preference,["果香"]);
  assert(released.drinks.length && released.drinks.every(d=>d.category==="威士忌" && d.price_max<=500));
  const reset=rows("除了白酒都可以","取消对白酒的排除");
  assert.deepEqual(reset.input.disliked_categories,[]);
  assert(!reset.input.preferred_categories?.length);
});
test("V4.3 436 个搜索链接准确回传原酒名，无首页、伪造商品或交易",()=>{
  assert.equal(drinkCatalog.length,218);
  for(const d of drinkCatalog){
    const choices=getPurchaseChoices(d,{province:"云南",city:"昆明"});
    assert.deepEqual(choices.map(c=>c.channel.id),["taobao","jd"]);
    for(const c of choices){
      const u=new URL(c.href);
      const jd=c.channel.id==="jd";
      assert.equal(u.origin+u.pathname,jd?"https://search.jd.com/Search":"https://s.taobao.com/search");
      assert.equal(u.searchParams.get(jd?"keyword":"q"),d.name);
      assert(!c.productId && !c.verified && c.kind==="search");
    }
  }
});
test("V4.3 旧酒库本地记忆、配方与未知酒精度",()=>{
  assert.equal(classicRecipes.length,13);
  assert.equal(catalog.alcoholLabel({}),"酒精度未知");
  assert.match(catalog.alcoholLabel({alcohol_percent:0}),/^0%/);
  const saved={...memory.emptyMemory(),drinking_history:[{drink_id:"beer-1664",drink_name:"1664",status:"liked",rating:5,notes:"旧笔记",updated_at:"2026-11-20"}]};
  const clean=memory.sanitizeMemory(JSON.parse(JSON.stringify(saved)));
  assert.equal(clean.drinking_history[0].notes,"旧笔记");
  assert.equal(clean.drinking_history[0].rating,5);
  const ctx=assistantContext("推荐一款啤酒",saved,false);
  assert(!ctx.memoryUsed && !JSON.stringify(ctx.wire).includes("旧笔记"));
});
test("V4.3 Mock 仅瞬时错误重试一次，不重复请求成功结果或认证错误",async()=>{
  const original=process.env.DEEPSEEK_API_KEY;
  process.env.DEEPSEEK_API_KEY="offline-test";
  try{
    for(const status of [429,503,"timeout","network",401]){
      let calls=0;
      const result=await callDeepSeek("你好",null,false,async()=>{
        if(++calls===1){
          if(status==="timeout")throw new DOMException("test","TimeoutError");
          if(status==="network")throw new TypeError("offline");
          return new Response(null,{status});
        }
        return Response.json({model:"mock",choices:[{finish_reason:"stop",message:{content:JSON.stringify({
          reply_kind:"chat",answer:"你好呀！",drink_ids:[],recipe_ids:[],evidence_by_drink_id:{}})}}]});
      });
      assert.equal(calls,status===401?1:2);
      assert.equal(result.status,status===401?502:200);
    }
  }finally{if(original)process.env.DEEPSEEK_API_KEY=original;else delete process.env.DEEPSEEK_API_KEY;}
});
test("V4.3 AI 最贵排序不可逆转，未验证的口头顺序不能盖过卡片",()=>{
  const ctx=assistantContext(cases[1],null,false);
  const ids=ctx.results.map(r=>r.drink.id);
  const result=validateAssistantOutput({reply_kind:"recommendations",answer:"第二款更出色",drink_ids:[...ids].reverse(),recipe_ids:[]},ctx);
  assert.deepEqual(result.drink_ids,ids);
  assert(!result.message.includes("第二款"));
  assert.throws(()=>validateAssistantOutput({reply_kind:"recommendations",drink_ids:[ids[1]],recipe_ids:[]},ctx));
});
