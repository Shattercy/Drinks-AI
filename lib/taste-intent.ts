import type { Drink, TasteIntent } from "@/types/drink";

export const feelings = [
  {id:"fresh", title:"清爽好入口", copy:"清亮轻快，口感利落", query:"想喝清爽好入口的酒"},
  {id:"bloom", title:"果香或花香", copy:"喜欢果园里的清香", query:"想喝有果香或花香的酒"},
  {id:"malt", title:"麦芽与焦香", copy:"像烤面包一样香", query:"喜欢麦香或焦香的酒"},
  {id:"rich", title:"浓郁有层次", copy:"慢慢品，回味久一点", query:"想喝浓郁有层次的酒"},
  {id:"bitter", title:"微苦有个性", copy:"带点苦，收尾利落", query:"想喝微苦有个性的酒"},
  {id:"soft", title:"甜润柔和", copy:"有点甜，入口柔和", query:"想喝甜润柔和的酒"}
] as const;

export function matchesFeeling(drink:Drink, feeling:TasteIntent) {
  const p=drink.taste_profile;
  const has=(rx:RegExp)=>p.flavor_tags.some(t=>rx.test(t));
  switch(feeling) {
    case "fresh": return (p.intensity==="清爽" || has(/清爽/)) && p.body!=="饱满" && p.alcohol_feel!=="高";
    case "bloom": return has(/花香|果香|柑橘|桃子/) && (has(/花香/) || p.fruitiness!=="低");
    case "malt": return has(/麦香|麦芽|烘烤|焦香|焦糖/);
    case "rich": return p.intensity==="浓郁" && (p.body==="饱满" || has(/复杂|醇厚/));
    case "bitter": return p.bitterness==="中" && p.alcohol_feel!=="高";
    case "soft": return (p.sweetness==="甜" || p.sweetness==="微甜") && p.alcohol_feel!=="高" && p.bitterness!=="高";
  }
}
