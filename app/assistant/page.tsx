import { Suspense } from "react";
import { PrivateAssistant } from "@/components/PrivateAssistant";
export default function Page(){return <Suspense fallback={<p className="p-6">正在准备私人酒友…</p>}><PrivateAssistant/></Suspense>;}
