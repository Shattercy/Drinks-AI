require("./register-typescript.cjs");
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {drinkCatalog:catalog,displayPrice,priceInfo}=require("../lib/drink-catalog");
const {evaluateDiscovery}=require("../lib/discovery");
const {assistantContext:chat,validateAssistantOutput}=require("../lib/assistant-service");
const {tasteAdjustment,tasteWeights,tasteEvidence,cardSignal}=require("../lib/taste-profile");
const {supportsFlavor,meetsStrength,tasteEvidenceLabel}=require("../lib/taste-evidence");
const {feelings,matchesFeeling}=require("../lib/taste-intent");
const store=require("../lib/ecosystem-storage");
const {routes,starterNotes}=require("../data/starter-routes");
const {verifiedNotes}=require("../data/verified-notes");
const get=id=>catalog.find(d=>d.id===id);
const harbin="beer-harbin-chunshuang",wheat="beer-hoegaarden";
const memory=(id,status)=>({...store.emptyMemory(),drinking_history:[{drink_id:id,status,notes:"",updated_at:"2026-12-14"}]});
const ids=rs=>rs.map(d=>d.id);
function discover(q,opts={}){
  const {outcome,parsed}=evaluateDiscovery([q],opts);
  assert.deepEqual(parsed.missing,[]);
  const ds=outcome.results.map(r=>r.drink);
  assert.ok(ds.length && ds.every(d=>get(d.id)?.price_max===d.price_max));
  return {ds,input:parsed.input,rs:outcome.results};
}
function check(q,verify){
  test("4.4.1 "+q,()=>{const {ds,input,rs}=discover(q);verify(ds,input,rs);});
}
for(const [q,id] of [["我想喝哈尔滨醇爽。",harbin],["我想喝哈尔滨醇爽啤酒。",harbin],["我想喝福佳白啤。",wheat],
  ["我想喝之前不喜欢的哈尔滨醇爽。",harbin],["我之前不喜欢哈尔滨醇爽，但今天想重新试试。",harbin]]){
  test("4.4.1 "+q,()=>{
    const m=memory(harbin,q.includes("不喜欢")?"disliked":"want_to_try");
    m.drinking_history.push(...memory(wheat,"tried").drinking_history,...memory("glenlivet-21","liked").drinking_history);
    const {ds,input,rs}=discover(q,{memory:m});assert.equal(input.named_id,id);assert.deepEqual(ids(ds),[id]);
    if(q.includes("不喜欢"))assert.match(rs[0].reason,/不喜欢/);
    assert.deepEqual(ids(chat(q,m,true).candidates),[id]);
  });
}
check("我喜欢哈尔滨醇爽，再推荐几款类似的。",ds=>assert(ds.every(d=>d.id!==harbin&&d.category==="啤酒")));
test("点名不能覆盖显式否定，未收录酒款仅作替代",()=>{
  assert.equal(evaluateDiscovery(["我想喝哈尔滨醇爽，但不要啤酒"]).outcome.results.length,0);
  assert.equal(discover("我想喝「星球白夜威士忌」").input.unknown_name,"星球白夜威士忌");
});
check("预算9999买威士忌。",(ds,i,rs)=>{
  assert.equal(i.budget.max,9999);assert.equal(i.natural_intent.target_price,undefined);
  assert(ds.every(d=>d.category==="威士忌" && d.price_max<=9999));
  assert(ds.some(d=>d.price_max<500)&&ds.some(d=>d.price_max>=1500));assert(rs.some(r=>r.reason.includes("升级")));
});
check("预算9999，要贵的威士忌。",ds=>assert.deepEqual(ids(ds),["glenlivet-21","yamazaki-12","hakushu-12"]));
const beerPrices=catalog.filter(d=>d.category==="啤酒").map(d=>d.price_max).sort((a,b)=>a-b);
check("贵一点的啤酒。",(ds,i)=>{assert.equal(i.natural_intent.price,"step_up");
  assert(ds.every(d=>d.category==="啤酒" && d.price_max>=beerPrices[Math.floor((beerPrices.length-1)*.6)]&&d.price_max<=beerPrices[Math.floor((beerPrices.length-1)*.85)]));});
check("我要最贵的啤酒。",ds=>assert.deepEqual(ds.map(d=>d.price_max),beerPrices.slice(-3).reverse()));
check("800元左右的送礼酒。",(ds,i,rs)=>{assert.equal(i.natural_intent.target_price,800);assert(ds.length && ds.every(d=>d.price_max>=600 && d.price_max<=800));assert(rs.every(r=>!r.alternative || r.alternative.price_max<=800));});
check("800元以内的送礼酒。",(ds,i)=>{assert.equal(i.natural_intent.budget,"explicit");assert(ds.every(d=>d.price_max<=800));});
check("预算300，买两瓶。",(ds,i,rs)=>{assert.equal(i.budget_type,"total");assert.equal(i.quantity,2);assert(rs.every(r=>r.estimated_total_price<=300&&r.estimated_total_price===2*r.drink.price_max));});
test("可单独修改目标、预算上限与数量",()=>{
  const {input,ds}=discover("800元左右的送礼酒",{overrides:{target:500,budget:480,quantity:1}});
  assert.equal(input.natural_intent.target_price,500);assert.equal(input.budget.max,480);assert(ds.every(d=>d.price_max>=375&&d.price_max<=480));
});
const q1="今晚想喝点清爽的，不要太烈。",q2="那有没有便宜一点的？";
const history=[{question:q1,drink_ids:[harbin,"wine-cloudy-bay","cloudybay-tekoko"]}];
check(q1,(ds,i)=>{assert.equal(i.strength,"mild");assert(ds.every(d=>supportsFlavor(d,"清爽")&&meetsStrength(d,i)));});
for(const q of [q2,"再便宜一点。","只要啤酒，便宜一点。","有没有类似但价格低一些的？","比第二款便宜一点的有吗？","有没有200元以内的？","还有没有性价比更高的？"]){
  test("4.4.1 "+q,()=>{
    const turns=[...history];
    if(q.startsWith("再"))turns.push({question:q2,drink_ids:ids(chat(q2,null,false,turns).candidates)});
    const {candidates:ds,parsed:{input:i}}=chat(q,null,false,turns);
    assert.equal(i.strength,"mild");assert(i.taste_preference.includes("清爽"));
    if(!q.includes("第二款"))assert(ds.length);
    if(q.includes("200")){assert.equal(i.budget.max,200);assert(ds.every(d=>d.price_max<=200));return;}
    if(q.includes("性价比")){assert.equal(i.natural_intent.price,"value");assert(ds.every(d=>!history[0].drink_ids.includes(d.id)));return;}
    assert.equal(i.cheaper_than,q.startsWith("再")?turns[1].drink_ids.map(id=>get(id).price_max).sort((a,b)=>a-b)[1]:260);
    assert(ds.every(d=>d.price_max<i.cheaper_than && meetsStrength(d,i)));
    if(q.includes("啤酒"))assert(ds.every(d=>d.category==="啤酒"));
    if(q.includes("第二款")){assert.equal(chat(q,null,false,turns).reference.drink.id,"wine-cloudy-bay");assert(ds.every(d=>d.style===get("wine-cloudy-bay").style));}
  });
}
test("不要威士忌了，改成金酒。",()=>{
  const {candidates:ds}=chat("不要威士忌了，改成金酒。",null,false,[{question:"只要威士忌，预算300以内，不要烟熏",drink_ids:["walker-black"]}]);
  assert(ds.length&&ds.every(d=>d.subcategory.includes("金酒")&&d.price_max<=300&&!d.taste_profile.flavor_tags.includes("烟熏")));
});
check("我喜欢花香味。",(ds,i)=>{assert.equal(i.required_flavors.length,0);assert(ds.every(d=>supportsFlavor(d,"花香")));});
check("我想喝点甜的。",ds=>assert(ds.every(d=>supportsFlavor(d,"甜润"))));
check("不要烟熏味。",ds=>assert(ds.every(d=>!d.taste_profile.flavor_tags.some(t=>/烟熏|泥煤/.test(t)))));
for(const [q,mode] of [["不要太烈的威士忌。","mild"],["入口柔和一点的威士忌。","gentle"],["不要高度数的威士忌。","lower_proof"],["想喝低度数的酒。","low_abv"],["不喜欢酒精刺激感。","low_burn"]]){
  check(q,(ds,i,rs)=>{assert.equal(i.strength,mode);assert(ds.every(d=>meetsStrength(d,i)));
    if(q.includes("威士忌"))assert(ds.every(d=>d.category==="威士忌"&&!/桶强|原酒/.test(d.name)));
    if(mode==="mild")assert(rs.every(r=>r.reason.includes("仍是烈酒")));
    if(mode==="low_abv")assert(ds.every(d=>d.alcohol_percent<=5&&!d.alcohol_is_minimum));});
}
check("微苦有个性的啤酒。",ds=>assert(ds.every(d=>d.category==="啤酒"&&d.taste_profile.bitterness==="中"&&d.id!=="sierra-torpedo")));
test("六张卡每款都能解释，允许少于三款。不同风味入口不重复首选",()=>{
  const leaders=new Set();
  for(const f of feelings){
    const {ds,input,rs}=discover(f.query,{feeling:f.id});
    assert(ds.every(d=>matchesFeeling(d,f.id)));leaders.add(ds[0].id);
    for(const r of rs){const evidence=tasteEvidenceLabel(r.drink,input);assert(evidence&&r.reason.includes(evidence));}
    if(f.id==="malt")assert.notEqual(ds[0].id,harbin);
  }
  assert(leaders.size>=4);
});
test("曝光记录可以改变首选，不能挡住点名",()=>{
  const {input,ds}=discover("清爽好入口");
  const {recommendWithMemory}=require("../lib/memory-recommendation");
  assert.notEqual(recommendWithMemory({...input,recent_leaders:[ds[0].id,ds[0].id]})[0].drink.id,ds[0].id);
  assert.equal(recommendWithMemory({...discover("我想喝哈尔滨醇爽").input,recent_leaders:[harbin,harbin]})[0].drink.id,harbin);
});
for(const status of ["liked","tried","want_to_try","disliked"]){
  test("4.4.1 普通推荐与显式恢复 · "+status,()=>{
    const {recommendWithMemory}=require("../lib/memory-recommendation");
    const input=discover("朋友聚会想喝啤酒").input,m=memory(harbin,status);
    const list=()=>recommendWithMemory(input,m,[get(harbin)]);
    assert.equal(list().length,status==="disliked"?0:1);
    m.respect_exclusions=false;assert.equal(list().length,1);
    m.respect_exclusions=true;m.drinking_history[0].exclude_from_recommend=false;assert.equal(list().length,1);
  });
}
test("按品类分离评分和探索问题，授权关闭不使用记忆",()=>{
  const m=memory("glenlivet-21","tried");m.drinking_history[0].rating=4;
  m.taste_signals=[cardSignal("啤酒","body","轻盈","2026-12-14")];
  const ev=tasteEvidence(m);assert(ev.some(x=>x.scope==="啤酒"&&x.basis.includes("口感像水")&&x.basis.includes("轻盈")));
  assert(ev.some(x=>x.scope==="威士忌"&&x.basis.includes("4 星")&&x.basis.includes("格兰威特21年")));
  assert.equal(tasteAdjustment(get("glenlivet-21"),tasteWeights(m).filter(w=>w.scope==="啤酒")),0);
  assert.deepEqual(chat(q1,m,false).candidates,chat(q1,null,false).candidates);
});
test("本机修改后立即生效，按列表归因，导出无备注或地区",()=>{
  const old=global.window,data=new Map();
  global.window={location:{pathname:"/ai",search:""},localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
  try{
    const list=()=>discover(q1,{memory:store.readMemory()}).ds;
    const id=list()[0].id;store.setDrinkStatus(id,"disliked","私人短评");assert(!ids(list()).includes(id));
    store.setDrinkStatus(id,"want_to_try");assert(ids(list()).includes(id));
    store.recordList("batch","natural",[id]);const trace=store.traceAt("batch","natural",0);
    store.recordEvent("recommended_drink_click",{drink_id:id,...trace});
    global.window.location={pathname:"/wine/"+id,search:"?rid=batch"};
    store.recordEvent("purchase_channel_clicked",{drink_id:id,channel_id:"jd",link_type:"search",region:{city:"私有城市"}});
    const out=store.exportDiscoveryEvents().events;
    assert.equal(out.at(-1).recommendation_id,"batch");assert.equal(out.at(-1).result_position,1);
    assert.equal(out.at(-1).recommendation_source,"natural");assert.equal(out.at(-1).link_type,"search");
    assert.doesNotMatch(JSON.stringify(out),/私人短评|私有城市/);
  } finally {if(old===undefined)delete global.window;else global.window=old;}
});
check("我不懂酒，推荐一款适合新手的。",(ds,i,rs)=>{assert.equal(ds.length,1);assert.equal(ds[0].category,"啤酒");assert.doesNotMatch(rs[0].reason,/预算|从高到低第/);});
test("1664和福佳有什么区别。",()=>{
  const context=chat("1664和福佳有什么区别。",null,false);
  const r=validateAssistantOutput({reply_kind:"discussion",focus:"taste",drink_ids:[],recipe_ids:[],evidence_by_drink_id:{}},context,true);
  for(const word of ["杏桃","芫荽","微甜","轻盈","苦味低","资料不足"])assert(r.message.includes(word));
});
test("泥煤、啤酒风格、桶型与配方解释属于知识问答，配料走配方",()=>{
  for(const q of ["威士忌泥煤味是什么。","IPA是什么","赛松是什么","不同啤酒风格区别","威士忌桶型区别","调酒配方解释"]){
    const a=chat(q,null,false);assert(a.discussion&&!a.candidates.length&&!a.isRecipe);
  }
  const r=chat("家里有金酒、汤力水和青柠能做什么。",null,false);
  assert.deepEqual(r.recipes.map(d=>d.id),["gin-tonic"]);
});
test("专题逐款有笔记，整箱报价、规格和折算价同时保留",()=>{
  for(const route of routes)for(const id of route.ids)assert(starterNotes[id]||verifiedNotes[id]?.url.startsWith("https:"));
  assert.equal(catalog.length,218);
  for(const d of catalog.filter(d=>priceInfo(d).packs.length)){assert.match(displayPrice(d),/整箱参考价/);assert.match(priceInfo(d).caption,/折合单.*未核实单卖/);}
  assert.match(priceInfo(get(harbin)).caption,/24罐.*1.24–1.42/);
});

for(const q of ["不烟熏","无烟熏","不要烟熏味","避免泥煤味","不要微苦"]){
  check(q,(ds,i,rs)=>{
    const bitter=q.includes("微苦");
    assert(i.excluded_flavors.includes(bitter?"微苦":q.includes("泥煤")?"泥煤":"烟熏"));
    for(const d of [...ds,...rs.map(r=>r.alternative).filter(Boolean)]){
      if(bitter)assert.equal(d.taste_profile.bitterness,"低");
      else assert.doesNotMatch([d.name,d.style,d.subcategory,...d.taste_profile.flavor_tags].join(),/泥煤|烟熏|peat|smok/);
    }
  });
}
test("点名与未收录的同名变体不混淆",()=>{
  for(const q of ["我想喝福佳白啤纪念版","我想喝「福佳白啤纪念版」"]){
    const {input}=discover(q);assert.equal(input.named_id,undefined);assert.equal(input.unknown_name,"福佳白啤纪念版");
  }
});
test("口味卡可独立发起找酒，手动清空预算不重新塞入保存值",()=>{
  const m=store.emptyMemory();m.user_preferences.budget_range={min:0,max:10};
  m.taste_signals=[cardSignal("啤酒","body","轻盈","2026-12-14")];
  const {input}=discover("推荐几款酒",{memory:m,overrides:{budget:null}});
  assert.equal(input.natural_intent.budget,"unknown");assert(input.user_preference.taste_weights.length);
});
test("小众、冷门、特别稀有和避开大众品牌均有不同依据",()=>{
  for(const [q,key] of [["不太大众","distinct"],["小众","niche"],["冷门","obscure"],["特别稀有","rare"],["不要大众品牌","exclude_popular"]]){
    const {ds,input,rs}=discover(q);assert.equal(input.niche,key);
    if(key==="rare")assert(ds.every(d=>d.rarity_score>=75)&&rs.every(r=>r.recommendation_type==="hidden_gem"));
    if(key==="obscure")assert(ds.every(d=>d.rarity_score>=65&&d.brand_recognition_score<65));
    if(key==="exclude_popular")assert(ds.every(d=>d.brand_recognition_score<75));
    if(key==="niche")assert(ds.every(d=>d.rarity_score>=55&&d.brand_recognition_score<80));
    if(key==="distinct")assert(ds.length>1 && ds.every(d=>d.rarity_score>=45&&d.surprise_score>=60));
  }
});
test("七个常用入口不会被同一个通用候选占据",()=>{
  const leaders=["清爽好入口","麦芽与焦香","微苦有个性","朋友聚会","便宜一点的啤酒","发现宝藏酒","只要IPA"].map(q=>discover(q).ds[0]);
  assert(new Set(ids(leaders)).size>=5);
  assert.equal(leaders[6].style,"ipa");
  assert.equal(leaders[4].category,"啤酒");
  assert(leaders[5].rarity_score>=55 && leaders[5].surprise_score>=65);
});
test("领导宴请确认条件不把内部默认值当成用户选择",()=>{
  const {input:i}=discover("我要请领导，给我整一个有排面性价比高的酒。");
  assert(!i.people_specified&&!i.experience_specified&&!i.quantity&&!i.taste_preference.length);
  assert.equal(i.scene.occasion,"business");assert.equal(i.natural_intent.price,"premium_value");
  assert.equal(i.natural_intent.budget,"unknown");
});

test("Next.js 回环地址只接受同源，错误端口或跨站来源均拒绝",async()=>{
  const {NextRequest}=require("next/server");
  const {POST}=require("../app/api/assistant/chat/route");
  const request=(host,origin)=>POST(new NextRequest("http://localhost:3345/api/assistant/chat",{
    method:"POST",headers:{host,origin,"content-type":"application/json"},body:"{}"
  }));
  // Empty payloads must reach input validation without spending tokens.
  for(const host of ["127.0.0.1:3345","localhost:3345","[::1]:3345"]){
    assert.equal((await request(host,"http://"+host)).status,400);
    for(const origin of ["http://127.0.0.1:8888","http://example.invalid","null","https://"+host]){
      assert.equal((await request(host,origin)).status,403);
    }
  }
  assert.equal((await request("127.0.0.1:3345","http://localhost:3345")).status,403);
});

test("甜润卡区分同一系列的果味版本，不凭空声称甜度不同",()=>{
  const rows=catalog.filter(d=>d.name.startsWith("林德曼") && d.name.endsWith("兰比克"));
  assert(rows.length>1);
  assert.equal(new Set(rows.map(d=>tasteEvidenceLabel(d,{taste_intent:"soft"}))).size,rows.length);
});
