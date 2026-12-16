const test = require("node:test");
const assert = require("node:assert/strict");
require("./register-typescript.cjs");
const {evaluateDiscovery} = require("../lib/discovery");
const {drinkCatalog, catalogAbvLabel} = require("../lib/drink-catalog");
const {strictAbv, evidenceFor} = require("../lib/drink-evidence");
const {meetsStrength} = require("../lib/taste-evidence");
const {feelings} = require("../lib/taste-intent");
const {allCases} = require("../data/nlp-regression");
const {runDiscoveryCase} = require("../lib/nlp-regression");

function trace(q, options) {
  const {parsed, outcome:o} = evaluateDiscovery(Array.isArray(q)?q:[q],options);
  assert.ok(o, String(q));
  const ids = new Set(o.ranking.map(r=>r.id));
  const rejected = o.categories.flatMap(c=>c.rejected);
  assert.equal(o.funnel.at(-1).remaining,ids.size);
  assert.equal(rejected.length+ids.size,drinkCatalog.length);
  assert.equal(new Set([...ids,...rejected.map(r=>r.id)]).size,drinkCatalog.length);
  const shown = o.results.flatMap(r=>[r.drink,r.alternative].filter(Boolean));
  for (const d of shown) assert.ok(ids.has(d.id),d.name);
  const check = predicate=>{
    for(const d of [...drinkCatalog.filter(d=>ids.has(d.id)),...shown])assert.ok(predicate(d),d.name);
  };
  return {i:parsed.input,o,ids,shown,check,parsed};
}

for(const q of ["想喝赛松，苦度不要太高。","想喝赛松，喜欢苦味。","想喝赛松，不要太苦。","想喝 IPA，但不要太苦。","不要赛松，想喝小麦啤酒。","Saison","苦味不要太重的啤酒"])test(q,()=>{
  const {i,o,check}=trace(q);
  if(q.includes("喜欢")) {
    assert.ok(i.taste_preference.includes("苦味"));
    assert.ok(!i.required_flavors.includes("苦味"));
  } else if(q.includes("苦")) {
    assert.ok(i.excluded_flavors.includes("高苦"));
    assert.ok(![...i.required_flavors,...i.taste_preference].includes("苦味"));
    check(d=>d.taste_profile.bitterness!=="高");
  }
  if(q.includes("IPA"))assert.equal(o.ranking.length,0);
  else assert.ok(o.results.length);
  check(d=>d.category==="啤酒");
  if(q.startsWith("不要赛松"))check(d=>["wheat","hefeweizen","witbier"].includes(d.style));
  else if(/赛松|Saison/.test(q)) {
    assert.deepEqual(o.results.map(r=>r.drink.id),["dupont-saison"]);
    check(d=>d.style==="saison");
  }
});

const sherry = d=>d.style==="single_malt_sherry" || d.taste_profile.flavor_tags.includes("雪莉桶");
for(const q of ["斯佩赛威士忌，预算1500。","苏格兰斯佩赛，最好雪莉桶。","必须是斯佩赛的雪莉桶威士忌。","Speyside single malt。","斯佩赛威士忌，不要雪莉桶。","斯佩塞威士忌","想喝苏格兰斯佩赛产区的威士忌，最好是雪莉桶，预算1500以内。"])test(q,()=>{
  const {i,o,check,ids}=trace(q);
  assert.ok(o.results.length);
  assert.equal(i.region,"苏格兰斯佩塞");
  check(d=>d.category==="威士忌"&&d.region===i.region&&(!q.includes("1500")||d.price_max<=1500));
  if(q.includes("single malt")) check(d=>d.subcategory.includes("单一麦芽"));
  if(q.includes("最好")) {
    assert.ok(i.taste_preference.includes("雪莉桶")&&!i.required_flavors.includes("雪莉桶"));
    assert.ok(o.results.every(r=>sherry(r.drink)));
    assert.ok(drinkCatalog.some(d=>ids.has(d.id)&&!sherry(d)));
  }
  if(q.includes("必须"))check(sherry);
  if(q.includes("不要"))check(d=>!sherry(d));
});
for(const q of ["苏格兰威士忌，不要斯佩赛","除了斯佩赛都可以","不要斯佩塞，想喝威士忌"])test(q,()=>{
  const {i,o,check}=trace(q);
  assert.ok(i.excluded_regions.includes("苏格兰斯佩塞"));
  assert.ok(o.results.length);
  check(d=>d.region!=="苏格兰斯佩塞");
});
test("明确风味不能抹掉雪莉桶偏好",()=>{
  const fruit=trace("斯佩赛威士忌，最好是雪莉桶，必须有果香");
  // 当前没有同时标注雪莉桶和精确“果香”的区域候选。不能拿果干替代必需果香。
  assert.ok(fruit.o.results.length);
  fruit.check(d=>d.taste_profile.flavor_tags.includes("果香"));
  const {o}=trace("斯佩赛威士忌，最好是雪莉桶，必须有木桶");
  assert.ok(o.ranking.some(r=>r.taste<100));
  assert.ok(o.results.length && o.results.every(r=>sherry(r.drink)));
});

test("苏格兰不能缩成斯佩赛",()=>{
  const {ids,check}=trace("苏格兰威士忌");
  check(d=>d.region.startsWith("苏格兰"));
  assert.ok(drinkCatalog.some(d=>ids.has(d.id)&&d.region==="苏格兰高地"));
});

for(const [q,lo,hi] of [
  ["想喝5度左右的精酿啤酒。",4.5,5.5],["5度的啤酒。",5,5],
  ["不超过5度的啤酒。",undefined,5],["5度以上的啤酒。",5,undefined],
  ["40度左右的威士忌。",38,42],["40度的威士忌。",40,40],
  ["不超过40度的威士忌。",undefined,40],["40度左右的泥煤单一麦芽。",38,42],
  ["想喝一款有泥煤味的单一麦芽威士忌，40度左右。",38,42],
  ["约12度的红酒",11,13],["酒精度5左右的啤酒",4.5,5.5],["5度左右，不超过5度的啤酒",4.5,5]
])test(q,()=>{
  const {i,o,check}=trace(q);
  assert.deepEqual([i.abv_range.min,i.abv_range.max],[lo,hi]);
  assert.equal(i.unknown_name,undefined);
  assert.equal(i.natural_intent.budget,"unknown");
  assert.equal(i.quantity,undefined);
  check(d=>d.abv_status==="verified_pack"&&d.alcohol_percent>=(lo??0)&&d.alcohol_percent<=(hi??100));
  if(q.includes("泥煤")){
    assert.equal(o.ranking.length,2);
    check(d=>d.category==="威士忌"&&d.subcategory.includes("单一麦芽")&&d.taste_profile.flavor_tags.includes("泥煤"));
  }
  if(q.includes("精酿")){
    assert.ok(o.results.length);
    assert.equal(i.abv_range.approximate_text,"5度左右");
    check(d=>d.category==="啤酒"&&/精酿/.test(d.subcategory+d.name));
  }
  if(q==="5度的啤酒。")assert.equal(o.ranking.length,0);
});

test("真实包装证据，左右区间的两端、区间内和区间外",()=>{
  const {i}=trace("5.2度左右的啤酒");
  for(const n of [4.7,5.1,5.8]){
    const d=drinkCatalog.find(d=>strictAbv(d)===n);
    assert.ok(d);
    assert.equal(meetsStrength(d,i),n!==5.8);
  }
  const upper=drinkCatalog.find(d=>strictAbv(d)===5.5);
  assert.ok(meetsStrength(upper,trace("5度左右的啤酒").i));
  assert.ok(!meetsStrength(upper,trace("低于5.5度的啤酒").i));
  assert.ok(!meetsStrength(upper,trace("超过5.5度的啤酒").i));
});
test("原麦汁和采购金额不污染 ABV",()=>{
  const {i}=trace("原麦汁浓度12度，酒精度5度左右的啤酒，总预算100元买两瓶");
  assert.equal(i.quantity,2);
  assert.equal(i.budget.max,100);
  assert.equal(i.abv_range.min,4.5);
  assert.equal(trace("原麦汁浓度12度的啤酒").i.abv_range,undefined);
});
test("卡片区分装瓶、品牌参考及历史未核实值",()=>{
  for(const d of drinkCatalog){
    const label=catalogAbvLabel(d);
    if(strictAbv(d)!=null)assert.equal(label,d.alcohol_percent+"% vol · 包装已核实");
    else if(d.abv_status==="verified_product"){
      assert.equal(evidenceFor(d).alcohol.value,d.alcohol_percent);
      assert.match(label,/品牌参考，具体版本待核/);
    }else assert.equal(label,"暂无可靠酒精度资料");
  }
});
test("探索理由来自单款编辑依据，严格限价",()=>{
  const {i,o,check}=trace("300元以内，不太大众的威士忌。");
  assert.equal(i.niche,"distinct");
  assert.equal(o.results.length,1);
  check(d=>d.category==="威士忌"&&d.price_max<=300&&d.rarity_score>=45&&d.surprise_score>=60);
  const {reason,drink}=o.results[0];
  for(const v of [drink.subcategory,"编辑判断","稀有度为 "+drink.rarity_score,"惊喜度为 "+drink.surprise_score])assert.ok(reason.includes(v));
});
test("未识别的桶型保留原文",()=>{
  assert.deepEqual(trace("想喝神秘桶的威士忌").parsed.unrecognized,["神秘桶"]);
});
for(const f of feelings)test("风味卡计数闭合 "+f.id,()=>{
  const {o}=trace(f.query,{feeling:f.id});
  const rejected=o.categories.flatMap(c=>c.rejected).filter(c=>c.reason==="不符合所选风味卡");
  assert.ok(rejected.length);
  assert.equal(o.funnel.find(s=>s.reason==="不符合所选风味卡").removed,rejected.length);
});
test("旧场景全量核对拒绝项及漏斗末端",()=>{
  for(const c of allCases){
    const {errors,outcome}=runDiscoveryCase(c);
    assert.deepEqual(errors,[],c.turns.join(" → "));
    if(outcome)trace(c.turns);
  }
});
