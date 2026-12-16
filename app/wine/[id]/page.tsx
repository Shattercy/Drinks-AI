import { FlavorArt } from "@/components/FlavorArt";
import { feelings, matchesFeeling } from "@/lib/taste-intent";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categoryLabel, drinkCatalog, priceInfo, displayPrice, catalogAbvLabel, priceNote, priceTierLabels, sceneLabels } from "@/lib/drink-catalog";
import legacyDrinks from "@/data/legacy-drinks.json";
import { AlcoholEvidence, TastingFacts } from "@/components/TastingFacts";
import { TastingReviews } from "@/components/TastingReviews";
import { DrinkReviews } from "@/components/DrinkReviews";
import { PurchasePanel } from "@/components/PurchasePanel";
import { DrinkActions } from "@/components/DrinkActions";

export default async function DrinkDetailPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{reviewMode?:string}>}) {
  const requested=(await searchParams).reviewMode;
  const mode=requested==="demo"||requested==="off"?requested:process.env.NODE_ENV==="production"?"off":"demo";
  const {id}=await params, drink=drinkCatalog.find(d=>d.id===id);
  if(!drink) {
    const old=legacyDrinks.find(d=>d.id===id);
    if(!old)notFound();
    return <main className="mx-auto max-w-2xl px-5 py-12"><Link href="/" className="text-teal-800">← 返回首页</Link><h1 className="mt-6 text-3xl font-bold">{old.name}</h1><p className="mt-5 leading-7">这是旧版本测试酒款。当前规格尚待核验，V4暂不把它放入推荐池，历史反馈仍保留。</p><Link href="/ai" className="mt-5 inline-block rounded-xl bg-teal-800 p-3 text-white">重新找一款已收录的酒</Link></main>;
  }
  const art=feelings.find(f=>matchesFeeling(drink,f.id))?.id;
  const similar=drink.similar_drinks.map(id=>drinkCatalog.find(d=>d.id===id)).filter(d=>!!d);
  const sceneText=drink.suitable_scenes.map(s=>sceneLabels[s as keyof typeof sceneLabels]??s).join("、");
  return <main className="min-h-screen detail-sheet"><section className="mx-auto max-w-3xl px-4 py-4 sm:py-8">
    <nav className="flex justify-between text-sm font-bold text-teal-800"><Link href="/#catalog">← 浏览酒库</Link><Link href="/ai">继续找酒</Link></nav>
    <article className="mt-4 rounded-3xl border border-stone-200 bg-white p-5 sm:p-8">
      <div className="bottle-heading" data-art={art}>
      <div><p className="text-sm font-bold">{categoryLabel(drink.category)} · {drink.subcategory} · {priceTierLabels[drink.price_tier]}</p>
      <h1 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">{drink.name}</h1>
      <p className="mt-2 text-sm">{drink.brand} · {drink.country}</p></div>
      {art && <FlavorArt kind={art}/>}
      </div>
      {priceInfo(drink).packs.length?
        <p className="pack-price mt-5 text-2xl font-black">整箱参考价约 <span>{displayPrice(drink,false)}</span></p>:
        <p className="mt-5 text-2xl font-black">{displayPrice(drink)}<span className="ml-2 text-sm font-normal text-stone-500">{priceInfo(drink).basis}</span></p>}
      <p className="mt-2 text-xs leading-5 text-stone-500">{priceInfo(drink).packs.length?"价格核对":"价格来源 · "+priceInfo(drink).source} · {drink.source_checked_at}</p>
      {priceInfo(drink).packs.length>0 && <p className="text-sm leading-6">{priceInfo(drink).caption}</p>}
      <p className="mt-2 text-xs leading-6 text-stone-500">{priceNote}</p>
      <h2 className="mt-5 text-base font-bold text-teal-950">编辑风味笔记</h2><TastingFacts drink={drink} detailed/>
      <DrinkActions mode={mode} drink={drink} inlinePurchase={false}/>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Info label="参考规格" value={drink.volume_ml?drink.volume_ml+" ml":"未知"}/>
        <Info label="酒精度" value={catalogAbvLabel(drink)}/>
        <Info label="风格适合" value={drink.user_level.join(" / ")}/><Info label="参考场景" value={sceneText}/>
      </div>
      <AlcoholEvidence drink={drink}/>
      <p className="mt-4 text-sm leading-7 text-stone-600">产区信息 · {drink.region || "产区未知"}</p>
      <p className="mt-1 text-sm leading-7 text-stone-600">配餐可以考虑：{drink.food_pairing.join("、")}。</p>
      <p className="mt-3 text-sm leading-7 text-stone-600">购买前留意：{drink.avoid_tags.length?drink.avoid_tags.join("；"):"个人口味、实际规格和渠道价格可能不同，建议先小量尝试"}。</p>
      <Link href={"/ai?q="+encodeURIComponent("预算"+drink.price_max+"，我喜欢"+drink.name+"，想找类似但更有意思的")} className="mt-6 inline-block rounded-xl bg-teal-800 px-5 py-3 font-bold text-white">找类似但更有意思的 →</Link>
      <details className="mt-6 rounded-xl bg-stone-50 p-4"><summary className="cursor-pointer text-sm font-bold">数据从哪里来？</summary><p className="mt-3 text-xs leading-6 text-stone-600">{drink.data_note}</p><a href={drink.source_url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-bold text-teal-800">查看酒款资料与来源 ↗</a><p className="mt-1 text-xs text-stone-500">核对日期：{drink.source_checked_at}；来源核验酒款身份，不保证实时售价或中国市场有货。</p></details>
    </article>
    <TastingReviews key={id+mode} mode={mode} drink={drink}/>
    {!requested && process.env.NODE_ENV==="production" && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && <DrinkReviews drinkId={drink.id}/>}
    <PurchasePanel drink={drink}/>
    {similar.length>0&&<section className="mt-8"><h2 className="text-xl font-black text-teal-900">同一风格，还可以探索</h2><p className="mt-2 text-sm text-stone-600">这些是风格关系，不代表已通过你本次预算或送礼要求的筛选。</p><div className="mt-4 grid gap-3 sm:grid-cols-3">{similar.map(d=><Link href={"/wine/"+d.id+(requested?"?reviewMode="+mode:"")} key={d.id} className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs font-semibold text-amber-800">{d.subcategory}</p><h3 className="mt-2 font-bold text-teal-900">{d.name}</h3><p className="mt-3 text-sm">{displayPrice(d)} · {priceInfo(d).caption}</p></Link>)}</div></section>}
  </section></main>;
}
function Info({label,value}:{label:string;value:string}) {return <div className="min-w-0 rounded-xl bg-stone-50 p-3"><p className="text-xs text-stone-500">{label}</p><p className="mt-1 break-words text-sm font-semibold leading-6">{value}</p></div>;}
