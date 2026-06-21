import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

serve(async (req) => {
  const { action, audio_url } = await req.json();
  if (action !== "fetch" || !audio_url) {
    return new Response(JSON.stringify({ error: "action:fetch and audio_url required" }), { status: 400 });
  }
  if (!OPENAI_API_KEY) {
    return new Response(JSON.stringify({ error: "OPENAI_API_KEY not set" }), { status: 500 });
  }

  // Завантажуємо аудіо
  const audioResp = await fetch(audio_url);
  if (!audioResp.ok) {
    return new Response(JSON.stringify({ error: "failed to download audio" }), { status: 502 });
  }
  const audioBlob = await audioResp.blob();

  // Whisper через OpenAI
  const form = new FormData();
  form.append("file", audioBlob, "audio.ogg");
  form.append("model", "whisper-1");
  form.append("language", "uk");

  const whisperResp = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { "Authorization": `Bearer ${OPENAI_API_KEY}` },
    body: form
  });

  if (!whisperResp.ok) {
    const err = await whisperResp.text();
    return new Response(JSON.stringify({ error: `whisper error: ${err}` }), { status: 502 });
  }

  const { text: transcript } = await whisperResp.json();
  await supabase.from("audio_transcripts").insert({ audio_url, transcript });

  return new Response(JSON.stringify({ ok: true, transcript }), {
    headers: { "Content-Type": "application/json" }
  });
});
