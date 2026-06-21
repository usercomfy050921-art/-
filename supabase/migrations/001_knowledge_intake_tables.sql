-- Knowledge Intake: всі таблиці для зберігання транскриптів та контенту

create extension if not exists "pg_net" schema "net";

-- Конфіг (anon_key та інші налаштування)
create table if not exists tg_config (
  key   text primary key,
  value text not null
);

-- Loom транскрипти
create table if not exists loom_transcripts (
  id          bigserial primary key,
  url         text not null,
  transcript  text,
  created_at  timestamptz default now()
);

-- tl;dv транскрипти
create table if not exists tldv_transcripts (
  id          bigserial primary key,
  url         text not null,
  transcript  text,
  status      text default 'pending', -- pending / done / processing
  created_at  timestamptz default now()
);

-- Vidyard транскрипти
create table if not exists vidyard_transcripts (
  id          bigserial primary key,
  url         text not null,
  transcript  text,
  created_at  timestamptz default now()
);

-- YouTube транскрипти
create table if not exists youtube_transcripts (
  id          bigserial primary key,
  url         text not null,
  transcript  text,
  created_at  timestamptz default now()
);

-- Аудіо транскрипти (голосові з чату)
create table if not exists audio_transcripts (
  id          bigserial primary key,
  audio_url   text not null,
  transcript  text,
  created_at  timestamptz default now()
);

-- Завдання на аудіо-транскрипцію (yt-dlp + Whisper для відео без субтитрів)
create table if not exists audio_jobs (
  id          bigserial primary key,
  url         text not null,
  transcript  text,
  status      text default 'pending', -- pending / processing / done / error
  error       text,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- Завдання на frame OCR (кадри відео + Vision)
create table if not exists frame_jobs (
  id          bigserial primary key,
  url         text not null,
  timecodes   text[], -- явні таймкоди або null для авто
  result      jsonb,  -- [{time, text}, ...]
  status      text default 'pending',
  created_at  timestamptz default now()
);

-- Веб-сторінки / Google Docs·Sheets·Slides / статті
create table if not exists web_fetches (
  id          bigserial primary key,
  url         text not null,
  text        text,
  created_at  timestamptz default now()
);

-- Завдання userbot (Telegram-групи, чати)
create table if not exists userbot_jobs (
  id          bigserial primary key,
  chat_id     text,
  date_from   date,
  date_to     date,
  result      text,
  status      text default 'pending',
  created_at  timestamptz default now()
);

-- Agent jobs (обробка дайджестів)
create table if not exists agent_jobs (
  id          bigserial primary key,
  type        text,
  payload     jsonb,
  result      text,
  status      text default 'pending',
  created_at  timestamptz default now()
);
