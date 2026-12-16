import { TasteProfile } from "@/components/TasteProfile";
import { SiteHeader } from "@/components/site-header";
import { ProfileV31 } from "@/components/ProfileV31";
import { PersonalLibrary } from "@/components/PersonalLibrary";
import { TestDataExport } from "@/components/TestDataExport";

function LegacyProfilePage() {
  return <main className="min-h-screen"><SiteHeader /><section className="mx-auto max-w-3xl px-6 py-16"><h1 className="mb-8 text-3xl font-bold">我的口味画像</h1><TasteProfile /></section></main>;
}

export default function ProfilePage() { return <main className="mx-auto max-w-3xl px-5 py-8"><h1 className="text-3xl font-black text-teal-900">我的酒库</h1><p className="mt-3 text-stone-600">喝过什么，想试什么，让下一次选择更懂你。</p><PersonalLibrary/><TestDataExport/><details className="mt-6"><summary className="cursor-pointer font-bold">查看旧版测试反馈统计（不会自动当作记忆）</summary><ProfileV31/></details></main>; }
