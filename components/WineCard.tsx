import Link from "next/link";
import type { Drink } from "@/types/wine";
import { Card } from "@/components/ui/card";

export function WineCard({ wine }: { wine: Drink }) {
  return <Card className="overflow-hidden border-white/80 bg-white/85 transition hover:-translate-y-1 hover:shadow-lg"><div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-amber-100 via-orange-50 to-teal-50 text-5xl">{wine.image}</div><div className="p-5"><p className="text-xs font-semibold text-teal-600">{wine.category} · {wine.subCategory}</p><h3 className="mt-1 text-lg font-bold">{wine.name}</h3><p className="mt-2 text-sm text-stone-600">{wine.priceRange} · {wine.alcohol}</p><Link className="mt-4 inline-block text-sm font-semibold text-amber-700" href={`/wine/${wine.id}`}>查看详情 →</Link></div></Card>;
}
