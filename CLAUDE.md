# CLAUDE.md — Knowledge Base Project

## Загальний опис
Це репозиторій бази знань по CRM-системах для інтеграторів і продажників-консультантів.
Скіл `knowledge-intake` керує наповненням бази.

---

## Supabase

- **URL:** `https://beoendcicsoorvipswmh.supabase.co`
- **anon_key:** зберігається в таблиці `tg_config` (key = `anon_key`)

---

## Маршрутизація тем (routing map)

### CRM-знання → `crm-knowledge/<crm>/`

| Ключові слова | CRM-папка |
|---|---|
| zoho, зохо | `crm-knowledge/zoho/` |
| keepin, keepincrm, кіпін | `crm-knowledge/keepincrm/` |
| keycrm, key crm, кейкрм | `crm-knowledge/keycrm/` |
| kommo, amoCRM, амо, комо | `crm-knowledge/kommo/` |
| hubspot, хабспот | `crm-knowledge/hubspot/` |
| pipedrive, пайпдрайв | `crm-knowledge/pipedrive/` |
| planfix, планфікс | `crm-knowledge/planfix/` |
| odoo, одоо | `crm-knowledge/odoo/` |
| uspacy, юспейсі | `crm-knowledge/uspacy/` |
| perfectum, перфектум | `crm-knowledge/perfectum/` |
| nethunt, нетхант | `crm-knowledge/nethunt/` |

### Підбір CRM по нішах → `crm-selection/`

Ключові слова: «який CRM», «підібрати CRM», «порівняння CRM», «для якої ніші», «вибір CRM»

### Наша компанія / процеси → `team-knowledge/`

| Тема | Файл |
|---|---|
| Продажі, воронка, скрипти | `team-knowledge/sales.md` |
| Маркетинг, контент | `team-knowledge/marketing.md` |
| Кейси клієнтів | `team-knowledge/cases.md` |
| Процеси команди | `team-knowledge/processes.md` |
| Партнери / інтегратори | `team-knowledge/partners.md` |

### Памʼять по клієнту → Notion

- **Бухгалтерські/юридичні клієнти:** база **«Клієнти»** (`d13661e3-...`)
- **Sales-ліди:** база **«Воронка продажів»** (`9a3e4ac5-...`)

> Протокол: спершу **шукай** наявну картку (по компанії/контакту/тел/email/Telegram),
> знайшов → **доповнюй**, не знайшов → **створи**. Хронологія дат — обовʼязково.

---

## Теми у файлах CRM (шаблон)

Кожна CRM-папка містить файли виду `NN-назва.md`. Стандартні теми:

| Файл | Тема |
|---|---|
| `01-overview.md` | Загальний огляд, тарифи, ліміти |
| `02-setup.md` | Налаштування, початок роботи |
| `03-integrations.md` | Інтеграції (телефонія, месенджери, email) |
| `04-automation.md` | Автоматизації, тригери, роботи |
| `05-api.md` | API, вебхуки, кастомні поля |
| `06-pitfalls.md` | Підводні камені, обмеження, баги |
| `07-cases.md` | Кейси впровадження по нішах |
| `08-comparison.md` | Порівняння з іншими CRM |

---

## Рецепти виклику edge-функцій (server-agent)

### Шаблон виклику через Supabase MCP

```sql
select net.http_post(
  'https://beoendcicsoorvipswmh.supabase.co/functions/v1/<fn>',
  jsonb_build_object('action','fetch','url','<URL>'),
  '{}'::jsonb,
  jsonb_build_object(
    'Content-Type','application/json',
    'Authorization','Bearer '||(select value from tg_config where key='anon_key'),
    'apikey',(select value from tg_config where key='anon_key')
  )
);
-- читати відповідь:
select status_code, content from net._http_response order by id desc limit 1;
```

### Loom → транскрипт
```sql
-- fn: loom-transcript, action: fetch, url: <loom.com/share/ID>
-- результат: select transcript from loom_transcripts order by created_at desc limit 1;
```

### tl;dv → транскрипт
```sql
-- fn: tldv-transcript, action: fetch, url: <tldv.io/app/meetings/ID>
-- потрібен TLDV_API_KEY в env; 202/425 = ще обробляється
-- результат: select transcript from tldv_transcripts order by created_at desc limit 1;
```

### Vidyard → транскрипт
```sql
-- fn: vidyard-transcript, action: fetch, url: <share.vidyard.com/watch/ID>
-- результат: select transcript from vidyard_transcripts order by created_at desc limit 1;
```

### YouTube → транскрипт (субтитри)
```sql
-- fn: youtube-captions, action: fetch, url: <youtube.com/watch?v=ID>
-- результат: select transcript from youtube_transcripts order by created_at desc limit 1;
```

### Голосове/аудіо в чаті → транскрипт
```sql
-- fn: audio-transcribe, action: fetch, audio_url: <url>
-- результат: select transcript from audio_transcripts order by created_at desc limit 1;
```

### Відео/аудіо без субтитрів → Whisper
```sql
-- fn: audio-jobs (yt-dlp → Whisper)
-- результат: select transcript from audio_jobs order by created_at desc limit 1;
```

### Веб-сторінка / Google Docs·Sheets·Slides
```sql
-- fn: fetch-url, action: fetch, url: <URL>
-- результат: select text from web_fetches order by created_at desc limit 1;
```

### Відео → кадри + OCR (frame-ocr)
```sql
-- fn: frame-ocr (Vision) — для скрінкастів/туторіалів
-- результат: select result from frame_jobs order by created_at desc limit 1;
```

### Завантажити файл із чату
```bash
node -e "const fs=require('fs');fetch(process.argv[1]).then(r=>r.arrayBuffer()).then(b=>fs.writeFileSync('/tmp/'+process.argv[2],Buffer.from(b)))" "<doc_url>" "<filename>"
```

### Excel → CSV
```bash
node -e "const X=require('xlsx');const wb=X.readFile('/tmp/f');console.log(wb.SheetNames.map(n=>X.utils.sheet_to_csv(wb.Sheets[n])).join('\n\n'))"
```

### Word → текст
```bash
node -e "require('mammoth').extractRawText({path:'/tmp/f'}).then(r=>console.log(r.value))"
```

---

## Залізні правила бази знань

1. **Не читай `source-files/`** — це сирі архіви, не для відповідей
2. **Не дублюй** — перед додаванням читай наявний файл повністю
3. **Конфлікти за ієрархією:** офіц. документація > Deep Research > YouTube > старіші
4. **Позначки:** `✅` актуально · `❌ застаріло` · `⚠️ потребує перевірки`
5. **Контент-фільтр:** мотиваційний контент без фактів / реклама без конкретики / інструкції для кінцевого юзера → питай перед збереженням
6. **Мова відповідей:** українська
