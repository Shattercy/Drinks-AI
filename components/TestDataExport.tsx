"use client";

import { useState } from "react";
import { exportTestData, exportDiscoveryEvents } from "@/lib/ecosystem-storage";

function download(name:string,data:unknown) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  const a=document.createElement("a");
  a.href=url;a.download="drink-guide-v44-"+name+".json";a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function TestDataExport(){
  const [confirm,setConfirm]=useState(false);
  return <section className="mt-6 rounded-2xl border bg-white p-5">
    <h2 className="font-bold">本设备测试数据</h2>
    <p className="mt-2 text-sm leading-6 text-stone-600">记录只保存在此浏览器。探索事件仅含操作和选项，不含短评和备注。完整数据含偏好、饮酒历史和文字反馈，请仅分享给信任的人。购买点击不代表成交。</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <button className="dg-primary" onClick={()=>download("events",exportDiscoveryEvents())}>仅导出探索事件</button>
      <button className="dg-chip" onClick={()=>setConfirm(true)}>导出 JSON</button>
    </div>
    {confirm&&<div className="mt-3">
      <button className="dg-primary" onClick={()=>{download("test-data",exportTestData());setConfirm(false);}}>确认导出到本机</button>
      <button className="ml-4" onClick={()=>setConfirm(false)}>取消</button>
    </div>}
  </section>;
}
