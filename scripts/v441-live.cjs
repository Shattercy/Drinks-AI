// Run locally with node --env-file=.env.local scripts/v441-live.cjs. Synthetic questions only.
require("./register-typescript.cjs");
const {callDeepSeek}=require("../lib/assistant-service");
const {drinkCatalog}=require("../lib/drink-catalog");
const assert=require("node:assert/strict");
const catalog=id=>drinkCatalog.find(d=>d.id===id);
async function ask(question,history=[],check=()=>{}){
  const {status,body}=await callDeepSeek(question,null,false,fetch,history);
  const {code,model,provider,live,usage,duration_ms,drink_ids,recipe_ids,context_turns}=body;
  console.log(JSON.stringify({question,status,code,model,provider,live,usage,duration_ms,drink_ids,recipe_ids,context_turns}));
  if(status!==200){process.exitCode=1;return;}
  assert.equal(live,true);assert.equal(provider,"deepseek");assert.ok(drink_ids.every(catalog));
  assert.doesNotMatch(body.message,/从高到低第/);
  check(body);
  history.push({question,drink_ids,answer:body.message});
}
(async()=>{
  if(!process.env.DEEPSEEK_API_KEY){console.log("NOT_CONFIGURED");process.exitCode=1;return;}
  const history=[];
  await ask("今晚想喝点清爽的，不要太烈。",history,r=>assert.ok(r.drink_ids.length));
  if(!history.length)return;
  const prices=history[0].drink_ids.map(id=>catalog(id).price_max).sort((a,b)=>a-b);
  const median=(prices[Math.floor((prices.length-1)/2)]+prices[Math.floor(prices.length/2)])/2;
  await ask("那有没有便宜一点的？",history,r=>assert.ok(r.context_turns===1 && r.drink_ids.length && r.drink_ids.every(id=>catalog(id).price_max<median)));
  await ask("我不懂酒，推荐一款适合新手的。",[],r=>assert.ok(r.drink_ids.length===1&&catalog(r.drink_ids[0]).category==="啤酒"&&!r.message.includes("预算")));
  await ask("1664和福佳有什么区别。",[],r=>assert.ok(r.message.includes("杏桃")&&r.message.includes("芫荽")));
  await ask("威士忌泥煤味是什么。",[],r=>assert.ok(!r.drink_ids.length&&r.message.includes("泥煤")));
  await ask("家里有金酒、汤力水和青柠能做什么。",[],r=>assert.ok(r.recipe_ids.includes("gin-tonic")));
})().catch(e=>{console.error(e.name==="AssertionError"?e.message:"LIVE_TEST_ERROR");process.exitCode=1});
