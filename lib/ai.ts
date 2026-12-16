import type { Drink, RecommendationInput } from "@/types/wine";

export type AiRecommendation = { wine: string; score: string; reason: string; pairing: string; warning: string };

// OpenAI 接入点：下一阶段用候选酒和需求生成结构化解释，不承担基础过滤逻辑。
export async function generateWineRecommendation(_input: RecommendationInput, _candidates: Drink[]): Promise<AiRecommendation[]> {
  throw new Error("OpenAI recommendation is not configured in the static MVP phase.");
}
