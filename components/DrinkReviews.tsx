"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { supabase } from "@/lib/supabase";

type Review = {
  id: string; stars: number; comment: string; tags: string[]; liked: boolean;
  repurchase: boolean; photo: boolean; created_at: string;
};
type Page = { count: number; average: number | null; items: Review[] };
type Status = { adult: boolean; state: "pending" | "approved" | "withdrawn" | "rejected" | null };
const tags = ["果香","麦香","花香","清爽","烟熏","甜润","酒花","木桶","醇厚","微苦"];
const primary = "min-h-11 rounded-xl bg-teal-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50";
const panel = "mt-8 rounded-3xl border border-stone-200 bg-white p-5 sm:p-8";
const bucket = "review-photos";

function Photo({ id }: { id: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let active = true, url = "";
    void supabase?.storage.from(bucket).download(id+".image").then(({data}) => {
      if (!active) return;
      if (data && ["image/jpeg","image/png","image/webp"].includes(data.type)) url = URL.createObjectURL(data);
      setSrc(url || "error");
    });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [id]);
  if (!src || src==="error") return <p className="text-xs">{src ? "实拍暂时无法加载" : "加载实拍中…"}</p>;
  return <Image alt="评价者上传的酒款实拍" unoptimized width={320} height={240} className="mt-3 max-h-60 rounded-xl object-contain" src={src}/>;
}

export function DrinkReviews({drinkId}:{drinkId:string}) {
  const db = supabase;
  if (!db) return <section className={panel}>
    <h2 className="text-xl font-bold text-teal-950">酒友评价</h2>
    <p className="mt-2 text-sm text-stone-600">公开评价暂未开放。你在个人酒库里的评分和照片不会公开。</p>
  </section>;
  return <Community key={drinkId} db={db} drinkId={drinkId}/>;
}

function Community({db,drinkId}:{db:NonNullable<typeof supabase>;drinkId:string}) {
  const [identity,setIdentity] = useState<string|null>(null);
  const [status,setStatus] = useState<Status>();
  const [page,setPage] = useState<Page>();
  const [offset,setOffset] = useState(0);
  const [revision,reload] = useState(0);
  const [loadFailed,setLoadFailed] = useState(false);
  const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false);
  const [stars,setStars] = useState(0);
  const lock = useRef(false);
  useEffect(()=>{
    const {data:{subscription}} = db.auth.onAuthStateChange((_,session)=>{
      setIdentity(session?.user.id ?? null);
    });
    return ()=>subscription.unsubscribe();
  },[db]);
  useEffect(()=>{
    let active = true;
    setLoadFailed(false);
    setStatus(undefined);
    void Promise.all([
      db.rpc("drink_reviews",{p_drink:drinkId,p_offset:offset}),
      identity ? db.rpc("review_status",{p_drink:drinkId}) : null,
    ]).then(([list,own])=>{
      if (!active) return;
      if (list.error || own?.error) { setLoadFailed(true); return; }
      const data = list.data as Page;
      if (offset && data.count<=offset) { setOffset(0); return; }
      setPage(data);
      setStatus(own?.data as Status | undefined);
    }).catch(()=>{ if(active) setLoadFailed(true); });
    return ()=>{active=false;};
  },[db,drinkId,identity,offset,revision]);

  async function perform(task:()=>Promise<string>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try { setNotice(await task()); }
    catch { setNotice("操作未确认，请检查网络并刷新查看状态。"); }
    finally { setBusy(false); lock.current=false; }
  }

  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void perform(async()=>{
      const file = form.get("photo");
      const photo = file instanceof File && file.size ? file : null;
      if (photo && (!["image/jpeg","image/png","image/webp"].includes(photo.type) || photo.size>3145728))
        return "实拍仅支持 3 MB 以内的 JPG、PNG 或 WebP。";
      const {data,error} = await db.rpc("submit_drink_review",{
        p_drink:drinkId,p_stars:stars,p_comment:String(form.get("comment")).trim(),p_tags:form.getAll("tags"),
        p_liked:form.get("liked")==="yes",p_repurchase:form.get("repurchase")==="yes",p_photo:!!photo,
      });
      if (error) return error.message.includes("review_limit") ? "今天提交的评价已达上限。" :
        error.code==="23505" ? "这款酒已有你的评价，请先撤回旧评价。" : "提交失败，请检查评价内容和成年认证状态。";
      if (photo) {
        const uploaded = await db.storage.from(bucket).upload(String(data)+".image",photo,{contentType:photo.type,upsert:false});
        if (uploaded.error) {
          const withdrawn = await db.rpc("withdraw_drink_review",{p_drink:drinkId});
          reload(x=>x+1);
          return withdrawn.error ? "图片上传失败，请撤回待审评价后重试。" : "图片上传失败，已撤回这条评价，请重试。";
        }
      }
      setStars(0);
      reload(x=>x+1);
      return "评价已提交，文字和实拍审核通过后才会公开。";
    });
  }

  const active = status?.state==="pending" || status?.state==="approved";
  return <section className={panel}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl font-black text-teal-950">酒友评价</h2>
      {!loadFailed && page && <p className="text-sm">{page.count>=5 && page.average!=null &&
        <strong className="mr-2 text-lg text-amber-800">{page.average.toFixed(1)} / 5</strong>}{page.count} 条评价</p>}
    </div>
    {loadFailed ? <button className="mt-3 underline" onClick={()=>reload(x=>x+1)}>评价加载失败，点击重试</button> :
      !page ? <p role="status">正在读取公开评价…</p> : <>
        {!page.count && <p className="mt-3 text-sm text-stone-600">还没有公开评价。</p>}
        {page.items.map(item=><article key={item.id} className="mt-4 border-t py-4 text-sm leading-6">
          <p className="font-bold text-amber-800">{item.stars} 星 · {item.liked?"喜欢":"不喜欢"} · {item.repurchase?"愿意回购":"不考虑回购"}</p>
          <p className="my-2 text-base">{item.comment}</p>
          <p className="text-teal-900">{item.tags.join(" · ")}</p>
          {item.photo && <Photo id={item.id}/>}
          <details className="mt-2 text-stone-500"><summary className="cursor-pointer">{item.created_at.slice(0,10)} · 举报</summary>
            {identity ? ["广告","不当内容","图片侵权","其他"].map(reason=><button key={reason} className="mr-4 min-h-11 text-teal-900" disabled={busy}
              onClick={()=>void perform(async()=>{
                const {error}=await db.rpc("report_drink_review",{p_entry:item.id,p_reason:reason});
                return error ? "举报未提交，请勿重复举报或举报自己的评价。" : "已提交举报，等待复核。";
              })}>{reason}</button>) : "请先登录再举报。"}
          </details>
        </article>)}
        <div className="flex gap-4 text-sm text-teal-900">
          {offset>0 && <button onClick={()=>setOffset(offset-10)}>上一页</button>}
          {offset+10<page.count && <button onClick={()=>setOffset(offset+10)}>下一页</button>}
        </div>
        {!identity ? <form className="mt-5" onSubmit={event=>{
          event.preventDefault();
          const email=String(new FormData(event.currentTarget).get("email")).trim();
          void perform(async()=>{
            const {error}=await db.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname}});
            return error ? "登录邮件暂时无法发送，请稍后重试。" : "请在邮箱中打开登录链接，返回此页。";
          });
        }}>
          <label className="text-sm font-semibold">登录后可举报，通过成年认证后可评价
            <input required name="email" type="email" placeholder="你的邮箱" className="my-3 block w-full rounded-xl border p-3 text-base"/>
          </label>
          <button className={primary} disabled={busy}>获取登录链接</button>
        </form> : <div key={identity} className="mt-4 border-t pt-4">
          <button className="float-right min-h-11 text-sm text-teal-800" disabled={busy} onClick={()=>void perform(async()=>{
            const {error}=await db.auth.signOut({scope:"local"}); setStars(0); return error?"退出失败":"已退出登录。";
          })}>退出登录</button>
          <h3 className="mb-3 font-bold">我的评价</h3>
          {active ? <p>{status?.state==="pending"?"待审核":"已公开"}
            <button className="ml-4 min-h-11 underline" disabled={busy} onClick={()=>void perform(async()=>{
              const {error}=await db.rpc("withdraw_drink_review",{p_drink:drinkId});
              reload(x=>x+1); return error?"撤回失败":"已撤回评价。";
            })}>撤回评价</button></p> :
          !status?.adult ? <p className="text-sm">请联系测试组织者进行成年认证，认证后才能发表评价。</p> :
          <form onSubmit={submit} className="clear-both grid gap-4">
            {status.state==="rejected" && <p>上一条评价未通过审核，可修改后重新提交。</p>}
            <fieldset><legend>给这款酒打分</legend>{[1,2,3,4,5].map(n=>
              <button key={n} type="button" aria-label={n+"星"} aria-pressed={stars===n} onClick={()=>setStars(n)}
                className={"size-11 text-3xl "+(n<=stars?"text-amber-600":"text-stone-300")}>★</button>)}</fieldset>
            <input name="comment" required maxLength={140} aria-label="一句话短评" className="min-w-0 rounded-xl border p-3" placeholder="一句话短评（最多 140 字）"/>
            <fieldset className="flex flex-wrap gap-2"><legend className="mb-2">风味标签（最多 6 个）</legend>
              {tags.map(tag=><label key={tag} className="rounded-full border p-2 text-sm"><input className="mr-1" type="checkbox" name="tags" value={tag}/>{tag}</label>)}
            </fieldset>
            {["liked","repurchase"].map(field=><fieldset key={field}>
              <legend className="mb-2">{field==="liked"?"喜欢这款酒吗？":"愿意回购吗？"}</legend>
              {["yes","no"].map(value=><label className="mr-5 py-2" key={value}><input required type="radio" name={field} value={value}/> {value==="yes"?"是":"否"}</label>)}
            </fieldset>)}
            <label className="min-w-0 text-sm">上传本人实拍（选填，最多 3 MB）请先移除定位及隐私信息
              <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full"/>
            </label>
            <button className={primary} disabled={!stars || busy}>提交审核</button>
          </form>}
        </div>}
      </>}
    <p role="status" className="mt-3 text-sm text-teal-900">{notice}</p>
  </section>;
}
