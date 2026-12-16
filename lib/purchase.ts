import { purchaseChannels } from "@/data/purchase-channels";
import type { Drink } from "@/types/drink";
import type { Region, PurchaseChannel, PurchaseOption } from "@/types/ecosystem";

function productLink(channel: PurchaseChannel, option?: PurchaseOption) {
  if (!option?.product_url || option.link_type !== "product" || option.verification_status !== "verified" ||
      !option.last_verified_at || !Number.isFinite(Date.parse(option.last_verified_at)) ||
      !option.product_id || !/^\d+$/.test(option.product_id)) return;
  try {
    const url = new URL(option.product_url);
    if (url.protocol !== "https:" || url.host !== channel.product_host || url.username || url.password || url.hash) return;
    const id = option.product_id;
    if (channel.id === "jd" && url.pathname === "/"+id+".html" && !url.search) return url.href;
    if (channel.id === "taobao" && url.pathname === "/item.htm" && url.search === "?id="+id) return url.href;
  } catch { /* No redirect or platform-home fallback. */ }
}

export function getPurchaseChoices(drink: Drink, region: Region) {
  return purchaseChannels.flatMap(channel => {
    if (!channel.enabled || (channel.region.length && !channel.region.includes(region.province))) return [];
    const option = drink.purchase_options?.find(o => o.channel_id === channel.id);
    const product = productLink(channel, option);
    const search = channel.search_url && new URL(channel.search_url);
    if (search) {
      search.searchParams.set(channel.id === "jd" ? "keyword" : "q", drink.name);
      if (channel.id === "jd") search.searchParams.set("enc", "utf-8");
    }
    const href = product || (search && search.href);
    if (!href) return [];
    return [{ channel, href, kind:product ? "product" as const : "search" as const,
      verified:!!product, productId:product ? option?.product_id : undefined,
      verifiedAt:product ? option?.last_verified_at : channel.last_verified_at }];
  });
}
