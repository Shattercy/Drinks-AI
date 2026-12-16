require("./register-typescript.cjs");
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {drinkCatalog}=require("../lib/drink-catalog");
const store=require("../lib/ecosystem-storage");
const {tasteEvidence,cardSignal,tasteWeights,tasteAdjustment}=require("../lib/taste-profile");
const {scopes,questionsFor,inScope}=require("../lib/taste-questions");
const {prepareDiscovery,selectDiscovery,evaluateDiscovery}=require("../lib/discovery");
const {recommendWithMemory}=require("../lib/memory-recommendation");
const {feelings,matchesFeeling}=require("../lib/taste-intent");
const {routes}=require("../data/starter-routes");
const {sampleReviews}=require("../data/demo-reviews");
const get=id=>drinkCatalog.find(d=>d.id===id);
const beer=get("beer-hoegaarden");
const question="朋友聚会想选一款啤酒";
const ids=results=>results.map(r=>r.drink.id);
const results=(memory,q=question)=>evaluateDiscovery([q],{memory}).outcome.results;
const history=(status,rating)=>({...store.emptyMemory(),drinking_history:[{drink_id:beer.id,drink_name:beer.name,status,rating,updated_at:"",notes:""}]});

function local(run){
  const previous=global.window,data=new Map();
  global.window={localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}};
  try {run(data);} finally {if(previous===undefined)delete global.window;else global.window=previous;}
}
for(const f of feelings)test("V4.4 风味直达 · "+f.title,()=>{
  const p=prepareDiscovery([f.query],{feeling:f.id,memory:store.emptyMemory()});
  assert.deepEqual(p.missing,[]);
  const cards=recommendWithMemory(p.input);
  assert.deepEqual(ids(cards),ids(selectDiscovery(p).results));
  assert(drinkCatalog.filter(d=>matchesFeeling(d,f.id)).length>=3);
  assert(cards.length>0);
  for(const r of cards) {
    assert.equal(r.drink.price_max,get(r.drink.id).price_max);
    assert(matchesFeeling(get(r.drink.id),f.id));
    if(r.alternative)assert(matchesFeeling(r.alternative,f.id));
  }
});

test("V4.4 五条入门专题每组均有 3–5 个真实且不同的酒款",()=>{
  assert.equal(drinkCatalog.length,218);assert.equal(routes.length,5);
  for(const t of routes){
    assert(t.ids.length>=3&&t.ids.length<=5);
    assert.equal(new Set(t.ids).size,t.ids.length);
    assert(t.ids.every(id=>get(id)?.price_max>0 && get(id)?.taste_profile.flavor_tags.length));
  }
});
test("V4.4 各组对比题均有独立样本，白酒没有虚假的低酒精感选项",()=>{
  assert.equal(questionsFor("全部").length,6);
  for(const scope of scopes){
    const deck=questionsFor(scope),d=drinkCatalog.filter(b=>inScope(b,scope));
    assert(deck.length>0&&deck.length<=6);
    for(const {choices:[a,b]} of deck){
      assert(d.some(x=>a.match(x)&&!b.match(x)));
      assert(d.some(x=>b.match(x)&&!a.match(x)));
    }
  }
  assert(!questionsFor("白酒").some(q=>q.dimension==="alcohol_feel"));
});
test("V4.4 旧记忆、备注、同款短评和评分更新后只有一条记录",()=>local(data=>{
  const old=history("tried");old.drinking_history[0].notes="旧版备注";
  old.user_preferences.budget_range={min:10,max:80};
  data.set("drink-guide-memory-v41",JSON.stringify(old));
  assert(store.saveRating(beer.id,5,{text:"本机文字",tags:["柑橘","不存在的标签"]}));
  assert(store.saveRating(beer.id,2));
  assert(store.recordTaste("全部","body","轻盈"));
  const m=store.readMemory();
  assert.deepEqual(m.user_preferences,old.user_preferences);
  assert.equal(m.drinking_history.length,1);
  const item=m.drinking_history[0];
  assert.equal(item.notes,"旧版备注");assert.equal(item.status,"disliked");
  assert.deepEqual(item.review,{text:"本机文字",tags:["柑橘"]});
  const tags=tasteEvidence(m).filter(x=>x.dimension==="tag");
  assert.equal(tags.length,1);assert.equal(tags[0].preference,"dislike");
  assert(!store.saveRating(beer.id,0));assert(!store.saveRating(beer.id,6));
}));
test("V4.4 想喝、仅喝过、三星均不形成口味倾向，星级正负正确",()=>{
  for(const m of [history("want_to_try",5),history("tried"),history("tried",3)])assert.deepEqual(tasteEvidence(m),[]);
  for(const n of [1,2,4,5])assert.equal(tasteEvidence(history("tried",n))[0].preference,n>3?"like":"dislike");
  assert.equal(tasteEvidence(history("disliked",5))[0].preference,"dislike");
});
test("V4.4 样例引用真实标签且不产生任何事件、评分或画像",()=>local(data=>{
  for(const d of drinkCatalog){
    const samples=sampleReviews(d);
    assert(samples.length>2);
    for(const item of samples)assert(item.tags.every(t=>d.taste_profile.flavor_tags.includes(t)));
  }
  assert.equal(data.size,0);
  assert.deepEqual(tasteEvidence(store.readMemory()),[]);
}));
test("V4.4 覆盖同一题、保留不同品类，撤销中立答案无偏好",()=>local(()=>{
  assert(store.recordTaste("全部","body","轻盈"));assert(store.recordTaste("全部","body","饱满"));
  assert(store.recordTaste("啤酒","body","轻盈"));
  assert(!store.recordTaste("白酒","body","轻盈"));
  assert.equal(store.readMemory().taste_signals.length,2);
  assert(store.recordTaste("全部","body","不确定"));
  const w=tasteWeights(store.readMemory());
  assert.equal(w.length,1);
  assert.equal(tasteAdjustment(get("wine-cloudy-bay"),w),0);
  assert(tasteAdjustment(beer,w)>0);
  assert(store.recordTaste("啤酒","body","都可以"));assert.deepEqual(tasteWeights(store.readMemory()),[]);
}));
test("V4.4 明确口味卡会影响实际排序，已有反馈不突破价格、品类和否定限制",()=>{
  const memory={...store.emptyMemory(),taste_signals:[cardSignal("全部","sweetness","甜润","")]};
  assert.notDeepEqual(ids(results(store.emptyMemory())),ids(results(memory)));
  const offered=results(memory,"只要啤酒，每瓶50元以内");
  assert(offered.length&&offered.every(r=>r.drink.price_max<=50&&r.drink.category==="啤酒"));
  const noBaijiu=results(memory,"我喜欢花香味，除了白酒都可以。");
  assert(noBaijiu.length && noBaijiu.every(r=>r.drink.category!=="白酒"));
  const luxury=results(memory,"我要最贵的威士忌");
  assert.deepEqual(ids(luxury),["glenlivet-21","yamazaki-12","hakushu-12"]);
});
test("V4.4 点喜欢后再次推荐更新，选不喜欢后主结果和替代品均排除",()=>{
  const first=results(store.emptyMemory());
  assert.notDeepEqual(ids(first),ids(results(history("liked"))));
  const memory=history("disliked");memory.respect_exclusions=true;
  memory.drinking_history[0].drink_id=first[0].drink.id;
  const next=results(memory);assert(next.length);
  assert(next.every(r=>r.drink.id!==first[0].drink.id&&r.alternative?.id!==first[0].drink.id));
});
test("V4.4 探索模式避开喝过的酒，明确恢复后重新进入候选",()=>{
  const opts={overrides:{mode:"discovery"}};
  const first=evaluateDiscovery([question],opts).outcome.results[0].drink.id;
  const memory=history("tried");memory.drinking_history[0].drink_id=first;
  const again=()=>ids(evaluateDiscovery([question],{...opts,memory}).outcome.results);
  assert(!again().includes(first));
  memory.drinking_history[0].exclude_from_recommend=false;
  assert(again().includes(first));
});
test("V4.4 导出按模式隔离，排除私密文字与历史数据，第二次会话仅计一次",()=>local(data=>{
  store.saveRating(beer.id,4,{tags:[],text:"私密文字"});
  store.recordEvent("assistant_started",{detail:"不应导出"});
  for(const review_mode of ["off","demo"])store.recordEvent("drink_detail_view",{drink_id:beer.id,review_mode});
  data.set("drink-guide-active-session",JSON.stringify({id:"old",at:0}));
  store.recordEvent("review_submit",{drink_id:beer.id,review_mode:"demo"});
  store.currentSession();
  const out=store.exportDiscoveryEvents();
  assert.deepEqual(out.events.map(e=>e.type),["drink_detail_view","drink_detail_view","second_session","review_submit"]);
  assert.deepEqual(out.events.slice(0,2).map(e=>e.review_mode),["off","demo"]);
  assert(!/私密文字|不应导出/.test(JSON.stringify(out)));
}));
