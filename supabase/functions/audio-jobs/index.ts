import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

// Ця функція приймає завдання і ставить у чергу audio_jobs (worker обробляє yt-dlp + Whisper)
serve(async (req) => {
  const { action, url } = await req.json();
  if (action !== "fetch" || !url) {
    return new Response(JSON.stringify({ error: "action:fetch and url required" }), { status: 400 });
  }

  // Перевіряємо чи вже є в черзі
  const { data: existing } = await supabase
    .from("audio_jobs")
    .select("id, status, transcript")
    .eq("url", url)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (existing?.status === "done" && existing.transcript) {
    return new Response(JSON.stringify({ ok: true, status: "done", transcript: existing.transcript }), {
      headers: { "Content-Type": "application/json" }
    });
  }

  if (existing?.status === "processing" || existing?.status === "pending") {
    return new Response(JSON.stringify({ ok: false, status: existing.status, message: "already queued" }), {
      headers: { "Content-Type": "application/json" }
    });
  }

  // Нове завдання
  const { data: job } = await supabase.from("audio_jobs").insert({ url, status: "pending" }).select().single();

  return new Response(JSON.stringify({ ok: true, job_id: job.id, status: "pending", message: "queued for yt-dlp + Whisper" }), {
    headers: { "Content-Type": "application/json" }
  });
});
