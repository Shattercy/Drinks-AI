# 选酒指南AI V4.5.1 产品说明

**维护者入口**　[给 Grok Bot 的 218 款检索清单](../data/enrichment/research-queue.csv) · [回填模板](../data/enrichment/import-template.csv) · [审核收件箱](../data/enrichment/pending/) · [当前酒精度台账](reports/v4.5.1-abv-ledger.md) · [原始品饮资料](v4.5-data-sources.md)

## V4.5.1 购买边界与度数

- “300送礼有面子”按最多 300 元处理。未经授权不提高上限。“左右”保留目标属性，“可以适当超一点”需要明确新上限。“不用考虑预算”会撤销当前约束，也不会自动套用已保存的预算。
- 先按数量、单瓶或总预算、品类、品牌、排除和度数核验候选。品牌认知、送礼、包装、品质与价值在合格酒款内排序。没有符合硬约束的产品时不以其他品牌或更贵的产品填位。
- 96 款有具体包装依据，41 款仅有产品版本依据。当前一般筛选不假设已确认后者的市场和版本。18 款历史数字标明待核，另有 63 款无精确值。未核实的值不进入严格度数结果。
- [机制与改造前后回放](research/recommendation-nlu-benchmark.md) · [数据审计](reports/v4.5.1-data-audit.md) · [测试与变更](reports/v4.5.1-test-report.md)

## Grok Bot 应该去哪里补数据

先让 Grok 读检索清单的 `task` 和 `lookup_start` 两列。前者写了这一款缺什么、为什么不能直接用已有数字，后者给出检索起点。逐款点进官网产品页、规格表或原厂标签，保留能直接定位到该产品的 URL。`reference_only` 用于比对历史线索，可能是旧目录、其他年份、不同容量或社区页面。它本身不能证明候选值。

|优先任务|检索位置|必须带回什么|
|---|---|---|
|中国啤酒|[京 A 中文酒单](https://jingabrewing.com/zh-hans/beers/)、[青岛产品目录](https://www.tsingtao.com.cn/product/BeerPart.html)；品牌正式店的可读背标|完整品名、销售地、罐装或瓶装、毫升数、% vol 及其前面的 ≥ 或 ＜。°P 是原麦汁浓度|
|进口啤酒|[维森](https://www.weihenstephaner.de/en/our-beers/wheat-beer)、[林德曼](https://lindemans.be/en-be/collections/fruit-lambics)、[杜邦](https://www.brasserie-dupont.com/)、[内华达山脉](https://sierranevada.com/brews/torpedo)|区分桶装、瓶装、进口版与本地产。只记录来源明确标为 IBU 的苦度|
|威士忌|[格兰威特](https://www.theglenlivet.com/en/whisky-collection/)、[亚伯乐](https://www.aberlour.com/en/our-whisky/abunadh-scotch-whisky/)、[三得利](https://house.suntory.com/)、[麦卡伦](https://www.themacallan.com/)|酒龄、全名、桶型、装瓶市场和容量。原桶装瓶再加批号。品鉴区按香气、入口、余味分别摘记|
|白酒|[汾酒产品表](https://www.fenjiu.com.cn/gf/fenjiu/)、[泸州老窖特曲60版](https://www.lzlj.com/brand/tequ/3774.html)、[五粮液](https://www.wuliangye.com.cn/)、[茅台](https://www.moutaichina.com/)|同名多度数时带回对应代次、容量和可核对的瓶标。香型与酒精刺激感分别记录|
|葡萄酒|[云雾之湾年份页](https://www.cloudybay.com/en-gb/our-wines/sauvignon-blanc-2025)、[奔富年份资料](https://www.penfolds.com/en-gb/tasting-notes/the-australia-collection/bin-128-coonawarra-shiraz-2021.html)|先确定目标年份，再找该年技术表的 ABV、葡萄品种、酸度、单宁、产区与用桶记录|
|其他烈酒和清酒|[培恩](https://www.patrontequila.com/)、[绝对伏特加](https://www.absolut.com/)、[哈瓦那](https://havana-club.com/)、[獭祭官方商店](https://www.dassaistore.com/product-detail/5)|原料、蒸馏、熟成与销售地区。精米步合、原料百分比不能填入 ABV|
|辅助核验|[The Whisky Exchange](https://www.thewhiskyexchange.com/)、[Master of Malt](https://www.masterofmalt.com/)、[Saketora](https://www.saketora.com/ja/products/33054110)|只取同市场、同版本、同容量的专业商品页。英国 70 cl 记录不替代国内 750 ml 实物|

**[下载首批 5 款检索表](../data/enrichment/grok-first-batch.csv)**，配合[空白回填模板](../data/enrichment/import-template.csv)使用。先查 `beer-tsingtao-1903` 的国内 330 ml 标、`fullers-porter` 和 `lindemans-kriek` 是否确有 330 ml 版本、`hitachino-pale` 的瓶装与酒单差异，以及 `beer-yisheng-dark` 是否有可核验的 500 ml 标签。对于 `fenjiu-20`、`aberlour-abunadh`、`wine-cloudy-bay` 这类还不知道具体度数版、批次或年份的条目，先让选品人员提供目标瓶标。搜到一个数字也不能决定该用哪一版。

## 可以直接交给 Grok Bot 的任务

只需提供清单中本批次的行和空模板。不要给外部工具仓库写权限、环境文件、会话记录、订单或用户资料。

```text
请按随附 research-queue.csv 检索选酒指南AI现有酒款。只处理本批 ID，先 priority 1，再 2、3、4。
先看 task 和 lookup_start，再核查原厂产品页、技术表或官方瓶标。阅读实际页面，不用搜索摘要代替原文。
逐项核对销售市场、原文全名、版本、容量、年份、批次与单位。找不到对应版就列为缺证，不推算、平均或跨版本套用。
只提交新发现。每个字段一行，按随附 import-template.csv 表头顺序生成 UTF-8 CSV。逗号、换行用双引号包围，引号写两次。
照抄 drink_id、drink_name、product_variant、package_size。market 若为待核，填证据所示的实际市场，已指定市场不能换。
field_name 限 abv、ibu、tags、aroma、palate、finish、body、sweetness、bitterness、acidity、alcoholFeel、specialFeatures。
abv 用精确 % vol 数字如 4.2。上限、下限、区间、零度、°P 和批次未定的数值只写入单独的缺证说明。tags 用竖线分隔。
写清 source_url、source_title、source_type、checked_at、confidence、notes、review_status。
A 原厂，B 可证明授权的进口或经销商，C 有明确规格的专业第三方，D 社区、开源和用户线索。D 只能 low，不能当事实。
日期用实际查阅日 YYYY-MM-DD。置信度 high、medium 或 low。notes 简述原文定位、销售地、版本、包装及任何冲突。
所有行 review_status 只能为 pending。禁止自动写回酒库。无合格记录时只返回表头并另列未解决的 ID 和理由。
不抄营销长文，不转载图片，不绕过访问限制。没有产品级资料时不要把风格常识当成该酒的口感。
```

## 收到结果以后

1. 将 CSV 单独保存成 `data/enrichment/pending/grok-YYYY-MM-DD-01.csv`，下一批改序号。原始记录留存。不要把正文、代码围栏或缺证说明混进 CSV。
2. 在项目根目录运行 `npm.cmd run data:check`。看每个文件的记录序号、ID 和原因。要看逐项缺失，用 `npm.cmd run data:check -- --details`。校验只读，不访问候选网址，不审批。未解决的多来源冲突请移出待合并批次，单独归档后交给维护者复核。
3. 人工打开原文并与目标瓶标对照。校验程序可以比字符串、规格和已知值，无法确认网站真伪、授权或检索结果是否真的描述这瓶酒。相同版本的多个佐证写在备注里，保留最直接的原始证据。D 级只能用于继续查找。
4. 审核员把核准的来源登记进 [sources.json](../data/enrichment/sources.json)，并按原 ID 手动维护 [verified.json](../data/enrichment/verified.json)。酒精度和品鉴可使用不同来源编号。如果是酒精度，还须独立复查市场、版本、规格、原始链接和证据等级，按 ID 更新 [abv-evidence.json](../data/enrichment/abv-evidence.json) 的 products 与 references。该文件由审核员维护，Grok Bot 只能提交待核记录。同步更新检索清单和酒精度台账，运行数据检查和推荐回归。旧值冲突时保留证据，先做专门数据复核。收件箱和正式库之间没有自动同步。
5. 再运行 `npm.cmd run data:check`、`npm.cmd run test:data`、`npm.cmd test`、`npm.cmd run typecheck`、`npm.cmd run lint`、`npm.cmd run build`。抽查 `/wine/<drink_id>` 的市场、出处和版本提示。新酒款必须另走建档与 ID 审核流程。

## 用户看到什么

自然语言找酒与 AI 酒友继续读取同一份目录。度数筛选使用库内数值，酒精刺激感沿用原有口感字段。详情页说明度数适用版本，个别仅有品牌公布值的品种仍要核对包装。风味笔记与真实评价分开，未证实的旧标签标为编辑标签。五个入门专题分别比较酒花与发酵香、不同甜香、白酒香型、葡萄与用桶方式，以及聚会中的口味差异。

[数据审计](v4.5-data-audit.md) · [版本验收与限制](v4.5-delivery.md)

---

## 早期 MVP 存档

# 产品范围

Wine AI 的 MVP 假设是：用户愿意让 AI 协助做出选酒决定。首页传达定位，`/ai` 收集场景、预算、人数、餐食和口味，后续结果页将展示三款可解释的推荐。

本阶段不实现电商、支付、库存或复杂的账户体系。
