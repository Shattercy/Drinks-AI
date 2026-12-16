require("./register-typescript.cjs");
const {drinkCatalog,categoryCode,matchesStyle}=require("../lib/drink-catalog.ts");
const {recommendDrinks,passesSafeGate,passesPriceTierGate,peopleCount,purchaseEstimate}=require("../lib/decision-recommendation.ts");
const {validateDrinks,libraryCoverage}=require("../lib/validate-drinks.ts");
const {discoveryTestCases}=require("../data/discovery-test-cases.ts");
const {recommendationTestCases}=require("../data/recommendation-test-cases.ts");
const cases=[...discoveryTestCases,...recommendationTestCases].map(tc=>{
 const input=tc.input,results=recommendDrinks(input),errors=[],reviews=[];
 const limit=input.budget_type==="total"?input.total_budget??input.budget.max:input.budget.max;
 if(!results.length)reviews.push("无合格候选");
 if(new Set(results.map(r=>r.drink.id)).size!==results.length)errors.push("角色重复");
 for(const r of results) {
  for(const d of [r.drink,...(r.alternative?[r.alternative]:[])]) {
   if(purchaseEstimate(d,input).total>limit)errors.push("超预算");
   if(input.preferred_categories?.length&&!input.preferred_categories.map(categoryCode).includes(categoryCode(d.category)))errors.push("跨显式品类");
   if(input.preferred_subcategories?.length&&!input.preferred_subcategories.some(s=>matchesStyle(d,s)))errors.push("跨显式风格");
   if(!passesPriceTierGate(d,input))errors.push("档位门槛未满足");
   if(r.recommendation_type==="safe_choice"&&!passesSafeGate(d,input))errors.push("稳妥场景门槛未满足");
  }
  if(r.recommendation_type==="hidden_gem"&&(r.drink.value_score<78||r.drink.rarity_score<55||r.drink.surprise_score<65))errors.push("伪宝藏");
 }
 if(results.length<3)reviews.push("部分角色候选不足，未降低门槛补位");
 const safe=results.find(r=>r.recommendation_type==="safe_choice");
 if(input.taste_preference.length&&safe?.debug.tasteScore<55)reviews.push("稳妥首选与旧口味标签匹配偏低");
 if(peopleCount(input.people)>1&&!input.budget_type)reviews.push("旧Case未说明总预算或单瓶预算，按单瓶处理；不能据此验证多人总价");
 return {id:tc.id,name:tc.name,status:errors.length?"FAIL":reviews.length?"NEEDS REVIEW":"PASS",
 note:errors.length?errors.join("；"):reviews.length?reviews.join("；"):"规则约束通过；主观口味仍需真人验证",
 results:results.map(r=>({role:r.recommendation_type,name:r.drink.name,price:[r.drink.price_min,r.drink.price_max],quantity:r.suggested_quantity,total:r.estimated_total_price,score:r.score,debug:r.debug}))};
});
const report={validation_errors:validateDrinks(drinkCatalog),coverage:libraryCoverage(drinkCatalog),cases};
if(process.argv.includes("--markdown")){
 console.log("# V4 推荐回归报告\n\n此报告由测试输入与当前规则生成。PASS 仅表示列明的规则约束通过，不代表口味和参考价格已由真人验证。\n");
 console.log("| Case | 稳妥首选 | 高性价比 | 宝藏发现 | 状态 |\n|---|---|---|---|---|");
 for(const c of cases)console.log("| "+[c.id+" "+c.name,...["safe_choice","best_value","hidden_gem"].map(role=>{const r=c.results.find(r=>r.role===role);return r?r.name+"（¥"+r.price.join("–")+" / 瓶，"+r.quantity+"瓶合计¥"+r.total+"）":"无合格候选";}),c.status].join(" | ")+" |");
 console.log("\n## 需要复核\n");
 for(const c of cases.filter(c=>c.status!=="PASS"))console.log("- "+c.id+"："+c.note+"。");
 console.log("\n## 数据覆盖\n\n总量："+report.coverage.total+"；有效相似关系组："+report.coverage.relation_groups+"。\n");
 for(const key of ["categories","tiers","beer_styles"]){
  console.log("\n### "+key+"\n\n| 分类 | 数量 |\n|---|---|");
  for(const [name,n] of Object.entries(report.coverage[key]))console.log("| "+name+" | "+n+" |");
 }
}else console.log(JSON.stringify(report,null,2));
