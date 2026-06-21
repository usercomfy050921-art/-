import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

// Supadata API для субтитрів чужих каналів
const SUPADATA_KEY = Deno.env.get("SUPADATA_API_KEY");

serve(async (req) => {
  const { action, url } = await req.json();
  if (action !== "fetch" || !url) {
    return new Response(JSON.stringify({ error: "action:fetch and url required" }), { status: 400 });
  }

  const videoId = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)?.[1];
  if (!videoId) return new Response(JSON.stringify({ error: "invalid youtube url" }), { status: 400 });

  let transcript = "";

  if (SUPADATA_KEY) {
    // Supadata youtube-transcript-api
    const resp = await fetch(`https://api.supadata.ai/v1/youtube/transcript?videoId=${videoId}`, {
      headers: { "x-api-key": SUPADATA_KEY }
    });
    if (resp.ok) {
      const data = await resp.json();
      transcript = (data?.transcript ?? []).map((s: any) => s.text).join(" ").trim();
    }
  }

  if (!transcript) {
    return new Response(JSON.stringify({ ok: false, error: "no captions available, use audio_jobs for Whisper" }), { status: 422 });
  }

  await supabase.from("youtube_transcripts").insert({ url, transcript });

  return new Response(JSON.stringify({ ok: true, transcript }), {
    headers: { "Content-Type": "application/json" }
  });
});
