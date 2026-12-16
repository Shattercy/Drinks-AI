const { test } = require("node:test");
const assert = require("node:assert/strict");
const { checkPending, validate, queue, template } = require("./validate-enrichment.cjs");
const records = require("../data/enrichment/verified.json");
const sources = require("../data/enrichment/sources.json");
const { drinkCatalog } = require("../lib/drink-catalog");
const { evaluateDiscovery } = require("../lib/discovery");
const { supportsFlavor } = require("../lib/taste-evidence");
const { attachEvidence } = require("../lib/drink-evidence");
const { routes, starterNotes } = require("../data/starter-routes");
const { verifiedNotes } = require("../data/verified-notes");
const raw = require("../data/drinks.json");
const get = id => drinkCatalog.find(d=>d.id===id);
const picks = q => {
  const {parsed,outcome}=evaluateDiscovery([q]);
  assert.deepEqual(parsed.missing,[]);
  const ds=outcome.results.map(r=>r.drink);
  assert.ok(ds.length>0);
  ds.forEach(d=>assert.equal(d.alcohol_percent,get(d.id).alcohol_percent));
  console.log(q,ds.map(d=>d.name).join(" / "));
  return ds;
};

test("218 个酒款、13 个配方、来源等级与版本逐项匹配",()=>{
  assert.deepEqual(validate().errors,[]);
  assert.deepEqual(drinkCatalog.map(d=>d.id),raw.map(d=>d.id));
  for (const d of raw) {
    const item=get(d.id);
    assert.deepEqual(item.purchase_options,d.purchase_options);
    const {flavor_tags:oldTags,...profile}=d.taste_profile;
    const {flavor_tags:tags,...updated}=item.taste_profile;
    assert.deepEqual(updated,profile);
    assert.ok(oldTags.every(t=>tags.includes(t)));
    assert.equal(item.alcohol_percent,records[d.id].alcohol?.value ?? verifiedNotes[d.id]?.abv ?? d.alcohol_percent);
  }
});
test("同品牌错规格、错名称不能借用酒精度",()=>{
  const d=raw.find(d=>!d.alcohol_percent && records[d.id].alcohol && !verifiedNotes[d.id]);
  assert.ok(attachEvidence(d).alcohol_percent>0);
  assert.equal(attachEvidence({...d,volume_ml:123}).alcohol_percent,undefined);
  assert.equal(attachEvidence({...d,name:d.name+" 其他版"}).alcohol_percent,undefined);
});
test("零度、下限、年份、原酒批次和多度数版本分开处理",()=>{
  for (const id of ["fenjiu-20","luzhou-tequ60","wine-cloudy-bay","aberlour-abunadh","dupont-bons","weihen-wheat-zero","hitachino-pale"])
    assert.ok(get(id) && get(id).alcohol_percent==null && records[id].review.reason);
  for (const d of raw.filter(d=>d.alcohol_percent===0||d.alcohol_is_minimum)) assert.equal(records[d.id].alcohol,undefined);
});
test("错误酒精度、D 级资料、缺少链接和错版均阻止验证通过",()=>{
  const id="jinga-white", entry=records[id], key=entry.alcohol.source;
  for(const value of [0,-1,101,null,NaN]) {
    assert.ok(validate({...records,[id]:{...entry,alcohol:{...entry.alcohol,value}}}).errors.length);
  }
  for(const bad of [{grade:"D"},{url:""},{title:""},{checked_at:"2026-02-31"}])
    assert.ok(validate(records,{...sources,[key]:{...sources[key],...bad}}).errors.length);
  assert.ok(validate({...records,[id]:{...entry,volume_ml:750}}).errors.length);
});
test("低度过滤拒绝未知值、下限及高于 5% 的酒",()=>{
  for(const q of ["推荐低度酒","想喝度数低的小麦啤酒"]) {
    const ds=picks(q);
    assert.ok(ds.every(d=>typeof d.alcohol_percent==="number" && !d.alcohol_is_minimum && d.alcohol_percent<=5));
    assert.ok(ds.some(d=>records[d.id].alcohol && raw.find(r=>r.id===d.id).alcohol_percent==null));
  }
});
test("清爽啤酒与甜润偏好按原有规则生效",()=>{
  assert.ok(picks("清爽的啤酒").every(d=>d.category==="啤酒" && supportsFlavor(d,"清爽")));
  assert.ok(picks("我想喝甜润的酒").every(d=>d.taste_profile.sweetness!=="干"));
});
test("IPA 不跨风格，威士忌的泥煤偏好可用",()=>{
  assert.ok(picks("只要IPA").every(d=>d.category==="啤酒" && /ipa/i.test(d.name+d.subcategory+d.style)));
  assert.ok(picks("推荐泥煤威士忌").every(d=>d.category==="威士忌" && d.taste_profile.flavor_tags.includes("泥煤")));
});
test("明确排除烟熏和白酒继续生效",()=>{
  assert.ok(picks("不要烟熏味。").every(d=>!/(烟熏|泥煤|peat|smok)/i.test([d.name,d.style,d.subcategory,...d.taste_profile.flavor_tags].join())));
  assert.ok(picks("喜欢果香但不要白酒").every(d=>d.category!=="白酒"));
});
test("逐款比较威士忌、果味兰比克与小麦苦度，不用同一套标签",()=>{
  const whisky=drinkCatalog.filter(d=>d.category==="威士忌");
  assert.equal(whisky.length,43);
  assert.ok(whisky.every(d=>d.taste_profile.flavor_tags.slice(0,3).join("")!=="木桶香草复杂"));
  assert.notDeepEqual(get("glenfiddich-12").taste_profile.flavor_tags.slice(0,3),get("glenfiddich-18").taste_profile.flavor_tags.slice(0,3));
  assert.equal(new Set(drinkCatalog.filter(d=>d.id.startsWith("lindemans-")).map(d=>records[d.id].tasting.specialFeatures)).size,6);
  assert.equal(records["weihen-wheat"].tasting.ibu,14);
  assert.equal(records["sierra-torpedo"].tasting.ibu,65);
  assert.equal(routes.length,5);
  for(const topic of routes) assert.equal(new Set(topic.ids.map(id=>starterNotes[id]||verifiedNotes[id]?.note)).size,topic.ids.length);
});

const task=queue.get("jinga-white");
const candidate={drink_id:task.drink_id,drink_name:task.drink_name,field_name:"abv",candidate_value:"4.2",
  market:task.market,product_variant:task.product_variant,package_size:task.package_size,
  source_url:task.reference_only,source_title:'京A, "阿白"',source_type:"A",checked_at:"2026-12-14",confidence:"medium",
  notes:"人工复核测试\n请勿入库",review_status:"pending"};
const csv=(...changes)=>"\uFEFF"+template+"\r\n"+changes.map(change=>template.split(",").map(k=>'"'+({...candidate,...change})[k].replaceAll('"','""')+'"').join(",")).join("\r\n");
test("Grok CSV 支持 BOM、换行和引号，接收后不写入正式库",()=>{
  const before=JSON.stringify(records);
  assert.deepEqual(checkPending(csv({})).errors,[]);
  const result=checkPending(csv({source_type:"D",confidence:"low"}));
  assert.equal(result.hints.length,1);
  assert.equal(JSON.stringify(records),before);
  assert.throws(()=>checkPending("bad header"));
  assert.throws(()=>checkPending(template+'\n"bad'));
});
test("拦截错 ID、市场、规格、版本、越界、伪审核、冲突以及重复候选",()=>{
  for(const bad of [{drink_id:"missing"},{drink_name:"同品牌"},{market:"未知"},{market:"其他"},{package_size:"700ml"},
    {product_variant:"其他版"},{candidate_value:"0"},{candidate_value:"4.3"},{candidate_value:">4.2"},{candidate_value:"110"},
    {field_name:"price_max"},{source_url:""},{checked_at:"2026-02-30"},{review_status:"approved"},{notes:"=1+1"},
    {source_type:"D",confidence:"high"},{source_url:"https://github.com/example"}])
    assert.ok(checkPending(csv(bad)).errors.length,JSON.stringify(bad));
  assert.ok(checkPending(csv({},{})).errors.includes("2 jinga-white 重复提交"));
  const seen=new Map(); checkPending(csv({}),seen);
  assert.ok(checkPending(csv({candidate_value:"4.3"}),seen).errors.some(e=>e.includes("候选值冲突")));
});
