import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

serve(async (req) => {
  const { action, url } = await req.json();
  if (action !== "fetch" || !url) {
    return new Response(JSON.stringify({ error: "action:fetch and url required" }), { status: 400 });
  }

  const videoId = url.match(/share\.vidyard\.com\/watch\/([^/?]+)/)?.[1];
  if (!videoId) return new Response(JSON.stringify({ error: "invalid vidyard url" }), { status: 400 });

  // Vidyard chapters API
  const resp = await fetch(`https://play.vidyard.com/player/${videoId}.json`);
  if (!resp.ok) {
    return new Response(JSON.stringify({ error: `vidyard api error: ${resp.status}` }), { status: 502 });
  }

  const data = await resp.json();
  const chapters = data?.payload?.chapters ?? [];
  const transcript = chapters
    .flatMap((ch: any) => ch.captions ?? [])
    .map((c: any) => c.text ?? "")
    .join(" ")
    .trim();

  await supabase.from("vidyard_transcripts").insert({ url, transcript });

  return new Response(JSON.stringify({ ok: true, transcript }), {
    headers: { "Content-Type": "application/json" }
  });
});
