import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);
const TLDV_API_KEY = Deno.env.get("TLDV_API_KEY");

serve(async (req) => {
  const { action, url } = await req.json();
  if (action !== "fetch" || !url) {
    return new Response(JSON.stringify({ error: "action:fetch and url required" }), { status: 400 });
  }
  if (!TLDV_API_KEY) {
    return new Response(JSON.stringify({ error: "TLDV_API_KEY not set" }), { status: 500 });
  }

  const meetingId = url.match(/tldv\.io\/app\/meetings\/([^/?]+)/)?.[1];
  if (!meetingId) return new Response(JSON.stringify({ error: "invalid tldv url" }), { status: 400 });

  const resp = await fetch(`https://pasta.tldv.io/v1alpha1/meetings/${meetingId}/transcript`, {
    headers: { "Authorization": `Bearer ${TLDV_API_KEY}` }
  });

  // 202 або 425 = ще обробляється
  if (resp.status === 202 || resp.status === 425) {
    return new Response(JSON.stringify({ ok: false, status: resp.status, message: "still processing" }), { status: resp.status });
  }
  if (!resp.ok) {
    return new Response(JSON.stringify({ error: `tldv api error: ${resp.status}` }), { status: 502 });
  }

  const data = await resp.json();
  const transcript = (data?.entries ?? []).map((e: any) => `${e.speaker}: ${e.text}`).join("\n");

  await supabase.from("tldv_transcripts").insert({ url, transcript, status: "done" });

  return new Response(JSON.stringify({ ok: true, transcript }), {
    headers: { "Content-Type": "application/json" }
  });
});
