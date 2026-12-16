const test = require("node:test");
const assert = require("node:assert/strict");
require("./register-typescript.cjs");
const { drinkCatalog, priceInfo } = require("../lib/drink-catalog");
const { prepareDiscovery, selectDiscovery, evaluateDiscovery } = require("../lib/discovery");
const { runDiscoveryCase } = require("../lib/nlp-regression");
const { assistantContext } = require("../lib/assistant-context");
const { validateAssistantOutput } = require("../lib/assistant-service");
const { emptyMemory } = require("../lib/ecosystem-storage");
const { applyMemory } = require("../lib/memory-recommendation");
const { v431Cases, v43Cases } = require("../data/nlp-regression");

const query = (...turns) => evaluateDiscovery(turns).outcome;
const ids = results => results.map(r => r.drink.id);
const signature = results => results.map(r => [r.drink.id,r.recommendation_type,r.score,r.estimated_total_price]);
const beers = "我想喝贵一点的啤酒";
const whiskey = "预算9999，要贵的威士忌";
const pool = outcome => outcome.ranking.map(r=>drinkCatalog.find(d=>d.id===r.id));

test("V4.3.1 关闭记忆后，首页参数、直接找酒、Playground 和酒友使用相同顺序与角色",()=>{
  const memory = emptyMemory();
  memory.drinking_history = ids(query(beers).results).map(drink_id=>({drink_id,status:"disliked",notes:"",updated_at:""}));
  memory.user_preferences.disliked_categories = ["啤酒"];
  const input = prepareDiscovery([beers]).input;
  assert.deepEqual(ids(selectDiscovery(prepareDiscovery([beers],{memory})).results).filter(id=>ids(query(beers).results).includes(id)),[]);
  assert.deepEqual(applyMemory(structuredClone(input),memory,false),input);
  const examples = new Set([beers, ...[...v431Cases,...v43Cases].map(row=>row.turns[0]),"我要最贵的啤酒"]);
  for(const text of examples){
    const q = new URLSearchParams(new URLSearchParams({q:text}).toString());
    const home = selectDiscovery(prepareDiscovery([q.get("q")],{overrides:{mode:undefined,scene:undefined}}));
    const direct = selectDiscovery(prepareDiscovery([text],{previousOptions:[],overrides:{}}));
    const playground = runDiscoveryCase({turns:[text]});
    const ctx = assistantContext(text,memory,false);
    assert.equal(ctx.memoryUsed,false);
    assert.deepEqual(playground.errors,[],text);
    const unsupported=text==="我想找花香明显的威士忌。";
    if(unsupported)assert.deepEqual(home.results,[]);
    else assert(home.results.length>0,text);
    for(const o of [direct,playground.outcome]) {
      assert.deepEqual(o.ranking,home.ranking,text);
      assert.deepEqual(o.funnel,home.funnel,text);
    }
    const order=ids(home.results);
    assert.deepEqual(signature(ctx.results),signature(home.results),text);
    const reversed=[...order].reverse();
    const response = validateAssistantOutput({reply_kind:unsupported?"no_match":"recommendations",answer:"",drink_ids:reversed,recipe_ids:[],
      evidence_by_drink_id:Object.fromEntries(reversed.map(id=>[id,"role"]))},ctx,true);
    assert.deepEqual(response.drink_ids,order,text);
    assert.deepEqual(response.recommendations.map(r=>r.drink_id),order,text);
    assert.equal(home.funnel.at(-1).remaining,home.ranking.length);
    const rejected=home.categories.flatMap(c=>c.rejected);
    assert(rejected.every(d=>d.reason && d.name));
    assert.deepEqual([...home.ranking,...rejected].map(d=>d.id).sort(),drinkCatalog.map(d=>d.id).sort(),text);
  }
  assert.deepEqual(signature(query(beers).results),signature(query(beers+"。").results));
});

test("V4.3.1 同品类分位按参考上限独立核算，最贵严格降序，贵一点避开极端",()=>{
  for(const category of ["啤酒","威士忌"]){
    const sorted = drinkCatalog.filter(d=>d.category===category).map(d=>d.price_max).sort((a,b)=>a-b);
    const at=p=>sorted[Math.floor((sorted.length-1)*p)];
    for(const [phrase,min,max] of [["贵一点",.6,.85],["贵",.89,1],["高端",.93,1],["顶级",.97,1]]){
      const result=query("我想喝"+phrase+"的"+category);
      const trace=result.categories.find(c=>c.category===category);
      assert.deepEqual(trace.price_window,{min:at(min),max:at(max)});
      assert.equal(trace.price_sample,sorted.length);
      assert(result.results.length>0);
      assert(pool(result).every(d=>d.category===category && d.price_max>=at(min) && d.price_max<=at(max)));
    }
    const most=query("我要最贵的"+category);
    assert.deepEqual(most.results.map(r=>r.drink.price_max),sorted.slice(-3).reverse());
    assert(query("我想喝贵一点的"+category).results.every(r=>r.drink.price_max<at(1)));
  }
  const high=query(whiskey);
  const trio=["格兰威特21年","山崎12年","白州12年"];
  const trace=high.categories.find(c=>c.category==="威士忌");
  assert.equal(trace.qualified,6);
  for(const name of trio) assert(high.ranking.some(d=>d.name===name && d.unit>=trace.price_window.min && d.unit<=9999));
  assert.deepEqual(high.results.map(r=>r.drink.name),trio);
  assert.equal(query("我要性价比高的威士忌").results[0].recommendation_type,"best_value");
  assert(query("上限600，最贵的威士忌").results.every(r=>r.drink.price_max<=600));
});

test("V4.3.1 喜欢花香不删候选，必须有才硬筛，甜度与烟熏排除不可放宽",()=>{
  const soft=query("我喜欢花香味，除了白酒都可以。");
  assert(pool(soft).every(d=>d.category!=="白酒"));
  assert(pool(soft).some(d=>!d.taste_profile.flavor_tags.includes("花香")));
  assert(soft.results.every(r=>r.drink.taste_profile.flavor_tags.includes("花香")));
  const floral=query("我想找花香明显的威士忌。");
  assert.equal(floral.ranking.length,drinkCatalog.filter(d=>d.category==="威士忌"&&d.taste_profile.flavor_tags.includes("花香")).length);
  assert.deepEqual(floral.results,[],"无直接证据时不可跨类补位");
  for(const q of ["我只要花香味的酒。","必须有花香的酒"]){
    const hard=pool(query(q));
    assert(hard.length && hard.every(d=>d.taste_profile.flavor_tags.includes("花香")));
  }
  assert.equal(query("只要花香的威士忌").ranking.length,0);
  const fruity=query("我喜欢果香，但不要太甜。");
  assert(pool(fruity).every(d=>d.taste_profile.sweetness!=="甜"));
  assert(fruity.ranking.some(d=>d.taste===0));
  assert(pool(query("不喜欢烟熏味，其他都可以。")).every(d=>!d.taste_profile.flavor_tags.some(t=>/烟熏|泥煤/.test(t))));
  assert.equal(query("必须有花香的酒","改成威士忌").results.length,0);
  const changed=evaluateDiscovery(["只要花香的酒","不要花香了，换成果香"]).parsed.input;
  assert.deepEqual(changed.required_flavors,[]);
  assert(changed.excluded_flavors.includes("花香"));
});

test("V4.3.1 数量、总上限、单瓶上限和目标单价可独立更新",()=>{
  const first="上限300，买两瓶。";
  const {outcome:o,parsed:{input}}=evaluateDiscovery([first]);
  assert.equal(input.budget_type,"total");
  assert.equal(input.total_budget,300);
  assert(o.ranking.length>3 && o.ranking.every(r=>r.total<=300));
  assert(o.results.every(r=>r.suggested_quantity===2 && r.estimated_total_price===2*r.drink.price_max));
  const best=o.results[0];
  assert.notEqual(best.drink.style,"industrial_lager");
  assert(!priceInfo(best.drink).packs.length && best.estimated_total_price>=135);
  const revised=query(first,"改成三瓶");
  assert(revised.results.length && revised.results.every(r=>r.suggested_quantity===3 && r.estimated_total_price<=300));
  const unit=evaluateDiscovery(["单瓶上限300，买两瓶"]);
  assert.equal(unit.parsed.input.budget_type,"per_item");
  assert(unit.outcome.ranking.some(r=>r.unit<=300 && r.total>300));
  const target=evaluateDiscovery(["总预算300，买两瓶，每瓶120左右"]);
  const demand=target.parsed.input;
  assert.equal(demand.budget_type,"total");
  assert.equal(demand.natural_intent.target_price,120);
  assert.equal(demand.natural_intent.target_is_unit,true);
  assert(target.outcome.results.length && target.outcome.ranking.every(r=>r.unit>=90 && r.unit<=138 && r.total<=300));
});

test("V4.3.1 全库整箱折算复核，保留原规格、单位与来源",()=>{
  const cases=drinkCatalog.filter(d=>priceInfo(d).packs.length);
  assert.equal(cases.length,15);
  assert.equal(cases.flatMap(d=>priceInfo(d).packs).length,16);
  for(const d of cases){
    const {packs,source,caption,basis}=priceInfo(d);
    assert(source && source!=="编辑估值");
    assert.equal(basis,packs[0].unit==="瓶"?"折算单瓶参考价":"折算单罐参考价");
    assert(packs.every(p=>p.count>1 && p.volume>0 && caption.includes(p.label)));
    assert(Math.abs(Math.min(...packs.map(p=>p.min/p.count))-d.price_min)<.006,d.name);
    assert(Math.abs(Math.max(...packs.map(p=>p.max/p.count))-d.price_max)<.006,d.name);
  }
  assert.equal(priceInfo({...drinkCatalog[0],data_note:undefined}).source,"编辑估值");
});

test("V4.3.1 酒友模板包含本轮已选 ID，模型返回空数组仍拒绝，不伪造实时结果",async t=>{
  const {callDeepSeek}=require("../lib/assistant-service");
  const old=process.env.DEEPSEEK_API_KEY;
  process.env.DEEPSEEK_API_KEY="test-only";
  t.after(()=>{ if(old===undefined) delete process.env.DEEPSEEK_API_KEY; else process.env.DEEPSEEK_API_KEY=old; });
  let supplied;
  const response=await callDeepSeek(beers,null,false,async (_url,init)=>{
    const prompt=JSON.parse(init.body).messages[0].content;
    const schema=JSON.parse(prompt.split("\n").at(-1));
    supplied=schema;
    return Response.json({model:"test",choices:[{finish_reason:"stop",message:{content:JSON.stringify({...schema,drink_ids:[],evidence_by_drink_id:{}})}}]});
  });
  assert.deepEqual(supplied.drink_ids,ids(query(beers).results));
  assert.deepEqual(Object.keys(supplied.evidence_by_drink_id),supplied.drink_ids);
  assert.equal(response.status,502);
  assert.equal(response.body.code,"INVALID_RESPONSE");
  assert(!response.body.live);
  assert.throws(()=>validateAssistantOutput({reply_kind:"recommendations",drink_ids:[],recipe_ids:[],evidence_by_drink_id:{}},assistantContext(beers,null,false),true),/EMPTY_SELECTION/);
});

for (const example of require("../data/nlp-regression").exclusionCases) {
  test("否定语义和真实候选 · "+example.turns.join(" → "),()=>{
    const {turns}=example;
    const {errors,outcome}=runDiscoveryCase(example);
    assert.deepEqual(errors,[]);
    const history=turns.slice(0,-1).map(question=>({question}));
    const ctx=assistantContext(turns.at(-1),null,false,history);
    assert.deepEqual(signature(ctx.results),signature(outcome.results));
    for(const cat of example.excludeCategories ?? []){
      const blocked=drinkCatalog.filter(d=>d.category===cat);
      assert(blocked.length>0);
      const trace=outcome.categories.find(c=>c.category===cat);
      assert.equal(trace.after_constraints,0);
      assert.equal(trace.rejected.length,blocked.length);
      assert(ctx.wire.constraints.disliked_categories.includes(cat));
      assert(!ctx.wire.candidates.some(c=>blocked.some(d=>d.id===c.id)));
    }
  });
}

test("原句不受白酒历史、标点和否定词顺序影响，三项都命中花香",()=>{
  const memory=emptyMemory();
  memory.user_preferences.preferred_categories=["白酒"];
  memory.drinking_history=[{drink_id:"fenjiu-bofen",status:"liked",updated_at:"",notes:""}];
  const original=query("花香味，除了白酒");
  assert.equal(original.results.length,3);
  assert(original.results.every(r=>r.drink.taste_profile.flavor_tags.includes("花香")));
  for(const q of ["花香味，除了白酒","花香味, 除了 白酒。","白酒以外的花香酒","我要有花香味的，不要给我推荐白酒",
    "花香味，我说的不是白酒","花香味除白酒之外","我平时喝白酒这次不要白酒，花香味"]){
    const {parsed:{input},outcome}=evaluateDiscovery([q],{memory});
    assert(input.disliked_categories.includes("白酒"),q);
    assert(!input.preferred_categories?.includes("白酒"),q);
    assert(outcome.results.length && outcome.ranking.every(c=>c.category!=="白酒"),q);
    assert(outcome.results.every(r=>r.alternative?.category!=="白酒"),q);
    assert.deepEqual(ids(query(q).results),ids(original.results),q);
  }
});

test("否定只约束对应对象，不能吞掉后面的正向品类",()=>{
  for(const q of ["不是要白酒，是威士忌","不要白酒要威士忌","白酒不要了，换成威士忌"]){
    const {parsed:{input},outcome}=evaluateDiscovery([q]);
    assert.deepEqual(input.disliked_categories,["白酒"]);
    assert.deepEqual(input.preferred_categories,["威士忌"]);
    assert(outcome.results.length && outcome.ranking.every(d=>d.category==="威士忌"));
  }
  for(const q of ["不要太甜的白酒","不是很甜的白酒","不要太贵的白酒","预算不是问题，想喝白酒"]){
    const o=query(q);
    assert(o.results.length && o.ranking.every(r=>r.category==="白酒"),q);
  }
  const wheat=evaluateDiscovery(["想喝啤酒，不要小麦啤酒"]);
  assert.deepEqual(wheat.parsed.input.disliked_subcategories,["小麦"]);
  assert(wheat.outcome.results.length && pool(wheat.outcome).every(d=>d.category==="啤酒"&&!["wheat","hefeweizen","witbier"].includes(d.style)));
  const excluded=query("白酒、啤酒除外");
  assert(excluded.results.length && excluded.ranking.every(r=>!["啤酒","白酒"].includes(r.category)));
  assert.equal(query("只要白酒，除了白酒").ranking.length,0);
});

test("多轮排除会保留，明确撤销后才能恢复对应候选",()=>{
  const history=["除了白酒和威士忌","300以内","喜欢花香味的"];
  const before=query(...history);
  assert(before.results.length && before.ranking.every(r=>!["白酒","威士忌"].includes(r.category)));
  for(const release of ["取消对白酒的排除","白酒也可以了","不是不要白酒，是不要烟熏味"]){
    const {parsed:{input},outcome}=evaluateDiscovery([...history,release]);
    assert.deepEqual(input.disliked_categories,["威士忌"]);
    assert(outcome.ranking.some(r=>r.category==="白酒"));
    assert(outcome.ranking.every(r=>r.category!=="威士忌"&&r.unit<=300));
  }
  const ipa=query("只要IPA","不要IPA了");
  assert(ipa.results.length && pool(ipa).every(d=>d.category==="啤酒"&&d.style!=="ipa"));
});
