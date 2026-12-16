import { Card } from "@/components/ui/card";

const traits = [{ label: "清爽", value: 88 }, { label: "麦香", value: 82 }, { label: "果香", value: 68 }, { label: "苦味", value: 36 }];

export function TasteProfile() {
  return <Card className="border-amber-100 bg-white/85 p-6"><p className="text-sm font-semibold text-teal-600">你的口味画像</p><h2 className="mt-1 text-xl font-bold">偏爱清爽麦香，也愿意尝试果味</h2><div className="mt-5 grid grid-cols-2 gap-4">{traits.map((trait) => <div key={trait.label}><div className="flex justify-between text-sm"><span>{trait.label}</span><span>{trait.value}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-teal-600" style={{ width: `${trait.value}%` }} /></div></div>)}</div><p className="mt-5 text-sm text-stone-600">推荐方向：小麦啤酒、拉格、果香 IPA</p></Card>;
}
