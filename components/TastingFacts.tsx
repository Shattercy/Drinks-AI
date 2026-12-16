import { verifiedNotes } from "@/data/verified-notes";
import { evidenceFor, sources } from "@/lib/drink-evidence";
import type { Drink } from "@/types/drink";

function Reference({ id, label }: { id: string; label: string }) {
  const source = sources[id];
  if (!source || source.grade === "D") return null;
  return <a href={source.url} target="_blank" rel="noopener noreferrer"
    className="break-words text-xs leading-6 text-teal-800 underline underline-offset-2">
    {label} · {source.grade === "A" ? "品牌资料" : source.grade === "B" ? "授权渠道" : "第三方资料"} · {source.checked_at} ↗
  </a>;
}

export function AlcoholEvidence({ drink }: { drink: Drink }) {
  const record = evidenceFor(drink);
  const fact = record?.alcohol;
  return <div className="mt-3 text-xs leading-5 text-stone-600">
    {fact ? <>
      <p>度数依据 · {fact.market} · {fact.variant} · {fact.scope === "装瓶版" ? drink.volume_ml + " ml" : "品牌公布值，包装待核"}。购买前请核对当地瓶标。</p>
      <Reference id={fact.source} label="核对酒精度" />
    </> : <>
      <p>{drink.alcohol_percent != null && "原库标注 · "}{record?.review?.reason ?? "暂无本版本的酒精度资料"}。</p>
      {record?.review?.source && <Reference id={record.review.source} label="查看版本资料" />}
    </>}
  </div>;
}

export function TastingFacts({drink, detailed = false}:{drink:Drink; detailed?:boolean}) {
  const tasting = evidenceFor(drink)?.tasting;
  const prior = verifiedNotes[drink.id];
  const facts = tasting?.tags ?? prior?.tags;
  const tags = facts ?? drink.taste_profile.flavor_tags;
  const parts = [
    ["香气", tasting?.aroma], ["入口", tasting?.palate], ["余味", tasting?.finish],
    ["酒体", tasting?.body], ["甜感", tasting?.sweetness], ["酸感", tasting?.acidity],
    ["苦度", tasting?.ibu != null ? tasting.ibu + " IBU" : tasting?.bitterness],
    ["酒精感", tasting?.alcoholFeel],
  ].filter(([, value]) => value);
  return <>
    {tags.length > 0 && <div className="my-2 flex flex-wrap items-center gap-1.5">
      {!facts && <span className="text-xs text-stone-500">编辑标签</span>}
      {[...new Set(tags)].map(tag=><span key={tag} className="rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-900">{tag}</span>)}
    </div>}
    <p className="text-sm leading-6 text-stone-700">
      {tasting?.specialFeatures ? tasting.specialFeatures + "。" : prior?.note ??
        `${drink.name}属于${drink.subcategory}。暂缺本款的独立品鉴资料，标签仅供初筛。`}
    </p>
    {parts.length > 0 && <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 text-sm leading-6 text-stone-700">
      {parts.map(([label,value])=><div className="contents" key={label}>
        <dt className="text-stone-500">{label}</dt><dd>{value}</dd>
      </div>)}
    </dl>}
    {detailed && <>
      {!!facts?.length && <p className="mt-2 text-sm leading-6 text-stone-700">
        {drink.taste_profile.flavor_tags.some(tag=>/泥煤|烟熏/.test(tag))
          ? "适合想比较烟熏层次的人。若你排斥烟味，建议跳过。"
          : tasting?.ibu != null && tasting.ibu >= 40
            ? "适合想比较酒花和苦味的人。若你怕苦，可以先找苦度较低的款式。"
            : `如果想了解${facts.slice(0,2).join("、")}的特点，可以从这款入手。若对${facts[0]}不感兴趣，可以先看同类其他款。`}
      </p>}
      {tasting ? <Reference id={tasting.source} label="查看品鉴依据" /> :
        prior && <a className="text-xs text-teal-800 underline" target="_blank" rel="noopener noreferrer" href={prior.url}>品牌品鉴资料 ↗</a>}
    </>}
  </>;
}
