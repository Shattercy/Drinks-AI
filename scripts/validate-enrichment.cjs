// Read-only. Never fetch candidate URLs, import pending CSV into Next or mutate the library.
require("./register-typescript.cjs");
const fs = require("node:fs");
const path = require("node:path");
const { drinkCatalog, priceInfo } = require("../lib/drink-catalog");
const { matchesAbvEvidence, strictAbv } = require("../lib/drink-evidence");
const binding = require("../data/enrichment/abv-evidence.json");
const { classicRecipes } = require("../data/cocktails");
const raw = require("../data/drinks.json");
const { verifiedNotes } = require("../data/verified-notes");
const verified = require("../data/enrichment/verified.json");
const sources = require("../data/enrichment/sources.json");
const dir = path.resolve(__dirname, "../data/enrichment");
const read = name => fs.readFileSync(path.join(dir, name), "utf8");
const template = "drink_id,drink_name,field_name,candidate_value,market,product_variant,package_size,source_url,source_title,source_type,checked_at,confidence,notes,review_status";
const fields = ["specialFeatures","aroma","palate","finish","body","sweetness","bitterness","acidity","alcoholFeel","ibu","tags"];
const text = s => typeof s === "string" && !!s.trim();
const validDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
function publicUrl(s) {
  try {
    const u = new URL(s);
    return /^https:\/\//.test(s) && !u.username && !u.password && !/\s/.test(s) &&
      /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) && !/\.(local|localhost|internal|invalid|test)$/.test(u.hostname) &&
      ![...u.searchParams.keys()].some(k => /token|password|signature|api.?key/i.test(k));
  } catch { return false; }
}

// Quoted commas, doubled quotes, CRLF and line breaks inside quoted fields.
function csv(input, header) {
  const rows = [];
  const str = input.replace(/^\uFEFF/, "").replace(/\r\n?/g,"\n") + "\n";
  let row = [], field = "", quoted = false, closed = false;
  for (let i=0; i<str.length; i++) {
    const c = str[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (str[i+1] === '"') { field += c; i++; }
      else { quoted = false; closed = true; }
    } else if (c === "," || c === "\n") {
      row.push(field.trim());
      field = ""; closed = false;
      if (c === "\n") {
        if (row.length > 1 || row[0]) rows.push(row);
        row = [];
      }
    } else if (closed) throw Error("引号后有多余字符");
    else if (c === '"') {
      if (field) throw Error("字段中间的引号需要转义");
      quoted = true;
    } else field += c;
  }
  if (quoted) throw Error("引号未闭合");
  const keys = rows.shift();
  if (!keys || new Set(keys).size !== keys.length || (header && keys.join(",") !== header)) throw Error("CSV 表头与模板不符");
  return rows.map((values,i) => {
    if (values.length !== keys.length) throw Error("第 "+(i+1)+" 条数据列数不符");
    return Object.fromEntries(keys.map((k,j) => [k,values[j]]));
  });
}

const tasks = csv(read("research-queue.csv"));
const queue = new Map(tasks.map(t=>[t.drink_id,t]));
const byId = new Map(drinkCatalog.map(d=>[d.id,d]));
const conflicts = (id, field, value) => {
  const d = byId.get(id);
  if (!d) return false;
  const existing = field === "abv" ? d.alcohol_percent :
    verified[id]?.tasting?.[field] ?? (field === "tags" ? verifiedNotes[id]?.tags : undefined);
  if (existing == null) return false;
  if (field === "abv" || field === "ibu") return Number(value) !== existing || (field === "abv" && d.alcohol_is_minimum);
  return (Array.isArray(existing) ? existing.join("|") : existing) !== value;
};

function checkPending(input, seen = new Map()) {
  const rows = csv(input,template), errors = [], hints = [];
  rows.forEach((r,i)=>{
    const row = (i+1)+" "+r.drink_id+" ";
    const check = (condition,reason) => { if (!condition) errors.push(row+reason); };
    const t = queue.get(r.drink_id);
    check(!!t, "未知 ID");
    check(Object.values(r).every(v=>text(v) && !/^[=+@-]/.test(v)), "必填项为空或含表格公式");
    check(r.review_status === "pending", "只接收 pending");
    check(["A","B","C","D"].includes(r.source_type), "来源等级无效");
    check(["low","medium","high"].includes(r.confidence), "置信度无效");
    check(publicUrl(r.source_url) && text(r.source_title), "需要公开 HTTPS 原始出处及标题");
    check(validDate(r.checked_at), "核验日期无效");
    check(["abv",...fields].includes(r.field_name), "字段不在白名单");
    check(r.drink_name === t?.drink_name && r.product_variant === t?.product_variant, "酒名或版本不同");
    check(r.package_size === t?.package_size, "规格不符");
    check(!/^(未知|待核|不详|unknown)$/i.test(r.market) && (t?.market === "待核" || t?.market === r.market), "缺少实际市场或市场冲突");
    if (r.field_name === "abv" || r.field_name === "ibu") {
      const n = Number(r.candidate_value);
      const abv = r.field_name === "abv";
      check(/^\d+(\.\d+)?$/.test(r.candidate_value) && Number.isFinite(n) && (abv ? n>0 && n<=100 : n>=0), "数值或范围非法");
      check(abv || t?.category === "啤酒", "仅啤酒支持 IBU");
    }
    if (r.field_name==="abv" && t && /年份|批号|批次|多种|瓶标|瓶装度数不同|需核度数|待核度数/.test(t.task)) {
      hints.push(row+"需人工比对目标瓶标、版本或批次，不得直接入库");
    }
    if (r.source_type==="D" || /(^|\.)(github\.com|untappd\.com|smzdm\.com|openfoodfacts\.org)$/.test(publicUrl(r.source_url) ? new URL(r.source_url).hostname : "")) {
      hints.push(row+"仅作线索，不可发布");
      check(r.source_type==="D" && r.confidence==="low","社区或用户信息必须为 D / low");
    }
    const key = r.drink_id+"/"+r.field_name;
    if (seen.has(key)) check(false,seen.get(key)===r.candidate_value?"重复提交":"候选值冲突");
    seen.set(key,r.candidate_value);
    check(!conflicts(r.drink_id,r.field_name,r.candidate_value), "与现有值冲突，保留旧值并人工复核");
  });
  return {count:rows.length,errors,hints};
}

function validate(records = verified, refs = sources) {
  const errors = [], missing = [], totals = {};
  const check = (ok,reason) => { if(!ok) errors.push(reason); };
  check(read("import-template.csv").trim()===template,"待审模板与字段协议不一致");
  check(raw.length === 218 && drinkCatalog.length===218 && byId.size===218,"酒款数量或 ID 重复");
  check(new Set(raw.map(d=>[d.name,d.brand,d.volume_ml].join("/"))).size===218,"同名同规格重复");
  check(classicRecipes.length===13 && new Set(classicRecipes.map(r=>r.id)).size===13,"配方 ID 或数量异常");
  check(tasks.length===218 && queue.size===218 && Object.keys(records).length===218, "核对表数量或 ID 异常");
  for (const [id,ref] of Object.entries(refs)) {
    check(text(ref.title) && publicUrl(ref.url) && validDate(ref.checked_at) && ["A","B","C","D"].includes(ref.grade), id+" 来源元数据不完整");
  }
  for (const file of ["verified.json","sources.json","abv-evidence.json"]) {
    const keys = [...read(file).matchAll(/^  "([^"]+)":/gm)].map(m=>m[1]);
    check(new Set(keys).size === keys.length, file+" 顶层键重复");
  }
  const fact = key => ["A","B","C"].includes(refs[key]?.grade);
  const prose = new Set();
  for (const d of raw) {
    const id=d.id, item=byId.get(id), r=records[id], t=queue.get(id);
    if (!item || !r || !t) {errors.push(id+" 缺少关联");continue;}
    const a=r.alcohol, p=r.tasting, base=verifiedNotes[id]?.abv ?? d.alcohol_percent;
    check(r.name===d.name && r.volume_ml===d.volume_ml && t.drink_name===d.name && t.package_size===d.volume_ml+"ml" &&
      t.category===d.category && t.subcategory===d.subcategory && t.product_variant===(a?.variant??d.name) && t.market===(a?.market??"待核"),id+" 版本、品类或规格不符");
    check(item.price_min===d.price_min && item.price_max===d.price_max && item.taste_profile.alcohol_feel===d.taste_profile.alcohol_feel,id+" 价格或主观酒精感意外变化");
    check(item.alcohol_percent===(a?.value??base) && String(a?.value??"")===t.verified_abv,id+" ABV 读值或任务表不一致");
    if (item.alcohol_percent!=null) check(Number.isFinite(item.alcohol_percent) && item.alcohol_percent<=100 &&
      (item.alcohol_percent>0 || (base===0 && !a && item.alcohol_percent===0)),id+" 旧值范围错误");
    const price=priceInfo(item), max=item.price_max;
    const tier=max<30?"budget":max<150?"entry":max<500?"mid":max<1500?"premium":"luxury";
    check(item.price_min>0 && item.price_min<=max && Number.isFinite(max) && item.reference_unit_price===max &&
      item.price_tier===tier && (price.source==="编辑估值" || validDate(price.checkedAt)),id+" 价格、档位或采样来源异常");
    if(price.packs.length){
      const close=(x,y)=>Math.abs(x-y)<=.005001;
      check(price.packs.every(p=>p.volume===item.volume_ml && p.count>0 && p.min>0 && p.min<=p.max) &&
        close(item.price_min,Math.min(...price.packs.map(p=>p.min/p.count))) &&
        close(max,Math.max(...price.packs.map(p=>p.max/p.count))),id+" 整箱折算或规格不一致");
    }
    check(!!binding.products[id]===!!a,id+" 与独立核验清单不一致");
    check(item.abv_status===(a?(a.scope==="装瓶版"?"verified_pack":"verified_product"):base==null?"unknown":"legacy_unverified"),
      id+" 酒精度状态错误");
    check(strictAbv(item)===(a?.scope==="装瓶版"?a.value:undefined),id+" 严格度数资格错误");
    if (a) {
      check(matchesAbvEvidence(d,r,refs) && t.reference_only===refs[a.source]?.url,id+" 证据与商品、市场、版本、容量、可信度或来源地址不匹配");
      check(Number.isFinite(a.value) && a.value>0 && a.value<=100 && (base==null || base===a.value) && !d.alcohol_is_minimum, id+" ABV 范围或原值冲突");
      check(fact(a.source) && [a.market,a.variant].every(text) && ["装瓶版","品牌酒款版（包装待核）"].includes(a.scope) &&
        ["high","medium"].includes(a.confidence) && !r.review,id+" ABV 证据不完整或冲突");
    } else check(text(r.review?.reason) && (!r.review.source || refs[r.review.source]),id+" 待核原因或来源缺失");
    if (p) {
      check(Object.keys(p).every(k=>k==="source" || (fields.includes(k) && (["tags","ibu"].includes(k) || text(p[k])))),id+" 风味字段异常");
      check(fact(p.source) && text(p.specialFeatures) && !prose.has(p.specialFeatures),id+" 风味来源、特色缺失或文案重复");
      prose.add(p.specialFeatures);
      check(!p.tags || (Array.isArray(p.tags) && p.tags.every(text) && new Set(p.tags).size===p.tags.length),id+" 标签异常");
      check(p.ibu==null || (d.category==="啤酒" && Number.isFinite(p.ibu) && p.ibu>=0),id+" IBU 无效");
    }
    const absent=fields.filter(f=>p?.[f]==null && (f!=="ibu"||d.category==="啤酒") && !(f==="bitterness"&&p?.ibu!=null));
    missing.push({id,abv:!a,fields:absent});
    const g=totals[d.category]??={count:0,numeric:0,verified:0,pack:0,notes:0};
    g.count++;g.numeric+=Number(item.alcohol_percent!=null);g.verified+=Number(!!a);g.pack+=Number(a?.scope==="装瓶版");g.notes+=Number(!!p||!!verifiedNotes[id]);
  }
  return {errors,missing,totals};
}

if(require.main===module) {
  const report=validate(), seen=new Map();
  let count=0;
  for(const file of fs.readdirSync(path.join(dir,"pending")).filter(f=>/\.csv$/i.test(f))) {
    try {
      const result=checkPending(read("pending/"+file),seen);
      report.errors.push(...result.errors.map(e=>file+" "+e));
      result.hints.forEach(h=>console.warn(file,h));count+=result.count;
    } catch(e) {report.errors.push(file+" "+e.message);}
  }
  console.table(report.totals);
  console.log("待核 ABV",report.missing.filter(m=>m.abv).length,"条，待审 CSV",count,"行。逐项缺失见 research-queue.csv。未写入酒库。");
  if(process.argv.includes("--details")) console.log(JSON.stringify(report.missing,null,2));
  if(!report.errors.length) console.log("通过，218 款酒，13 款配方。");
  if(report.errors.length){console.error(report.errors.join("\n"));process.exitCode=1;}
}
module.exports={validate,checkPending,csv,queue,template};
