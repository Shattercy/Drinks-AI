import binding from "@/data/enrichment/abv-evidence.json";
import records from "@/data/enrichment/verified.json";
import references from "@/data/enrichment/sources.json";
import type { Drink } from "@/types/drink";

type Source = { title: string; url: string; grade: string; checked_at: string };
type Evidence = {
  name: string;
  volume_ml: number;
  alcohol?: {
    value: number; source: string; market: string; variant: string; scope: string; confidence: string;
  };
  tasting?: {
    source: string; tags?: string[]; specialFeatures?: string; aroma?: string; palate?: string;
    finish?: string; body?: string; sweetness?: string; bitterness?: string; acidity?: string;
    alcoholFeel?: string; ibu?: number;
  };
  review?: { reason: string; source?: string };
};

const verified: Record<string, Evidence> = records;
export const sources: Record<string, Source> = references;

// Independent, reviewed allow-list. Never generate it in a build or from an
// incoming data file: an existing citation ID does not establish product identity.
type BoundProduct = (typeof binding.products)[keyof typeof binding.products];
type BoundReference = (typeof binding.references)[keyof typeof binding.references];
const products: Record<string,BoundProduct> = binding.products;
const referencesById: Record<string,BoundReference> = binding.references;

export function matchesAbvEvidence(drink:Drink, record:Evidence, refs:Record<string,Source>=sources) {
  const proof=products[drink.id], a=record.alcohol;
  if(!proof || !a || drink.alcohol_is_minimum || record.review ||
    record.name!==drink.name || record.volume_ml!==drink.volume_ml ||
    proof.name!==drink.name || proof.volume_ml!==drink.volume_ml ||
    a.market!==proof.market || a.variant!==proof.variant || a.source!==proof.source ||
    a.value!==proof.value || !(a.value>0 && a.value<=100) ||
    (drink.alcohol_percent!=null && drink.alcohol_percent!==a.value))return false;
  const expected=referencesById[proof.source], ref=refs[a.source];
  if(!expected || !ref || expected.url!==ref.url || expected.grade!==ref.grade ||
    !["A","B","C"].includes(ref.grade) || !["product","spec_table"].includes(expected.kind))return false;
  const url=new URL(ref.url);
  return url.pathname!=="/" && !/\/search\b/i.test(url.pathname) && !url.searchParams.has("q") &&
    a.scope===(proof.pack?"装瓶版":"品牌酒款版（包装待核）") &&
    a.confidence===(ref.grade==="A" && proof.pack?"high":"medium");
}

// A product-only fact cannot be silently applied to another market or release.
// Generic discovery has no confirmed market/version and therefore needs a pack.
export function strictAbv(drink: Drink, edition?:{market:string; variant:string}):number|undefined {
  const a=evidenceFor(drink)?.alcohol;
  if(!a || drink.alcohol_percent!==a.value)return;
  if(drink.abv_status==="verified_pack" && a.scope==="装瓶版")return a.value;
  if(drink.abv_status==="verified_product" && a.scope==="品牌酒款版（包装待核）" &&
    edition?.market===a.market && edition.variant===a.variant)return a.value;
}

// Bind evidence to the actual product, never to the catalogue order or brand alone.
export function evidenceFor(drink: Drink): Evidence | undefined {
  const record = verified[drink.id];
  if (record?.name !== drink.name || record.volume_ml !== drink.volume_ml) return;
  if(record.alcohol && !matchesAbvEvidence(drink,record))return { ...record, alcohol:undefined };
  return record;
}

export function attachEvidence(drink: Drink): Drink {
  const record = evidenceFor(drink);
  const abv = record?.alcohol?.value;
  const tags = record?.tasting?.tags;
  // Keep all historic search terms and editorial ratings. ABV cannot set alcohol_feel.
  return {
    ...drink,
    abv_status: abv ? (record?.alcohol?.scope==="装瓶版"?"verified_pack":"verified_product") :
      drink.alcohol_percent==null ? "unknown" : "legacy_unverified",
    ...(abv && !drink.alcohol_is_minimum && drink.alcohol_percent == null ? { alcohol_percent: abv } : {}),
    ...(tags ? { taste_profile: {
      ...drink.taste_profile,
      flavor_tags: [...new Set([...tags, ...drink.taste_profile.flavor_tags])],
    }} : {}),
  };
}
