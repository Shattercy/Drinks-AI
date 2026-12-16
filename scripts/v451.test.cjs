require("./register-typescript.cjs");
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {drinkCatalog,priceInfo}=require("../lib/drink-catalog");
const {evaluateDiscovery}=require("../lib/discovery");
const {assistantContext,validateAssistantOutput}=require("../lib/assistant-service");
const {analyzeRecommendations,purchaseEstimate}=require("../lib/decision-recommendation");
const {strictAbv,attachEvidence}=require("../lib/drink-evidence");
const {emptyMemory}=require("../lib/ecosystem-storage");
const {validate}=require("./validate-enrichment.cjs");
const records=require("../data/enrichment/verified.json");
const sources=require("../data/enrichment/sources.json");
const get=id=>drinkCatalog.find(d=>d.id===id);
const run=q=>evaluateDiscovery(q.split("|"));
const chat=q=>{
  const turns=q.split("|");
  return assistantContext(turns.pop(),null,false,turns.map(question=>({question,answer:"",drink_ids:[]})));
};
function assertPrices({parsed:{input},outcome},max,min=0) {
  assert.equal(outcome.limit,max);
  for(const r of outcome.results){
    for(const d of [r.drink,r.alternative].filter(Boolean)){
      assert.equal(d,get(d.id));
      const {unit,total}=purchaseEstimate(d,input);
      const spend=input.budget_type==="per_item"?unit:total;
      assert(spend<=max && spend>=min,d.name+" / "+spend);
      assert(unit<=(input.natural_intent.unit_limit??Infinity));
    }
    assert.equal(r.estimated_total_price,purchaseEstimate(r.drink,input).total);
  }
  for(const r of outcome.ranking)assert((input.budget_type==="per_item"?r.unit:r.total)<=max);
}
const cases=[
  "300送礼有面子的酒",
  "300送礼比较有面子的酒",
  "预算300送礼",
  "预算300，想要高端一点",
  "300元以内商务送礼",
  "300左右，送礼有面子",
  "300元送礼，性价比优先",
  "300元送礼，预算不必花完",
  "300元送礼，可以超到350",
  "300元送礼，推荐五粮液",
  "300元以内，要知名品牌",
  "300元以内，最好是茅台",
  "预算500，推荐高端白酒",
  "预算300|送礼要有面子",
  "想买一瓶送礼的酒|要有面子|预算300",
  "预算300|可以适当超一点",
  "预算300-500送礼",
  "预算300，不用考虑预算",
  "总共300元，买两瓶",
  "每瓶300元，买两瓶",
  "低度啤酒",
  "只要IPA",
  "只要威士忌",
  "不要烟熏味",
  "喜欢果香但不要白酒",
  "只要五粮液",
  "不要五粮液",
  "预算300|改成500",
  "宝藏酒探索"
];
for(const [i,q] of cases.entries())test("V4.5.1 "+(i<9?"A":i<13?"B":i<16?"C":"D")+" "+q,()=>{
  const reply=run(q),{parsed:{input,missing},outcome}=reply;
  const assistant=chat(q);
  assert.deepEqual(assistant.results.map(r=>r.drink.id),outcome?.results.map(r=>r.drink.id)??[]);
  if(i===15){
    assert.deepEqual(missing,["budget"]);
    assert.equal(input.budget.max,300);
    assert.equal(outcome,undefined);
    assert.match(validateAssistantOutput({drink_ids:[],recipe_ids:[]},assistant).message,/最多/);
    return;
  }
  assert.deepEqual(missing,[]);
  const ds=outcome.results.map(r=>r.drink);
  if(i<=14 || i===16 || i===18 || i===19 || i===27)assertPrices(reply,i===8?350:[12,16,27].includes(i)?500:300,i===16?300:0);
  if(i===9||i===11){
    assert.deepEqual(input.preferred_brands,[i===9?"五粮液":"茅台"]);
    assert.equal(ds.length,0);
    const response=validateAssistantOutput({drink_ids:[],recipe_ids:[]},assistant);
    assert.match(response.message,/没有.*预算/);
    assert(response.message.includes(input.preferred_brands[0]));
    return;
  }
  assert(ds.length>0,q);
  if([0,1,2,4,5,6,7,8,13,14].includes(i))assert.equal(input.scene.occasion,"gift");
  if([0,1,5,13,14].includes(i)){
    assert(input.natural_intent.social_impression && input.natural_intent.brand_priority && input.natural_intent.packaging_priority);
    assert(ds.every(d=>d.suitable_scenes.includes("gift")));
    assert(ds[0].presentation_score>=65);
  }
  if(i===5)assert.equal(input.natural_intent.target_price,300);
  if(i===6||i===7)assert.equal(input.value_override,true);
  if(i===8)assert(ds.some(d=>d.price_max>300));
  if(i===10)assert(input.natural_intent.brand_priority && ds[0].brand_recognition_score>=80);
  if(i===12)assert(ds.every(d=>d.category==="白酒") && input.natural_intent.price==="high_end");
  if(i===16)assert.equal(input.budget.min,300);
  if(i===17)assert.equal(outcome.limit,undefined);
  if(i===18||i===19){
    assert.equal(input.quantity,2);
    assert.equal(input.budget_type,i===18?"total":"per_item");
    assert.equal(input.total_budget,i===18?300:600);
    assert(outcome.results.every(r=>r.estimated_total_price<=input.total_budget && r.suggested_quantity===2));
  }
  if(i===20)assert(ds.every(d=>strictAbv(d)<=5 && d.category==="啤酒"));
  if(i===21)assert(ds.every(d=>/ipa/i.test(d.style)));
  if(i===22)assert(ds.every(d=>d.category==="威士忌"));
  if(i===23)assert(ds.every(d=>!/烟熏|泥煤|peat|smok/i.test([d.style,d.name,...d.taste_profile.flavor_tags].join())));
  if(i===24)assert(ds.every(d=>d.category!=="白酒") && input.taste_preference.includes("果香"));
  if(i===25)assert(ds.every(d=>d.brand==="五粮液"));
  if(i===26)assert(ds.every(d=>d.brand!=="五粮液"));
  if(i===28)assert(outcome.results.some(r=>r.recommendation_type==="hidden_gem"));
});

test("点名、推荐角色及模型返回都不能绕过预算",()=>{
  const {parsed:{input}}=run("300元送礼，推荐五粮液");
  const real=get("baijiu-wuliangye");
  const fixture=(lo,hi)=>({...real,price_min:lo,price_max:hi,reference_unit_price:lo,rarity_score:100,
    value_score:100,presentation_score:100,gift_score:100,surprise_score:100});
  for(const d of [fixture(800,800),fixture(280,350)]){
    const o=analyzeRecommendations(input,[d]);
    assert.deepEqual(o.results,[]);
    assert.equal(o.funnel.find(s=>s.reason==="超出金额范围").removed,1);
  }
  assert.equal(analyzeRecommendations(input,[fixture(280,300)]).results[0].drink.id,real.id);
  assert.equal(real.price_max,1100);
  const named=run("推荐第八代五粮液|预算300");
  assert.equal(named.parsed.input.named_id,real.id);
  assert.equal(named.outcome.results.length,0);
  assert.throws(()=>validateAssistantOutput({drink_ids:[real.id],recipe_ids:[]},chat("300送礼有面子的酒")),/UNKNOWN_ID/);
});

test("放宽须明确新上限，追问待答期间不输出，取消预算也不从记忆复活",()=>{
  const memory=emptyMemory();
  memory.user_preferences.budget_range={min:0,max:800};
  const pending=evaluateDiscovery(["300送礼，可以适当超预算","想要高端一点"],{memory});
  assert.deepEqual(pending.parsed.missing,["budget"]);
  assert.equal(pending.outcome,undefined);
  assertPrices(run("预算300|可以适当超一点|350"),350);
  assertPrices(run("预算300|350左右"),300);
  assertPrices(run("300以内送礼，不能超预算"),300);
  assertPrices(run("300左右送礼"),300);
  assertPrices(run("想买300送礼的酒"),300);
  assertPrices(run("我只有300送礼有面子"),300);
  const changed=run("预算300|只要IPA|IPA不想要了，要威士忌");
  assertPrices(changed,300);
  assert(changed.outcome.results.length && changed.outcome.results.every(r=>r.drink.category==="威士忌"));
  assertPrices(run("预算300，500左右送礼"),300);
  assertPrices(run("预算300，不超过350"),300);
  assertPrices(evaluateDiscovery(["300送礼有面子"],{memory}),300);
  assert.equal(evaluateDiscovery(["预算300","不用考虑预算","送礼"],{memory}).outcome.limit,undefined);
  assert(run("预算500-300送礼").parsed.missing.includes("budget"));
});

test("同时保留单瓶上限和总上限，整箱舍入不放宽边界",()=>{
  for(const q of ["每瓶180元，买两瓶，总价450元","每瓶180元|总预算450元，买两瓶","总预算450元，买两瓶|每瓶180元"]){
    const reply=run(q);
    assert.equal(reply.parsed.input.natural_intent.unit_limit,180);
    assert(reply.outcome.results.length);
    assertPrices(reply,450);
  }
  const snow=get("beer-snow-laoxue");
  assert.equal(priceInfo(snow).packs[0].max,109);
  assert.equal(analyzeRecommendations(run("啤酒预算9.08元").parsed.input,[snow]).results.length,0);
  assert.equal(analyzeRecommendations(run("啤酒预算9.09元").parsed.input,[snow]).results.length,1);
});

test("同一条件跨送礼、商务和探索，逐款核对硬上限和替代品",()=>{
  const roles=new Set();
  for(const price of [1,5,20,50,100,150,200,299,300,350,500,800,9999]){
    for(const preference of ["有排面","商务","送礼比较有面子","高端一点","性价比高","小众","冷门","特别稀有","宝藏探索"]){
      const reply=run("预算"+price+"，"+preference);
      assertPrices(reply,price);
      for(const r of reply.outcome.results)roles.add(r.recommendation_type);
    }
  }
  for(const role of ["safe_choice","best_value","hidden_gem"])assert(roles.has(role));
});

test("严格 ABV 按版本核验，所有历史值、零值、下限和缺证记录均被拦截",()=>{
  const input=run("低度啤酒").parsed.input;
  for(const d of drinkCatalog){
    if(d.abv_status==="verified_pack")continue;
    assert.equal(strictAbv(d),undefined);
    assert.equal(analyzeRecommendations(input,[d]).results.length,0);
  }
  for(const id of ["beer-laoshan-light","beer-yisheng-dark","1664-zero","beer-bud-zero","beer-yanjing-u8"]){
    assert.equal(get(id).abv_status,"legacy_unverified");
    assert.equal(strictAbv({...get(id),abv_status:"verified_pack"}),undefined);
  }
  assert.equal(get("wine-cloudy-bay").abv_status,"unknown");
  assert.equal(get("aberlour-abunadh").abv_status,"unknown");
  const product=get("jinga-white");
  assert.equal(strictAbv(product,{market:"中国",variant:"阿白小麦"}),4.2);
  assert.equal(strictAbv(product,{market:"法国",variant:"阿白小麦"}),undefined);
  assert.equal(strictAbv(product,{market:"中国",variant:"其他版"}),undefined);
  assert.equal(strictAbv(get("beer-hoegaarden")),4.9);
  assert.equal(strictAbv(get("brooklyn-lager")),5.2);
  assert.equal(strictAbv({...get("beer-hoegaarden"),alcohol_is_minimum:true}),undefined);
});
test("酒精度区间与价格、数量分离并跨轮保留",()=>{
  for(const q of ["酒精度3-5度的啤酒","酒精度3-5的啤酒","啤酒酒精度在3%到5%之间","只要啤酒|酒精度3到5度|送礼要有面子"]){
    const r=run(q);
    assert.equal(r.outcome.limit,undefined);
    assert(r.outcome.results.length && r.outcome.results.every(({drink:d})=>strictAbv(d)>=3 && strictAbv(d)<=5));
  }
  const inclusive=run("酒精度不高于5%的啤酒").outcome;
  assert(inclusive.results.length && inclusive.results.every(r=>strictAbv(r.drink)<=5));
  const reply=run("300元，买两瓶不超过5度的啤酒");
  assertPrices(reply,300);
  assert(reply.outcome.results.length && reply.outcome.results.every(r=>strictAbv(r.drink)<=5));
  assert(run("低于4.9度的啤酒").outcome.results.every(r=>strictAbv(r.drink)<4.9));
});
test("独立证据清单拒绝错链、系列错款、跨市场、错误等级和伪造状态",()=>{
  const id="brooklyn-lager", record=records[id], key=record.alcohol.source;
  for(const patch of [{source:"S018"},{market:"美国"},{variant:"Brooklyn Brown"},{confidence:"medium"},{scope:"品牌酒款版（包装待核）"}]){
    const altered={...records,[id]:{...record,alcohol:{...record.alcohol,...patch}}};
    assert(validate(altered).errors.some(e=>e.includes(id)));
  }
  for(const patch of [{url:sources.S018.url},{url:"https://www.hoegaarden.com/"},{url:sources.S080.url},{grade:"C"}]){
    assert(validate(records,{...sources,[key]:{...sources[key],...patch}}).errors.length);
  }
  assert.equal(strictAbv(attachEvidence({...get(id),volume_ml:500})),undefined);
  assert.equal(strictAbv(attachEvidence({...get(id),alcohol_percent:2})),undefined);
});
