"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import rawDrinks from "@/data/drinks.json";
import type { Drink } from "@/types/drink";

const drinks = rawDrinks as Drink[];
const scenes = [
  { label: "🍻 朋友聚会", value: "party" }, { label: "🔥 烧烤夜宵", value: "bbq" },
  { label: "🌶 火锅", value: "hotpot" }, { label: "🍽 吃饭配酒", value: "dinner" },
  { label: "🎁 送礼", value: "gift" }, { label: "💼 商务", value: "business" },
  { label: "🌙 独自小酌", value: "solo" }, { label: "💎 想发现点没喝过的", value: "solo" },
] as const;
const categories = [
  { label: "全部", values: undefined }, { label: "啤酒", values: ["啤酒"] }, { label: "白酒", values: ["白酒"] },
  { label: "威士忌", values: ["威士忌"] }, { label: "其他洋酒", values: ["洋酒", "其他"] },
  { label: "葡萄酒", values: ["红酒", "白葡萄酒"] },
];
const shortSubcategory = (subcategory: string) => subcategory.replace("啤酒", "").replace("型", "");

export function HomeV3() {
  const [selectedScene, setSelectedScene] = useState<string>(); const [category, setCategory] = useState("全部"); const [subcategory, setSubcategory] = useState("全部");
  const categoryConfig = categories.find((item) => item.label === category) ?? categories[0];
  const categoryDrinks = useMemo(() => drinks.filter((drink) => !categoryConfig.values || categoryConfig.values.includes(drink.category)), [categoryConfig]);
  const subcategories = useMemo(() => ["全部", ...Array.from(new Set(categoryDrinks.map((drink) => drink.subcategory)))], [categoryDrinks]);
  const shown = categoryDrinks.filter((drink) => subcategory === "全部" || drink.subcategory === subcategory);
  const countFor = (values?: string[]) => drinks.filter((drink) => !values || values.includes(drink.category)).length;
  return <main className="min-h-screen bg-[#fffaf0]"><section className="mx-auto max-w-4xl px-5 py-12 sm:px-6 sm:py-20">
    <p className="font-bold tracking-[.18em] text-amber-700">选酒指南AI</p><h1 className="mt-4 text-5xl font-black leading-tight text-teal-800 sm:text-7xl">今晚喝什么？</h1><p className="mt-5 max-w-xl text-lg leading-8 text-stone-600">告诉我今天怎么喝，我帮你把酒选好。</p>
    <div className="mt-8 flex flex-wrap gap-3"><Link className="rounded-xl bg-amber-600 px-5 py-3 font-bold text-white" href="/ai">帮我选酒</Link><Link className="rounded-xl border border-teal-700 px-5 py-3 font-bold text-teal-800" href="/ai">发现宝藏酒</Link></div>
    <div className="mt-14"><p className="font-bold text-stone-600">从今晚的场景开始</p><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{scenes.map((scene, index) => <button key={`${scene.label}-${index}`} onClick={() => setSelectedScene(scene.value)} className={`rounded-2xl border p-4 text-left font-semibold shadow-sm transition ${selectedScene === scene.value ? "border-amber-500 bg-amber-50 text-amber-800 ring-1 ring-amber-400" : "border-transparent bg-white"}`}>{scene.label}{selectedScene === scene.value && <span className="float-right">✓</span>}</button>)}</div>{selectedScene && <div className="mt-4 rounded-2xl bg-teal-50 p-4"><p className="font-semibold">已选择：{scenes.find((item) => item.value === selectedScene)?.label}</p><Link href={`/ai?scenario=${selectedScene}`} className="mt-3 inline-block rounded-xl bg-teal-700 px-4 py-2 font-bold text-white">按这个场景帮我选酒</Link></div>}</div>
    <section className="mt-14"><p className="font-bold text-stone-600">按酒类看看</p><div className="mt-3 flex gap-2 overflow-x-auto pb-2">{categories.map((item) => <button onClick={() => { setCategory(item.label); setSubcategory("全部"); }} key={item.label} className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${category === item.label ? "border-amber-500 bg-amber-50 text-amber-700" : "border-stone-200 bg-white"}`}>{item.label} {countFor(item.values)}</button>)}</div>{category !== "全部" && <div className="mt-3 flex gap-2 overflow-x-auto pb-2">{subcategories.map((item) => <button onClick={() => setSubcategory(item)} key={item} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${subcategory === item ? "bg-teal-700 text-white" : "bg-teal-50 text-teal-800"}`}>{item === "全部" ? `全部${category}` : shortSubcategory(item)}</button>)}</div>}<div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{shown.map((drink) => <Link href={`/wine/${drink.id}`} key={drink.id} className="rounded-2xl bg-white p-4 shadow-sm transition hover:shadow-md"><p className="text-sm font-bold text-amber-700">{drink.category} · {drink.subcategory}</p><h2 className="mt-1 text-lg font-black text-teal-800">{drink.name}</h2><p className="mt-1 text-sm text-stone-500">{drink.brand} · ¥{drink.price_min}–{drink.price_max}</p><div className="mt-3 flex flex-wrap gap-1">{drink.taste_profile.flavor_tags.slice(0, 3).map((tag) => <span className="rounded-full bg-stone-100 px-2 py-1 text-xs" key={tag}>{tag}</span>)}</div><p className="mt-3 text-sm text-stone-600">适合：{drink.user_level.join(" / ")}</p></Link>)}</div></section>
  </section></main>;
}
