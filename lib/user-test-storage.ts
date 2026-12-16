export type UserTestSession = { session_id: string; journey_session_id?: string; started_at: string; completed_at?: string; scenario: string; raw_user_input?: string; recommendation_input?: unknown; input?: unknown; recommendation_results: unknown; questions_count?: number; number_of_questions: number; time_to_result: number; clicked_drinks: string[]; liked_drinks: string[]; want_to_try_drinks?: string[]; tried_drinks: string[]; disliked_drinks: string[]; hidden_gem_clicked?: boolean; feedback_helpful?: "helpful" | "neutral" | "not_helpful"; helpful?: "helpful" | "neutral" | "not_helpful"; purchase_intent?: "yes" | "no" | "unsure"; feedback_reason?: string; selected_category?: string; selected_subcategory?: string; selected_scenario?: string; gender?: string; category_intent_detected?: boolean; category_constraint_applied?: boolean; recommendation_category_distribution?: Record<string, number> };
const key = "user_test_sessions";
// Storage may be blocked, full, or contain a malformed earlier beta record.
export function readSessions(): UserTestSession[] {
  if(typeof window==="undefined")return [];
  try {
    const value:unknown=JSON.parse(localStorage.getItem(key)??"[]");
    return Array.isArray(value)?value.filter((s):s is UserTestSession=>!!s&&typeof s==="object"&&typeof s.session_id==="string"&&Array.isArray(s.clicked_drinks)&&Array.isArray(s.liked_drinks)&&Array.isArray(s.tried_drinks)&&Array.isArray(s.disliked_drinks)):[];
  } catch {return [];}
}
function writeSessions(sessions:UserTestSession[]):boolean {
  if(typeof window==="undefined")return false;
  try {localStorage.setItem(key,JSON.stringify(sessions));return true;} catch{return false;}
}
export function saveSession(session:UserTestSession):boolean {
  return writeSessions([{...session,recommendation_input:session.recommendation_input??session.input,
    questions_count:session.questions_count??session.number_of_questions??0,
    hidden_gem_clicked:session.hidden_gem_clicked??false},...readSessions()]);
}
export function updateSession(id:string,patch:Partial<UserTestSession>):boolean {
  return writeSessions(readSessions().map(session=>session.session_id===id?{...session,...patch}:session));
}
