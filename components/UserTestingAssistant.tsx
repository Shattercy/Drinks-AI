"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { parseCategoryIntent } from "@/lib/category-intent";
import { recommendDrinks } from "@/lib/recommendation";
import { createId } from "@/lib/utils";
import { saveSession, updateSession, type UserTestSession } from "@/lib/user-test-storage";
import type { RecommendationInput, RecommendationResult } from "@/types/drink";

const scenarioMap = [
  { label: "🍻 朋友聚会", value: "party" }, { label: "🔥 烧烤夜宵", value: "bbq" },
  { label: "🌶 火锅", value: "hotpot" }, { label: "🍽 吃饭配酒", value: "dinner" },
  { label: "🎁 送礼", value: "gift" }, { label: "💼 商务", value: "business" },
  { label: "🌙 独自小酌", value: "solo" },
] as const;
const tasteOptions = ["清爽", "果香", "甜润", "麦香", "苦味", "烟熏", "木桶", "醇厚"];
const baseInput = (scenario: RecommendationInput["scene"]["occasion"]): RecommendationInput => ({
  scene: { occasion: scenario, people: "5-8", atmosphere: "casual" }, people: "5-8",
  budget: { max: 300, currency: "CNY" }, total_budget: 300, budget_type: "total",
  purpose: "easy_drinking", experience_level: "beginner", taste_preference: ["清爽"],
  mode: scenario === "solo" ? "discovery" : "normal",
});
function readProfile() {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("drink-guide-profile");
  return raw ? JSON.parse(raw) as { gender?: RecommendationInput["gender"]; tastes?: string[] } : null;
}

export function UserTestingAssistant() {
  const router = useRouter(); const params = useSearchParams();
  const urlScenario = (scenarioMap.find((item) => item.value === params.get("scenario"))?.value ?? "party") as RecommendationInput["scene"]["occasion"];
  const [input, setInput] = useState(() => baseInput(urlScenario));
  const [text, setText] = useState(""); const [results, setResults] = useState<RecommendationResult[]>([]);
  const [session, setSession] = useState<UserTestSession | null>(null); const [profileReady, setProfileReady] = useState(false);
  const [gender, setGender] = useState<RecommendationInput["gender"]>(); const [tastes, setTastes] = useState<string[]>(["清爽"]);
  useEffect(() => { setInput((current) => ({ ...current, scene: { ...current.scene, occasion: urlScenario } })); }, [urlScenario]);
  useEffect(() => { const profile = readProfile(); if (profile) { setGender(profile.gender); setTastes(profile.tastes?.length ? profile.tastes : ["清爽"]); } setProfileReady(true); }, []);
  const sceneLabel = useMemo(() => scenarioMap.find((item) => item.value === input.scene.occasion)?.label, [input.scene.occasion]);
  const applyScenario = (occasion: RecommendationInput["scene"]["occasion"]) => router.replace(`/ai?scenario=${occasion}`);
  const toggleTaste = (taste: string) => setTastes((current) => current.includes(taste) ? current.filter((item) => item !== taste) : current.length >= 3 ? current : [...current, taste]);
  const saveProfile = () => { localStorage.setItem("drink-guide-profile", JSON.stringify({ gender, tastes })); };
  const run = () => {
    const budget = Number(text.match(/预算\s*(\d+)/)?.[1] ?? input.total_budget ?? 300);
    const peopleNumber = /一个人|独饮/.test(text) ? 1 : Number(text.match(/(\d+)\s*个人/)?.[1] ?? 6);
    const people = peopleNumber === 1 ? "1" : peopleNumber <= 4 ? "2-4" : peopleNumber >= 8 ? "8+" : "5-8";
    const intent = parseCategoryIntent(text);
    const next: RecommendationInput = { ...input, total_budget: budget, budget: { ...input.budget, max: budget }, people, scene: { ...input.scene, people }, taste_preference: tastes, gender, mode: /尝新|宝藏|没喝过|探索/.test(text) ? "discovery" : input.mode, ...intent };
    if (/烧烤/.test(text)) next.scene.occasion = "bbq";
    if (/火锅/.test(text)) next.scene.occasion = "hotpot";
    if (/独饮|一个人/.test(text)) next.scene.occasion = "solo";
    const output = recommendDrinks(next);
    const distribution = output.reduce<Record<string, number>>((all, result) => ({ ...all, [result.drink.category]: (all[result.drink.category] ?? 0) + 1 }), {});
    const record: UserTestSession = { session_id: createId(), started_at: new Date().toISOString(), scenario: next.scene.occasion, raw_user_input: text, input: next, recommendation_results: output, number_of_questions: text ? 1 : 3, time_to_result: 0, clicked_drinks: [], liked_drinks: [], tried_drinks: [], disliked_drinks: [], selected_category: next.preferred_categories?.[0], selected_subcategory: next.preferred_subcategories?.[0], selected_scenario: next.scene.occasion, gender, category_intent_detected: Boolean(intent.preferred_categories?.length), category_constraint_applied: Boolean(next.preferred_categories?.length && !next.allow_cross_category), recommendation_category_distribution: distribution };
    saveSession(record); setInput(next); setResults(output); setSession(record);
  };
  const action = (id: string, field: "liked_drinks" | "tried_drinks" | "disliked_drinks") => { if (!session) return; const next = { ...session, [field]: [...session[field], id] }; setSession(next); updateSession(session.session_id, { [field]: next[field] }); };
  return <main className="min-h-screen bg-[#fffaf0]"><section className="mx-auto max-w-3xl px-5 py-8 sm:py-10">
    <Link href="/" className="text-sm font-semibold text-teal-700">← 返回首页</Link>
    <p className="mt-6 text-sm font-bold tracking-[.16em] text-amber-700">选酒指南AI</p><h1 className="mt-3 text-4xl font-black text-teal-800">今晚喝什么？</h1><p className="mt-3 text-stone-600">告诉我今天怎么喝，我帮你把酒选好。</p>
    <div className="mt-5 flex items-center justify-between rounded-2xl bg-teal-50 px-4 py-3"><span className="font-semibold">今晚场景：{sceneLabel}</span><button className="text-sm font-bold text-teal-700" onClick={() => applyScenario("party")}>清除</button></div>
    {profileReady && <div className="mt-5 rounded-3xl border border-amber-100 bg-white p-5 shadow-sm"><p className="font-bold">先让我了解你一点 <span className="text-sm font-normal text-stone-500">（可跳过）</span></p><p className="mt-3 text-sm font-semibold">性别：仅用于 Beta 研究统计，不参与酒类判断</p><div className="mt-2 flex flex-wrap gap-2">{([["male","男"], ["female","女"], ["other","其他"], ["prefer_not_to_say","不方便透露"]] as const).map(([value, label]) => <button key={value} onClick={() => setGender(value)} className={`rounded-full border px-3 py-2 text-sm ${gender === value ? "border-amber-500 bg-amber-50 text-amber-700" : "border-stone-200"}`}>{label}</button>)}</div><p className="mt-4 text-sm font-semibold">你平时更喜欢哪种感觉？<span className="ml-1 font-normal text-stone-500">最多 3 个</span></p><div className="mt-2 flex flex-wrap gap-2">{tasteOptions.map((taste) => <button key={taste} onClick={() => toggleTaste(taste)} className={`rounded-full border px-3 py-2 text-sm ${tastes.includes(taste) ? "border-teal-600 bg-teal-50 text-teal-800" : "border-stone-200"}`}>{taste}</button>)}</div><button className="mt-4 text-sm font-bold text-teal-700" onClick={saveProfile}>保存这些偏好</button></div>}
    <div className="mt-5 rounded-3xl bg-white p-5 shadow-sm"><p className="font-bold">选择或修改场景</p><div className="mt-3 flex flex-wrap gap-2">{scenarioMap.map((item) => <button className={`rounded-full border px-3 py-2 text-sm ${input.scene.occasion === item.value ? "border-amber-500 bg-amber-50 font-bold text-amber-700" : "border-amber-200"}`} key={item.value} onClick={() => applyScenario(item.value)}>{item.label}</button>)}</div><textarea className="mt-5 min-h-28 w-full rounded-2xl border border-stone-200 p-4" placeholder="例如：周末 6 个人烧烤，预算 300，想喝点不一样的" value={text} onChange={(event) => setText(event.target.value)} /><button className="mt-3 w-full rounded-xl bg-amber-600 py-3 font-bold text-white" onClick={run}>帮我选酒</button></div>
    {results.length > 0 && <section className="mt-8"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-black">我会这样帮你选</h2><div className="flex gap-3 text-sm font-bold"><button onClick={() => setResults([])} className="text-teal-700">← 修改需求</button><Link href="/" className="text-teal-700">首页</Link></div></div><div className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm"><strong>这次我按这些条件帮你选：</strong><div className="mt-2 flex flex-wrap gap-2"><span>{sceneLabel}</span><span>💰 ¥{input.total_budget} 以内</span>{input.preferred_categories?.map((item) => <span key={item}>🥃 {item}</span>)}{input.mode === "discovery" && <span>💎 想探索新酒</span>}</div></div>{results.length < 3 && <p className="mt-4 rounded-2xl bg-orange-50 p-4 text-sm text-orange-800">当前测试酒库里只有 {results.length} 款酒符合你的明确条件。要不要放宽预算或风味条件？</p>}<div className="mt-4 grid gap-4">{results.map((result) => <article className="rounded-3xl bg-white p-5 shadow-sm" key={result.recommendation_type}><p className="text-sm font-bold text-amber-700">{result.recommendation_type === "safe_choice" ? "🛡 稳妥首选" : result.recommendation_type === "best_value" ? "💰 高性价比" : "💎 宝藏发现"}</p><h3 className="mt-2 text-xl font-black">{result.drink.name}</h3><p className="text-sm text-stone-500">{result.drink.brand} · {result.drink.category} · {result.drink.subcategory} · 参考价格 ¥{result.drink.price_min}–{result.drink.price_max}</p><p className="mt-3 text-sm">建议 {result.suggested_quantity} 份，预计 ¥{result.estimated_total_price}，人均约 ¥{result.estimated_per_person}</p><p className="mt-3 font-semibold">为什么是它？</p><p className="text-sm text-stone-600">{result.decision_reason}</p><p className="mt-3 font-semibold">你需要知道</p><p className="text-sm text-stone-600">{result.tradeoff}</p><div className="mt-4 flex gap-2"><button onClick={() => action(result.drink.id, "liked_drinks")}>❤️ 想喝</button><button onClick={() => action(result.drink.id, "tried_drinks")}>🍺 我喝过</button><button onClick={() => action(result.drink.id, "disliked_drinks")}>👎 不适合</button></div></article>)}</div></section>}
  </section></main>;
}
