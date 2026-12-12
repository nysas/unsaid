// Compile-time smoke test for supabase-js inference. No network connection.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "../../lib/database.types";

export async function checkDatabaseTypes(client: SupabaseClient<Database>) {
  const { data: feed } = await client.rpc("help_feed").throwOnError();
  const questions: Tables<"browse_questions">[] = feed;
  // @ts-expect-error The feed must omit the author's identity.
  void questions[0].author_id;
  // @ts-expect-error RPC result inference must also omit the author's identity.
  void feed[0].author_id;

  const { data: page } = await client.from("browse_questions").select("*")
    .eq("domain", "family").order("created_at", { ascending: false }).range(0, 29).throwOnError();
  const author: string | null = page[0].author_username;
  void author;

  const { data: replies } = await client.from("question_perspectives").select("*")
    .eq("question_id", page[0].id).throwOnError();
  const badge: boolean = replies[0].is_qualified;
  const name: string = replies[0].username;
  void [badge, name];
  // @ts-expect-error Replier IDs are never exposed.
  void replies[0].replier_id;

  await client.from("feedback").insert({ perspective_id: replies[0].id, helpful: true });
  const { data: received } = await client.from("received_feedback").select("*").throwOnError();
  // @ts-expect-error Received feedback never names the rater.
  void received[0].rater_id;

  await client.from("questions").insert({ domain: "growth", body: "How do I get started?", is_anonymous: false });
  // @ts-expect-error The client should reject an unsupported domain.
  await client.from("questions").insert({ domain: "unknown", body: "How do I get started?" });
  await client.rpc("delete_question", { p_question_id: page[0].id });
  await client.rpc("delete_perspective", { p_perspective_id: replies[0].id });
  const { data: available } = await client.rpc("username_available", { p_username: "quiet_one" }).throwOnError();
  const free: boolean = available;
  void free;

  const { data: id } = await client.rpc("submit_assessment", {
    p_domain: "family",
    p_answers: Array(5).fill("I would ask what they need."),
  }).throwOnError();
  await client.rpc("admin_review_assessment", { p_attempt_id: id, p_status: "qualified" });
  await client.rpc("admin_review_assessment", { p_attempt_id: id, p_status: "not_qualified", p_note: "Not yet." });
  const { data: queue } = await client.rpc("admin_assessment_queue", { p_status: "qualified" }).throwOnError();
  const applicant: string = queue[0].username;
  void applicant;
  const { data: stats } = await client.rpc("admin_stats").throwOnError();
  const qualified: number = stats[0].qualified_repliers;
  void qualified;
  const { data: profiles } = await client.from("public_profiles").select("*").throwOnError();
  // @ts-expect-error Public profiles never include private IDs.
  void profiles[0].id;
}
