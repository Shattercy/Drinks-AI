"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { nlpTestCases } from "@/data/nlp-test-cases";
import { allCases } from "@/data/nlp-regression";
import { evaluateDiscovery, runDiscoveryCase } from "@/lib/nlp-regression";
import { parseDiscoveryConversation } from "@/lib/discovery-input";
import { categoryLabel, priceLabel, priceInfo, priceNote, sceneLabels } from "@/lib/drink-catalog";

const roles = { safe_choice: "稳妥首选", best_value: "高性价比", hidden_gem: "宝藏发现", scene_match: "条件匹配" };
const prices = { neutral: "比较不同价位", economical: "控制开支", balanced: "兼顾品质和价格", step_up: "贵一点", premium: "偏贵", high_end: "高端", top: "顶级", most_expensive: "最贵优先", value: "性价比", premium_value: "有分量，兼顾性价比" };
const recipients = { leader: "领导", client: "客户", elder: "长辈", friend: "朋友", other: "未指定", partner: "伴侣", family: "家人" };

export default function NlpPlayground() {
  const [draft, setDraft] = useState<string>(nlpTestCases[0]);
  const [turns, setTurns] = useState<string[]>([nlpTestCases[0]]);
  const [followup, setFollowup] = useState("");
  const [batch, setBatch] = useState<ReturnType<typeof runDiscoveryCase>[]>([]);
  const { parsed, outcome, recipes } = useMemo(() => evaluateDiscovery(turns), [turns]);
  const { input } = parsed;
  const query = turns.join(" → ");
  function run(next: string[]) {
    setTurns(next);
    setFollowup("");
    setDraft(next[0]);
  }
  const results = outcome?.results ?? [];
  const distribution = new Map<string,number>();
  for (const result of results) {
    const category = categoryLabel(result.drink.category);
    distribution.set(category, (distribution.get(category) ?? 0) + 1);
  }

  return <main className="mx-auto max-w-6xl space-y-8 px-5 py-8 text-stone-800">
    <header>
      <p className="text-sm font-bold text-teal-800">内部工具</p>
      <h1 className="mt-2 text-3xl font-black">自然语言推荐测试台</h1>
    </header>
    <form className="rounded-2xl border bg-white p-5" onSubmit={event => { event.preventDefault(); run([draft.trim()]); }}>
      <label className="block font-bold" htmlFor="nlp-input">原始用户输入</label>
      <textarea id="nlp-input" className="mt-2 min-h-24 w-full rounded-xl border p-3" value={draft} onChange={event => setDraft(event.target.value)} />
      <button type="submit" disabled={!draft.trim()} className="mt-3 rounded-xl bg-teal-800 px-5 py-3 font-bold text-white disabled:opacity-50">单句测试</button>
      <button type="button" onClick={() => setBatch(allCases.map(runDiscoveryCase))} className="ml-2 rounded-xl border border-teal-800 px-4 py-3 font-bold text-teal-800">运行全部 {allCases.length} 条</button>
    </form>
    <form className="rounded-2xl border bg-white p-5" onSubmit={event => {event.preventDefault(); run([...turns,followup.trim()]);}}>
      <h2 className="font-bold">连续补充条件</h2>
      {turns.map((turn,index) => <details className="mt-2 text-sm" key={index}>
        <summary className="cursor-pointer">{index+1} · {turn}</summary>
        <pre className="mt-2 whitespace-pre-wrap break-all rounded-xl bg-stone-50 p-3">{JSON.stringify(parseDiscoveryConversation(turns.slice(0,index+1)).input,null,2)}</pre>
      </details>)}
      <div className="mt-4 flex gap-2"><input aria-label="下一轮" placeholder="上限改成 300" className="min-w-0 flex-1 rounded-xl border p-3" value={followup} onChange={e => setFollowup(e.target.value)}/>
      <button className="rounded-xl bg-teal-800 px-4 text-white" disabled={!followup.trim()}>追加一轮</button></div>
    </form>
    {batch.length > 0 && <section id="batch" className="rounded-2xl border bg-white p-5">
      <h2 className="text-xl font-bold">批量回归 · {batch.filter(row => !row.errors.length).length} / {batch.length} 符合预期</h2>
      <p className="mt-2 text-sm">30 条专项 + 4 组多轮 + 15 条消费场景。配方、无匹配提示及追问单独标记。</p>
      <ol className="mt-4 max-h-96 space-y-3 overflow-auto text-sm">
        {batch.map(({example, outcome, errors, recipes, parsed},index) => <li key={index} className="border-t pt-2">
          <button className="text-left font-bold text-teal-800" onClick={() => run(example.turns)}>{index+1} · {example.turns.join(" → ")}</button>
          <div className={errors.length ? "text-red-800" : "text-stone-600"}>{errors.length ? errors.join(" / ") : "通过"} · {outcome?.results.map(({drink})=>drink.name+" "+priceLabel(drink)+(priceInfo(drink).packs.length ? "（"+priceInfo(drink).basis+"）" : "")).join("、") || recipes.map(r=>r.name).join("、") || (parsed.missing.length ? "追问方向" : "无匹配")}</div>
        </li>)}
      </ol>
    </section>}
    <div aria-live="polite" className="space-y-8">
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-xl font-bold">本次实际意图</h2>
        <p className="mt-3 break-words">{query}</p>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div><dt className="font-bold">场景</dt><dd>{input.scenario_explicit ? sceneLabels[input.scene.occasion] : "未指定"}</dd></div>
          <div><dt className="font-bold">对象</dt><dd>{recipients[input.recipient?.relationship ?? "other"]}</dd></div>
          <div><dt className="font-bold">品类</dt><dd>{input.allow_cross_category ? "开放全库" : input.preferred_categories?.map(categoryLabel).join("、") || "按明确风格"}</dd></div>
          <div><dt className="font-bold">金额</dt><dd>{input.natural_intent?.budget === "unknown" ? "未知，直接按品类价格分布比较" : `参考上限 ¥${outcome?.limit ?? input.budget.max}`}{input.natural_intent?.assortment && "（整组）"}</dd></div>
          <div><dt className="font-bold">价格倾向</dt><dd>{prices[input.natural_intent?.price ?? "neutral"]}</dd></div>
          <div><dt className="font-bold">偏好</dt><dd>{[input.preferred_subcategories?.join("、"), input.natural_intent?.cocktail && "调酒基酒", input.natural_intent?.mild && "低酒精感", input.mode === "discovery" && "探索新品"].filter(Boolean).join(" · ") || "无额外限制"}</dd></div>
          <div><dt className="font-bold">计价与数量</dt><dd>{input.budget_type === "per_person" ? "人均" : input.budget_type === "total" ? "总额" : "单瓶"} · {input.budget.max || "不限"} · {input.quantity ? input.quantity+" 瓶" : "按人数估算"}</dd></div>
          <div><dt className="font-bold">口味与产地</dt><dd>{[...input.taste_preference,input.origin].filter(Boolean).join("、")||"不限"}</dd></div>
          <div><dt className="font-bold">排除</dt><dd>{[input.disliked_categories,input.disliked_subcategories,input.disliked_brands,input.excluded_flavors,input.disliked_drinks].flat().filter(Boolean).join("、")||"无"}</dd></div>
        </dl>
        <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          <p>必须具备的风味 · {input.required_flavors?.join("、") || "无"}</p>
          <p>{input.natural_intent?.target_is_unit?"目标单价":"目标金额"} · {input.natural_intent?.target_price ? "¥"+input.natural_intent.target_price : "未指定"}</p>
        </div>
        <details className="mt-3"><summary className="cursor-pointer font-semibold">完整生效条件（关闭记忆）</summary>
          <pre className="whitespace-pre-wrap break-all p-3 text-xs">{JSON.stringify(input,null,2)}</pre>
        </details>
        {input.natural_intent?.recipe && <div className="mt-4">{recipes.length ? recipes.map(r => <Link className="underline" key={r.id} href={"/mixology?recipe="+r.id}>{r.name}</Link>) : "当前材料无法匹配经典配方，未替换基酒。"}</div>}
        {parsed.missing.length>0&&<p className="mt-4 text-amber-900">信息有待确认：{parsed.missing.map(key => ({ budget: "金额", direction: "场景、口味或酒类", people: "人数" }[key])).join("、")}</p>}
      </section>
      {outcome && <>
        <section className="rounded-2xl border bg-white p-5">
          <h2 className="text-xl font-bold">从入池到排序</h2>
          <p className="my-2 text-sm">{outcome.ordering}</p>
          <p className="mb-2 text-sm">价格基准 · {outcome.categoryBasis?"预算内同品类全样本，按单位参考价上限取分位，不随口味和历史缩小":"按当前可选品类和约束比较单品参考价上限"}</p>
          <p className="font-semibold">初始 {outcome.categories.reduce((n,c)=>n+c.initial,0)} 款 → 合格 {outcome.ranking.length} 款 → 展示 {results.length} 款</p>
          <ol className="mt-3 grid gap-1 text-sm sm:grid-cols-2">{outcome.funnel.map(stage=>
            <li key={stage.reason} className="flex justify-between gap-2 border-b py-1"><span>{stage.reason}</span><span className="shrink-0">减 {stage.removed} · 余 {stage.remaining}</span></li>)}</ol>
          <details className="mt-3">
            <summary className="cursor-pointer font-semibold">合格候选、价格分位与各角色分数</summary>
            <p className="text-xs text-stone-600">价格档按从低到高的样本取值，位置为（样本数 − 1）× 分位向下取整，从 0 开始。下方占比统计参考价上限不高于本款的样本，遇到并列价或小样本可与分档边界不同。“无资格”代表该角色不适用。</p>
            <ol className="mt-2 max-h-96 overflow-auto text-sm">{[...outcome.ranking].sort((a,b)=>(a.position??99)-(b.position??99)||b.unit-a.unit).map(row=>
              <li key={row.id} className="border-t py-2">
                <b>{row.position ? "第 "+row.position+" 位 · " : ""}{row.name}</b> · {row.category} · ¥{row.unit} · 同价及以下占比 {row.price_percentile}% · 合计 ¥{row.total}
                <p>口味 {Math.round(row.taste)} · 预算 {row.budget} · 编辑指标 {row.quality} · {row.position?roles[row.decision as keyof typeof roles]:row.decision}</p>
                <p>{Object.entries(row.roles).map(([key,value])=>roles[key as keyof typeof roles]+" "+(value??"无资格")).join(" · ")}</p>
              </li>)}</ol>
          </details>
        </section>
        <section>
          <h2 className="text-xl font-bold">各品类筛选过程 <span className="text-base font-normal">共 {outcome.categories.reduce((total,row)=>total+row.initial,0)} 款</span></h2>
          <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
            {outcome.categories.map(row => {
              const reasons = new Map<string, typeof row.rejected>();
              for (const item of row.rejected) {
                const items = reasons.get(item.reason) ?? [];
                items.push(item);
                reasons.set(item.reason, items);
              }
              return <article key={row.category} className="min-w-0 rounded-xl border bg-white p-4">
                <h3 className="font-bold">{categoryLabel(row.category)}</h3>
                <p className="mt-2 text-sm">入池 {row.initial} → 约束 {row.after_constraints} → 价格 {row.after_price} → 合格 {row.qualified} → 入选 {row.selected}</p>
                <p className="mt-2 text-sm text-stone-600">价格样本 {row.price_sample ?? 0} 款 · 品类价格区间 {row.price_window ? `¥${row.price_window.min}–${row.price_window.max}` : "无额外区间"}</p>
                {[...reasons].map(([reason, drinks]) => <details key={reason} className="mt-2 text-sm">
                  <summary className="cursor-pointer">{reason} · {drinks.length}</summary>
                  <ul className="mt-2 max-h-56 overflow-auto pl-4">{drinks.map(item => <li key={item.id}>{item.name} · 参考上限 ¥{item.upper_price}</li>)}</ul>
                </details>)}
                {row.qualified>row.selected&&<p className="mt-2 text-sm text-stone-600">通过约束、排序后未入选 {row.qualified-row.selected} 款</p>}
              </article>;
            })}
          </div>
        </section>
        <section>
          <h2 className="text-xl font-bold">最终推荐 · {results.length} 款</h2>
          <p className="mt-2 text-sm">{distribution.size ? [...distribution].map(([category, count])=>`${category} ${count} 款`).join(" · ") : "没有合格酒款，筛除原因见上方。"}</p>
          {outcome.assortmentTotal!==undefined && <p className="mt-2 text-sm">各选一瓶，组合参考上限 ¥{outcome.assortmentTotal}</p>}
          <p className="mt-2 text-sm text-stone-600">{priceNote}</p>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            {results.map(({ drink, recommendation_type: role, reason, quality_reason, value_reason, suits, not_for })=><article key={drink.id} className="min-w-0 rounded-xl border bg-white p-5">
              <p className="text-sm font-bold text-teal-800">{roles[role]}</p>
              <h3 className="mt-2 text-lg font-bold"><Link className="underline" href={`/wine/${drink.id}`}>{drink.name}</Link></h3>
              <p className="mt-1 text-sm">{drink.brand} · {categoryLabel(drink.category)} · {priceLabel(drink)} · {priceInfo(drink).caption}</p>
              <p className="mt-3 leading-6">{reason}</p>
              <dl className="mt-3 space-y-2 text-sm leading-6">
                <div><dt className="font-bold">品牌和风味</dt><dd>{quality_reason}</dd></div>
                <div><dt className="font-bold">性价比</dt><dd>{value_reason}</dd></div>
                <div><dt className="font-bold">适合</dt><dd>{suits}</dd></div>
                <div><dt className="font-bold">不适合</dt><dd>{not_for}</dd></div>
              </dl>
            </article>)}
          </div>
        </section>
      </>}
    </div>
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="mb-4 text-xl font-bold">用例回放</h2>
      <div className="grid gap-3 sm:grid-cols-2">{allCases.map(({turns: sample},index) =>
        <button key={index} className="text-left text-sm text-teal-900 underline" onClick={() => {run(sample); window.scrollTo(0,0);}}>{index+1} · {sample.join(" → ")}</button>)}</div>
    </section>
  </main>;
}
