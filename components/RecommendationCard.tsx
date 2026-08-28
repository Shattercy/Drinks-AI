import Link from "next/link";
import type { Recommendation } from "@/types/wine";
import { Card } from "@/components/ui/card";

export function RecommendationCard({ wine }: { wine: Recommendation }) {
  return <Card className="border-amber-100 bg-white/90 p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold text-teal-600">{wine.category} · {wine.subCategory}</p><h3 className="mt-1 text-lg font-bold">{wine.name}</h3></div><span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-700">{wine.score}% 匹配</span></div><p className="mt-3 text-sm text-stone-600">{wine.priceRange} · {wine.alcohol} · {wine.volume}</p><div className="mt-3 flex flex-wrap gap-2">{wine.flavorTags.map((tag) => <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs text-teal-800" key={tag}>{tag}</span>)}</div><p className="mt-4 text-sm leading-6 text-stone-700">{wine.reason}</p><Link href={`/wine/${wine.id}`} className="mt-4 inline-block text-sm font-semibold text-amber-700">查看详情 →</Link></Card>;
}
