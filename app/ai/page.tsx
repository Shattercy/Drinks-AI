"use client";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RecommendationCard } from "@/components/RecommendationCard";
import { SiteHeader } from "@/components/site-header";
import type { Recommendation, RecommendationInput } from "@/types/wine";
import { UserTestingAssistant } from "@/components/UserTestingAssistant";
const categories = ["不限", "啤酒优先", "白酒", "洋酒", "红酒", "白葡萄酒"] as const;
const scenes = ["聚餐", "烧烤夜宵", "火锅", "商务", "送礼", "约会", "自饮放松", "观赛 / 派对"];
const budgets = ["50 元以内", "50–150 元", "150–300 元", "300–500 元", "500 元以上"];
const people = ["1 人", "2–4 人", "5–8 人", "8 人以上"];
const flavors = ["清爽", "麦香", "苦味", "果香", "甜润", "浓郁", "烈感"];
const extras = ["精酿", "高度酒", "无醇"];
function LegacyAiPage() {
  const [input, setInput] = useState<RecommendationInput>({ category: "啤酒优先", scene: "聚餐", budget: "50–150 元", people: "2–4 人", flavors: ["清爽"], preferences: [] }); const [results, setResults] = useState<Recommendation[]>([]); const [loading, setLoading] = useState(false);
  const select = (key: "category" | "scene" | "budget" | "people", value: string) => setInput((p) => ({ ...p, [key]: value } as RecommendationInput)); const toggle = (key: "flavors" | "preferences", value: string) => setInput((p) => ({ ...p, [key]: p[key].includes(value) ? p[key].filter((x) => x !== value) : [...p[key], value] }));
  async function submit() { setLoading(true); try { const response = await fetch("/api/recommend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) }); setResults((await response.json() as { recommendations: Recommendation[] }).recommendations); } finally { setLoading(false); } }
  return <main className="min-h-screen"><SiteHeader /><section className="mx-auto max-w-3xl px-5 py-10 sm:py-16"><p className="text-sm font-bold tracking-[.2em] text-amber-700">AI DRINK SELECTOR</p><h1 className="mt-3 text-4xl font-black text-teal-800 sm:text-5xl">告诉我，这一杯为了什么。</h1><p className="mt-4 text-stone-600">选几个偏好，选酒指南AI会给出最适合你此刻的三款酒。</p><Card className="mt-8 border-amber-100 bg-white/90 p-5 sm:p-8"><OptionGroup label="酒类偏好" options={categories} value={input.category} onSelect={(v) => select("category", v)} /><OptionGroup label="饮用场景" options={scenes} value={input.scene} onSelect={(v) => select("scene", v)} /><OptionGroup label="预算" options={budgets} value={input.budget} onSelect={(v) => select("budget", v)} /><OptionGroup label="人数" options={people} value={input.people} onSelect={(v) => select("people", v)} /><ToggleGroup label="风味偏好（可多选）" options={flavors} values={input.flavors} onToggle={(v) => toggle("flavors", v)} /><ToggleGroup label="额外选择（可多选）" options={extras} values={input.preferences} onToggle={(v) => toggle("preferences", v)} /><Button className="mt-8 w-full" onClick={submit} disabled={loading}>{loading ? "正在为你搭配…" : "生成我的选酒建议"}</Button></Card>{results.length > 0 && <section className="mt-10"><p className="text-sm font-bold text-amber-700">为你推荐</p><h2 className="mt-1 text-2xl font-black">Top 3 酒款</h2><div className="mt-5 grid gap-4">{results.map((wine) => <RecommendationCard key={wine.id} wine={wine} />)}</div></section>}</section></main>;
}
function OptionGroup({ label, options, value, onSelect }: { label: string; options: readonly string[]; value: string; onSelect: (value: string) => void }) { return <div className="mt-8"><h2 className="font-bold">{label}</h2><div className="mt-3 flex flex-wrap gap-2">{options.map((option) => <button className={`rounded-full border px-4 py-2 text-sm font-semibold ${value === option ? "border-amber-500 bg-amber-50 text-amber-700" : "border-stone-200 bg-white text-stone-700"}`} key={option} onClick={() => onSelect(option)} type="button">{option}</button>)}</div></div>; }
function ToggleGroup({ label, options, values, onToggle }: { label: string; options: string[]; values: string[]; onToggle: (value: string) => void }) { return <div className="mt-8"><h2 className="font-bold">{label}</h2><div className="mt-3 flex flex-wrap gap-2">{options.map((option) => <button className={`rounded-full border px-4 py-2 text-sm font-semibold ${values.includes(option) ? "border-teal-600 bg-teal-50 text-teal-800" : "border-stone-200 bg-white text-stone-700"}`} key={option} onClick={() => onToggle(option)} type="button">{option}</button>)}</div></div>; }

export default function AiPage() { return <Suspense fallback={<main className="min-h-screen bg-[#fffaf0] p-6 text-teal-800">正在准备选酒工具…</main>}><UserTestingAssistant /></Suspense>; }
