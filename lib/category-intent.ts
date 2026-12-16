import { intentClauses, negatedMention } from "@/lib/intent-scope";
import type { DrinkCategory } from "@/types/drink";

export type CategoryIntent = {
  preferred_categories?: DrinkCategory[]; disliked_categories?: DrinkCategory[];
  preferred_subcategories?: string[]; allow_cross_category: boolean;
  disliked_subcategories?: string[];
};
const rules: { category: DrinkCategory; style?: string; pattern: RegExp }[] = [
  {category:"啤酒",style:"精酿",pattern:/精酿啤酒/},
  {category:"啤酒",style:"saison",pattern:/赛松|\bsaison\b/i},
  {category:"啤酒",style:"double_ipa",pattern:/双倍\s*ipa|double\s*ipa/i},
  {category:"啤酒",style:"ipa",pattern:/\bipa\b/i}, {category:"啤酒",style:"小麦",pattern:/小麦|白啤/i},
  {category:"啤酒",style:"stout",pattern:/世[涛陶滔]/i}, {category:"啤酒",style:"porter",pattern:/波特/i},
  {category:"啤酒",style:"non_alcoholic",pattern:/无醇啤酒|无酒精啤酒/i},
  {category:"啤酒",style:"拉格",pattern:/拉格/i}, {category:"啤酒",style:"pilsner",pattern:/皮尔森|比尔森/i},
  {category:"啤酒",style:"fruit_beer",pattern:/果啤|果味啤酒/i},
  {category:"啤酒",pattern:/啤酒|精酿|beer/i},
  {category:"白酒",style:"清香",pattern:/清香型|清香白酒/}, {category:"白酒",style:"浓香",pattern:/浓香型|浓香白酒/},
  {category:"白酒",style:"酱香",pattern:/酱香/}, {category:"白酒",pattern:/白酒|baijiu/i},
  {category:"威士忌",style:"bourbon",pattern:/波本|bourbon/i},
  {category:"威士忌",style:"rye",pattern:/黑麦威士忌|\brye\b/i},
  {category:"威士忌",style:"单一麦芽",pattern:/单一麦芽|\bsingle\s+malt\b/i}, {category:"威士忌",pattern:/威士忌|whisk[ey]+/i},
  {category:"白葡萄酒",pattern:/白葡萄酒/}, {category:"红酒",pattern:/红酒|红葡萄酒/},
  {category:"洋酒",style:"gin",pattern:/金酒|琴酒|\bgin\b/i},
  {category:"洋酒",style:"vodka",pattern:/伏特加|vodka/i},
  {category:"洋酒",style:"cognac",pattern:/干邑|cognac/i},
  {category:"洋酒",style:"白兰地",pattern:/白兰地|brandy/i},
  {category:"洋酒",style:"tequila",pattern:/龙舌兰|tequila/i},
  {category:"洋酒",style:"rum",pattern:/朗姆酒|朗姆|\brum\b/i},
  {category:"其他",style:"liqueur",pattern:/利口酒|金巴利|君度/},
  {category:"其他",style:"vermouth",pattern:/味美思/},
  {category:"洋酒",pattern:/洋酒|其他烈酒/},
];
export function parseCategoryIntent(text: string): CategoryIntent {
  const preferred: DrinkCategory[] = [], disliked: DrinkCategory[] = [], styles: string[] = [], dislikedStyles: string[] = [];
  const clauses = intentClauses(text);
  const selections = clauses.map(clause => {
    const matches = rules.flatMap(rule => {
      const occurrences = clause.matchAll(new RegExp(rule.pattern,rule.pattern.flags+"g"));
      return Array.from(occurrences, hit=>({...rule, start:hit.index, term:hit[0]}));
    });
    const wine = clause.indexOf("葡萄酒");
    if (wine >= 0 && !/白葡萄酒|红葡萄酒/.test(clause)) {
      for (const category of ["红酒","白葡萄酒"] as const)
        matches.push({category, pattern:/葡萄酒/, start:wine, term:"葡萄酒"});
    }
    const positive = matches.filter(match => {
      // “不要小麦啤酒” excludes the style only. The generic suffix 啤酒
      // must not become either a second exclusion or a positive request.
      if (!match.style && matches.some(m => m.style && m.category===match.category &&
        m.start<=match.start && (m.start+m.term.length>match.start ||
          /^(?:型|的)?$/.test(clause.slice(m.start+m.term.length,match.start))))) return false;
      if (match.style==="ipa" && matches.some(m=>m.style==="double_ipa" && m.start+m.term.length===match.start+match.term.length)) return false;
      if (!negatedMention(clause,match.start,match.term)) return true;
      if (match.style) dislikedStyles.push(match.style);
      else disliked.push(match.category);
      return false;
    });
    return { clause, positive };
  });
  // Always collect exclusions, including those outside the explicitly chosen category.
  const desired = selections.filter(({clause,positive})=>positive.length &&
    /只要|只喝|只想|只推荐|仅推荐|只选|这次|换成|改成|改喝|换为|改为|想找|想要|而是/.test(clause));
  for (const {clause,positive} of desired.length ? desired : selections) {
    if (/平时|以前|常喝/.test(clause) && !/想找|只要|这次/.test(clause)) continue;
    for (const match of positive) {
      if (/喜欢|惯喝|喝过/.test(clause) && disliked.includes(match.category) && !/只要|只喝|必须/.test(clause)) continue;
      preferred.push(match.category);
      if (match.style) styles.push(match.style);
    }
  }
  return { preferred_categories: preferred.length ? [...new Set(preferred)] : undefined,
    disliked_categories: disliked.length ? [...new Set(disliked)] : undefined,
    disliked_subcategories: dislikedStyles.length ? [...new Set(dislikedStyles)] : undefined,
    preferred_subcategories: styles.length ? [...new Set(styles)] : undefined, allow_cross_category: false };
}
