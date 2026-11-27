-- Esegui tutto questo script in Supabase > SQL Editor.
-- Tabella impostazioni del sito
create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  config jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;

-- Gli amministratori sono autorizzati tramite la tabella allowlist.
create table if not exists public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.site_admins enable row level security;

-- La configurazione è leggibile pubblicamente, ma modificabile solo dagli admin.
create policy "Public can read site settings" on public.site_settings
  for select using (true);
create policy "Admins can update site settings" on public.site_settings
  for update using (exists(select 1 from public.site_admins a where a.user_id = auth.uid()))
  with check (exists(select 1 from public.site_admins a where a.user_id = auth.uid()));

-- Ogni utente autenticato può leggere la propria autorizzazione, non l'elenco completo.
create policy "Admins can read own admin row" on public.site_admins
  for select to authenticated using (user_id = auth.uid());

-- Bucket pubblico per mostrare le immagini sul sito. Solo gli admin possono caricare/eliminare.
insert into storage.buckets (id, name, public)
values ('site-images', 'site-images', true)
on conflict (id) do update set public = true;

create policy "Public can view site images" on storage.objects
  for select using (bucket_id = 'site-images');
create policy "Admins can upload site images" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'site-images' and
    exists(select 1 from public.site_admins a where a.user_id = auth.uid())
  );
create policy "Admins can update site images" on storage.objects
  for update to authenticated using (
    bucket_id = 'site-images' and
    exists(select 1 from public.site_admins a where a.user_id = auth.uid())
  );
create policy "Admins can delete site images" on storage.objects
  for delete to authenticated using (
    bucket_id = 'site-images' and
    exists(select 1 from public.site_admins a where a.user_id = auth.uid())
  );

-- Configurazione iniziale del sito pubblico
insert into public.site_settings (id, config)
values (1, '{"title": "La tua personalità per un anime da guardare", "description": "Un piccolo viaggio nella tua personalità. Alla fine, un anime potrebbe aspettarti.", "theme": {"colors": {"background": "#090711", "panel": "#151120", "panelAlt": "#1b1528", "text": "#f7f3ff", "muted": "#aaa2b9", "accent": "#a78bfa", "accentSecondary": "#ec8bdc", "border": "rgba(206,184,255,.16)"}, "fonts": {"heading": "Space Grotesk", "body": "DM Sans"}, "images": {"profile": "", "quiz": "", "resultDefault": ""}, "text": {"eyebrow": "IL TUO ANGOLO ANIME", "linksHeading": "TROVAMI ANCHE QUI", "quizHeading": "Che anime fa per te?"}}, "links": [{"name": "Instagram", "icon": "IG", "url": "https://www.instagram.com/", "enabled": true}, {"name": "TikTok", "icon": "TT", "url": "https://www.tiktok.com/", "enabled": true}, {"name": "Ko-fi", "icon": "K", "url": "https://ko-fi.com/", "enabled": true}, {"name": "NGL", "icon": "NGL", "url": "https://ngl.link/", "enabled": true}, {"name": "Threads", "icon": "@", "url": "https://www.threads.net/", "enabled": true}], "questions": [{"text": "Hai una serata libera. Cosa ti va di vivere?", "options": [{"text": "Un''avventura enorme, con un mondo tutto da scoprire.", "scores": {"adventure": 2, "action": 1}}, {"text": "Una storia intensa che mi tenga col fiato sospeso.", "scores": {"thriller": 2, "action": 1}}, {"text": "Qualcosa che mi faccia ridere e stare bene.", "scores": {"comedy": 2, "slice": 1}}, {"text": "Un racconto emozionante, capace di lasciarmi qualcosa.", "scores": {"drama": 2, "slice": 1}}]}, {"text": "Quale ambientazione ti incuriosisce di più?", "options": [{"text": "Regni fantastici, poteri e creature misteriose.", "scores": {"adventure": 2, "fantasy": 2}}, {"text": "Una città piena di segreti e colpi di scena.", "scores": {"thriller": 2, "action": 1}}, {"text": "La vita quotidiana, tra scuola, amicizie e piccoli momenti.", "scores": {"slice": 2, "comedy": 1}}, {"text": "Un futuro lontano, tecnologico e imprevedibile.", "scores": {"scifi": 2, "thriller": 1}}]}, {"text": "Quando una storia ti conquista, cosa ti prende di più?", "options": [{"text": "Personaggi che superano sfide impossibili.", "scores": {"action": 2, "adventure": 1}}, {"text": "Misteri da collegare e verità da scoprire.", "scores": {"thriller": 2, "scifi": 1}}, {"text": "Legami autentici e personaggi in cui riconoscermi.", "scores": {"drama": 1, "slice": 2}}, {"text": "Dialoghi brillanti e situazioni assurde.", "scores": {"comedy": 2, "slice": 1}}]}, {"text": "Scegli il ritmo ideale per il tuo prossimo anime.", "options": [{"text": "Adrenalinico: succede sempre qualcosa.", "scores": {"action": 2, "adventure": 1}}, {"text": "Teso: ogni episodio apre nuove domande.", "scores": {"thriller": 2, "scifi": 1}}, {"text": "Tranquillo: voglio godermi ogni momento.", "scores": {"slice": 2, "drama": 1}}, {"text": "Variabile: risate, emozioni e sorprese.", "scores": {"comedy": 1, "drama": 1, "adventure": 1}}]}, {"text": "Quale compagnia sceglieresti per un viaggio?", "options": [{"text": "Un gruppo unito, pronto a tutto.", "scores": {"adventure": 2, "action": 1}}, {"text": "Una mente brillante con cui risolvere enigmi.", "scores": {"thriller": 2, "scifi": 1}}, {"text": "Amici stravaganti che rendono tutto divertente.", "scores": {"comedy": 2, "slice": 1}}, {"text": "Qualcuno con cui parlare per ore.", "scores": {"drama": 2, "slice": 1}}]}, {"text": "Che sensazione vorresti alla fine dell''ultimo episodio?", "options": [{"text": "Carica: voglio alzarmi e fare qualcosa!", "scores": {"action": 2, "adventure": 1}}, {"text": "Sorpresa: devo ripensare a tutto quello che ho visto.", "scores": {"thriller": 2, "scifi": 1}}, {"text": "Calore: mi sento come dopo una bella giornata.", "scores": {"slice": 2, "comedy": 1}}, {"text": "Commozione: voglio restare un po'' in silenzio.", "scores": {"drama": 2, "adventure": 1}}]}, {"text": "Quanto ti piace uscire dalla tua comfort zone?", "options": [{"text": "Moltissimo: sorprendimi con qualcosa di insolito.", "scores": {"scifi": 2, "thriller": 1}}, {"text": "Se c''è una grande avventura, ci sto.", "scores": {"adventure": 2, "fantasy": 1}}, {"text": "Preferisco qualcosa di familiare e rassicurante.", "scores": {"slice": 2, "comedy": 1}}, {"text": "Dipende: basta che i personaggi siano memorabili.", "scores": {"drama": 1, "action": 1, "comedy": 1}}]}], "anime": [{"title": "Fullmetal Alchemist: Brotherhood", "genres": ["adventure", "action", "drama", "fantasy"], "tags": "Avventura · Fantasy · Azione", "description": "Due fratelli affrontano un viaggio straordinario tra misteri, sacrifici e legami indissolubili.", "reason": "Potresti amare i mondi ricchi di dettagli, le grandi avventure e le storie che emozionano.", "info": "https://myanimelist.net/anime/5114/Fullmetal_Alchemist__Brotherhood"}, {"title": "Death Note", "genres": ["thriller", "scifi"], "tags": "Thriller · Psicologico · Mistero", "description": "Un gioco mentale ad alta tensione, dove ogni scelta può cambiare il destino di tutti.", "reason": "Il tuo profilo suggerisce che ami i misteri, la tensione e le storie che fanno ragionare.", "info": "https://myanimelist.net/anime/1535/Death_Note"}, {"title": "Spy x Family", "genres": ["comedy", "slice", "action"], "tags": "Commedia · Slice of life · Azione", "description": "Una famiglia decisamente fuori dal comune prova a mantenere una normalità tutta sua.", "reason": "Potresti apprezzare personaggi irresistibili, umorismo e momenti teneri con qualche sorpresa.", "info": "https://myanimelist.net/anime/50265/Spy_x_Family"}, {"title": "Violet Evergarden", "genres": ["drama", "slice"], "tags": "Drama · Slice of life · Emozionante", "description": "Un viaggio delicato alla scoperta delle emozioni e del significato delle parole.", "reason": "Sembra che tu cerchi storie capaci di creare un legame profondo con i personaggi.", "info": "https://myanimelist.net/anime/33352/Violet_Evergarden"}, {"title": "Steins;Gate", "genres": ["scifi", "thriller", "drama"], "tags": "Fantascienza · Thriller · Drama", "description": "Un esperimento apparentemente innocuo apre la porta a conseguenze imprevedibili.", "reason": "La tua curiosità potrebbe trovare pane per i suoi denti tra idee originali e colpi di scena.", "info": "https://myanimelist.net/anime/9253/Steins_Gate"}, {"title": "Frieren: Beyond Journey''s End", "genres": ["fantasy", "adventure", "drama"], "tags": "Fantasy · Avventura · Drama", "description": "Dopo la fine di una grande avventura, inizia un viaggio intimo sul tempo e sui ricordi.", "reason": "Potresti amare un fantasy suggestivo che alterna scoperta, emozione e meraviglia.", "info": "https://myanimelist.net/anime/52991/Sousou_no_Frieren"}, {"title": "Mob Psycho 100", "genres": ["action", "comedy", "drama"], "tags": "Azione · Commedia · Crescita", "description": "Poteri incredibili, situazioni esilaranti e una storia sorprendentemente umana.", "reason": "Il tuo mix di gusti sembra perfetto per una serie energica, divertente e piena di cuore.", "info": "https://myanimelist.net/anime/32182/Mob_Psycho_100"}]}'::jsonb)
on conflict (id) do nothing;

-- Dopo aver creato il tuo utente in Authentication > Users, copia il suo UUID
-- e sostituiscilo qui sotto, poi esegui questa istruzione separatamente:
-- insert into public.site_admins (user_id) values ('INCOLLA-QUI-UUID-UTENTE');
