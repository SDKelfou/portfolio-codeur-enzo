import pg from "pg";
import { config } from "./config.js";

/* Postgres. Les tables se créent toutes seules au premier appel. */

/* « require » vérifie aujourd'hui le certificat, mais ne le fera plus avec pg 9 : on demande la vérification en toutes lettres */
export const strict = (url) => String(url).replace(/([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|$)/, "$1verify-full");

const SCHEMA = `
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  attempt_key text not null unique,
  name text not null,
  contact text not null,
  trade text not null default '',
  goals text not null default '',
  offer text not null default '',
  care boolean not null default false,
  deadline text not null default '',
  site text not null default '',
  message text not null default '',
  note text not null default '',
  lang text not null default 'fr',
  status text not null default 'new' constraint leads_state check (status in ('new','study','quoting','sent','won','lost')),
  brief jsonb,
  created_at timestamptz not null default now()
);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'leads_state') then
    alter table leads drop constraint if exists leads_status_check;
    update leads set status = 'sent' where status = 'answered';
    alter table leads add constraint leads_state check (status in ('new','study','quoting','sent','won','lost'));
    alter table leads add column if not exists brief jsonb;
  end if;
end $$;
create table if not exists lead_files (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  key text not null,
  name text not null,
  type text not null check (type in ('image/webp','image/jpeg','image/png','application/pdf')),
  size integer not null check (size between 1 and 4194304),
  data bytea not null,
  created_at timestamptz not null default now(),
  unique (lead_id, key)
);
create table if not exists quotes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  lead_id uuid references leads(id) on delete set null,
  lang text not null default 'fr',
  title text not null,
  detail text not null default '',
  client_name text not null default '',
  client_email text not null default '',
  amount integer not null check (amount between 5000 and 1000000),
  valid_until date not null,
  cancelled_at timestamptz,
  live boolean not null,
  created_at timestamptz not null default now()
);
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  live boolean not null,
  kind text not null check (kind in ('offer','quote')),
  offer smallint,
  quote_id uuid references quotes(id),
  label text not null,
  amount integer not null check (amount > 0),
  refunded integer not null default 0 check (refunded >= 0),
  care boolean not null default false,
  lang text not null default 'fr',
  status text not null default 'pending' check (status in ('pending','processing','paid','failed','expired','refunded')),
  attempt_key text unique,
  session_id text unique,
  session_url text,
  payment_intent text,
  customer_name text,
  customer_email text,
  customer_phone text,
  flag text,
  terms_version text not null,
  terms_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  updated_at timestamptz not null default now(),
  check ((kind = 'quote') = (quote_id is not null))
);
create unique index if not exists orders_one_per_quote on orders (quote_id) where status in ('pending','processing','paid','refunded');
alter table leads add column if not exists drive jsonb;
create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  secret text not null,
  created_at timestamptz not null default now()
);
alter table clients add column if not exists name text not null default '';
create table if not exists client_sessions (
  mark text primary key,
  client_id uuid references clients(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
alter table quotes add column if not exists order_id uuid references orders(id) on delete set null;
alter table orders add column if not exists buyer text;
alter table orders add column if not exists client_id uuid references clients(id) on delete set null;
alter table orders add column if not exists lead_id uuid references leads(id) on delete set null;
alter table orders add column if not exists stage text check (stage in ('learn','sketch','build','review','fix','launch','online'));
alter table orders add column if not exists version integer not null default 0;
alter table orders add column if not exists due date;
alter table orders add column if not exists note text not null default '';
alter table orders add column if not exists paused boolean not null default false;
alter table orders add column if not exists archived_at timestamptz;
create table if not exists steps (
  id bigint generated always as identity primary key,
  order_id uuid not null references orders(id) on delete cascade,
  by text not null check (by in ('me','client')),
  stage text not null default '',
  version integer not null default 0,
  word text not null default '',
  link text not null default '',
  at timestamptz not null default now()
);
/* une demande a sa conversation avant même d'être une commande */
alter table steps alter column order_id drop not null;
alter table steps add column if not exists lead_id uuid references leads(id) on delete cascade;
/* maquettes proposées, numérotées ; côté client, celle qu'il choisit */
alter table steps add column if not exists mock integer not null default 0;
alter table leads add column if not exists marks text[] not null default '{}';
/* fichiers échangés : gardés tels quels, par morceaux, avec une petite image pour l'affichage */
create table if not exists step_files (
  id uuid primary key default gen_random_uuid(),
  room uuid not null,
  step_id bigint references steps(id) on delete cascade,
  by text not null check (by in ('me','client')),
  name text not null,
  type text not null default '',
  size integer not null check (size > 0),
  thumb bytea,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists step_parts (
  file_id uuid not null references step_files(id) on delete cascade,
  n integer not null,
  data bytea not null,
  primary key (file_id, n)
);
create index if not exists step_files_step on step_files (step_id);
create index if not exists step_files_room on step_files (room);
create index if not exists steps_lead on steps (lead_id, id);
create index if not exists leads_marks on leads using gin (marks);
create index if not exists steps_order on steps (order_id, id);
create index if not exists orders_client on orders (client_id);
create index if not exists orders_buyer on orders (buyer);
/* commandes payées avant l'arrivée du suivi */
update orders o set stage = 'learn', lead_id = coalesce(o.lead_id, (select lead_id from quotes where id = o.quote_id))
  where stage is null and status = 'paid' and not exists (select 1 from quotes d where d.id = o.quote_id and d.order_id is not null);
create index if not exists orders_intent on orders (payment_intent);
create index if not exists orders_recent on orders (created_at desc);
create table if not exists stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);
create table if not exists withdrawals (
  id uuid primary key default gen_random_uuid(),
  attempt_key text not null unique,
  order_ref text not null,
  name text not null,
  email text not null,
  lang text not null default 'fr',
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists mails (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  recipient text not null,
  reply_to text,
  subject text not null,
  body text not null,
  tries integer not null default 0,
  next_at timestamptz not null default now(),
  sent_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);
create index if not exists mails_due on mails (next_at) where sent_at is null;
create table if not exists sessions (
  mark text primary key,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create table if not exists journal (
  id bigint generated always as identity primary key,
  what text not null,
  at timestamptz not null default now()
);
create table if not exists todos (
  id uuid primary key default gen_random_uuid(),
  word text not null,
  day date,
  room uuid,
  by text not null default 'me',
  why text not null default '',
  act jsonb,
  done_at timestamptz,
  said text not null default '',
  live boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists settings (
  name text primary key,
  value jsonb not null
);
create table if not exists devices (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  created_at timestamptz not null default now()
);
/* appareils des clients à prévenir, conversation par conversation */
create table if not exists bells (
  endpoint text not null,
  room uuid not null,
  created_at timestamptz not null default now(),
  primary key (endpoint, room)
);
/* parcours d'Enzo : ce qui est coché, ajouté ou retiré */
alter table orders add column if not exists path jsonb not null default '{}';
alter table leads add column if not exists path jsonb not null default '{}';
/* dernière lecture des messages par le client */
alter table orders add column if not exists seen_at timestamptz;
alter table leads add column if not exists seen_at timestamptz;
/* prix complet du jour de la commande : un changement de tarif ne touche pas les anciennes */
alter table orders add column if not exists total int;
/* et par Enzo */
alter table orders add column if not exists read_at timestamptz;
alter table leads add column if not exists read_at timestamptz;
/* ce que le client sait de cette lecture (seulement si Enzo l'accepte), et ses messages sans sonnerie */
alter table orders add column if not exists told_at timestamptz;
alter table leads add column if not exists told_at timestamptz;
alter table orders add column if not exists tell boolean not null default false;
alter table leads add column if not exists tell boolean not null default false;
alter table orders add column if not exists hush boolean not null default false;
alter table leads add column if not exists hush boolean not null default false;
/* photo de profil : l'image, et un repère qui change avec elle */
alter table clients add column if not exists face text;
alter table clients add column if not exists face_data bytea;
/* ce que la personne veut : nouveau site, mise à jour, boutique, entretien, question */
alter table leads add column if not exists want text not null default '';
/* arrivées sur le site, un nombre par jour ; essais et site ouvert séparés */
create table if not exists visits (
  day date not null,
  live boolean not null,
  n integer not null default 1,
  primary key (day, live)
);
/* robots et propres passages d'Enzo : comptés à part, jamais mêlés aux visites */
create table if not exists robots (
  day date not null,
  live boolean not null,
  name text not null,
  n integer not null default 1,
  primary key (day, live, name)
);
/* pages lues par les visiteurs qui ont accepté la mesure ; « sid » ne dure que le temps d'une visite */
create table if not exists views (
  id uuid primary key,
  sid uuid not null,
  live boolean not null,
  at timestamptz not null default now(),
  page text not null,
  lang text not null,
  device text not null,
  source text not null default '',
  secs integer not null default 0,
  depth integer not null default 0,
  parts jsonb not null default '{}',
  acts jsonb not null default '[]',
  more jsonb not null default '{}',
  hot jsonb not null default '{}',
  eyed jsonb not null default '{}',
  place text not null default ''
);
alter table views add column if not exists ms integer not null default 0;
alter table views add column if not exists trace jsonb not null default '[]';
alter table views add column if not exists stop text not null default '';
alter table views add column if not exists last timestamptz not null default now();
create index if not exists views_at on views (live, at);
create table if not exists hits (
  key text not null,
  slot bigint not null,
  n integer not null default 1,
  at timestamptz not null default now(),
  primary key (key, slot)
);
`;

let pool;
let ready;

/* Pas de statement_timeout ici : l'adresse « pooled » de Neon refuse ce réglage à la connexion. */
function getPool() {
  if (pool) return pool;
  pool = new pg.Pool({ connectionString: strict(config().db), max: 4, idleTimeoutMillis: 5000, connectionTimeoutMillis: 9000, query_timeout: 9000 });
  /* Neon coupe les connexions au repos : sans ceci, la fonction entière s'arrêterait */
  pool.on("error", (e) => console.error("base", e?.code || e?.message));
  return pool;
}

async function migrate() {
  const c = await getPool().connect();
  try {
    await c.query("begin");
    await c.query("select pg_advisory_xact_lock(724110)");
    await c.query(SCHEMA);
    await c.query("commit");
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

async function open() {
  ready ??= migrate().catch((e) => {
    ready = undefined;
    throw e;
  });
  await ready;
  return getPool();
}

export async function sql(text, values) {
  return (await (await open()).query(text, values)).rows;
}

/* Tout passe, ou rien : une commande n'est jamais à moitié enregistrée. */
export async function tx(work) {
  const c = await (await open()).connect();
  let lost = false;
  try {
    await c.query("begin");
    await c.query("set local statement_timeout = 8000");
    const out = await work(async (text, values) => (await c.query(text, values)).rows);
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback").catch(() => (lost = true));
    throw e;
  } finally {
    c.release(lost);
  }
}

export async function close() {
  await pool?.end();
  pool = ready = undefined;
}
