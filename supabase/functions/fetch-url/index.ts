import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

// Google Docs/Sheets/Slides export URLs
function toExportUrl(url: string): string {
  if (url.includes("docs.google.com/document")) {
    const id = url.match(/\/d\/([^/]+)/)?.[1];
    return id ? `https://docs.google.com/document/d/${id}/export?format=txt` : url;
  }
  if (url.includes("docs.google.com/spreadsheets")) {
    const id = url.match(/\/d\/([^/]+)/)?.[1];
    return id ? `https://docs.google.com/spreadsheets/d/${id}/export?format=csv` : url;
  }
  if (url.includes("docs.google.com/presentation")) {
    const id = url.match(/\/d\/([^/]+)/)?.[1];
    return id ? `https://docs.google.com/presentation/d/${id}/export?format=txt` : url;
  }
  return url;
}

function htmlToText(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

serve(async (req) => {
  const { action, url } = await req.json();
  if (action !== "fetch" || !url) {
    return new Response(JSON.stringify({ error: "action:fetch and url required" }), { status: 400 });
  }

  const fetchUrl = toExportUrl(url);
  const resp = await fetch(fetchUrl, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; KnowledgeBot/1.0)" },
    redirect: "follow"
  });

  if (!resp.ok) {
    return new Response(JSON.stringify({ error: `fetch error: ${resp.status}` }), { status: 502 });
  }

  const contentType = resp.headers.get("content-type") ?? "";
  let text: string;
  if (contentType.includes("text/html")) {
    text = htmlToText(await resp.text());
  } else {
    text = await resp.text();
  }

  await supabase.from("web_fetches").insert({ url, text });

  return new Response(JSON.stringify({ ok: true, text }), {
    headers: { "Content-Type": "application/json" }
  });
});
