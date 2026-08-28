import { NextResponse } from "next/server";
import { getRecommendations } from "@/lib/recommendation";
import type { RecommendationInput } from "@/types/wine";

export async function POST(request: Request) {
  const input = await request.json() as RecommendationInput;
  return NextResponse.json({ recommendations: getRecommendations(input) });
}
