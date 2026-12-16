"use client";
import type { RecommendationTrace } from "@/types/ecosystem";
import { useEffect,useState } from "react";
import type { Drink } from "@/types/drink";
import { getPurchaseChoices } from "@/lib/purchase";
import { readRegion,writeLocal,recordEvent } from "@/lib/ecosystem-storage";
const provinces="北京 天津 河北 山西 内蒙古 辽宁 吉林 黑龙江 上海 江苏 浙江 安徽 福建 江西 山东 河南 湖北 湖南 广东 广西 海南 重庆 四川 贵州 云南 西藏 陕西 甘肃 青海 宁夏 新疆 香港 澳门 台湾".split(" ");
export function PurchasePanel({drink,trace}:{drink:Drink;trace?:RecommendationTrace}){
 const [region,setRegion]=useState({province:"",city:""}),[notice,setNotice]=useState(""),[intent,setIntent]=useState("");
 useEffect(()=>setRegion(readRegion()),[]);
 return <section id="purchase" className="mt-8 scroll-mt-24 rounded-3xl border border-amber-200 bg-white p-5 sm:p-8">
 <h2 className="text-2xl font-black text-teal-900">在哪里可以买到？</h2><p className="mt-2 text-sm leading-6 text-stone-600">搜索结果由平台提供，价格、库存和配送以商家页面为准。</p>
 <div className="mt-4 grid grid-cols-2 gap-3"><label>省份<select aria-label="配送省份" className="mt-1 w-full rounded-xl border p-3" value={region.province} onChange={e=>setRegion({province:e.target.value,city:""})}><option value="">请选择</option>{provinces.map(p=><option key={p}>{p}</option>)}</select></label><label>城市<input aria-label="配送城市" maxLength={40} className="mt-1 w-full min-w-0 rounded-xl border p-3" placeholder="手动填写城市" value={region.city} onChange={e=>setRegion({...region,city:e.target.value})}/></label></div>
 <button className="mt-3 text-sm font-bold text-teal-800" onClick={()=>setNotice(writeLocal("delivery_region",region)?"地区已保存在本设备；不代表平台已覆盖。":"地区保存失败，可继续查看渠道。")}>保存配送地区</button>
 <p className="mt-4 text-sm">搜索词：<strong>{drink.name}</strong></p>
 <div className="mt-4 space-y-3">{getPurchaseChoices(drink,region).map(({channel,href,kind,verifiedAt})=><article key={channel.id} className="rounded-2xl bg-stone-50 p-4"><h3 className="font-bold">{channel.name}</h3><p className="mt-2 text-sm leading-6">{channel.description}</p><p className="mt-2 text-xs text-stone-500">{href?(kind==="product"?"已核实商品直达；仍需核对规格与库存":"商品搜索 · 未核实具体商品"):"暂未接入 · 无可靠链接"}{verifiedAt?" · 入口核对 "+verifiedAt:""}</p>{href&&<a href={href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block rounded-xl bg-teal-800 px-4 py-3 text-sm font-bold text-white" onClick={()=>{const ok=recordEvent("purchase_channel_clicked",{...trace,drink_id:drink.id,channel_id:channel.id,link_type:kind,region});setNotice(ok?"已记录渠道点击，不代表购买成功。外部页面无法打开时可返回这里。":"已打开外部渠道，但本设备未保存点击记录。");}}>{channel.name}{kind==="product"?"看商品":"搜同款"} <span aria-hidden="true">↗</span></a>}</article>)}</div>
 <fieldset className="mt-5"><legend className="font-semibold">返回后告诉我们（自报，不核验订单）</legend><div className="mt-3 flex flex-wrap gap-2">{["已经购买","准备购买","暂时没有购买"].map(label=><button key={label} aria-pressed={intent===label} className="rounded-full border px-3 py-2 text-sm aria-pressed:bg-teal-100" onClick={()=>{setIntent(label);setNotice(recordEvent("purchase_intent",{...trace,drink_id:drink.id,region,detail:label})?"已记录自报意愿，不作为订单统计。":"未能保存购买反馈。");}}>{label}</button>)}</div></fieldset>
 <p role="status" className="mt-3 text-sm text-teal-900">{notice}</p></section>;
}
