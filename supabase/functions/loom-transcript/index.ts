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

  // Loom публічний API транскриптів
  const videoId = url.match(/loom\.com\/share\/([a-zA-Z0-9]+)/)?.[1];
  if (!videoId) return new Response(JSON.stringify({ error: "invalid loom url" }), { status: 400 });

  const resp = await fetch(`https://www.loom.com/api/campaigns/sessions/${videoId}/transcripts`, {
    headers: { "Accept": "application/json" }
  });

  if (!resp.ok) {
    return new Response(JSON.stringify({ error: `loom api error: ${resp.status}` }), { status: 502 });
  }

  const data = await resp.json();
  const lines: string[] = (data?.transcripts ?? []).map((t: any) => t.text ?? "");
  const transcript = lines.join(" ").trim();

  await supabase.from("loom_transcripts").insert({ url, transcript });

  return new Response(JSON.stringify({ ok: true, transcript }), {
    headers: { "Content-Type": "application/json" }
  });
});
