import { drinkCatalog } from "./drink-catalog";
import type { Drink } from "@/types/drink";

export function namedDrinks(message: string) {
  const normalized = message.toLowerCase();
  // Do not mistake “1664” in an explicit variant name for a second bottle.
  const matches = drinkCatalog.flatMap(drink => [drink.name, ...drink.aliases]
    .filter(name => name.length > 1 && !(name==="1664" && /1664\s*(?:元|块|瓶|罐)/.test(message)))
    .map(name => ({ drink, start: normalized.indexOf(name.toLowerCase()), length: name.length }))
    .filter(match => match.start >= 0))
    .sort((a, b) => a.start - b.start || b.length - a.length);
  const found: Drink[] = [];
  let end = 0;
  for (const match of matches) {
    if (match.start < end) continue;
    if (!found.includes(match.drink)) found.push(match.drink);
    end = match.start + match.length;
  }
  return found.slice(0, 3);
}


export function bottleIntent(text:string,mentions:Drink[],excluded:string[],similar:boolean) {
  // A reference bottle (e.g. "平时喜欢…") is evidence, not a request for that SKU.
  if(similar || /平时|常喝|想换|替代|类似|相似|喝过|推荐几款|更好/.test(text))return {};
  const quoted=text.match(/[《「“"]([^》」”"]{2,80})[》」”"]/)?.[1];
  const subject=quoted??text.match(/(?:想喝|想买|想看看|查看|找一下|就要|只要)([^，。！？,；;]{2,45})/)?.[1]?.trim();
  const normalized=(name:string)=>name.toLowerCase().replace(/\s/g,"");
  if(quoted && !mentions.some(d=>[d.name,...d.aliases].some(n=>normalized(n)===normalized(quoted))))return {unknown_name:quoted};
  const exact=mentions.find(d=>!excluded.includes(d.id) && [d.name,...d.aliases].some(name=>{
    const at=text.toLowerCase().indexOf(name.toLowerCase());
    if(at<0)return false;
    const prefix=text.slice(0,at);
    const suffix=text.slice(at+name.length);
    if(/^[^，。！？,；;]{0,12}(?:限定版|特别版|纪念版|珍藏版|联名款|特酿版)/.test(suffix))return false;
    if(/(?:推荐|最好是)$/.test(prefix) && name!==d.brand)return true;
    return (!!quoted && name.toLowerCase()===quoted.toLowerCase()) || text.replace(/[。！!？?]/g,"").trim().toLowerCase()===name.toLowerCase() ||
      /(?:想喝|想买|我要|只要|就喝|想找|给我来|来一|尝尝|看看|查看|找一下|今天喝|重新试试)(?:一[款瓶罐杯]|点)?$/.test(prefix) ||
      /(?:重新试试|再试一次|再喝一次)/.test(text);
  }));
  if(exact)return {named_id:exact.id};
  if(subject && /(?:限定版|特别版|纪念版|珍藏版|联名款|特酿版)$/.test(subject))return {unknown_name:subject};
  // A strength, region or barrel descriptor is not the name of a missing SKU.
  if (!quoted && subject && /(?:\d+(?:\.\d+)?\s*(?:度|[%％])|酒精度|原麦汁浓度|斯佩[赛塞]|赛松|桶的|雪莉桶|泥煤|产区)/.test(subject))return {};
  // Do not label a fuzzy suggestion or an unknown variant as an exact result.
  if(!mentions.length && subject && (quoted || (!/一点|点|喜欢|口味|香|甜|苦|烈|新手|适合|推荐|便宜|度数|清爽|贵|款|预算|小众|宝藏|浓郁|微醺/.test(subject)
    && /(?:.{3,}(?:啤酒|威士忌|白酒|葡萄酒)|.{2,}\d+年)$/.test(subject)
    && !/^(?:国产|进口|小麦|精酿|拉格|比利时|德国|单一麦芽|苏格兰|日本|美国|无醇|[A-Za-z]+的?)/.test(subject))))return {unknown_name:subject};
  return {};
}
