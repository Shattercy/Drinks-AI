import { bottleIntent, namedDrinks } from "./bottle-intent";
import { intentClauses, negatedMention } from "@/lib/intent-scope";
import { parseCategoryIntent } from "@/lib/category-intent";
import { drinkCatalog } from "@/lib/drink-catalog";
import { inferPreference } from "@/lib/preference-inference";
import type { DrinkCategory, PriceIntent, RecommendationInput } from "@/types/drink";

export type DiscoveryOverrides = {
  budget?: number | null; budgetType?: RecommendationInput["budget_type"]; people?: string;
  category?: DrinkCategory | "any"; subcategory?: string;
  liked?: string[]; disliked?: string[]; mode?: "normal" | "discovery";
  scene?: RecommendationInput["scene"]["occasion"] | "none";
  experience?: RecommendationInput["experience_level"];
  quantity?: number | null; target?:number|null; excludedCategories?:DrinkCategory[];
  flavors?:string[]; exclusions?:string[]; price?:PriceIntent; strength?:RecommendationInput["strength"]|"any";
};

const numerals: Record<string,number> = {零:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10};
function chineseAmount(value: string): string {
  const units: Record<string, number> = { 十: 10, 百: 100, 千: 1000, 万: 10000 };
  let total = 0, section = 0, digit: number | undefined;
  for (const char of value) {
    if (char === "万") {
      total += (section + (digit ?? 0) || 1) * units[char];
      section = 0;
      digit = undefined;
    } else if (char in units) {
      section += (digit ?? 1) * units[char];
      digit = undefined;
    } else digit = numerals[char];
  }
  return String(total + section + (digit ?? 0));
}

function priceIntent(text: string): PriceIntent {
  if (/最贵|价格最高|顶价/.test(text) && !/不(?:要|用|买)最贵/.test(text)) return "most_expensive";
  if (/顶级|顶尖|天花板/.test(text)) return "top";
  if (/高端|高档|高级|奢华/.test(text)) return "high_end";
  if (/别太贵|不要太贵|不用太贵|别买得太贵|不太贵|不贵/.test(text) && !/品质|好酒|别太寒酸/.test(text)) return "economical";
  if (/贵(?:一点|点|一些)|稍贵/.test(text)) return "step_up";
  if (/贵价|(?:^|[^不太])贵(?:的|些|[，。！,]|$)|昂贵/.test(text)) return "premium";
  const presentable = /有面子|有档次|有排面|拿得出手|别太寒酸|不寒酸|别太便宜|不要太便宜|体面/.test(text);
  const value = /性价比|物有所值|划算|不贵|太贵|适中|价格.{0,3}合适|价格别太离谱|随便喝|日常/.test(text);
  if (presentable && /太贵|别买贵|别太离谱/.test(text)) return "balanced";
  if (presentable) return "premium_value";
  if (/性价比|物有所值|划算/.test(text)) return "value";
  if (/好酒|品质|质量|物有所值|性价比|价格适中|价格.{0,3}合适/.test(text)) return "balanced";
  if (/调酒.{0,14}实用/.test(text)) return "economical";
  return value || /便宜|实惠/.test(text) ? "economical" : "neutral";
}

const countries = [...new Set(drinkCatalog.map(drink => drink.country))];
const brands = [...new Set(drinkCatalog.map(drink => drink.brand))];
const unique = <T,>(items: T[]) => [...new Set(items)];

// Extract strength first: a percentage, year, size or bottle count is never a price.
// 百分点。未指定品类时按中心值选择默认带宽，确认页始终展示实际边界。
const abvTolerance = { beer: 0.5, fermented: 1, spirits: 2 };
function tolerance(center:number, category?:string) {
  if (category==="啤酒") return abvTolerance.beer;
  if (category==="红酒" || category==="白葡萄酒" || category==="其他") return abvTolerance.fermented;
  if (category==="威士忌" || category==="洋酒" || category==="白酒") return abvTolerance.spirits;
  return center<=10 ? abvTolerance.beer : center<25 ? abvTolerance.fermented : abvTolerance.spirits;
}

function strengthRange(text: string, category?:string) {
  let range: RecommendationInput["abv_range"];
  const normalized=text.replace(/(?:原麦汁浓度|糖度)\s*\d+(?:\.\d+)?\s*(?:°P|度|%)/gi," ")
    .replace(/不高于|至多|最多为|≤|<=/g,"不超过").replace(/不低于|不少于|≥|>=/g,"至少")
    .replace(/(?:酒精度(?:数)?|度数|ABV)\s*(?:在|不超过|最多|低于|至少|高于)?\s*\d+(?:\.\d+)?(?:\s*[-–—~～到至]\s*\d+(?:\.\d+)?)?(?=\s*(?:之间|以内|以下|以上|的|[，,。]|$))/gi,match=>match+"%");
  // Consume the entire approximate expression before passing numbers to purchaseTerms.
  const exactText = normalized.replace(/(?:酒精度(?:数)?|度数|ABV)\s*(?:在|约为?|大约)?\s*\d+(?:\.\d+)?(?=\s*(?:左右|上下|附近))/gi,m=>m+"%")
    .replace(/(?:酒精度(?:数)?|度数|ABV)?\s*(大约|约为?|大概)?\s*(\d+(?:\.\d+)?)\s*(?:度|[%％](?:vol)?)\s*(左右|上下|附近)?/gi,
      (match:string,prefix:string,n:string,suffix:string,at:number,source:string)=>{
        if(!prefix && !suffix) return match;
        if(/^\s*(?:以内|以下|以上)/.test(source.slice(at+match.length)))return match.replace(/大约|约为?|大概/,"");
        if(/(?:低于|高于|超过|至少|最多|小于|大于|[-~～至到])\s*$/.test(source.slice(0,at))) return match;
        const center=Number(n), width=tolerance(center,category);
        const raw=match.trim().replace(/%(?=\s*(左右|上下|附近))/, "");
        range={min:Math.max(0,+(center-width).toFixed(4)),max:Math.min(100,+(center+width).toFixed(4)),
          approximate_text:text.includes(match.trim())?match.trim():raw};
        return " ";
      });
  const cleaned = exactText.replace(/(?:酒精度(?:数)?|度数|ABV)?\s*(不超过|最多|低于|小于|至少|超过|高于)?\s*(\d+(?:\.\d+)?)(?:\s*[度%％]?\s*[-–—~～到至]\s*(\d+(?:\.\d+)?))?\s*(?:度|[%％](?:vol)?)\s*(以内|以下|以上)?/gi,
    (_, op:string, n:string, end:string, suffix:string) => {
      const value=Number(n);
      if(end) range={min:Math.max(range?.min??0,value),max:Math.min(range?.max??100,Number(end)),approximate_text:range?.approximate_text};
      else if(suffix==="以上" || /至少|超过|高于/.test(op??"") && op!=="不超过")
        range={...range,min:Math.max(range?.min??0,value),exclusive_min:op==="超过" || op==="高于"};
      else if(op || suffix) range={...range,max:Math.min(range?.max??100,value),exclusive_max:op==="低于" || op==="小于"};
      else range={min:value,max:value};
      return " ";
    });
  return {range,cleaned};
}

const cancelBudget = /预算不限|不限预算|取消预算|不设上限|不(?:用|必|需要)考虑预算|不考虑预算|价格不限/;
function purchaseTerms(text: string, overrides: DiscoveryOverrides) {
  const amounts = text.replace(/[零一二两三四五六七八九十百千万]+(?=\s*(?:元|块|瓶|罐|人|个?人|以内|左右|送礼))/g, chineseAmount)
    .replace(/(?:预算|每瓶|人均|上限|改成|总共|超到)\s*[零一二两三四五六七八九十百千万]+/g,
      phrase => phrase.replace(/[零一二两三四五六七八九十百千万]+/, chineseAmount));
  const budgetCancelled=overrides.budget===null || (overrides.budget===undefined && cancelBudget.test(amounts));
  const change=amounts.match(/(?:改成|调整到|改为|换成|降到|提高到|超到|超至|放宽到|上调至)\s*(?:预算|上限)?\s*(\d+(?:\.\d+)?)(?![\d.])(?=\s*(?:元|块|以内|左右|以下|送礼|[，。；,]|$))/);
  const clarifyBudget=!/不能超|不允许超|不可超|不能适当超/.test(amounts) && !budgetCancelled && overrides.budget===undefined && !change &&
    /(?:能|可以|允许|可接受|愿意|能接受|适当)(?:稍微|适当|略微|略|稍|多)?超(?!到|至)|超(?:出)?(?:预算)?一点(?:也行|也可以)?/.test(amounts);
  const range = amounts.match(/(?:预算\s*)?(\d+(?:\.\d+)?)\s*(?:元|块)?\s*[-–—~～到至]\s*(\d+(?:\.\d+)?)\s*(?:元|块|(?=送|商务|宴|买|请|[，。；,\s]|$))/);
  // Keep colloquial amounts separate from an optional "around" target.
  const quoted=amounts.replace(/(?:可(?:以)?|允许|能)(?:适当)?超(?:出)?(?:预算)?\s*\d+(?:\.\d+)?\s*(?:元|块)?/g,"");
  const money = quoted.match(/(?:总预算|单瓶预算|预算(?:上限|控制在|是|为)?|上限|不(?:要)?超过|最多|总共|一共|每瓶|单瓶|单价|每罐|人均|每人|[¥￥])\s*[¥￥]?\s*(\d+(?:\.\d+)?)(?![\d.])(?!(?:\s*)(?:ml|毫升|度|年|瓶|罐|人|%))/i)
    ?? quoted.match(/(?:^|[，,；;\s]|想买|想要|给我挑|给我选|预算|买|花|用|拿|要|只有|就|有|准备|大概|大约)((?!1664(?=\D|$))\d+(?:\.\d+)?)\s*(?=送|商务|招待|宴请|请|买|聚会|自饮|有面子|有排面|[，,。]|$)/)
    ?? quoted.match(/(\d+(?:\.\d+)?)\s*(?:元|块|左右|以内|以下|上下|出头)/);
  const cap = amounts.match(/(?:上限|最多|不(?:要)?超过)\s*[¥￥]?\s*(\d+(?:\.\d+)?)(?![\d.]|\s*(?:人|瓶|罐))/);
  const around = amounts.match(/(\d+(?:\.\d+)?)\s*(?:元|块)?\s*(?:左右|上下|出头)/);
  const unitCap = amounts.match(/(?:单价|每瓶|每罐|单瓶|单罐|(?:^|[，,；;\s])1瓶)(?:预算|上限|不超过)?\s*(\d+(?:\.\d+)?)(?![\d.]|\s*(?:ml|毫升|年))/i);
  const totalCap = amounts.match(/(?:总共|总预算|一共|合计|总额|总价)(?:上限|不超过|控制在)?\s*(\d+(?:\.\d+)?)/);
  const detectedTarget = !range && !change && around && (unitCap || !/控制在|以内|以下/.test(amounts)) ? Number(around[1]) : undefined;
  const targetPrice = budgetCancelled || overrides.target===null ? undefined : overrides.target??detectedTarget;
  const primary=money && (!around || Number(money[1])!==Number(around[1])) ? Number(money[1]) : undefined;
  const upper=cap && primary!=null && !unitCap && !totalCap ? Math.min(primary,Number(cap[1])) :
    cap ? Number(cap[1]) : primary;
  const explicitCap = budgetCancelled ? undefined : overrides.budget ?? (change ? Number(change[1]) :
    range ? Number(range[2]) : totalCap && unitCap ? Number(totalCap[1]) :
    upper ?? (!detectedTarget && money ? Number(money[1]) : undefined));
  const target = targetPrice !== undefined && explicitCap===undefined;
  const budget=target?targetPrice:explicitCap;
  const count=amounts.match(/(\d+)\s*(?:瓶|罐)/);
  const quantity = overrides.quantity===null?undefined:overrides.quantity ?? (count?Number(count[1]):undefined);
  const headcount = overrides.people===""?undefined:overrides.people ?? amounts.match(/(\d+)\s*(?:个)?人/)?.[1];
  const budgetType = overrides.budgetType ?? (totalCap ? "total" : /人均|每人/.test(text) ? "per_person" : /每瓶|每罐|单瓶|单罐|单价/.test(text) ? "per_item"
    : /总预算|总共|一共/.test(text) || (quantity && quantity > 1 && budget !== undefined) ? "total" : "per_item");
  const unitLimit = !budgetCancelled && budgetType==="total" && unitCap ? Number(unitCap[1]) : undefined;
  return { budget, min: !budgetCancelled && overrides.budget === undefined && range && !change ? Number(range[1]) : undefined,
    target, targetPrice, unitTarget:!!unitCap && !!around, quantity, headcount, budgetType, budgetCancelled, clarifyBudget, unitLimit };
}

function explicitTypeChange(text:string) {
  return /每瓶|每罐|单瓶|单罐|单价|人均|每人|总共|总预算|一共|合计|总额|总价/.test(text);
}
function totalLimit(input: RecommendationInput) {
  if(input.natural_intent?.budget==="unknown")return;
  if(input.budget_type==="total")return input.budget.max;
  if(input.budget_type==="per_item" && input.quantity)return Math.round(input.quantity*input.budget.max*100)/100;
}

function flavorTerms(text: string) {
  const excluded: string[] = [];
  const preferred: string[] = [];
  const required: string[] = [];
  for (const clause of intentClauses(text)) {
    for (const tag of ["甜", "苦", "烟熏", "泥煤", "雪莉桶", "果香", "清爽", "麦香", "酒花", "花香", "木桶", "香草", "浓郁"]) {
      if (!clause.includes(tag) || (tag === "花香" && clause.includes("酒花香"))) continue;
      const at = clause.indexOf(tag);
      const after=clause.slice(at+tag.length);
      const negative = (tag==="苦" && /^(?:度|味道?)?(?:不要|别|不宜|不能|不想)(?:太|过于|很)?(?:高|重|强|苦)/.test(after)) ||
        negatedMention(clause,at,tag) ||
        /(?:不|无|没有|不要带|不带|不要有|避免|排除)$/.test(clause.slice(0,at)) ||
        /(?:不太|不想太|别太|低|少)$/.test(clause.slice(0,at)) ||
        (/[苦甜]/.test(tag) && /^(?:味|度)?(?:低|轻|淡)/.test(clause.slice(at+tag.length)));
      if (negative) excluded.push(tag === "苦" ? "高苦" : tag);
      else {
        const flavor = tag === "甜" ? "甜润" : tag === "苦" ? "苦味" : tag;
        preferred.push(flavor);
        // "只要威士忌，喜欢花香" makes the category exclusive, not the aroma.
        if (new RegExp("(?:只要|必须|一定要|仅限|非得)(?:带有|有|带|是|含有|具备)?(?:明显的?)?"+tag).test(clause))
          required.push(flavor);
        if(tag==="雪莉桶" && /(?:必须|一定要|只要|仅限)[^，。]*雪莉桶/.test(clause)) required.push(flavor);
      }
    }
  }
  return { excluded: unique(excluded), preferred: unique(preferred), required: unique(required) };
}

// A revocation removes an exclusion. It doesn't express a new shopping preference.
function releaseTerms(text: string) {
  const terms: string[] = [];
  const cleaned = text.replace(/(?:不是(?:不要|不想喝|不喝|不喜欢)|取消(?:之前|原来|刚才)?(?:的)?(?:对)?(?:排除|限制|忌口|不要|不喜欢)?(?:的)?|不再排除|可以接受)([^，。！？,；;]+)|([^，。！？,；;]+?)(?:也可以(?:了)?|可以接受了|不再排除了)/g,
    (_, before: string, after: string) => {
      const term = (before || after).replace(/(?:的)?(?:排除|限制|忌口)$/, "");
      if (!term || /除了|其他|都|预算|不是|不要|别推荐|不想喝/.test(term)) return _;
      terms.push(term);
      return "，";
    });
  return { cleaned, category: parseCategoryIntent(terms.join("，")), tags: flavorTerms(terms.join("，")).preferred, terms };
}

function regionTerms(text:string) {
  const required:string[]=[], excluded:string[]=[];
  for(const clause of intentClauses(text)) {
    for(const hit of clause.matchAll(/(?:苏格兰)?(?:斯佩[赛塞]|\bspeyside\b)|苏格兰/gi)) {
      const region=hit[0]==="苏格兰"?"苏格兰":"苏格兰斯佩塞";
      const term=hit[0]+(clause.slice(hit.index+hit[0].length).startsWith("产区")?"产区":"");
      (negatedMention(clause,hit.index,term)?excluded:required).push(region);
    }
  }
  return {region:required.find(r=>r==="苏格兰斯佩塞")??required[0], excluded:unique(excluded)};
}

export function parseDiscoveryRequest(raw: string, overrides: DiscoveryOverrides = {}, priorCategory?:string) {
  const retry=/之前|以前|过去|原来/.test(raw) && /想喝之前不喜欢|重新试试|再试一次|再喝一次|重新尝试/.test(raw);
  const text = releaseTerms(retry?raw.replace(/(?:之前|以前|过去|原来)(?:不喜欢|不想喝|不喝)的?/,"想喝"):raw).cleaned;
  const {region, excluded:excluded_regions}=regionTerms(text);
  const intent = parseCategoryIntent(text);
  if(region && !intent.preferred_categories?.length && !intent.disliked_categories?.includes("威士忌"))intent.preferred_categories=["威士忌"];
  const mentions = namedDrinks(text);
  const clauses = intentClauses(text);
  const negative = (name: string) => name.length>=2 && clauses.some(clause => {
    const at = clause.toLocaleLowerCase().indexOf(name.toLocaleLowerCase());
    return at>=0 && negatedMention(clause, at, name);
  });
  const disliked = mentions.filter(d => [d.name,...d.aliases].some(negative)).map(d=>d.id);
  const liked = mentions.filter(d => !disliked.includes(d.id) && /平时|常喝|喜欢|类似|喝过|爱喝|习惯/.test(text)).map(d=>d.id);
  const inferred = inferPreference(overrides.liked ?? liked);
  const {range:abv_range,cleaned}=strengthRange(text,overrides.category ?? intent.preferred_categories?.[0] ?? priorCategory);
  const { budget, min, target, targetPrice, unitTarget, quantity, headcount, budgetType, budgetCancelled, clarifyBudget, unitLimit } = purchaseTerms(cleaned, overrides);
  const impression=/有面子|有排面|有档次|体面|拿得出手/.test(text);
  const brandPriority=impression || /知名品牌|大牌|牌子响|品牌认知/.test(text);
  const packaging=impression || /精致包装|包装精致|礼盒/.test(text);
  const people = headcount ?? "1";
  const flavors = flavorTerms(text);
  if(/麦芽与焦香/.test(text))flavors.preferred.push("麦香");
  const sceneRules: [RegExp, RecommendationInput["scene"]["occasion"]][] = [
    [/送礼|给.{0,8}送(?:点)?酒|送(?:给)?(?:我?的?)?(?:领导|长辈|客户|朋友)|给.{0,10}(?:带点酒|带一瓶)|回家带.{0,6}酒|(?:朋友|长辈).{0,12}喜欢.{0,10}.{0,15}拿得出手/, "gift"],
    [/商务|宴请|请(?:我?的)?(?:领导|老板|上司|客户)|招待(?:领导|老板|上司|客户)/, "business"],
    [/睡前|看电影|独自吃夜宵/, "solo"],
    [/火锅/, "hotpot"], [/烧烤|夜宵/, "bbq"],
    [/公司聚餐|配餐|吃饭|聚餐/, "dinner"],
    [/聚会|派对|观赛|朋友.{0,8}(?:来家里|到家|做客)/, "party"],
    [/约会/, "date"], [/独饮|独自|一个人|小酌|日常喝/, "solo"],
  ];
  const detectedScene = sceneRules.find(([re])=>re.test(text))?.[1];
  const scene = overrides.scene === "none" ? "solo" : overrides.scene ?? detectedScene ?? "solo";
  const novelty = /宝藏|探索|尝新|不要太普通|想尝|小众|没喝过|不一样|不太大众|不那么大众|不要太大众|有意思|有特色|不要太俗|更值得尝试/.test(text);
  const similar = /类似|相似|差不多|更值得尝试/.test(text) || (!!liked.length && /品质更好|想换|升级/.test(text));
  const bottle=bottleIntent(text,mentions,disliked,similar);
  const niche=/不要(?:太)?大众的?品牌|排除大众品牌/.test(text)?"exclude_popular":/特别稀有|极稀有/.test(text)?"rare":
    /冷门/.test(text)?"obscure":/小众/.test(text)&&!/不要小众/.test(text)?"niche":
    /不太大众|不那么大众|不要太大众|不要太普通/.test(text)?"distinct":undefined;
  const gemOnly = niche==="rare";
  const beginnerPick=/新手|不太懂|不懂|刚入门/.test(text) && /推荐|选|挑|喝/.test(text) && !/几款|三款|两款/.test(text);
  const value = /性价比优先|不[用必]花完|只.*性价比|只看.*价值|预算.*(?:不用|不必|不一定).*花完|预算不是一定要花完/.test(text);
  const mode = overrides.mode ?? (novelty ? "discovery" : "normal");
  const experience = overrides.experience ?? (/新手|初次|第一次|不太懂|不懂|刚入门/.test(text) ? "beginner" : /老饕|资深|经常喝|老酒友|expert|懂酒/.test(text) ? "expert" : "intermediate");
  // A liked brand is a taste signal, not an exclusive purchase constraint.
  const beforeBrand = (brand: string) => {
    const token = brand.split(" ")[0];
    const index = text.indexOf(token);
    return index < 0 ? "" : text.slice(0,index).trimEnd();
  };
  const desiredBrands = brands.filter(brand => /(?:只要|只看|想找|品牌选|想买|只买|推荐|最好是|就要|指定|只推荐|\d+元的)$/.test(beforeBrand(brand)));
  const dislikedBrands = brands.filter(brand => negative(brand.split(" ")[0]));
  const openRequested = !/只要|只喝|只推荐|仅推荐/.test(text) &&
    /其他(?:酒|品类)?都(?:可|行)|不限品类|品类不限|不同类型|种类多一[点些]/.test(text);
  const category = overrides.category === "any" || (!overrides.category && openRequested) ? [] : overrides.category ? [overrides.category] : intent.preferred_categories;
  const styles = overrides.subcategory ? [overrides.subcategory] : overrides.category || openRequested ? undefined : intent.preferred_subcategories;
  const price = overrides.price ?? priceIntent(text);
  const origin = /国产|国内产/.test(text) ? "中国" : /进口|国外产/.test(text) ? "进口" : countries.find(c => text.includes(c));
  const recipe = /能(?:做|调)什么|能调出|怎么调|如何调|配方/.test(text);
  const strength = overrides.strength==="any"?undefined:overrides.strength??(
    /低度|度数低|低酒精度|酒精度(?:数)?低/.test(text)?"low_abv":
    /不要高度|度数不要太高|别太高度|不要高酒精度/.test(text)?"lower_proof":
    /入口柔和|不辣喉|口感柔和|顺滑/.test(text)?"gentle":
    /低酒精刺激|不喜欢酒精刺激|酒精感(?:低|不要太重)/.test(text)?"low_burn":
    /不要太烈|别太烈|不太烈|好入口/.test(text)?"mild":undefined);
  const lowAbv = strength==="low_abv";
  const cocktail = /调酒|鸡尾酒|基酒/.test(text);
  const mild = !!strength;
  const recipient = /领导|上司|老板/.test(text) ? "leader" : /客户/.test(text) ? "client" : /长辈|老丈人|岳父|岳母/.test(text) ? "elder" : /朋友/.test(text) ? "friend" : "other";
  const assortment = /(?:几瓶|多买|买些).{0,8}(?:不同类型|不同品类)/.test(text) && budget !== undefined;
  // Direct requests require evidence. A mere preference may still leave other
  // bottles in the diagnostic pool, but can't justify a false flavour claim.
  const direct=/想喝|想找|想买|我要|来点|来一|明显|味的|喜欢喝/.test(text);
  if(/(?:不要|不喜欢|不想要|不想喝|排除|避免|无)微苦/.test(text)){
    flavors.preferred=flavors.preferred.filter(v=>v!=="苦味");
    flavors.required=flavors.required.filter(v=>v!=="苦味");
    flavors.excluded=unique([...flavors.excluded,"微苦","高苦"]);
  }else if(/微苦/.test(text)) {
    flavors.preferred=flavors.preferred.filter(v=>v!=="苦味").concat("微苦");
    flavors.required=flavors.required.filter(v=>v!=="苦味").concat("微苦");
  }
  if(direct && !similar && !/平时|喜欢|或者|或|也行|都行|最好/.test(text))flavors.required=unique([...flavors.required,...flavors.preferred.filter(tag=>tag!=="雪莉桶")]);
  if(/泥煤(?:味的?|的)?单一麦芽/.test(text) && flavors.preferred.includes("泥煤") && !/喜欢|最好/.test(text))
    flavors.required=unique([...flavors.required,"泥煤"]);
  const input: RecommendationInput = {
    ...bottle, abv_range, strength, niche, taste_intent:/麦芽与焦香/.test(text)?"malt":/甜润柔和/.test(text) && !flavors.excluded.includes("甜")?"soft":undefined, beginner_pick:beginnerPick,
    people_specified:!!headcount,experience_specified:!!overrides.experience||/新手|初次|第一次|不太懂|不懂|刚入门|老饕|资深|经常喝|老酒友|expert|懂酒/.test(text),
    scene:{occasion:scene,people,timing:/睡前|夜宵|深夜/.test(text)?"late_night":undefined}, scenario_explicit:overrides.scene === "none" ? false : !!overrides.scene || !!detectedScene,
    budget:{max:budget ?? 0, min, currency:"CNY"},
    budget_type:budgetType, total_budget:budgetType==="total"?budget:undefined,people,quantity,origin,region,excluded_regions,
    food: /夜宵/.test(text) ? ["夜宵"] : /烧烤/.test(text) ? ["烧烤"] : undefined,
    excluded_flavors:overrides.exclusions??flavors.excluded, required_flavors:overrides.flavors??flavors.required,
    purpose:value?"value":scene==="gift"?"gift":scene==="business"?"impressive":novelty?"exploration":/配餐/.test(text)?"pairing":"easy_drinking",
    experience_level:experience, taste_preference:overrides.flavors??flavors.preferred, mode, liked_drinks:overrides.liked ?? liked,
    disliked_drinks:unique([...(overrides.disliked ?? []), ...disliked]), preferred_categories:category,
    preferred_subcategories:styles, disliked_categories:overrides.excludedCategories??intent.disliked_categories, disliked_subcategories:intent.disliked_subcategories,
    allow_cross_category: !category?.length && !styles?.length,
    natural_intent: {budget:budget === undefined ? "unknown" : target ? "target" : "explicit",price,
      clarify_budget:clarifyBudget, budget_cancelled:budgetCancelled, unit_limit:unitLimit,
      social_impression:impression, brand_priority:brandPriority, packaging_priority:packaging,
      cocktail,mild,assortment,recipe,gem_only:gemOnly,low_abv:lowAbv,target_price:targetPrice,target_is_unit:unitTarget,
      explicit_unit:!!overrides.budgetType || explicitTypeChange(text)},
    preferred_brands:desiredBrands.length?desiredBrands:undefined,disliked_brands:dislikedBrands.length?dislikedBrands:undefined,
    value_override:value,novelty_intent:similar?(novelty?"similar_adventure":"similar"):"new",
    recipient:scene==="gift" || scene==="business" ? {relationship:recipient}:undefined,
  };
  input.total_budget=totalLimit(input);
  const missing: ("budget" | "direction" | "people")[] = [];
  if (clarifyBudget || (budget !== undefined && (!Number.isFinite(budget) || budget <= 0 || (min??0)>budget))) missing.push("budget");
  const enoughNaturalIntent = abv_range || brandPriority || packaging || clarifyBudget || budgetCancelled || bottle.named_id || bottle.unknown_name || beginnerPick || niche || input.taste_preference.length || input.excluded_flavors?.length || input.disliked_categories?.length || price !== "neutral" || cocktail || mild || novelty || recipe || openRequested ||
    intent.disliked_categories?.length || intent.disliked_subcategories?.length || flavors.preferred.length || flavors.excluded.length ||
    origin || region || excluded_regions.length || desiredBrands.length || dislikedBrands.length || budget !== undefined || value || overrides.mode === "discovery" || /口感好/.test(text);
  if (!category?.length && !styles?.length && !inferred.matched_drinks.length && !input.scenario_explicit && !enoughNaturalIntent) missing.push("direction");
  if (budgetType==="total" && !headcount && !quantity && !assortment) missing.push("people");
  // Report unsupported specialist phrases without guessing from arbitrary free text.
  const unrecognized = unique([
    ...(input.unknown_name ? [input.unknown_name] : []),
    ...(!input.named_id ? clauses.flatMap(clause=>{
      const fragment=clause.replace(/^(?:想喝|想买|只要|必须是?|最好是?|不要|来一款)+/,"");
      const token=fragment.match(/^[\p{Script=Han}a-zA-Z]{1,12}?(?:产区|桶)(?=的|威士忌|$)/u)?.[0];
      if(!token || input.unknown_name?.includes(token) || (token.endsWith("产区") && region) || token.endsWith("雪莉桶"))return [];
      return [token];
    }) : []),
  ]);
  return {input, inferred, missing, unrecognized,
    warnings:[...(input.unknown_name?["酒库暂无「"+input.unknown_name+"」的精确记录。以下仅为可选替代，不能当作同款。"]:[]),...inferred.unmatched_names.map(n=>"酒库暂未识别「"+n+"」，未据此推测口味。"),
      ...(target?["优先接近目标价，未另设上限时不超过目标价。"]:[]),
      ...(budgetType==="per_item"&&budget!==undefined&&Number(people)>1?["已按单瓶预算理解；如果金额是大家的总预算，请切换预算方式。"]:[])]};
}

// Retain only the active conversation. Defaults from a short follow-up must never
// replace an earlier explicit choice (in particular a budget, category or scene).
export function parseDiscoveryConversation(questions: string[], overrides: DiscoveryOverrides = {}, previousOptions: DiscoveryOverrides[] = []) {
  // Replay the filters confirmed at each turn. The next sentence may replace them.
  const turns = questions.map((text,index) => ({
    text: text.trim(), options: index === questions.length-1 ? overrides : previousOptions[index] ?? {},
  })).filter(({text,options}) => text || Object.keys(options).length);
  const first = turns.shift();
  const active = parseDiscoveryRequest(first?.text ?? "", first?.options ?? overrides);
  for (const {text:message,options:current} of turns) {
    const prior = active.input;
    const numeric = /^\d+(?:\.\d+)?[。.]?$/.test(message) && message !== "1664";
    const next = parseDiscoveryRequest(numeric ? "预算" + message : message, current, prior.preferred_categories?.[0]);
    const input = next.input;
    const intent = input.natural_intent!;
    const old = prior.natural_intent!;
    if(!/取消小众|大众一点|不要小众/.test(message))input.niche??=prior.niche;
    const release = releaseTerms(message);
    const reset = !!current.category || /不限品类|品类不限|其他都行|都可以|都行/.test(release.cleaned);
    const clearBudget = !!intent.budget_cancelled;
    intent.social_impression ||= old.social_impression;
    intent.brand_priority ||= old.brand_priority;
    intent.packaging_priority ||= old.packaging_priority;
    const clearStrength=/度数不限|酒精度不限|取消度数/.test(message);
    const hasRange=!!input.abv_range;
    if(!clearStrength)input.abv_range??=prior.abv_range;
    if(!input.region && prior.region && prior.preferred_categories?.includes("威士忌") &&
       input.preferred_categories?.includes("威士忌") && !/不限产区|产区不限|换产区/.test(message))input.region=prior.region;
    const switching = !!input.named_id || !!input.preferred_categories?.length || reset;
    // A later target alone does not revoke a previously confirmed ceiling.
    if(old.budget==="explicit" && intent.budget==="target" && !explicitTypeChange(message) &&
      current.budget===undefined && !/改成|改为|调整|换成/.test(message)){
      input.budget={...prior.budget};
      intent.budget="explicit";
      intent.unit_limit=old.unit_limit;
    }
    const explicitPrice = current.target!==undefined || clearBudget || current.budget === null || intent.budget !== "unknown";
    const explicitType = !!current.budgetType || explicitTypeChange(message);
    const peopleSpecified = !!current.people || /[0-9一二两三四五六七八九十]+个?人/.test(message);
    input.people = peopleSpecified ? input.people : prior.people;
    if (!input.scenario_explicit && !current.scene) {
      input.scene = { ...prior.scene };
      input.scenario_explicit = prior.scenario_explicit;
      input.recipient = prior.recipient;
      input.food = prior.food;
    }
    input.scene.people = input.people;
    if (!explicitPrice) {
      input.budget = {...prior.budget};
      intent.unit_limit=old.unit_limit;
      intent.budget_cancelled=old.budget_cancelled;
      intent.clarify_budget ||= old.clarify_budget;
      if(intent.clarify_budget && !next.missing.includes("budget")) next.missing.push("budget");
      intent.budget = old.budget;
      intent.target_price = old.target_price;
      intent.target_is_unit = old.target_is_unit;
    } else if (!clearBudget && current.budget !== null && !intent.target_price && old.target_is_unit && /总预算|总共|合计/.test(message)) {
      intent.target_price = old.target_price;
      intent.target_is_unit = true;
    } else if (intent.target_is_unit && intent.budget === "target" && prior.budget_type === "total" && old.budget === "explicit") {
      input.budget = prior.budget;
      input.budget_type = "total";
      intent.unit_limit=intent.target_price;
      intent.budget = "explicit";
    }
    if(current.quantity!==null)input.quantity ??= prior.quantity;
    input.people_specified ||= current.people===undefined && prior.people_specified;
    input.experience_specified ||= prior.experience_specified;
    if (!explicitType) {
      intent.explicit_unit = old.explicit_unit;
      input.budget_type = old.explicit_unit ? prior.budget_type : "per_item";
    }
    if (input.quantity && input.quantity > 1 && input.budget.max && !intent.explicit_unit) {
      input.budget_type = "total";
    }
    if(!clearBudget && current.budgetType===undefined && intent.budget==="explicit" && input.budget_type==="total" && prior.budget_type==="total" && !intent.unit_limit)
      intent.unit_limit=old.unit_limit;
    if(!clearBudget && !current.budgetType && explicitPrice && explicitType && prior.natural_intent?.explicit_unit){
      if(input.budget_type==="total" && prior.budget_type==="per_item" && prior.budget.max)intent.unit_limit=prior.budget.max;
      if(input.budget_type==="per_item" && prior.budget_type==="total" && prior.budget.max){
        intent.unit_limit=input.budget.max;
        input.budget_type="total";
        input.budget={...prior.budget};
      }
    }
    input.total_budget=totalLimit(input);
    if (!current.price && intent.price === "neutral" && !input.value_override && !/价格不限|取消价格偏好/.test(message)) intent.price = old.price;
    if (input.purpose === "easy_drinking" && (prior.purpose !== "value" || priceIntent(message) === "neutral")) input.purpose = prior.purpose;
    if (priceIntent(message) === "neutral") input.value_override ||= prior.value_override;
    if (!switching) {
      input.preferred_categories = prior.preferred_categories;
      input.preferred_subcategories = prior.preferred_subcategories;
      if(!input.preferred_brands?.length && !input.disliked_brands?.length && !input.disliked_drinks?.length && !/换一款|换一批|替代|更便宜|不要这款/.test(message)){
        input.named_id??=prior.named_id;
      }
      input.preferred_brands ??= prior.preferred_brands?.filter(b=>!input.disliked_brands?.includes(b));
      input.origin ??= prior.origin;
      if(!/不限产区|产区不限|换产区/.test(message))input.region ??= prior.region;
      intent.cocktail ||= old.cocktail;
    }
    // Only later explicit changes can release an old ban. A same-turn conflict stays unsatisfiable.
    const releaseAll = /取消(?:之前的)?(?:所有|全部)排除/.test(message);
    const releasedRegions=release.terms.map(t=>regionTerms(t).region);
    const blockedRegions=input.excluded_regions??[];
    input.excluded_regions=unique([...blockedRegions,...(releaseAll?[]:prior.excluded_regions??[])
      .filter(r=>!releasedRegions.includes(r) && r!==input.region)]);
    if(input.region && blockedRegions.includes(input.region) && !regionTerms(message).region)input.region=undefined;
    const prevCategories = releaseAll || current.excludedCategories ? [] : (prior.disliked_categories ?? []).filter(c =>
      !release.category.preferred_categories?.includes(c) && !input.preferred_categories?.includes(c));
    const prevStyles = releaseAll ? [] : (prior.disliked_subcategories ?? []).filter(style =>
      !release.category.preferred_subcategories?.includes(style) && !input.preferred_subcategories?.includes(style));
    if (!switching && input.disliked_categories?.some(c => input.preferred_categories?.includes(c))) {
      input.preferred_categories = input.preferred_categories?.filter(c => !input.disliked_categories?.includes(c));
      if (!input.preferred_categories?.length) input.preferred_subcategories = undefined;
    }
    if (!switching && input.disliked_subcategories?.length && input.preferred_subcategories?.length) {
      const retained = input.preferred_subcategories.filter(style=>!input.disliked_subcategories?.includes(style));
      input.preferred_subcategories = retained.length ? retained : undefined;
    }
    input.disliked_categories = unique([...prevCategories, ...(input.disliked_categories ?? [])]);
    input.disliked_subcategories = unique([...prevStyles, ...(input.disliked_subcategories ?? [])]);
    input.allow_cross_category = !input.preferred_categories?.length && !input.preferred_subcategories?.length;
    input.disliked_brands = unique([...(releaseAll ? [] : prior.disliked_brands ?? []).filter(b=>!release.terms.some(t=>b.includes(t))), ...(input.disliked_brands ?? [])])
      .filter(b => !next.input.preferred_brands?.includes(b) || !message.includes(b));
    input.disliked_drinks = unique([...(releaseAll ? [] : prior.disliked_drinks ?? []).filter(id=>!drinkCatalog.some(d=>d.id===id && release.terms.some(t=>d.name.includes(t)))), ...(input.disliked_drinks ?? [])]);
    input.liked_drinks = unique([...(switching && /改成|换成|改喝|改为/.test(message) ? [] : prior.liked_drinks ?? []), ...(input.liked_drinks ?? [])]).filter(id => !input.disliked_drinks?.includes(id));
    const positiveTags = input.taste_preference;
    const preferenceKey = (tag: string) => tag === "甜润" ? "甜" : tag === "苦味" ? "高苦" : tag;
    const releasedTags = release.tags.map(preferenceKey);
    const prevExclusions = releaseAll || current.exclusions ? [] : (prior.excluded_flavors ?? []).filter(tag =>
      !releasedTags.includes(tag) && !positiveTags.some(t => preferenceKey(t) === tag));
    input.excluded_flavors = unique([...prevExclusions, ...(input.excluded_flavors ?? [])]);
    const changeTaste = /改成|改喝|改为|换成|换为|换个口味|口味改|风味改/.test(message) && positiveTags.length;
    const clearTaste = !!current.flavors || /口味不限|不限口味|风味不限|不限风味/.test(message);
    input.required_flavors = unique([...(changeTaste || clearTaste ? [] : prior.required_flavors ?? [])
      .filter(tag=>!releasedTags.includes(preferenceKey(tag)) && !input.excluded_flavors?.includes(preferenceKey(tag))),
      ...(input.required_flavors ?? [])]);
    input.taste_preference = unique([...(changeTaste || clearTaste ? [] : prior.taste_preference), ...positiveTags])
      .filter(tag => !input.excluded_flavors?.includes(preferenceKey(tag)));
    if (!current.experience && !/新手|初次|第一次|不太懂|不懂|刚入门|老饕|资深|经常喝|老酒友|懂酒/.test(message)) input.experience_level = prior.experience_level;
    if (!current.strength && !clearStrength && !hasRange && !/改喝烈酒|不要低度/.test(message)) {
      input.strength??=prior.strength;
      intent.low_abv=input.strength==="low_abv";
      intent.mild=!!input.strength;
    }
    if (!current.mode && !/大众一点|不要小众|不要宝藏/.test(message)) {
      intent.gem_only ||= old.gem_only;
      if (prior.mode === "discovery") input.mode = "discovery";
    }
    if (prior.novelty_intent?.startsWith("similar") && !switching) input.novelty_intent = prior.novelty_intent;
    next.inferred = inferPreference(input.liked_drinks);
    if (next.missing.includes("direction") && (!active.missing.includes("direction") || input.scenario_explicit)) {
      next.missing = next.missing.filter(k => k !== "direction");
    }
    if (input.budget_type !== "total" || input.quantity || peopleSpecified || prior.people !== "1") next.missing = next.missing.filter(k => k !== "people");
    Object.assign(active, next);
  }
  return active;
}
