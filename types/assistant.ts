import type { RecommendationType } from "./drink";

export const ASSISTANT_HISTORY_LIMIT = 6;
export const ASSISTANT_HISTORY_QUESTION_LIMIT = 600;
export const ASSISTANT_HISTORY_ANSWER_LIMIT = 240;
export const ASSISTANT_UNAVAILABLE = "AI 服务暂时不可用，请稍后重试";

export type AssistantTurn = {
  question: string;
  answer?: string;
  drink_ids?: string[];
};

export type AssistantReply = {
  message: string;
  drink_ids: string[];
  recipe_ids: string[];
  recommendations: { drink_id: string; role: RecommendationType; reason: string }[];
  provider: "deepseek";
  model: string;
  live: true;
  duration_ms: number;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  memory_used: boolean;
  history_count: number;
  context_turns: number;
};
