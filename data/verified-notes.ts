// Brand-specific sources, checked 2026-12-14. Regional bottlings can differ.
// Do not transfer a US 750 ml ABV to a catalogue entry for a different market.
export const verifiedNotes: Record<string,{url:string; note:string; tags:string[]; abv?:number; smooth?:boolean}> = {
  "glenlivet-12":{url:"https://www.theglenlivet.com/en-us/whisky/12-year-old/",abv:40,smooth:true,tags:["菠萝","香草","果香"],note:"传统橡木桶与美国橡木桶熟成，品牌描述有菠萝和香草香，入口顺滑。"},
  "glenlivet-15":{url:"https://www.theglenlivet.com/en/whisky/15-year-old-single-malt-scotch/",abv:40,tags:["法国橡木","杏仁","香料"],note:"部分酒液采用法国利穆赞橡木桶熟成，可以留意杏仁和香料气息。"},
  "glenlivet-21":{url:"https://www.theglenlivet.com/en-gb/whisky/21-year-old-sample-room-collection/",abv:43,smooth:true,tags:["焦糖梨","肉桂","肉豆蔻"],note:"以品牌 21 年三桶版为参考，雪莉、干邑与波特桶带来不同层次，品牌描述有焦糖梨、肉桂和柔顺质感。"},
  "whisky-glendronach-12":{url:"https://www.glendronachdistillery.com/product/aged-12-years/",abv:43,tags:["雪莉桶","葡萄干","巧克力"],note:"两类雪莉桶熟成。可以从葡萄干、巧克力和带暖意的香料辨认它。"},
  "whisky-glenfiddich-15":{url:"https://shop.us.glenfiddich.com/products/glenfiddich-15-year-old",smooth:true,tags:["蜂蜜","肉桂","姜"],note:"波本桶、新橡木桶与雪莉桶酒液在索莱拉大桶中融合。品牌形容口感丝滑，有蜂蜜、肉桂和姜香。"},
  "glenfiddich-18":{url:"https://shop.us.glenfiddich.com/products/glenfiddich-18-year-old",tags:["烤苹果","橡木","果干"],note:"从烤苹果和橡木香开始，入口再找果干与糖渍果皮的味道。"},
  "yamazaki-12":{url:"https://house.suntory.com/yamazaki-whisky/yamazaki-12-years-old",tags:["桃子","菠萝","水楢木"],note:"品牌香气笔记列出桃子、菠萝与日本水楢木。"},
  "beer-1664":{url:"https://www.1664blanc.com/en/product-range/1664-blanc/",abv:5,tags:["柑橘","杏桃","果香"],note:"经典 Blanc 的香气偏柑橘和杏桃，带一点香料。度数参考国际版，购买时核对当地瓶标。"},
  "beer-hoegaarden":{url:"https://www.hoegaarden.com/beer",tags:["柑橘","芫荽"],note:"经典白啤以柑橘和芫荽的草本香为辨识点。"},
  "sierra-torpedo":{url:"https://sierranevada.com/brews/torpedo",abv:7.2,tags:["柑橘","酒花","松针"],note:"品牌标示苦度 65 IBU，酒花带出柑橘、热带水果与松针气息。"}
};
