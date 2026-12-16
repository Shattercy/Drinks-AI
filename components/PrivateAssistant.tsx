"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { traceAt, drinkHref, recordList } from "@/lib/ecosystem-storage";
import { createId } from "@/lib/utils";
import { classicRecipes } from "@/data/cocktails";
import { catalogAbvLabel, drinkCatalog, displayPrice, priceInfo, tasteSummary } from "@/lib/drink-catalog";
import { readMemory, recordEvent } from "@/lib/ecosystem-storage";
import { MemoryManager } from "@/components/MemoryManager";
import { DrinkActions } from "@/components/DrinkActions";
import {
  ASSISTANT_HISTORY_ANSWER_LIMIT, ASSISTANT_HISTORY_LIMIT, ASSISTANT_HISTORY_QUESTION_LIMIT,
  ASSISTANT_UNAVAILABLE, type AssistantReply,
} from "@/types/assistant";

const roleLabels = { safe_choice: "稳妥首选", best_value: "高性价比", hidden_gem: "宝藏发现", scene_match: "条件匹配" };
const prompts = [
  "威士忌里的泥煤味是什么意思？",
  "1664 和福佳喝起来有什么区别？",
  "家里有金酒、汤力水和青柠，能做什么？",
];
type Exchange = { id:string; question: string; reply: AssistantReply };
type Reply = AssistantReply | { message?: string; code?: string };

function requestBody(message: string, consent: boolean, chat: Exchange[]) {
  const saved = consent ? readMemory() : undefined;
  const memory = saved ? {
    user_preferences: saved.user_preferences,
    taste_signals:saved.taste_signals?.filter(s=>s.preference!=="neutral").slice(-24),
    respect_exclusions: saved.respect_exclusions,
    drinking_history: saved.drinking_history.map(item => ({
      drink_id: item.drink_id,
      status: item.status,
      // Only send the exclusion decision to our server. Notes and ratings stay local.
      exclude_from_recommend: "exclude_from_recommend" in item && typeof item.exclude_from_recommend === "boolean"
        ? item.exclude_from_recommend : undefined,
    })),
  } : undefined;
  const recent_turns = chat.slice(-ASSISTANT_HISTORY_LIMIT).map(({ question, reply }) => ({
    question: question.slice(0, ASSISTANT_HISTORY_QUESTION_LIMIT),
    answer: reply.memory_used && !consent ? undefined : reply.message.slice(0, ASSISTANT_HISTORY_ANSWER_LIMIT),
    drink_ids: reply.drink_ids,
  }));
  // Stay within the route's byte limit while retaining the most recent exchanges.
  const encode = () => JSON.stringify({ message, consent, memory, recent_turns });
  while (recent_turns.length && new Blob([encode()]).size > 20000) recent_turns.shift();
  return encode();
}

function ResponseCards({ reply,id }: { id:string;reply: AssistantReply }) {
  return <>
    {!!reply.recommendations.length && <p className="mt-3 text-sm font-bold text-teal-900">本次推荐 {reply.recommendations.length} 款</p>}
    {reply.recommendations.map(({ drink_id, role, reason },i) => {
      const trace=traceAt(id,"assistant",i);
      const drink = drinkCatalog.find(item => item.id === drink_id);
      if (!drink) return null;
      return <article key={drink_id} className="mt-4 rounded-2xl border border-teal-900/10 bg-teal-50/80 p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-teal-800">
          <span>{roleLabels[role]}</span><span>{drink.category} · {drink.subcategory}</span>
        </div>
        <Link href={drinkHref(drink.id,trace)} onClick={()=>recordEvent("recommended_drink_click",{...trace,drink_id})} className="mt-2 flex flex-wrap items-baseline justify-between gap-1 font-bold">
          <span>{drink.name} ›</span>
          <span className="whitespace-nowrap text-sm text-amber-800">{displayPrice(drink)}</span>
        </Link>
        <p className="mt-1 text-xs leading-5 text-stone-600">{priceInfo(drink).caption} · 酒精度 {catalogAbvLabel(drink)}</p>
        <p className="mt-2 text-sm leading-6 text-stone-800">{tasteSummary(drink)}</p>
        <p className="mt-2 text-sm leading-6 text-stone-600">{reason}</p>
        <DrinkActions trace={trace} drink={drink}/>
      </article>;
    })}
    {reply.recipe_ids.map(id => {
      const recipe = classicRecipes.find(item => item.id === id);
      return recipe && <Link key={id} href={`/mixology?recipe=${encodeURIComponent(id)}`}
        className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-teal-50 px-4 py-3 text-teal-900">
        <span><b>{recipe.name}</b><span className="ml-2 text-sm">{recipe.flavors.join(" · ")}</span></span>
        <span className="shrink-0 text-sm font-semibold">看配方 ›</span>
      </Link>;
    })}
  </>;
}

export function PrivateAssistant() {
  const params = useSearchParams();
  const drink = drinkCatalog.find(item => item.id === params.get("drink"));
  const [message, setMessage] = useState(drink ? `想了解${drink.name}，它喝起来怎么样？` : "");
  const [opened,setOpened] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [chat, setChat] = useState<Exchange[]>([]);
  const sending = useRef(false);
  const pending = useRef<{ body: string; id: string } | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const memoryPanel = useRef<HTMLDetailsElement>(null);
  const lastReply = useRef<HTMLElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/assistant/chat", { signal: controller.signal })
      .then(response => { if (!response.ok) throw Error(); return response.json(); })
      .then(data => {
        setConfigured(data.configured === true);
        recordEvent("assistant_started");
      })
      .catch(() => {
        if (!controller.signal.aborted) setConfigured(null);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    lastReply.current?.scrollIntoView({ block: "start" });
  }, [chat]);

  function preview(text: string) {
    setSuggestion(text);
    if (!memoryPanel.current) return;
    memoryPanel.current.open = true;
    memoryPanel.current.scrollIntoView({ block: "start" });
  }

  async function send() {
    const question = message.trim();
    if (!question || busy || sending.current || configured === false) return;
    sending.current = true;
    setBusy(true);
    setError("");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    try {
      const body = requestBody(question, consent, chat);
      if (pending.current?.body !== body) pending.current = { body, id: createId() };
      const response = await fetch("/api/assistant/chat", {
        method: "POST", headers: { "Content-Type": "application/json", "X-Request-ID": pending.current.id },
        body, signal: controller.signal,
      });
      const reply: Reply = await response.json();
      if (!response.ok || !("live" in reply) || reply.live !== true || reply.provider !== "deepseek") {
        recordEvent("assistant_message_count", { detail: "failed" });
        if ("code" in reply && reply.code === "NOT_CONFIGURED") {
          setConfigured(false);
        } else {
          setError(response.status >= 400 && response.status < 500 ? reply.message || ASSISTANT_UNAVAILABLE : ASSISTANT_UNAVAILABLE);
        }
        return;
      }
      recordEvent("assistant_message_count", { detail: "answered" });
      const id=createId();
      recordList(id,"assistant",reply.recommendations.map(item=>item.drink_id));
      setChat(turns => [...turns, { id,question, reply }].slice(-ASSISTANT_HISTORY_LIMIT));
      pending.current = null;
      setMessage("");
    } catch {
      recordEvent("assistant_message_count", { detail: "failed" });
      setError(ASSISTANT_UNAVAILABLE);
    } finally {
      window.clearTimeout(timeout);
      sending.current = false;
      setBusy(false);
    }
  }

  function reset() {
    pending.current = null;
    setChat([]);
    setMessage("");
    setConsent(false);
    setError("");
    setSuggestion("");
    if (memoryPanel.current) memoryPanel.current.open = false;
    input.current?.focus();
  }

  return <main className="mx-auto max-w-2xl px-4 py-6 [overflow-wrap:anywhere] sm:px-6 sm:py-10">
    <header className="flex items-center justify-between gap-2">
      <h1 className="text-2xl font-bold tracking-tight text-teal-950 sm:text-3xl">AI 私人酒友</h1>
      {chat.length > 0 && <button disabled={busy} onClick={reset}
        className="min-h-11 rounded-full border border-teal-900/20 px-4 text-sm font-semibold text-teal-800">新对话</button>}
    </header>
    {configured === false && <div role="status" className="mt-5 rounded-2xl bg-amber-100 p-4">
      <p className="font-bold">DeepSeek 尚未配置</p>
      <p className="mt-2 text-sm">你仍可管理本地记忆，也可以继续本地找酒。</p>
      <Link className="mt-3 inline-block font-bold underline" href="/ai">继续本地找酒 →</Link>
    </div>}
    {!chat.length && configured !== false && !drink && <div className="mt-5 rounded-3xl bg-teal-900 p-5 text-white">
      <h2 className="text-xl font-semibold">今天想聊点什么？</h2>
      <p className="mt-1 text-sm text-teal-100">挑个问题开头，随时可以接着问。</p>
      <div className="mt-4 space-y-2">
        {prompts.map(text => <button key={text} disabled={busy} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2 text-left text-sm leading-6 hover:bg-white/20"
          onClick={() => { setMessage(text); input.current?.focus(); }}>
          {text}<span aria-hidden="true" className="text-lg text-amber-200">↘</span>
        </button>)}
      </div>
    </div>}
    <div className="space-y-6" aria-live="polite">
      {chat.map(({ id,question, reply }, index) => <section key={index}
        ref={index === chat.length - 1 ? lastReply : null} className="mt-5 scroll-mt-20">
        <p className="ml-auto w-fit max-w-[90%] whitespace-pre-line rounded-2xl rounded-tr-sm bg-teal-800 px-4 py-3 leading-6 text-white">{question}</p>
        <div className="mt-3 rounded-2xl rounded-tl-sm border border-stone-200 bg-white p-4">
          <p className="whitespace-pre-line leading-7">{reply.message}</p>
          <p className="mt-2 text-xs leading-5 text-stone-500">DeepSeek 实时生成 · {reply.model}{reply.memory_used && " · 已用口味记忆"}</p>
          <ResponseCards id={id} reply={reply}/>
          <button className="mt-2 min-h-10 text-sm font-semibold text-teal-800" onClick={() => preview(question)}>预览这条偏好 ›</button>
        </div>
      </section>)}
    </div>

    <form className="mt-5 rounded-3xl border border-stone-200 bg-white p-4 shadow-sm focus-within:border-teal-600" onSubmit={event => { event.preventDefault(); void send(); }}>
      <textarea ref={input} aria-label="和酒友聊聊" className="min-h-20 w-full resize-y rounded-xl text-base leading-6 outline-none"
        value={message} maxLength={2000} disabled={busy} onChange={event => { setMessage(event.target.value); setError(""); }}
        placeholder={chat.length ? "继续追问，或修改刚才的条件…" : "问个问题，或者说说你喜欢的味道…"}/>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-teal-900">
          <input type="checkbox" className="size-4 accent-teal-800" checked={consent} disabled={busy} onChange={event => setConsent(event.target.checked)}/>
          使用我的口味记忆
        </label>
        <button disabled={busy || !message.trim() || configured === false}
          className="min-h-11 rounded-full bg-amber-500 px-5 font-bold text-stone-950 disabled:bg-stone-100 disabled:text-stone-500">
          {busy ? "正在思考…" : "发送给酒友"}
        </button>
      </div>
      {message.trim() && !busy && <button type="button" className="mt-2 min-h-10 text-sm font-semibold text-teal-800"
        onClick={() => preview(message)}>仅在本地预览记忆 ›</button>}
    </form>
    {error && <p role="alert" className="mt-3 rounded-xl bg-amber-50 p-4 text-amber-900">{error} <button type="button" className="min-h-11 px-3 font-bold underline" disabled={busy || !message.trim()} onClick={()=>void send()}>重试</button></p>}
    <p className="mt-3 text-xs leading-5 text-stone-600">当前对话会发送给 DeepSeek 以生成回答；只有授权后，才会附带已保存的个人口味记忆。</p>
    <p className="mt-1 text-xs leading-5 text-stone-500">保留最近 6 轮对话。授权后，最多附带 12 条相关饮酒状态，备注仅留在本机。</p>
    <details onToggle={event=>setOpened(event.currentTarget.open)} ref={memoryPanel} className="mt-4 scroll-mt-20">
      <summary className="cursor-pointer py-3 font-semibold text-teal-800">我的记忆</summary>
      {opened && <MemoryManager suggestion={suggestion}/>}
    </details>
  </main>;
}
