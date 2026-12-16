import type { TasteIntent } from "@/types/drink";

export const routes:{title:string;copy:string;art:TasteIntent;ids:string[]}[]=[
  {title:"第一次尝试精酿啤酒",copy:"从小麦、赛松到 IPA，试着比较香气与苦度。IBU 衡量啤酒苦味物质，实际苦感还与麦芽甜味有关。",art:"malt",ids:["jinga-white","dupont-saison","sierra-torpedo"]},
  {title:"从甜香开始认识威士忌",copy:"留意香草和果干香，甜香不等于低酒精感。",art:"soft",ids:["whisky-glendronach-12","whisky-glenfiddich-15","glenfiddich-18"]},
  {title:"不喜欢刺激感，如何选择白酒",copy:"先辨香型，再看瓶标。清香、浓香和酱香都不能预测入口是否刺激。",art:"fresh",ids:["fenjiu-20","baijiu-wuliangye","baijiu-moutai-1935"]},
  {title:"从清爽型葡萄酒开始",copy:"从白葡萄酒的果香与酸度开始，感受酒体的轻重。",art:"bloom",ids:["wine-cloudy-bay","cloudybay-chardonnay","cloudybay-tekoko"]},
  {title:"朋友聚会入门酒款",copy:"一桌不同口味，从清爽、麦香和果香里选。",art:"rich",ids:["beer-hoegaarden","beer-tsingtao-1903","wine-cloudy-bay","weihen-wheat"]}
];

export const starterNotes:Record<string,string>={
  "jinga-white":"从橘皮和芫荽籽的清香开始。芫荽就是香菜，籽的气息与鲜叶不同，适合先认识香料入酒的效果。",
  "dupont-saison":"换到比利时农舍风格的赛松，找找白色水果、西柚和丁香气息。闻到香料调也可能来自酵母发酵。",
  "sierra-torpedo":"酒花既带来苦味，也能留下柑橘和松针香。这款 IPA 标示 65 IBU，想认识浓郁酒花香可以选它，怕苦先跳过。",
  "whisky-glendronach-12":"从葡萄干和巧克力调辨认雪莉桶。桶里曾装过雪莉酒，这里的甜香描述的是气味。",
  "whisky-glenfiddich-15":"索莱拉大桶把几种桶中熟成的酒液融合。用蜂蜜、姜和肉桂认识甜香里的辛香。",
  "glenfiddich-18":"同厂 18 年先找烤苹果和橡木，再找果干与糖渍果皮。与 15 年比较时，留意水果和香料哪一边更突出。",
  "fenjiu-20":"清香型先看收尾是否干净。同为 500 毫升就有 42 和 53 度两版，怕刺激应先核对实物。",
  "baijiu-wuliangye":"用这款宜宾浓香型了解多粮酿造。比较时先辨香气，再判断自己是否接受入口的刺激感。",
  "baijiu-moutai-1935":"用高粱、小麦酿成的酱香型样本。酒厂标示 53 度，若目标是低度，建议换个专题。",
  "wine-cloudy-bay":"以 2025 年为例，先从青柠、鲜柠檬和接骨木花认识长相思，分辨果香和入口酸感。",
  "cloudybay-chardonnay":"换葡萄品种。2023 年霞多丽在柑橘调里带轻微橡木气息，适合比较果香之外的木香。",
  "cloudybay-tekoko":"同是长相思，2024 年 Te Koko 在法国橡木桶发酵，试着从白桃与番石榴香里找出它与第一款的差别。",
  "beer-hoegaarden":"偏好柑橘和草本香的朋友，可以先闻福佳的芫荽和橙香，再和德式小麦比一比。",
  "beer-tsingtao-1903":"想把麦香作为共同起点，可以先看这款拉格。库内价格为参考值，聚会采购请核对实际箱规。",
  "weihen-wheat":"偏好水果气息可以看这款德国小麦。酵母带来的香蕉与丁香气息，和福佳的柑橘调很好区分。"
};
