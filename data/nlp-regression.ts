import { nlpTestCases } from "./nlp-test-cases";

export type DiscoveryCase = {
  turns: string[];
  scene?: string;
  category?: string;
  excludeCategories?: string[];
  preferFlavor?: string;
  style?: string;
  price?: "premium" | "step_up" | "economical" | "most_expensive" | "high_end" | "top";
  amount?: number;
  basis?: "per_person" | "per_item" | "total";
  quantity?: number;
  check?: "familiar" | "excluded" | "target" | "distinct" | "exclude_popular" | "gem" | "fruity" | "switch" | "domestic" | "gin" | "tonic" | "unsupported" | "value" | "mild" | "smoke" | "clarify" | "floral" | "target200" | "soft_flower" | "required_flower" | "two_units";
};

export const regressionCases: DiscoveryCase[] = [
  { turns: ["我想喝贵的啤酒"], category: "啤酒", price: "premium" },
  { turns: ["想喝便宜点的啤酒"], category: "啤酒", price: "economical" },
  { turns: ["平时喜欢1664，有没有更值得尝试的小麦啤酒"], category: "啤酒", style: "小麦", check: "familiar" },
  { turns: ["想找一款适合烧烤的IPA"], category: "啤酒", style: "ipa", scene: "bbq" },
  { turns: ["周末和朋友喝啤酒，人均50"], category: "啤酒", basis: "per_person", amount: 50 },
  { turns: ["上限300，除了白酒都行，睡前小酌吃夜宵"], amount: 300, scene: "solo", check: "excluded" },
  { turns: ["预算9999，要贵的威士忌"], amount: 9999, category: "威士忌", price: "premium" },
  { turns: ["想买一款800元左右适合送礼的酒"], amount: 800, scene: "gift", check: "target" },
  { turns: ["300元以内，不太大众的威士忌"], category: "威士忌", amount: 300, check: "distinct" },
  { turns: ["不要太甜，偏果香，酒精感不要太重"], check: "fruity" },
  { turns: ["预算上限300"], amount: 300 },
  { turns: ["只要威士忌，预算500", "300"], category: "威士忌", amount: 300 },
  { turns: ["只要威士忌", "不要威士忌了，改成金酒"], category: "洋酒", style: "gin", check: "switch" },
  { turns: ["预算从500改成300"], amount: 300 },
  { turns: ["我不喜欢白酒"], check: "excluded" },
  { turns: ["我只想看国产啤酒"], category: "啤酒", check: "domestic" },
  { turns: ["想买一瓶调酒用的金酒，预算200"], category: "洋酒", style: "gin", amount: 200, check: "gin" },
  { turns: ["我家有金酒、汤力水和青柠，能做什么"], check: "tonic" },
  { turns: ["我有啤酒和柠檬，能调什么"], check: "unsupported" },
  { turns: ["只要IPA，预算50以内"], amount: 50, category: "啤酒", style: "ipa" },
  { turns: ["预算300以内，买两瓶威士忌"], amount: 300, category: "威士忌", quantity: 2, basis: "total" },
  { turns: ["每瓶200，买两瓶"], amount: 200, quantity: 2, basis: "per_item" },
  { turns: ["总共300，买6瓶啤酒"], category: "啤酒", amount: 300, quantity: 6, basis: "total" },
  { turns: ["贵一点，但不要超过300"], price: "step_up", amount: 300 },
  { turns: ["性价比优先，不用花完"], check: "value" },
  { turns: ["晚上一个人看电影，想喝低度数的"], scene: "solo", check: "mild" },
  { turns: ["不喜欢烟熏味"], check: "smoke" },
  { turns: ["不要太大众的品牌，100以内"], check: "exclude_popular", amount: 100 },
  { turns: ["预算500", "我说错了，改成400"], amount: 400 },
  { turns: ["我想喝酒，推荐一下"], check: "clarify" },
  { turns: ["我不喜欢白酒。", "上限300。", "除了白酒都行，我想睡前小酌吃夜宵。"], check: "excluded", amount: 300, scene: "solo" },
  { turns: ["我想找威士忌。", "要贵一点的。", "预算9999。"], category: "威士忌", price: "step_up", amount: 9999 },
  { turns: ["我平时喝1664。", "想找小麦啤酒。", "不要太甜。"], category: "啤酒", style: "小麦", check: "familiar" },
  { turns: ["预算500。", "想找威士忌。", "改成300以内。"], category: "威士忌", amount: 300 },
];

export const v43Cases: DiscoveryCase[] = [
  {turns:["我想喝贵一点的啤酒。"], category:"啤酒", price:"step_up"},
  {turns:["我要最贵的威士忌。"], category:"威士忌", price:"most_expensive"},
  {turns:["预算9999，要贵的威士忌。"], category:"威士忌", price:"premium", amount:9999},
  {turns:["我喜欢花香味，除了白酒都可以。"], check:"floral"},
  {turns:["不喜欢烟熏味，想找一款高级一点的威士忌。"], category:"威士忌", price:"high_end", check:"smoke"},
  {turns:["我平时喝1664，想找品质更好的小麦啤酒。"], category:"啤酒", style:"小麦", check:"familiar"},
  {turns:["不要威士忌了，改成金酒。"], category:"洋酒", style:"gin", check:"switch"},
  {turns:["上限300，买两瓶。"], basis:"total", amount:300, quantity:2},
  {turns:["每瓶200左右，不用太贵。"], basis:"per_item", check:"target200"},
  {turns:["想买一款不太大众、有品质的送礼酒。"], scene:"gift", check:"distinct"},
];

export const v431Cases: DiscoveryCase[] = [
  {turns:["我想喝贵一点的啤酒"],category:"啤酒",price:"step_up"},
  {turns:["我要最贵的啤酒"],category:"啤酒",price:"most_expensive"},
  {turns:["想找顶级威士忌"],category:"威士忌",price:"top"},
  {turns:["我喜欢花香味，除了白酒都可以。"],check:"soft_flower"},
  {turns:["我想找花香明显的威士忌。"],category:"威士忌",check:"required_flower"},
  {turns:["我只要花香味的酒。"],check:"required_flower"},
  {turns:["必须有花香的酒"],check:"required_flower"},
  {turns:["我喜欢果香，但不要太甜。"]},
  {turns:["不喜欢烟熏味，其他都可以。"],check:"smoke"},
  {turns:["上限300，买两瓶。"],amount:300,quantity:2,basis:"total",check:"two_units"},
];

// Include short, uncompleted-looking sentences exactly as people type them.
export const exclusionCases: DiscoveryCase[] = [
  ...["花香味，除了白酒", "花香味除了白酒", "除了白酒，花香味", "花香味，不要白酒",
    "花香味，不是白酒", "花香味，白酒除外", "花香味，白酒不要"].map(text=>({
      turns:[text], excludeCategories:["白酒"], preferFlavor:"花香",
    })),
  { turns:["不是白酒，而是白葡萄酒"], excludeCategories:["白酒"], category:"白葡萄酒" },
  { turns:["不要白酒和啤酒，喜欢果香"], excludeCategories:["白酒","啤酒"], preferFlavor:"果香" },
  { turns:["除了白酒、威士忌，想喝花香味的酒"], excludeCategories:["白酒","威士忌"], preferFlavor:"花香" },
  { turns:["不要烟熏味的威士忌"], category:"威士忌", check:"smoke" },
  { turns:["我想喝白酒","不是白酒，花香味","上限300"], excludeCategories:["白酒"], preferFlavor:"花香", amount:300 },
];

export const allCases = [...regressionCases, ...nlpTestCases.map(text => ({ turns: [text] })), ...v43Cases, ...v431Cases, ...exclusionCases];
