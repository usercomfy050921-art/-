import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

serve(async (req) => {
  const { action, url, timecodes } = await req.json();
  if (action !== "fetch" || !url) {
    return new Response(JSON.stringify({ error: "action:fetch and url required" }), { status: 400 });
  }
  if (!OPENAI_API_KEY) {
    return new Response(JSON.stringify({ error: "OPENAI_API_KEY not set" }), { status: 500 });
  }

  // Вставляємо завдання в чергу
  const { data: job } = await supabase.from("frame_jobs").insert({
    url,
    timecodes: timecodes ?? null,
    status: "pending"
  }).select().single();

  // Для демо — якщо це URL зображення, одразу робимо OCR через GPT-4o Vision
  const isImage = /\.(png|jpg|jpeg|webp|gif)(\?.*)?$/i.test(url);
  if (isImage) {
    const visionResp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [{
          role: "user",
          content: [
            { type: "text", text: "Зроби OCR цього зображення. Поверни весь текст, що бачиш, включаючи підписи, кнопки, поля форм. Мова: будь-яка." },
            { type: "image_url", image_url: { url } }
          ]
        }],
        max_tokens: 2000
      })
    });

    if (visionResp.ok) {
      const vData = await visionResp.json();
      const text = vData?.choices?.[0]?.message?.content ?? "";
      const result = [{ time: 0, text }];
      await supabase.from("frame_jobs").update({ result, status: "done" }).eq("id", job.id);
      return new Response(JSON.stringify({ ok: true, result }), {
        headers: { "Content-Type": "application/json" }
      });
    }
  }

  return new Response(JSON.stringify({ ok: true, job_id: job.id, status: "pending", message: "video frame job queued" }), {
    headers: { "Content-Type": "application/json" }
  });
});
