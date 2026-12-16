import { createHash } from "node:crypto";
import { NextRequest,NextResponse } from "next/server";
import { callDeepSeek, deepSeekConfigured, deepSeekModel } from "@/lib/assistant-service";
export const runtime="nodejs";
export const dynamic="force-dynamic";
// Prototype limit per server instance; deploy behind durable rate limiting before public launch.
// Coalesce duplicate submissions on this instance only. Hash the entire request,
 // including the consent flag. Never retain raw user inputs or failed replies.
type Pending = { until: number; response: ReturnType<typeof callDeepSeek> };
const pending = new Map<string, Pending>();
const buckets=new Map<string,{count:number;until:number}>();
export async function GET(){return NextResponse.json({configured:deepSeekConfigured(),model:deepSeekModel()},{headers:{"Cache-Control":"no-store"}});}
export async function POST(request:NextRequest){
 // NextURL normalizes loopback IPs to localhost. Keep comparing the browser's
 // exact scheme, host and port, using Host only for these literal loopback forms.
 const origin=request.headers.get("origin");
 const {hostname,port,protocol}=request.nextUrl;
 const host=request.headers.get("host");
 const suffix=port?":"+port:"";
 const localIP=hostname==="localhost" && (host==="127.0.0.1"+suffix || host==="[::1]"+suffix);
 const expected=localIP?protocol+"//"+host:request.nextUrl.origin;
 if(origin!==null && origin!==expected)return NextResponse.json({message:"不接受跨站请求。"},{status:403});
 if(Number(request.headers.get("content-length")??0)>20000)return NextResponse.json({message:"请求过大。"},{status:413});
 const ip=request.headers.get("x-forwarded-for")?.split(",")[0]??"local",now=Date.now();
 for(const [id,b] of buckets)if(b.until<now)buckets.delete(id);
 const bucket=buckets.get(ip)??{count:0,until:now+60000};if(bucket.count>=12)return NextResponse.json({message:"请求过于频繁，请稍后再试。"},{status:429});bucket.count++;buckets.set(ip,bucket);
 let body:unknown;
 try{const raw=await request.text();if(raw.length>20000)return NextResponse.json({message:"请求过大。"},{status:413});body=JSON.parse(raw);}catch{return NextResponse.json({message:"无效请求。"},{status:400});}
 if(!body||typeof body!=="object"||!("message" in body)||typeof body.message!=="string"||!body.message.trim()||body.message.length>2000)return NextResponse.json({message:"请输入1–2000字的问题。"},{status:400});
 const b=body as {message:string;memory?:unknown;consent?:boolean;recent_turns?:unknown};
 const requestId=request.headers.get("x-request-id");
 for(const [id,entry] of pending) if(entry.until<=now) pending.delete(id);
 const key=requestId && /^[\w-]{8,80}$/.test(requestId)
   ? createHash("sha256").update(JSON.stringify([ip,requestId,b])).digest("hex") : undefined;
 const existing=key && pending.get(key);
 const response=existing ? existing.response : callDeepSeek(b.message,b.memory,b.consent===true,undefined,b.recent_turns);
 if(key && !existing && pending.size<256) pending.set(key,{until:now+60000,response});
 const result=await response;
 if(key && result.status!==200) pending.delete(key);
 return NextResponse.json(result.body,{status:result.status,headers:{"Cache-Control":"no-store"}});
}
