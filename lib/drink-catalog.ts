import { attachEvidence, evidenceFor, strictAbv } from "@/lib/drink-evidence";
import { verifiedNotes } from "@/data/verified-notes";
import rawDrinks from "@/data/drinks.json";
import type { Drink, DrinkCategory, PriceTier, Scenario } from "@/types/drink";

// 2026-12-11. Preserve the imported catalogue and add verified tasting notes
// at its single read boundary so filters, drink details and chat agree.
const smokeSources: Record<string,string> = {
  "walker-red": "https://www.johnniewalker.com/en-us/our-whisky/core-range/johnnie-walker-red-label",
  "walker-black": "https://www.johnniewalker.com/en/our-whisky/core-range/johnnie-walker-black-label",
  "walker-green": "https://www.johnniewalker.com/en-hk/our-whisky/core-range/johnnie-walker-green-label",
  "walker-gold": "https://www.johnniewalker.com/en-us/our-whisky/core-range/johnnie-walker-gold-label-reserve",
  "walker-blue": "https://www.johnniewalker.com/en-gb/our-whisky/core-range/johnnie-walker-blue-label-blended-scotch-whisky-70-cl",
  "hakushu-12": "https://house.suntory.com/hakushu-whisky/hakushu-12-years-old"
};
const baselineCatalog = (rawDrinks as Drink[]).map(original => {
  const fact=verifiedNotes[original.id];
  const drink=fact?{...original,alcohol_percent:fact.abv??original.alcohol_percent,
    taste_profile:{...original.taste_profile,flavor_tags:[...new Set([...fact.tags,...original.taste_profile.flavor_tags])]},
    data_note:original.data_note+" 补充品饮资料核对于 2026-12-14。"+fact.note}:original;
  const source = smokeSources[drink.id];
  if (!source || drink.taste_profile.flavor_tags.includes("烟熏")) return drink;
  return {
    ...drink,
    taste_profile: { ...drink.taste_profile, flavor_tags: ["烟熏", ...drink.taste_profile.flavor_tags] },
    data_note: drink.data_note + " 烟熏风味补充核对（2026-12-11）" + source,
  };
});
export const drinkCatalog: Drink[] = baselineCatalog.map(attachEvidence);
export const categoryCode = (category: string): string => ({
  啤酒: "beer", 白酒: "baijiu", 威士忌: "whisky", 洋酒: "spirits",
  红酒: "red_wine", 白葡萄酒: "white_wine", 其他: "other",
}[category] ?? category);
const categoryLabels: Record<string, string> = {
  beer: "啤酒", baijiu: "白酒", whisky: "威士忌", spirits: "其他烈酒",
  red_wine: "红葡萄酒", white_wine: "白葡萄酒", other: "其他",
};
export const categoryLabel = (category: DrinkCategory): string => categoryLabels[category] ?? category;
export const priceTierLabels: Record<PriceTier, string> = {
  budget: "日常", entry: "入门", mid: "进阶", premium: "高端", luxury: "珍藏",
};
export const sceneLabels: Record<Scenario["occasion"], string> = {
  party: "朋友聚会", dinner: "吃饭配酒", bbq: "烧烤夜宵", hotpot: "火锅",
  gift: "送礼", business: "商务", date: "约会", solo: "独自小酌",
};
export const beerStyleLabels: Record<string, string> = {
  industrial_lager: "大众拉格", craft_lager: "精酿拉格", pilsner: "皮尔森",
  wheat: "小麦啤酒", hefeweizen: "德式小麦", witbier: "比利时白啤",
  ipa: "IPA", double_ipa: "双倍 IPA", pale_ale: "淡色艾尔", stout: "世涛",
  porter: "波特", sour: "酸啤", fruit_beer: "果味啤酒", belgian_ale: "比利时艾尔",
  tripel: "比利时三料", dubbel: "比利时双料", saison: "赛松",
  smoked_beer: "烟熏啤酒", barrel_aged: "桶陈啤酒", low_alcohol: "低醇啤酒",
  non_alcoholic: "无醇啤酒",
};
export function matchesStyle(drink: Drink, requested: string): boolean {
  const value = requested.trim().toLowerCase();
  if (value === "小麦" || value === "小麦啤酒" || value === "wheat" || value === "白啤")
    return ["wheat", "hefeweizen", "witbier"].includes(drink.style);
  if (value === "精酿") return drink.category==="啤酒" && (drink.style==="craft_lager" || /精酿/.test(drink.name+drink.subcategory));
  if (value === "白兰地") return ["brandy", "cognac"].includes(drink.style);
  if (value === "拉格") return ["industrial_lager", "craft_lager"].includes(drink.style);
  if (value === "ipa") return drink.style === "ipa";
  if (value === "单一麦芽") return categoryCode(drink.category) === "whisky" && drink.subcategory.includes("单一麦芽");
  return drink.style === value || drink.subcategory.toLowerCase().includes(value);
}
export function findKnownDrink(name: string, catalog: Drink[] = drinkCatalog): Drink | undefined {
  const query = name.trim().toLocaleLowerCase();
  if (!query) return undefined;
  // Aliases are curated. Do not fuzzy-match a short token such as "白" across the library.
  return catalog.find((drink) => [drink.id, drink.name, ...(drink.aliases ?? [])]
    .some((alias) => alias.toLocaleLowerCase() === query));
}
export function tasteSummary({ taste_profile: p }: Drink, showTags = true): string {
  const level = (v?: string) => v === "中" ? "适中" : v === "低" ? "偏低" : "明显";
  const tags = showTags ? [...new Set(p.flavor_tags)].slice(0, 3).join("、") : "";
  const body = [p.body && "酒体" + p.body, p.sweetness && (p.sweetness === "干" ? "不甜" : p.sweetness === "甜" ? "偏甜" : "微甜"),
    p.intensity && "整体" + p.intensity, p.bitterness && "苦味" + level(p.bitterness),
    p.alcohol_feel && "酒精感" + level(p.alcohol_feel), p.fruitiness && "果香" + level(p.fruitiness)];
  return [tags, body.filter(Boolean).join("，")].filter(Boolean).join("。") + "。";
}

export function priceLabel(drink: Drink) {
  return drink.price_min === drink.price_max ? "¥" + drink.price_min : "¥" + drink.price_min + "–" + drink.price_max;
}
// Consumer cards must never display legacy or minimum values as a verified ABV.
export function catalogAbvLabel(drink: Drink): string {
  const verified=strictAbv(drink);
  if(verified!=null)return verified+"% vol · 包装已核实";
  const fact=evidenceFor(drink)?.alcohol;
  if(drink.abv_status==="verified_product" && fact?.scope==="品牌酒款版（包装待核）" && fact.value===drink.alcohol_percent)
    return fact.value+"% vol · 品牌参考，具体版本待核";
  return "暂无可靠酒精度资料";
}

export function alcoholLabel(drink: Drink) {
  if(drink.alcohol_percent==null)return "酒精度未知";
  const basis=drink.abv_status==="verified_pack"?"":drink.abv_status==="verified_product"?" · 同款参考":" · 旧值待核";
  return (drink.alcohol_is_minimum?"≥":"")+drink.alcohol_percent+"% vol"+basis;
}
// The import stores unit prices even when the source only priced a case.
// Preserve the original quote and unit, including different pack sizes for one ID.
export function priceInfo(drink: Drink) {
  const note = drink.data_note ?? "";
  const packs = Array.from(note.matchAll(/(\d+)mL×(\d+)(罐|听|瓶)，?(\d+(?:\.\d+)?)(?:–(\d+(?:\.\d+)?))?元/gi),
    ([,volume,count,unit,low,high]) => ({
      volume:Number(volume), count:Number(count), unit, min:Number(low), max:Number(high ?? low),
      label:volume+" mL × "+count+unit+" ¥"+low+(high ? "–"+high : ""),
    }));
  const source = packs.length ? note.split("。")[0] : note.startsWith("Shanghai9") ? "Shanghai9 单瓶采样" : "编辑估值";
  const basis = packs.length ? (packs[0].unit === "瓶" ? "折算单瓶参考价" : "折算单罐参考价") : "单瓶 / 罐参考价";
  const caption = packs.length ? packs.map(p=>p.label+"，折合单"+(p.unit==="瓶"?"瓶":"罐")+"约 ¥"+Number((p.min/p.count).toFixed(2))+
    (p.max>p.min?"–"+Number((p.max/p.count).toFixed(2)):"")).join(" / ")+" · 未核实单卖 · "+source : basis+" · "+source;
  const estimated=source==="编辑估值";
  // A catalogue identity check is not a market quote. Dates for sampled
  // prices describe the archived source, not a live inventory check.
  const checkedAt=estimated?undefined:drink.source_checked_at;
  const confidence=estimated?"编辑估值":packs.length?"整箱样本折算":"渠道单瓶采样";
  return { packs, source, basis, caption:caption+(checkedAt?" · 来源核对 "+checkedAt:""),
    checkedAt, confidence, unitRange:{min:drink.price_min,max:drink.price_max} };
}
export const priceNote = "酒库参考价，非实时售价。整箱折算不代表可以按单瓶或单罐购买。";

export function displayPrice(drink:Drink,withLabel=true){
  const {packs}=priceInfo(drink);
  if(!packs.length)return priceLabel(drink);
  const lo=Math.min(...packs.map(p=>p.min)), hi=Math.max(...packs.map(p=>p.max));
  return (withLabel?"整箱参考价约 ¥":"¥")+lo+(hi>lo?"–"+hi:"");
}
