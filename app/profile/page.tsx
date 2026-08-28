import { TasteProfile } from "@/components/TasteProfile";
import { SiteHeader } from "@/components/site-header";
import { ProfileV31 } from "@/components/ProfileV31";

function LegacyProfilePage() {
  return <main className="min-h-screen"><SiteHeader /><section className="mx-auto max-w-3xl px-6 py-16"><h1 className="mb-8 text-3xl font-bold">我的口味画像</h1><TasteProfile /></section></main>;
}

export default function ProfilePage() { return <ProfileV31 />; }
