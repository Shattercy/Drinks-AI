import { drinkCatalog, sceneLabels } from "@/lib/drink-catalog";
import type { DiscoveryOverrides } from "@/lib/discovery-input";
import type { DrinkCategory, PriceIntent, RecommendationInput as Input } from "@/types/drink";

const prices:Record<PriceIntent,string>={neutral:"未指定",economical:"经济实惠",balanced:"适中",premium:"贵",premium_value:"有排面，兼顾性价比",value:"性价比优先",step_up:"贵一点",high_end:"高端",top:"顶级",most_expensive:"最贵"};
const strengths={any:"未指定",low_abv:"低度数",lower_proof:"不要高度数",mild:"不要太烈",gentle:"入口柔和",low_burn:"酒精刺激低"};
const people={beginner:"新手",intermediate:"有些熟悉",expert:"经常探索"};
const unit={total:"总预算",per_person:"人均",per_item:"单瓶或罐"};
const unique=(xs:string[])=>[...new Set(xs)].join("、");

const styleName=(style:string)=>style==="saison"?"赛松（Saison）":style;
const exploration={distinct:"不太大众",niche:"小众",obscure:"冷门",rare:"特别稀有",exclude_popular:"排除大众品牌"};

export function RequestSummary({input:d,feeling,unrecognized=[]}:{input:Input;feeling?:string;unrecognized?:string[]}){
  const hard=d.required_flavors??[], banned=d.excluded_flavors??[];
  const barrel=hard.includes("雪莉桶")?"必须":banned.includes("雪莉桶")?"排除":d.taste_preference.includes("雪莉桶")?"偏好":undefined;
  const soft=d.taste_preference.filter(t=>!hard.includes(t)&&t!=="雪莉桶");
  const intent=d.natural_intent, t=intent?.target_price;
  const named=drinkCatalog.find(item=>item.id===d.named_id);
  const rows=[
    ["场景",d.scenario_explicit?sceneLabels[d.scene.occasion]:""],
    ["品类",named?.category||unique(d.preferred_categories??[])],
    ...(d.preferred_subcategories?.length?[["风格（必须）",unique(d.preferred_subcategories.map(styleName))]]:[]),
    ...(d.origin?[["来源（必须）",d.origin]]:[]),
    ...(d.region?[["产区", (d.region==="苏格兰斯佩塞"?"苏格兰斯佩赛":d.region)+"（必须）"]]:[]),
    ...(barrel?[["桶型","雪莉桶（"+barrel+"）"]]:[]),
    ...(d.niche?[["探索偏好",exploration[d.niche]]]:d.mode==="discovery"?[["模式","宝藏探索"]]:[]),
    ["价格偏好",prices[intent?.price??"neutral"]],
    ["预算",intent && intent.budget!=="unknown"?(d.saved_budget?"已保存 · ":"")+unit[d.budget_type??"per_item"]+
      (d.budget.min?" ¥"+d.budget.min+"–¥":" ≤ ¥")+d.budget.max+
      (intent.unit_limit!=null?" · 每瓶 ≤ ¥"+intent.unit_limit:d.budget_type==="per_item" && d.quantity && d.quantity>1?" · 合计 ≤ ¥"+d.total_budget:""):""],
    ...(d.preferred_brands?.length?[["品牌",unique(d.preferred_brands)]]:[]),
    ...(d.abv_range?[["酒精度（必须）",[
      d.abv_range.approximate_text,
      d.abv_range.min==null?"":(d.abv_range.exclusive_min?">":"≥")+d.abv_range.min+"%",
      d.abv_range.max==null?"":(d.abv_range.exclusive_max?"<":"≤")+d.abv_range.max+"%",
    ].filter(Boolean).join("，")]]:[]),
    ...(hard.some(t=>t!=="雪莉桶")?[["风味（必须）",unique(hard.filter(t=>t!=="雪莉桶"))]]:[]),
    ...(banned.includes("高苦")?[["苦度","不喜欢高苦度（排除高苦）"]]:[]),
    ...(feeling?[["风味卡",feeling]]:soft.length?[["风味（偏好）",unique(soft)]]:[]),
    ["烈度",strengths[d.strength??"any"]],
    ["数量",d.quantity?d.quantity+" 瓶 / 罐":""],
    ["人数",d.people_specified?d.people+" 人":""],
    ["饮酒经验",d.experience_specified?people[d.experience_level]:""],
    ["排除",unique([...(d.disliked_categories??[]),...(d.excluded_regions??[]),...(d.disliked_subcategories??[]).map(styleName),...banned,...(d.disliked_drinks??[]).map(id=>drinkCatalog.find(x=>x.id===id)?.name??id),...(d.disliked_brands??[])])],
  ];
  return <section className="mt-5 rounded-2xl bg-teal-50 p-4">
    <h2 className="font-bold text-teal-950">这次想找</h2>
    {named && <p className="mt-2 text-sm font-bold text-teal-800">点名 · {named.name}</p>}
    {!!t && <p className="mt-2 text-sm text-teal-900">目标价格约 {t} 元 · {intent?.target_is_unit?"单瓶":unit[d.budget_type??"per_item"]}参考价优先接近目标，遵守预算上限</p>}
    {unrecognized.length>0 && <p className="mt-2 break-words text-sm font-semibold text-amber-900">未识别的原文 · {unique(unrecognized)}（暂未用于筛选）</p>}
    <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">{rows.map(([label,value])=><div key={label}>
      <dt className="text-xs text-teal-800">{label}</dt><dd className={"mt-0.5 break-words "+(value && value!=="未指定"?"font-semibold":"text-stone-600")}>{value||"未指定"}</dd>
    </div>)}</dl>
  </section>;
}

function toggle<T>(list:T[],item:T){return list.includes(item)?list.filter(x=>x!==item):[...list,item];}
export function RequestControls({input:d,change}:{input:Input;change:<K extends keyof DiscoveryOverrides>(key:K,v:DiscoveryOverrides[K])=>void}){
  const cls="mt-1 block h-11 w-full min-w-0 rounded-xl border bg-white px-2 text-base";
  const categories:DrinkCategory[]=["啤酒","白酒","威士忌","洋酒","红酒","白葡萄酒","其他"];
  const options={flavors:d.required_flavors??[],exclusions:d.excluded_flavors??[]};
  return <>
    <label className="text-sm">价格偏好<select className={cls} value={d.natural_intent?.price} onChange={e=>change("price",e.target.value as PriceIntent)}>{Object.entries(prices).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
    <label className="text-sm">烈度<select className={cls} value={d.strength??"any"} onChange={e=>change("strength",e.target.value as DiscoveryOverrides["strength"])}>{Object.entries(strengths).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
    {(["flavors","exclusions"] as const).map(k=><fieldset key={k} className="col-span-2 flex flex-wrap gap-2">
      <legend className="mb-2 text-sm">{k==="flavors"?"必须有的风味":"避开的风味"}</legend>
      {[...new Set(["清爽","花香","果香","甜润","微苦","浓郁","烟熏",...d.taste_preference,...options[k]])].map(tag=>
        <button key={tag} type="button" className="guide-chip" aria-pressed={options[k].includes(tag)} onClick={()=>change(k,toggle(options[k],tag))}>{tag}</button>)}
    </fieldset>)}
    <fieldset className="col-span-2 flex flex-wrap gap-2">
      <legend className="mb-2 text-sm">排除的酒类</legend>
      {categories.map(c=><button key={c} type="button" className="guide-chip" aria-pressed={d.disliked_categories?.includes(c)??false} onClick={()=>change("excludedCategories",toggle(d.disliked_categories??[],c))}>{c}</button>)}
    </fieldset>
  </>;
}
