/* Reproducible curated test fixture. Not a pricing feed or consumer rating dataset.
 * Rows are manually selected real products; sources verify identity/catalogue only.
 * Price bands, standard pack assumptions, taste dimensions and all scores are
 * editorial hypotheses for user testing (2026-10-15), NOT vendor claims.
 */
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const groups = [];
function group(brand, country, region, category, source, recognition, rows) {
  groups.push({ brand, country, region, category, source, recognition, rows });
}
// id | product | style | CNY min | CNY max | value | rarity | surprise | aliases
group("青岛", "中国", "山东", "啤酒", "https://www.tsingtao.com.cn/product/BeerPart.html", 92, [
"beer-tsingtao-1903|青岛经典1903|industrial_lager|10|15|90|15|30|青岛1903,1903",
"tsingtao-pure|青岛纯生|industrial_lager|9|14|87|12|25|",
"tsingtao-augerta|青岛奥古特|industrial_lager|12|20|82|22|38|",
"tsingtao-hongyun|青岛鸿运当头|industrial_lager|15|25|79|32|45|",
"tsingtao-white|青岛白啤|wheat|12|20|87|25|48|",
"tsingtao-black|青岛黑啤|dark_lager|12|20|84|30|50|",
"tsingtao-pi-erte|青岛皮尔特|pilsner|12|22|80|42|54|",
"tsingtao-ipa|青岛IPA|ipa|14|24|83|37|58|",
"tsingtao-pilsner|青岛皮尔森|pilsner|14|24|82|40|56|",
]);
group("维森 Weihenstephaner", "德国", "巴伐利亚", "啤酒", "https://www.weihenstephaner.de/en/our-beers", 62, [
"weihen-wheat|维森酵母小麦|hefeweizen|16|26|91|40|68|维森白啤,Weihenstephaner Hefeweissbier",
"weihen-dark-wheat|维森深色小麦|hefeweizen|18|28|88|58|76|",
"weihen-light|维森轻型小麦|low_alcohol|18|30|77|64|65|",
"weihen-wheat-zero|维森无醇小麦|non_alcoholic|18|30|81|55|62|",
"weihen-kristall|维森水晶小麦|wheat|18|30|85|62|74|",
"weihen-vitus|维森维图斯小麦博克|wheat|22|35|91|66|87|Vitus",
"weihen-original|维森原味赫勒斯|craft_lager|16|26|87|44|57|",
"weihen-original-zero|维森无醇赫勒斯|non_alcoholic|18|28|78|59|57|",
"weihen-pils|维森皮尔森|pilsner|18|28|86|50|62|",
"weihen-tradition|维森传统深色拉格|dark_lager|18|30|85|61|69|",
"weihen-korbinian|维森科比尼安双料博克|bock|22|36|89|65|85|Korbinian",
"weihen-1516|维森1516窖藏啤酒|craft_lager|20|32|84|64|71|",
"weihen-fest|维森节庆啤酒|craft_lager|20|32|82|56|62|",
"weihen-winter|维森冬季节庆啤酒|craft_lager|22|36|79|67|66|",
]);
group("施伦克拉 Schlenkerla", "德国", "班贝格", "啤酒", "https://www.schlenkerla.de/rauchbier/sorten/sortene.html", 40, [
"schlenkerla-marzen|施伦克拉三月烟熏|smoked_beer|24|38|88|66|91|",
"schlenkerla-weizen|施伦克拉烟熏小麦|smoked_beer|25|40|84|70|89|",
"schlenkerla-urbock|施伦克拉烟熏博克|smoked_beer|28|45|86|73|91|",
"schlenkerla-eiche|施伦克拉橡木双料博克|smoked_beer|35|55|82|79|93|",
"schlenkerla-weichsel|施伦克拉樱桃木红啤|smoked_beer|28|45|82|78|87|",
"schlenkerla-erle|施伦克拉桤木黑啤|smoked_beer|28|45|82|77|86|",
"schlenkerla-fasten|施伦克拉斋期烟熏|smoked_beer|30|48|80|80|85|",
"schlenkerla-krausen|施伦克拉克劳森|smoked_beer|26|40|84|71|80|",
"schlenkerla-hansla|施伦克拉汉斯拉低醇|low_alcohol|25|40|78|74|79|",
]);
group("内华达山脉 Sierra Nevada", "美国", "加利福尼亚", "啤酒", "https://shop.sierranevada.com/collections/beer", 48, [
"sierra-pale|内华达山脉淡色艾尔|pale_ale|22|35|91|48|72|Sierra Nevada Pale Ale",
"sierra-torpedo|内华达山脉鱼雷IPA|ipa|25|40|88|53|79|Torpedo",
"sierra-stout|内华达山脉世涛|stout|25|40|86|62|77|",
"sierra-porter|内华达山脉波特|porter|25|40|88|64|80|",
"sierra-kellerweis|内华达山脉窖藏小麦|hefeweizen|24|38|86|67|78|",
"sierra-narwhal|内华达山脉独角鲸|stout|35|55|86|71|91|Narwhal",
"sierra-narwhal-ba|内华达山脉桶陈独角鲸|barrel_aged|120|200|76|87|94|",
"sierra-bigfoot|内华达山脉大脚怪大麦酒|barley_wine|35|55|85|70|88|Bigfoot",
"sierra-otra-vez|内华达山脉龙舌兰桶Otra Vez|sour|100|180|73|85|91|",
"sierra-trail-golden|内华达山脉Trail Pass金色无醇|non_alcoholic|25|40|77|65|67|",
"sierra-trail-ipa|内华达山脉Trail Pass无醇IPA|non_alcoholic|25|40|80|65|74|",
"sierra-lava|内华达山脉Lava Lamp双倍浑浊|double_ipa|30|50|82|73|84|",
]);
group("布鲁克林 Brooklyn", "美国", "纽约", "啤酒", "https://brooklynbrewery.com/brooklyn-beer/", 55, [
"brooklyn-lager|布鲁克林拉格|craft_lager|20|32|88|39|63|",
"brooklyn-pils|布鲁克林皮尔森|pilsner|20|32|86|49|59|",
"brooklyn-east|布鲁克林东印度IPA|ipa|24|38|85|54|76|",
"brooklyn-fonio|布鲁克林Fonio Rising淡色艾尔|pale_ale|28|45|80|77|84|",
"brooklyn-brown|布鲁克林棕色艾尔|brown_ale|24|38|86|58|75|",
"brooklyn-summer|布鲁克林夏日艾尔|pale_ale|22|36|83|52|65|",
"brooklyn-oktober|布鲁克林十月节啤酒|craft_lager|25|40|81|59|65|",
"brooklyn-pumpkin|布鲁克林Post Road南瓜艾尔|fruit_beer|28|45|77|68|83|",
"brooklyn-chocolate|布鲁克林黑巧克力世涛|stout|30|50|86|65|87|",
"brooklyn-blackops|布鲁克林Black Ops桶陈世涛|barrel_aged|150|250|73|85|94|",
]);
group("京A", "中国", "北京", "啤酒", "https://jingabrewing.com/zh-hans/beers/", 65, [
"jinga-white|京A阿白小麦|witbier|18|28|89|52|76|阿白",
"jinga-dongbei|京A东北IPA|double_ipa|25|40|85|66|86|",
"jinga-worker|京A工人淡色艾尔|pale_ale|18|30|89|52|71|",
"jinga-tuhau|京A凸豪金比尔森|pilsner|18|28|88|53|66|",
"jinga-moyu|京A摸鱼低醇|low_alcohol|18|30|84|58|73|",
"jinga-air|京A空气大爆表双倍IPA|double_ipa|26|42|86|64|89|",
"jinga-geisha|京A艺妓的胭脂红色艾尔|red_ale|24|38|82|70|85|",
"jinga-flying|京A飞拳IPA|ipa|20|32|90|49|78|飞拳",
"jinga-velvet|京A黑丝绒燕麦香草世涛|stout|22|36|88|60|84|",
"jinga-banana|京A香蕉炸弹小麦|hefeweizen|20|32|87|60|80|",
]);
group("林德曼 Lindemans", "比利时", "帕约滕兰", "啤酒", "https://lindemans.be/pages/lindemans-fruit-lambic", 56, [
"lindemans-kriek|林德曼樱桃兰比克|fruit_beer|18|28|85|35|70|",
"lindemans-peach|林德曼桃子兰比克|fruit_beer|18|28|85|38|72|",
"lindemans-raspberry|林德曼覆盆子兰比克|fruit_beer|20|30|85|49|78|",
"lindemans-cassis|林德曼黑加仑兰比克|fruit_beer|20|32|83|61|81|",
"lindemans-apple|林德曼苹果兰比克|fruit_beer|18|30|82|47|68|",
"lindemans-strawberry|林德曼草莓兰比克|fruit_beer|20|32|81|47|73|",
]);
group("常陆野 Hitachino Nest", "日本", "茨城", "啤酒", "https://hitachino.cc/en/beer/", 55, [
"hitachino-white|常陆野猫头鹰白啤|witbier|25|40|86|59|82|常陆野白啤,Hitachino White Ale",
"hitachino-pale|常陆野猫头鹰淡色艾尔|pale_ale|25|40|82|62|76|",
"hitachino-espresso|常陆野猫头鹰浓缩咖啡世涛|stout|28|45|85|69|88|",
]);
group("富勒 Fuller's", "英国", "伦敦", "啤酒", "https://www.fullersbrewery.co.uk/collections/all-beer", 49, [
"fullers-pride|富勒伦敦之巅|pale_ale|25|40|89|49|69|London Pride",
"fullers-esb|富勒ESB特别苦啤|pale_ale|28|45|86|62|80|",
"fullers-porter|富勒伦敦波特|porter|28|45|90|62|84|London Porter",
"fullers-honey|富勒Honey Dew金色艾尔|blonde_ale|25|40|83|60|72|",
]);
group("杜邦 Dupont", "比利时", "埃诺", "啤酒", "https://www.brasserie-dupont.com/en/our-beers/", 39, [
"dupont-saison|杜邦赛松|saison|25|40|93|65|88|Saison Dupont",
"dupont-moinette|杜邦莫奈特金色艾尔|belgian_ale|28|45|87|68|83|Moinette",
"dupont-bons|杜邦美好祝愿|belgian_ale|45|75|86|76|91|Bons Voeux",
]);
group("智美 Chimay", "比利时", "埃诺", "啤酒", "https://chimay.com/blondes/", 69, [
"chimay-red|智美红帽|dubbel|25|40|88|40|75|智美红",
"chimay-blue|智美蓝帽|belgian_ale|28|45|87|42|83|智美蓝",
"chimay-triple|智美白帽三料|tripel|25|40|88|50|80|智美白",
"chimay-gold|智美金帽|belgian_ale|25|40|82|59|71|",
"chimay-150|智美绿帽150|belgian_ale|30|48|84|65|86|",
]);
group("督威 Duvel", "比利时", "安特卫普", "啤酒", "https://www.duvel.com/en-us/the-beer", 66, [
"duvel-original|督威金色艾尔|belgian_ale|22|35|89|38|78|督威",
"duvel-citra|督威三花Citra|belgian_ale|28|45|86|60|87|",
"duvel-666|督威666|belgian_ale|24|38|84|55|75|",
]);
group("1664", "法国", "品牌源自法国，产地以标签为准", "啤酒", "https://www.1664blanc.com/", 91, [
"beer-1664|1664 Blanc白啤|witbier|13|20|83|15|48|1664,凯旋1664,1664白啤,Kronenbourg 1664",
"1664-zero|1664 Blanc无醇0.0|non_alcoholic|14|23|79|45|59|",
"1664-rose|1664 Rosé红果小麦|fruit_beer|15|25|80|43|66|",
]);
group("福佳 Hoegaarden", "比利时", "品牌源自比利时，产地以标签为准", "啤酒", "https://www.hoegaarden.com/beer", 90, ["beer-hoegaarden|福佳白啤|witbier|15|22|87|18|54|福佳,福佳白,Hoegaarden"]);
group("健力士 Guinness", "爱尔兰", "都柏林", "啤酒", "https://www.guinness.com/en-us/beers/guinness-draught", 87, ["beer-guinness|健力士Draught世涛|stout|25|35|82|23|61|健力士,Guinness"]);
group("百威 Budweiser", "美国", "产地以标签为准", "啤酒", "https://api.budweiser.com/en/company/products/budweiser-zero", 91, ["beer-bud-zero|百威零度|non_alcoholic|7|12|85|28|41|百威零度"]);
group("迷失海岸 Lost Coast", "美国", "加利福尼亚", "啤酒", "https://www.lostcoast.com/beers", 51, [
"beer-shark-ipa|迷失海岸Indica IPA|ipa|28|40|85|57|79|Indica IPA",
"lostcoast-greatwhite|迷失海岸大白鲨小麦|wheat|22|35|87|50|72|大白鲨,Great White",
]);
group("打嗝海狸 Belching Beaver", "美国", "加利福尼亚", "啤酒", "https://pub980.belchingbeaver.com/vista-belching-beaver-pub-980-beer", 48, ["beer-peanut-stout|打嗝海狸花生酱牛奶世涛|stout|35|48|85|61|89|花生酱世涛"]);
group("格兰菲迪 Glenfiddich", "英国", "苏格兰斯佩塞", "威士忌", "https://www.glenfiddich.com/age-of-discovery-madeira-cask-finish", 86, [
"glenfiddich-12|格兰菲迪12年|single_malt_fruity|240|330|89|20|49|格兰菲迪12",
"glenfiddich-14|格兰菲迪14年波本桶|single_malt_fruity|380|500|86|56|75|",
"whisky-glenfiddich-15|格兰菲迪15年|single_malt_sherry|500|700|86|34|66|格兰菲迪15",
"glenfiddich-18|格兰菲迪18年|single_malt_sherry|680|900|84|40|72|",
"glenfiddich-21|格兰菲迪21年|single_malt_fruity|1300|1800|75|55|80|",
"glenfiddich-projectxx|格兰菲迪实验系列XX|single_malt_fruity|380|500|88|70|87|Project XX",
"glenfiddich-ipa|格兰菲迪IPA实验系列|single_malt_fruity|350|480|86|69|85|",
"glenfiddich-fire|格兰菲迪Fire & Cane|single_malt_peat|360|500|85|71|88|",
"glenfiddich-orchard|格兰菲迪Orchard Experiment|single_malt_fruity|400|550|83|73|86|",
]);
group("格兰威特 The Glenlivet", "英国", "苏格兰斯佩塞", "威士忌", "https://www.theglenlivet.com/en/whisky-collection/", 83, [
"glenlivet-12|格兰威特12年|single_malt_fruity|230|320|90|23|51|",
"glenlivet-15|格兰威特15年法国橡木|single_malt_fruity|430|580|85|40|70|",
"glenlivet-18|格兰威特18年|single_malt_sherry|680|900|86|40|76|",
"glenlivet-founder|格兰威特创始人甄选|single_malt_fruity|180|260|88|31|53|",
"glenlivet-caribbean|格兰威特加勒比珍藏|single_malt_fruity|220|320|88|57|74|",
"glenlivet-21|格兰威特21年|single_malt_sherry|1600|2200|74|57|84|",
]);
group("尊尼获加 Johnnie Walker", "英国", "苏格兰", "威士忌", "https://www.johnniewalker.com/en/whisky-guide/types-of-whisky", 95, [
"walker-red|尊尼获加红牌|blended|100|160|81|10|25|红牌",
"walker-black|尊尼获加黑牌12年|blended|180|260|91|16|47|黑牌,黑方",
"walker-double|尊尼获加醇黑|blended_peat|220|320|86|34|66|醇黑",
"walker-green|尊尼获加绿牌15年|blended_malt|350|480|93|41|76|绿牌,绿方",
"walker-gold|尊尼获加金牌珍藏|blended|400|550|84|35|64|金牌",
"walker-blue|尊尼获加蓝牌|blended|1200|1700|73|45|80|蓝牌,蓝方",
]);
group("格兰多纳 Glendronach", "英国", "苏格兰高地", "威士忌", "https://www.glendronachdistillery.com/", 62, [
"whisky-glendronach-12|格兰多纳12年|single_malt_sherry|420|500|94|64|88|格兰多纳12,Glendronach 12",
"glendronach-15|格兰多纳15年|single_malt_sherry|650|900|88|67|89|",
"glendronach-18|格兰多纳18年|single_malt_sherry|1100|1550|82|72|92|",
]);
group("拉弗格 Laphroaig", "英国", "苏格兰艾雷岛", "威士忌", "https://www.laphroaig.com/en-gb/whiskies/10-year-old", 67, [
"whisky-laphroaig-10|拉弗格10年|single_malt_peat|380|480|91|42|86|拉弗格10",
"laphroaig-quarter|拉弗格四分之一桶|single_malt_peat|420|580|90|62|89|Quarter Cask",
"laphroaig-select|拉弗格精选|single_malt_peat|260|380|85|38|70|",
"laphroaig-sherry|拉弗格10年雪莉桶|single_malt_peat|520|750|85|67|90|",
]);
group("亚伯乐 Aberlour", "英国", "苏格兰斯佩塞", "威士忌", "https://www.aberlour.com/zh-tw/our-whisky/abunadh/", 56, [
"aberlour-12|亚伯乐12年双桶|single_malt_sherry|300|420|91|57|79|",
"aberlour-16|亚伯乐16年|single_malt_sherry|580|780|87|66|85|",
"aberlour-abunadh|亚伯乐A'bunadh雪莉原酒|single_malt_sherry|650|900|87|73|94|A'bunadh",
]);
group("尊美醇 Jameson", "爱尔兰", "科克", "威士忌", "https://www.jamesonwhiskey.com/en-us/our-whiskey/jameson-black-barrel", 83, [
"jameson-original|尊美醇原味|irish_blend|120|190|90|18|43|Jameson,尊美醇",
"jameson-blackbarrel|尊美醇黑桶|irish_blend|230|350|92|57|78|黑桶",
]);
group("三得利 Suntory", "日本", "日本", "威士忌", "https://house.suntory.com/products", 91, [
"whisky-yamazaki-nv|山崎Distiller's Reserve|japanese_malt|800|1100|70|49|72|山崎NV",
"yamazaki-12|山崎12年|japanese_malt|1400|2000|65|59|82|山崎12",
"hakushu-12|白州12年|japanese_malt|1300|1900|68|60|84|",
"hibiki-harmony|响和风醇韵|japanese_blend|650|950|75|40|77|响,Hibiki",
"toki|三得利季Toki|japanese_blend|220|350|81|53|67|Toki",
]);
group("汾酒", "中国", "山西杏花村", "白酒", "https://www.fenjiu.com.cn/gf/fenjiu/index.html", 92, [
"fenjiu-20|汾酒青花20|qingxiang|350|500|92|30|63|青花20",
"baijiu-fenjiu-30|汾酒青花30|qingxiang|750|950|86|37|74|青花30",
"fenjiu-40|汾酒青花40|qingxiang|1600|2200|71|63|81|",
"fenjiu-laobai10|老白汾10|qingxiang|130|190|91|26|49|老白汾",
"fenjiu-laobai15|老白汾封坛15|qingxiang|180|260|90|38|59|",
"fenjiu-chunrou|老白汾醇柔|qingxiang|100|150|89|37|48|",
"fenjiu-panama|汾酒巴拿马|qingxiang|130|200|87|43|57|",
"fenjiu-panama10|汾酒巴拿马10|qingxiang|180|280|86|51|64|",
"fenjiu-bofen|汾酒黄盖玻汾53度|qingxiang|45|65|95|13|35|玻汾,黄盖玻汾",
"fenjiu-rubo|汾酒乳玻|qingxiang|70|110|90|42|51|乳玻汾",
]);
group("五粮液", "中国", "四川宜宾", "白酒", "https://www.wuliangye.com.cn/", 98, [
"baijiu-wuliangye|第八代五粮液|nongxiang|850|1100|87|24|69|五粮液,普五",
"wuliangye-1618|五粮液1618|nongxiang|900|1200|85|38|72|1618",
"wuliangye-classic|经典五粮液|nongxiang|1600|2300|72|57|81|",
]);
group("泸州老窖", "中国", "四川泸州", "白酒", "https://lzlj.jd.com/view_search-476671-8902791-99-1-20-1.html", 94, [
"guojiao-1573|国窖1573经典装|nongxiang|850|1150|87|28|73|1573,国窖",
"luzhou-tequ60|泸州老窖特曲60版|nongxiang|300|450|93|54|75|特曲60",
"luzhou-jingcai|泸州老窖特曲晶彩|nongxiang|250|380|87|50|65|",
"luzhou-jiaoling30|泸州老窖窖龄30|nongxiang|180|280|90|44|61|",
"luzhou-jiaoling60|泸州老窖窖龄60|nongxiang|280|420|89|54|70|",
"luzhou-jiaoling90|泸州老窖窖龄90|nongxiang|420|600|87|59|78|",
"luzhou-touqu|泸州老窖头曲|nongxiang|60|100|90|20|39|",
]);
group("茅台", "中国", "贵州仁怀", "白酒", "https://www.moutaichina.com/mtgf/2023-11/01/article_2023110117095122594.html", 99, ["baijiu-moutai-1935|茅台1935|jiangxiang|900|1200|80|28|71|茅台1935"]);
group("亨利爵士 Hendrick's", "英国", "苏格兰", "洋酒", "https://uk.hendricksgin.com/hendricks-orbium/", 73, [
"spirit-hendricks|亨利爵士金酒|gin|280|360|86|35|73|Hendricks,亨利爵士",
"hendricks-orbium|亨利爵士Orbium金酒|gin|350|480|84|70|89|",
"hendricks-neptunia|亨利爵士Neptunia金酒|gin|350|480|83|72|86|",
]);
group("轩尼诗 Hennessy", "法国", "干邑", "洋酒", "https://www.hennessy.com/en-int/collection", 96, [
"hennessy-vs|轩尼诗VS|cognac|250|380|82|18|47|",
"hennessy-vsop|轩尼诗VSOP|cognac|450|650|86|22|61|轩尼诗VSOP",
"hennessy-xo|轩尼诗XO|cognac|1300|1900|78|32|78|轩尼诗XO",
]);
group("培恩 Patrón", "墨西哥", "哈利斯科", "洋酒", "https://www.patrontequila.com/products.html", 65, [
"patron-silver|培恩银樽龙舌兰|tequila|280|400|84|37|68|",
"patron-reposado|培恩金樽Reposado|tequila|350|480|85|51|76|",
"patron-anejo|培恩陈年Añejo|tequila|420|600|83|60|83|",
]);
group("绝对伏特加 Absolut", "瑞典", "奥胡斯", "洋酒", "https://www.absolut.com/en/products/absolut-mandrin/", 89, [
"absolut-original|绝对伏特加原味|vodka|90|150|88|15|28|Absolut",
"absolut-citron|绝对伏特加柠檬味|vodka|100|160|86|27|49|",
"absolut-mandrin|绝对伏特加柑橘味|vodka|100|160|86|41|59|",
]);
group("云雾之湾 Cloudy Bay", "新西兰", "马尔堡", "白葡萄酒", "https://www.cloudybay.com/en-nz/our-wines/", 76, [
"wine-cloudy-bay|云雾之湾长相思|sauvignon_blanc|190|260|89|32|72|云雾之湾,Cloudy Bay",
"cloudybay-chardonnay|云雾之湾霞多丽|chardonnay|230|350|86|49|76|",
"cloudybay-tekoko|云雾之湾Te Koko|sauvignon_blanc_oak|420|650|82|67|86|",
]);
group("云雾之湾 Cloudy Bay", "新西兰", "马尔堡", "红酒", "https://www.cloudybay.com/en-nz/our-wines/", 76, ["cloudybay-pinot|云雾之湾黑皮诺|pinot_noir|250|400|85|45|74|"]);
group("奔富 Penfolds", "澳大利亚", "南澳大利亚", "红酒", "https://www.penfolds.com/en-au/wines", 91, [
"penfolds-koonunga|奔富寇兰山赤霞珠|cabernet|90|160|87|20|47|寇兰山",
"penfolds-bin8|奔富Bin 8赤霞珠设拉子|cabernet_shiraz|160|260|85|35|59|Bin8",
"penfolds-bin28|奔富Bin 28设拉子|shiraz|230|360|87|35|65|Bin28",
"penfolds-bin128|奔富Bin 128库纳瓦拉设拉子|shiraz|250|400|85|48|72|Bin128",
"penfolds-bin389|奔富Bin 389赤霞珠设拉子|cabernet_shiraz|500|750|87|30|76|Bin389",
]);
group("獭祭 DASSAI", "日本", "山口", "其他", "https://dassai.com/product/main/23.html", 79, ["other-dassai-23|獭祭二割三分纯米大吟酿|sake|500|700|82|42|79|獭祭23"]);
group("麦卡伦 The Macallan", "英国", "苏格兰斯佩塞", "威士忌", "https://www.themacallan.com/en-sg/single-malt-scotch-whisky/the-1824-collection", 95, [
"whisky-macallan-12|麦卡伦12年双雪莉桶|single_malt_sherry|600|800|78|22|63|麦卡伦12,Macallan 12",
"macallan-sherry12|麦卡伦12年雪莉橡木桶|single_malt_sherry|800|1100|75|35|74|",
]);
group("雪花", "中国", "产地以标签为准", "啤酒", "https://www.crbeer.com.hk/annualReport/2025-09-25/UuRIqS8b0VKc24lU93k_Q.pdf", 95, ["beer-snow-superx|雪花勇闯天涯SuperX|industrial_lager|6|10|92|10|23|雪花SuperX,SuperX"]);
group("鹅岛 Goose Island", "美国", "芝加哥", "啤酒", "https://www.gooseisland.com/beers/goose-ipa", 76, ["beer-goose-ipa|鹅岛IPA|ipa|20|30|87|25|62|鹅岛 IPA,Goose IPA"]);
group("拉菲传奇 Les Légendes R", "法国", "波尔多", "红酒", "https://www.lafite.com/les-legendes-r/", 83, ["wine-lafite-legende|拉菲传奇波尔多红|cabernet|90|160|83|25|55|拉菲传奇"]);
const beerLabels = {
 industrial_lager:"大众拉格",craft_lager:"精酿拉格",pilsner:"皮尔森",wheat:"小麦啤酒",hefeweizen:"德式小麦",witbier:"比利时白啤",ipa:"IPA",double_ipa:"双倍IPA",pale_ale:"淡色艾尔",stout:"世涛",porter:"波特",sour:"酸啤",fruit_beer:"果味啤酒",belgian_ale:"比利时艾尔",tripel:"比利时三料",dubbel:"比利时双料",saison:"赛松",smoked_beer:"烟熏啤酒",barrel_aged:"桶陈啤酒",low_alcohol:"低醇啤酒",non_alcoholic:"无醇啤酒",dark_lager:"深色拉格",bock:"博克",barley_wine:"大麦酒",brown_ale:"棕色艾尔",red_ale:"红色艾尔",blonde_ale:"金色艾尔"
};
const labels = {...beerLabels, single_malt_fruity:"单一麦芽·果香",single_malt_sherry:"单一麦芽·雪莉桶",single_malt_peat:"单一麦芽·泥煤",blended:"调和威士忌",blended_peat:"烟熏调和威士忌",blended_malt:"调和麦芽威士忌",irish_blend:"爱尔兰调和威士忌",japanese_malt:"日本单一麦芽威士忌",japanese_blend:"日本调和威士忌",qingxiang:"清香型",nongxiang:"浓香型",jiangxiang:"酱香型",gin:"金酒",cognac:"干邑白兰地",tequila:"龙舌兰",vodka:"伏特加",sauvignon_blanc:"长相思",sauvignon_blanc_oak:"桶酿长相思",chardonnay:"霞多丽",pinot_noir:"黑皮诺",cabernet:"赤霞珠",cabernet_shiraz:"赤霞珠 / 设拉子",shiraz:"设拉子",sake:"纯米大吟酿"};
const light = ["industrial_lager","craft_lager","pilsner","wheat","hefeweizen","witbier","low_alcohol","non_alcoholic","blonde_ale"];
const roasted = ["stout","porter","barrel_aged","brown_ale","dark_lager","bock","dubbel","barley_wine"];
const hop = ["ipa","double_ipa","pale_ale"];
const spicy = ["saison","tripel","belgian_ale"];
function profile(style, category) {
 const beer = category === "啤酒";
 const smoke = ["smoked_beer","single_malt_peat","blended_peat"].includes(style);
 const fruit = ["fruit_beer","sour","witbier","hefeweizen","wheat","single_malt_fruity","japanese_malt","japanese_blend","sauvignon_blanc","sauvignon_blanc_oak","pinot_noir","sake"].includes(style);
 let tags = beer ? light.includes(style) ? ["清爽","麦香"] : roasted.includes(style) ? ["烘烤","咖啡","醇厚"] : hop.includes(style) ? ["柑橘","酒花","苦味"] : ["果香","酵母","香料"] :
 category === "威士忌" ? ["木桶","香草","复杂"] : category === "白酒" ? [labels[style],"粮香","烈感"] : category === "洋酒" ? style === "gin" ? ["杜松","草本","柑橘"] : style === "cognac" ? ["果干","木桶","甜润"] : style === "tequila" ? ["龙舌兰","草本","烈感"] : ["清净","烈感"] : category === "红酒" ? ["果香","单宁","醇厚"] : ["果香","清爽","酸度"];
 if (fruit) tags = [...tags, "果香"];
 if (["hefeweizen","wheat"].includes(style)) tags.push("香蕉","丁香");
 if (style === "witbier") tags.push("柑橘","芫荽");
 if (style === "single_malt_sherry") tags.push("果干","甜润","巧克力");
 if (smoke) tags = ["烟熏","木桶","浓郁"];
 if (style === "fruit_beer") tags = ["果香","甜润","微酸"];
 if (style === "sour") tags = ["酸味","果香","木桶"];
 return {body: light.includes(style) || ["sauvignon_blanc","vodka"].includes(style) ? "轻盈" : roasted.includes(style)||smoke||style==="single_malt_sherry" ? "饱满" : "中等", sweetness:["fruit_beer"].includes(style)?"甜":style==="single_malt_sherry"||style==="witbier"||style==="cognac"?"微甜":"干",intensity:light.includes(style)?"清爽":smoke||roasted.includes(style)||category==="白酒"?"浓郁":"平衡",bitterness:hop.includes(style)?"高":roasted.includes(style)?"中":"低",alcohol_feel:beer?(["double_ipa","barrel_aged","barley_wine","tripel"].includes(style)?"中":"低"):["威士忌","白酒","洋酒"].includes(category)?"高":"中",fruitiness:fruit?"高":smoke?"低":"中",flavor_tags:[...new Set(tags)]};
}
const rows = groups.flatMap(g => g.rows.map(line => {
 const [id,name,style,pmin,pmax,value,rarity,surprise,alias] = line.split("|");
 const min=Number(pmin), max=Number(pmax), beer=g.category==="啤酒";
 const tier=max<30?"budget":max<150?"entry":max<500?"mid":max<1500?"premium":"luxury";
 const formal = !beer && max>=300;
 const presentation=beer?45:formal?Math.min(94,70+Math.floor(max/100)):50;
 const gift=beer?35:formal?Math.min(95,68+Math.floor(max/100)):42;
 const business=g.category==="白酒"?formal?90:55:g.category==="威士忌"||g.category==="洋酒"?formal?78:42:formal?70:38;
 const easy=beer?light.includes(style)?90:hop.includes(style)?52:style==="smoked_beer"?32:roasted.includes(style)?58:style==="fruit_beer"?87:60:g.category==="白酒"?37:g.category==="威士忌"?style.includes("peat")?28:58:65;
 const scenes=beer?["party","bbq","dinner",...(light.includes(style)||style==="fruit_beer"?["hotpot","date"]:[]),"solo"]:g.category==="白酒"?["dinner","business","gift","solo"]:g.category==="威士忌"?["solo","gift","business","dinner"]:g.category==="洋酒"?["party","date","solo",...(formal?["gift","business"]:[])]:["dinner","date","gift","solo"];
 return {id,name,brand:g.brand,category:g.category,subcategory:labels[style],style,country:g.country,region:g.region,price_min:min,price_max:max,price_tier:tier,
 taste_profile:profile(style,g.category),suitable_scenes:scenes,food_pairing:beer?roasted.includes(style)?["烤肉","巧克力"]:style==="fruit_beer"?["水果","甜点"]:["烧烤","火锅","炸物"]:g.category==="白酒"?["中餐","炖肉"]:g.category==="威士忌"?["坚果","巧克力"]:g.category==="红酒"?["牛排","烤肉"]:["海鲜","沙拉"],
 user_level:easy>=75?["新手","入门","熟悉","资深爱好者"]:easy<40?["熟悉","资深爱好者"]:["入门","熟悉","资深爱好者"],
 value_score:Number(value),rarity_score:Number(rarity),surprise_score:Number(surprise),similar_drinks:[],alternative_drinks:[],
 avoid_tags:[...(style.includes("peat")||style==="smoked_beer"?["不喜欢烟熏"]:[]),...(hop.includes(style)?["不喜欢苦味"]:[]),...(["威士忌","白酒","洋酒"].includes(g.category)?["不接受高度酒"]:[])],
 volume_ml:beer?330:g.category==="白酒"?500:g.category==="红酒"||g.category==="白葡萄酒"?750:700,package_size:1,reference_unit_price:max,
 brand_recognition_score:g.recognition,easy_drinking_score:easy,presentation_score:presentation,gift_score:gift,business_score:business,prestige_score:formal?Math.min(96,g.recognition-8+Math.floor(max/150)):Math.max(15,g.recognition-35),complexity_score:Math.round((Number(surprise)+100-easy)/2),availability_score:100-Math.round(Number(rarity)*.7),
 aliases:(alias?alias.split(","):[]),source_url:g.source,source_checked_at:"2026-10-15",
 data_note:"酒款身份由品牌/官方渠道目录核对；容量为测试选定规格，需核对实际标签。人民币价格是测试估算区间，不是实时售价。口味、稀有度、性价比、场景及包装评分为编辑假设，不是品牌或消费者评分。"};
}));
const byId = new Map(rows.map(d => [d.id,d]));
const legacy = JSON.parse(fs.readFileSync(path.join(root,"data/legacy-drinks.json"),"utf8"));
for(const old of legacy) {
  const current = byId.get(old.id);
  if(current && old.id !== "beer-shark-ipa") current.aliases = [...new Set([...current.aliases,old.name])];
}
function override(id, patch) { Object.assign(byId.get(id), patch); }
override("beer-1664",{taste_profile:{body:"轻盈",sweetness:"微甜",intensity:"清爽",bitterness:"低",alcohol_feel:"低",fruitiness:"高",flavor_tags:["果香","柑橘","清爽","麦香"]}});
override("beer-hoegaarden",{taste_profile:{body:"轻盈",sweetness:"微甜",intensity:"清爽",bitterness:"低",alcohol_feel:"低",fruitiness:"高",flavor_tags:["柑橘","芫荽","果香","麦香"]}});
override("beer-peanut-stout",{avoid_tags:["不喜欢甜味","花生/乳制品相关配料需查标签"],taste_profile:{body:"饱满",sweetness:"微甜",intensity:"浓郁",bitterness:"中",alcohol_feel:"低",fruitiness:"低",flavor_tags:["花生","巧克力","咖啡","甜润"]}});
override("weihen-vitus",{alcohol_percent:7.7,easy_drinking_score:55,user_level:["熟悉","资深爱好者"],suitable_scenes:["dinner","solo"],taste_profile:{body:"饱满",sweetness:"微甜",intensity:"浓郁",bitterness:"低",alcohol_feel:"中",fruitiness:"高",flavor_tags:["果香","香蕉","丁香","麦香"]}});
override("schlenkerla-hansla",{alcohol_percent:.9});
override("jinga-moyu",{alcohol_percent:.5});
override("beer-bud-zero",{alcohol_percent:0,volume_ml:355});
override("1664-zero",{alcohol_percent:0});
override("other-dassai-23",{volume_ml:720});
override("fenjiu-bofen",{volume_ml:475,alcohol_percent:53});
for (const d of rows.filter(d => d.brand.startsWith("维森") || d.brand.startsWith("施伦克拉"))) d.volume_ml=500;
// Similarity never crosses the main category or radically different styles.
// Curated families are reviewed together; neighbors differ in brand, value or availability.
const families = [
 ["wheat","hefeweizen","witbier"],["industrial_lager","craft_lager","pilsner"],["ipa","double_ipa","pale_ale"],
 ["stout","porter","brown_ale"],["belgian_ale","tripel","dubbel","saison"],
 ["single_malt_fruity","japanese_malt","irish_blend"],["single_malt_sherry"],
 ["single_malt_peat","blended_peat"],["blended","blended_malt","japanese_blend"],
 ["cabernet","cabernet_shiraz","shiraz"],["sauvignon_blanc","sauvignon_blanc_oak"]
];
function relationScore(a,b) {
 return (a.style===b.style?40:20)+a.taste_profile.flavor_tags.filter(t=>b.taste_profile.flavor_tags.includes(t)).length*5+
 (a.brand!==b.brand?12:0)-Math.abs(a.price_max-b.price_max)/Math.max(a.price_max,b.price_max)*15;
}
for (const d of rows) {
 const family=families.find(f=>f.includes(d.style))??[d.style];
 const candidates=rows.filter(c=>c.id!==d.id&&c.category===d.category&&family.includes(c.style)).sort((a,b)=>relationScore(d,b)-relationScore(d,a));
 d.similar_drinks=candidates.slice(0,3).map(c=>c.id);
 d.alternative_drinks=[...candidates].sort((a,b)=>a.price_max-b.price_max).slice(0,2).map(c=>c.id);
}
// Preserve deliberate familiar -> discovery links, not just contiguous rows.
for (const id of ["beer-1664","beer-hoegaarden"]) {
 override(id,{similar_drinks:["jinga-white","hitachino-white","weihen-wheat"],alternative_drinks:["tsingtao-white","weihen-kristall"]});
}
// Preserve curated additions outside the original generator, including their relations and sources.
const currentFile = path.join(root, "data/drinks.json");
if (fs.existsSync(currentFile)) {
  const generatedIds = new Set(rows.map(row => row.id));
  const additions = JSON.parse(fs.readFileSync(currentFile, "utf8")).filter(drink => !generatedIds.has(drink.id));
  rows.push(...additions);
}
// Generated output only. No filesystem reads in the application runtime.
fs.writeFileSync(path.join(root,"data/drinks.json"),JSON.stringify(rows,null,2)+"\n");
console.log(JSON.stringify({total:rows.length,categories:rows.reduce((m,d)=>(m[d.category]=(m[d.category]??0)+1,m),{}),relations:rows.filter(d=>d.similar_drinks.length>=2).length},null,2));
