import type { PurchaseChannel } from "@/types/ecosystem";

// Search is a discovery link. Never infer a listing or successful transaction from it.
export const purchaseChannels: PurchaseChannel[] = [
  { id:"taobao", name:"淘宝", enabled:true, region:[], search_url:"https://s.taobao.com/search", product_host:"item.taobao.com",
    description:"按酒款名称查找，注意区分年份和版本。" },
  { id:"jd", name:"京东", enabled:true, region:[], search_url:"https://search.jd.com/Search", product_host:"item.jd.com",
    description:"按酒款名称查找，请核对容量和每箱瓶数。" },
  // Do not enable until the official product path format is confirmed and allowlisted.
  { id:"waima", name:"歪马送酒", enabled:false, region:[], description:"同城配送" },
  { id:"jiuxiaoer", name:"酒小二", enabled:false, region:[], description:"同城配送" },
];
