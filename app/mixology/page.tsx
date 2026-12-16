import { Suspense } from "react";
import { MixologyWorkbench } from "@/components/MixologyWorkbench";
export default function Page(){return <Suspense fallback={<p className="p-6">正在准备调酒台…</p>}><MixologyWorkbench/></Suspense>;}
