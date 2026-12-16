"use client";
import type { RecommendationTrace } from "@/types/ecosystem";
import type { ReviewMode } from "@/types/ecosystem";
import { recordEvent } from "@/lib/ecosystem-storage";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PurchasePanel } from "@/components/PurchasePanel";
import { QuickRecord, type DrinkStatus } from "@/components/QuickRecord";
import type { Drink } from "@/types/drink";

export function DrinkActions({ trace, drink, inlinePurchase=true, mode, onRecord }: {
  trace?:RecommendationTrace; drink:Drink; mode?:ReviewMode; inlinePurchase?:boolean; onRecord?:(status:DrinkStatus)=>void;
}) {
  const path = usePathname();
  const [open,setOpen] = useState(false);
  const button = "inline-flex items-center justify-center min-h-11 px-1 text-sm font-semibold text-teal-900 hover:underline";
  return <>
    <QuickRecord trace={trace} mode={mode} drink={drink} onChange={onRecord}/>
    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2">
      {inlinePurchase ? <button className={button} aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?"收起渠道":"购买渠道"}</button> :
        <Link className={button} href="#purchase">购买渠道</Link>}
      <Link className={mode?"mix-cta":button} onClick={()=>recordEvent("mixology_action_click",{...trace,drink_id:drink.id,review_mode:mode})} href={"/mixology?drink="+encodeURIComponent(drink.id)}>{mode?"用这款酒调一杯":"用它调酒"} ↗</Link>
      {path!=="/assistant" && <Link className={button} href={"/assistant?drink="+encodeURIComponent(drink.id)}>问问酒友 ↗</Link>}
    </div>
    {open && <PurchasePanel trace={trace} drink={drink}/>}
  </>;
}
