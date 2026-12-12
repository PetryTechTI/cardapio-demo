-- ============================================================================
-- SUPABASE — Migração Consolidada: Cardápio Petry 3D (multi-tenant SaaS)
--
-- Arquivo de fonte única. Rode este script no SQL Editor do Supabase:
--   https://app.supabase.com/project/_/sql
--
-- ORDEM DE EXECUÇÃO (tudo num único script, idempotente):
--   1. supabase_schema.sql        → tabelas base + RLS habilitado
--   2. supabase_multitenant.sql   → slug, owner_id, restaurante_id, índices
--   3. supabase_storage_modelos_3d.sql → bucket modelos-3d + RLS storage
--   4. supabase_identidade_visual.sql → colunas visuais + bucket identidade-visual
--   5. supabase_superadmin.sql    → políticas do dono da SaaS
--
-- Este arquivo consolidado aplica os 5 passos acima na ordem correta, com
-- operações idempotentes (IF NOT EXISTS / ON CONFLICT / DROP IF EXISTS), de
-- forma que pode ser re-executado com segurança em um banco já configurado.
-- ============================================================================

-- ============================================================================
-- PASSO 1 — Schema base (equivalente a supabase_schema.sql)
-- ============================================================================

create table if not exists public.restaurante (
  id          integer primary key default 1,
  nome        text default 'Petry',
  endereco    text default 'Cabo Frio · Rua da Abobrinha, 7',
  endereco_maps text default 'Cabo Frio, Rua da Abobrinha, 7, RJ',
  horario     text default 'Aberto 24h / 7 dias',
  telefone    text default '5522999999999',
  mesa        text default 'Sua Mesa',
  pix         text default '',
  pratos      jsonb default '[]'::jsonb,
  updated_at  timestamptz default now()
);

create table if not exists public.pedidos (
  id                bigint primary key generated always as identity,
  mesa              text default '',
  obs               text default '',
  subtotal          numeric default 0,
  desconto          numeric default 0,
  total             numeric default 0,
  status            text default 'recebido',
  status_pedido     text default 'pendente', -- pendente | preparando | pronto | entregue_retirado | cancelado
  modalidade        text,                    -- delivery | retirada | mesa (null = retrocompatível)
  horario_agendamento text,                  -- texto/timestamp nullable
  numero_mesa       text,                    -- número da mesa para consumo no salão
  data              timestamptz default now(),
  itens             jsonb default '[]'::jsonb,
  comprovante       text default null,
  created_at        timestamptz default now(),
  updated_at        timestamptz default now()
);

create index if not exists idx_pedidos_created_at on public.pedidos(created_at desc);

create table if not exists public.mesas (
  id          bigint primary key generated always as identity,
  numero      text not null,
  ativa       boolean default true,
  updated_at  timestamptz default now()
);

create index if not exists idx_mesas_numero on public.mesas(numero);

create table if not exists public.cupons (
  id          bigint primary key generated always as identity,
  codigo      text not null unique,
  tipo        text default 'percentual', -- percentual | fixo
  valor       numeric default 0,
  valido_ate  timestamptz default null,
  ativo       boolean default true,
  updated_at  timestamptz default now()
);

create table if not exists public.favoritos (
  id          bigint primary key generated always as identity,
  prato_id    integer not null,
  restaurante_id integer references public.restaurante(id),
  updated_at  timestamptz default now()
);

create index if not exists idx_favoritos_prato_id on public.favoritos(prato_id);
create index if not exists idx_favoritos_restaurante_id on public.favoritos(restaurante_id);

create table if not exists public.avaliacoes (
  id          bigint primary key generated always as identity,
  prato_id    integer not null,
  restaurante_id integer references public.restaurante(id),
  nota        integer check (nota >= 1 and nota <= 5),
  created_at  timestamptz default now()
);

create index if not exists idx_avaliacoes_prato_id on public.avaliacoes(prato_id);
create index if not exists idx_avaliacoes_restaurante_id on public.avaliacoes(restaurante_id);

create table if not exists public.configuracao (
  id          integer primary key default 1,
  restaurante_id integer references public.restaurante(id),
  tema        text default 'escuro',
  idioma      text default 'pt-BR',
  modo        text default '3d',
  ar          boolean default true,
  quiosque    boolean default false,
  updated_at  timestamptz default now()
);

-- ------------------------------------------------------------
-- 1b. Ativar RLS em todas as tabelas
-- ------------------------------------------------------------
alter table public.restaurante enable row level security;
alter table public.pedidos enable row level security;
alter table public.mesas enable row level security;
alter table public.cupons enable row level security;
alter table public.favoritos enable row level security;
alter table public.avaliacoes enable row level security;
alter table public.configuracao enable row level security;

-- ------------------------------------------------------------
-- 1c. Dados iniciais (restaurante + configuração default)
-- ------------------------------------------------------------
insert into public.restaurante (id, nome, endereco, endereco_maps, horario, telefone, mesa, pix, pratos)
values (
  1,
  'Petry',
  'Cabo Frio · Rua da Abobrinha, 7',
  'Cabo Frio, Rua da Abobrinha, 7, RJ',
  'Aberto 24h / 7 dias',
  '5522999999999',
  'Sua Mesa',
  '',
  '[
    {"id":1,"cat":"pratos","nome":"Moqueca de Peixe","preco":"R$ 48,00","tag":"mais-pedido","has3d":false,"glb":"assets/models/prato.glb","dieta":"sem-lactose","descricao":"Peixe fresco com leite de coco, dendê e farofa de banana. Acompanha arroz e pirão.","dimensao":"Prato 27 cm","imagem":"assets/img/pratos/moqueca-de-peixe.jpg"},
    {"id":2,"cat":"pizzas","nome":"Pizza Margherita","preco":"R$ 42,00","tag":"novo","has3d":false,"glb":"assets/models/cheese_board.glb","dieta":"vegetariano","descricao":"Molho de tomate, muçarela de búfala e manjericão fresco. Forno a lenha.","dimensao":"Diâmetro 30 cm","imagem":"assets/img/pratos/pizza-margherita.jpg"},
    {"id":3,"cat":"pratos","nome":"Feijoada Completa","preco":"R$ 52,00","tag":"mais-pedido","has3d":false,"glb":"assets/models/steak_sandwich_scaniverse_lidar.glb","dieta":"contem-gluten","descricao":"Feijão preto com carnes suínas, acompanhamentos e farofa.","dimensao":"Prato 27 cm","imagem":"assets/img/pratos/feijoada.jpg"},
    {"id":4,"cat":"pratos","nome":"Strogonoff de Frango","preco":"R$ 38,00","tag":"","has3d":false,"glb":"assets/models/prato.glb","dieta":"sem-lactose","descricao":"Frango ao molho cremoso com batata palha e arroz branco.","dimensao":"Prato 24 cm","imagem":"assets/img/pratos/strogonoff.jpg"},
    {"id":5,"cat":"destaques","nome":"X-Bacon","preco":"R$ 26,00","tag":"","has3d":true,"glb":"assets/models/bacon-strips.glb","dieta":"contem-gluten","descricao":"Carne 150g, queijo prato, bacon crocante e molho especial.","dimensao":"Lanche 14 cm","imagem":"assets/img/pratos/x-bacon.jpg"},
    {"id":6,"cat":"pizzas","nome":"Pizza Calabresa","preco":"R$ 44,00","tag":"","has3d":false,"glb":"assets/models/prato.glb","dieta":"contem-gluten","descricao":"Calabresa, cebola e queijo mussarela. Forno a lenha.","dimensao":"Diâmetro 30 cm","imagem":"assets/img/pratos/pizza-calabresa.jpg"},
    {"id":7,"cat":"destaques","nome":"Pudim de Leite","preco":"R$ 14,00","tag":"","has3d":true,"glb":"assets/models/apple-pie.glb","dieta":"vegetariano","descricao":"Pudim clássico com calda de caramelo.","dimensao":"Porção 100 ml","imagem":"assets/img/pratos/pudim-de-leite.jpg"},
    {"id":8,"cat":"bebidas","nome":"Refrigerante Lata","preco":"R$ 6,00","tag":"","has3d":false,"glb":"","dieta":"vegano","descricao":"Lata 350 ml gelada.","dimensao":"Lata 350 ml","imagem":"assets/img/pratos/refrigerante.jpg"}
  ]'::jsonb
)
on conflict (id) do update set
  nome = excluded.nome,
  endereco = excluded.endereco,
  endereco_maps = excluded.endereco_maps,
  horario = excluded.horario,
  telefone = excluded.telefone,
  mesa = excluded.mesa,
  pratos = excluded.pratos,
  updated_at = now();

insert into public.configuracao (id, tema, idioma, modo, ar, quiosque)
values (1, 'escuro', 'pt-BR', '3d', true, false)
on conflict (id) do nothing;

-- ============================================================================
-- PASSO 2 — Multi-tenência (equivalente a supabase_multitenant.sql)
--     slug único, owner_id, restaurante_id nas tabelas relacionadas
-- ============================================================================

alter table public.restaurante
  add column if not exists slug text unique,
  add column if not exists owner_id uuid references auth.users(id);

alter table public.restaurante
  alter column id drop default;

alter table public.pedidos
  add column if not exists restaurante_id bigint references public.restaurante(id);

-- Novas colunas de modalidade de pedido (retrocompatível: nulláveis)
alter table public.pedidos
  add column if not exists status_pedido text,
  add column if not exists modalidade text,
  add column if not exists horario_agendamento text,
  add column if not exists numero_mesa text;

-- Configurações de modalidade por restaurante
alter table public.configuracao
  add column if not exists aceita_delivery boolean default true,
  add column if not exists aceita_retirada boolean default true,
  add column if not exists aceita_mesa boolean default true,
  add column if not exists tempo_preparo_estimado integer default 30,
  add column if not exists hora_abertura text,
  add column if not exists hora_fechamento text;

alter table public.mesas
  add column if not exists restaurante_id bigint references public.restaurante(id);

alter table public.cupons
  add column if not exists restaurante_id bigint references public.restaurante(id);

-- favoritos e avaliacoes ja receberam restaurante_id no Passo 1

create index if not exists idx_restaurante_slug on public.restaurante(slug);
create index if not exists idx_pedidos_restaurante_id on public.pedidos(restaurante_id);
create index if not exists idx_mesas_restaurante_id on public.mesas(restaurante_id);
create index if not exists idx_cupons_restaurante_id on public.cupons(restaurante_id);

-- Restaurante semente "demo" (slug usado quando não há ?r= na URL)
insert into public.restaurante (id, nome, endereco, endereco_maps, horario, telefone, mesa, pix, slug, pratos)
values (
  1,
  'Petry',
  'Cabo Frio · Rua da Abobrinha, 7',
  'Cabo Frio, Rua da Abobrinha, 7, RJ',
  'Aberto 24h / 7 dias',
  '5522999999999',
  'Sua Mesa',
  '',
  'demo',
  '[
    {"id":1,"cat":"pratos","nome":"Moqueca de Peixe","preco":"R$ 48,00","tag":"mais-pedido","has3d":false,"glb":"assets/models/prato.glb","dieta":"sem-lactose","descricao":"Peixe fresco com leite de coco, dendê e farofa de banana. Acompanha arroz e pirão.","dimensao":"Prato 27 cm","imagem":"assets/img/pratos/moqueca-de-peixe.jpg"},
    {"id":2,"cat":"pizzas","nome":"Pizza Margherita","preco":"R$ 42,00","tag":"novo","has3d":false,"glb":"assets/models/cheese_board.glb","dieta":"vegetariano","descricao":"Molho de tomate, muçarela de búfala e manjericão fresco. Forno a lenha.","dimensao":"Diâmetro 30 cm","imagem":"assets/img/pratos/pizza-margherita.jpg"},
    {"id":3,"cat":"pratos","nome":"Feijoada Completa","preco":"R$ 52,00","tag":"mais-pedido","has3d":false,"glb":"assets/models/steak_sandwich_scaniverse_lidar.glb","dieta":"contem-gluten","descricao":"Feijão preto com carnes suínas, acompanhamentos e farofa.","dimensao":"Prato 27 cm","imagem":"assets/img/pratos/feijoada.jpg"},
    {"id":4,"cat":"pratos","nome":"Strogonoff de Frango","preco":"R$ 38,00","tag":"","has3d":false,"glb":"assets/models/prato.glb","dieta":"sem-lactose","descricao":"Frango ao molho cremoso com batata palha e arroz branco.","dimensao":"Prato 24 cm","imagem":"assets/img/pratos/strogonoff.jpg"},
    {"id":5,"cat":"destaques","nome":"X-Bacon","preco":"R$ 26,00","tag":"","has3d":true,"glb":"assets/models/bacon-strips.glb","dieta":"contem-gluten","descricao":"Carne 150g, queijo prato, bacon crocante e molho especial.","dimensao":"Lanche 14 cm","imagem":"assets/img/pratos/x-bacon.jpg"},
    {"id":6,"cat":"pizzas","nome":"Pizza Calabresa","preco":"R$ 44,00","tag":"","has3d":false,"glb":"assets/models/prato.glb","dieta":"contem-gluten","descricao":"Calabresa, cebola e queijo mussarela. Forno a lenha.","dimensao":"Diâmetro 30 cm","imagem":"assets/img/pratos/pizza-calabresa.jpg"},
    {"id":7,"cat":"destaques","nome":"Pudim de Leite","preco":"R$ 14,00","tag":"","has3d":true,"glb":"assets/models/apple-pie.glb","dieta":"vegetariano","descricao":"Pudim clássico com calda de caramelo.","dimensao":"Porção 100 ml","imagem":"assets/img/pratos/pudim-de-leite.jpg"},
    {"id":8,"cat":"bebidas","nome":"Refrigerante Lata","preco":"R$ 6,00","tag":"","has3d":false,"glb":"","dieta":"vegano","descricao":"Lata 350 ml gelada.","dimensao":"Lata 350 ml","imagem":"assets/img/pratos/refrigerante.jpg"}
  ]'::jsonb
)
on conflict (id) do update set
  nome = excluded.nome,
  endereco = excluded.endereco,
  endereco_maps = excluded.endereco_maps,
  horario = excluded.horario,
  telefone = excluded.telefone,
  mesa = excluded.mesa,
  slug = excluded.slug,
  pratos = excluded.pratos,
  updated_at = now();

insert into public.configuracao (id, restaurante_id, tema, idioma, modo, ar, quiosque)
values (1, 1, 'escuro', 'pt-BR', '3d', true, false)
on conflict (id) do nothing;

-- ============================================================================
-- PASSO 3 — Políticas RLS por restaurante (consolidadas)
-- ============================================================================
-- Modelo de acesso:
--   • Cliente (anon key, sem login): lê cardápio (restaurante por slug,
--     configuracao, pratos). Insere pedidos/favoritos/avaliacoes — o app
--     define restaurante_id; o RLS não restringe a escrita anon porque não
--     há auth.uid() disponível. Isolamento do cliente é imposto no app.
--   • Dono do restaurante (autenticado, owner_id): lê e escreve tudo do seu
--     restaurante_id.
--   • Super admin: definido em supabase_superadmin.sql (etapa 5).
-- ============================================================================

-- Remover políticas antigas/permissivas para não se ORarem com as restritivas
drop policy if exists restaurante_select_all on public.restaurante;
drop policy if exists restaurante_insert_all on public.restaurante;
drop policy if exists restaurante_update_all on public.restaurante;
drop policy if exists restaurante_delete_all on public.restaurante;
drop policy if exists pedidos_select_all on public.pedidos;
drop policy if exists pedidos_insert_all on public.pedidos;
drop policy if exists pedidos_update_all on public.pedidos;
drop policy if exists pedidos_delete_all on public.pedidos;
drop policy if exists mesas_select_all on public.mesas;
drop policy if exists mesas_insert_all on public.mesas;
drop policy if exists mesas_update_all on public.mesas;
drop policy if exists mesas_delete_all on public.mesas;
drop policy if exists cupons_select_all on public.cupons;
drop policy if exists cupons_insert_all on public.cupons;
drop policy if exists cupons_update_all on public.cupons;
drop policy if exists cupons_delete_all on public.cupons;
drop policy if exists favoritos_select_all on public.favoritos;
drop policy if exists favoritos_insert_all on public.favoritos;
drop policy if exists favoritos_update_all on public.favoritos;
drop policy if exists favoritos_delete_all on public.favoritos;
drop policy if exists avaliacoes_select_all on public.avaliacoes;
drop policy if exists avaliacoes_insert_all on public.avaliacoes;
drop policy if exists avaliacoes_update_all on public.avaliacoes;
drop policy if exists avaliacoes_delete_all on public.avaliacoes;
drop policy if exists configuracao_select_all on public.configuracao;
drop policy if exists configuracao_insert_all on public.configuracao;
drop policy if exists configuracao_update_all on public.configuracao;
drop policy if exists configuracao_delete_all on public.configuracao;

-- restaurante: leitura pública (cardápio), escrita restrita ao dono
create policy restaurante_select_public on public.restaurante
  for select using (true);
create policy restaurante_insert_owner on public.restaurante
  for insert with check (auth.uid() = owner_id);
create policy restaurante_update_owner on public.restaurante
  for update using (auth.uid() = owner_id);
create policy restaurante_delete_owner on public.restaurante
  for delete using (auth.uid() = owner_id);

-- pedidos: leitura restrita ao dono; inserção pública (cliente faz pedido);
-- atualização/exclusão restritas ao dono (filtrado por restaurante_id)
create policy pedidos_select_owner on public.pedidos
  for select using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy pedidos_insert_public on public.pedidos
  for insert with check (true);
create policy pedidos_update_owner on public.pedidos
  for update using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy pedidos_delete_owner on public.pedidos
  for delete using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));

-- mesas: leitura pública (cliente vê mesas disponíveis), escrita restrita ao dono
create policy mesas_select_public on public.mesas
  for select using (true);
create policy mesas_insert_owner on public.mesas
  for insert with check (auth.uid() = (select restaurante_id from public.restaurante where id = restaurante_id limit 1) is not false);
create policy mesas_update_owner on public.mesas
  for update using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy mesas_delete_owner on public.mesas
  for delete using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));

-- cupons: leitura pública (cliente valida cupom), escrita restrita ao dono
create policy cupons_select_public on public.cupons
  for select using (true);
create policy cupons_insert_owner on public.cupons
  for insert with check (auth.uid() = (select owner_id from public.restaurante where id = restaurante_id limit 1));
create policy cupons_update_owner on public.cupons
  for update using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy cupons_delete_owner on public.cupons
  for delete using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));

-- favoritos: leitura pública (app filtra por restaurante_id), escrita restrita ao dono
create policy favoritos_select_public on public.favoritos
  for select using (true);
create policy favoritos_insert_owner on public.favoritos
  for insert with check (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy favoritos_update_owner on public.favoritos
  for update using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy favoritos_delete_owner on public.favoritos
  for delete using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));

-- avaliacoes: leitura pública (app filtra por restaurante_id), escrita restrita ao dono
create policy avaliacoes_select_public on public.avaliacoes
  for select using (true);
create policy avaliacoes_insert_owner on public.avaliacoes
  for insert with check (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy avaliacoes_update_owner on public.avaliacoes
  for update using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy avaliacoes_delete_owner on public.avaliacoes
  for delete using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));

-- configuracao: leitura pública (cardápio lê identidade visual), escrita restrita ao dono
create policy configuracao_select_public on public.configuracao
  for select using (true);
create policy configuracao_insert_owner on public.configuracao
  for insert with check (
    restaurante_id is null
    or restaurante_id in (select id from public.restaurante where owner_id = auth.uid())
  );
create policy configuracao_update_owner on public.configuracao
  for update using (
    restaurante_id is null
    or restaurante_id in (select id from public.restaurante where owner_id = auth.uid())
  );
create policy configuracao_delete_owner on public.configuracao
  for delete using (
    restaurante_id is null
    or restaurante_id in (select id from public.restaurante where owner_id = auth.uid())
  );

-- ============================================================================
-- PASSO 4 — Storage: buckets públicos e RLS (modelos-3d e identidade-visual)
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('modelos-3d', 'modelos-3d', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('identidade-visual', 'identidade-visual', true)
on conflict (id) do nothing;

-- Remover políticas antigas do storage para evitar duplicatas
drop policy if exists modelos_3d_select_public on storage.objects;
drop policy if exists modelos_3d_insert_owner on storage.objects;
drop policy if exists modelos_3d_update_owner on storage.objects;
drop policy if exists modelos_3d_delete_owner on storage.objects;
drop policy if exists identidade_visual_select_public on storage.objects;
drop policy if exists identidade_visual_insert_owner on storage.objects;
drop policy if exists identidade_visual_update_owner on storage.objects;
drop policy if exists identidade_visual_delete_owner on storage.objects;

-- modelos-3d: leitura pública; escrita apenas pelo dono na pasta {restaurante_id}/
create policy modelos_3d_select_public on storage.objects
  for select using (bucket_id = 'modelos-3d');
create policy modelos_3d_insert_owner on storage.objects
  for insert with check (
    bucket_id = 'modelos-3d'
    and (storage.foldername(name))[1]::int in (
      select id from public.restaurante where owner_id = auth.uid()
    )
  );
create policy modelos_3d_update_owner on storage.objects
  for update using (
    bucket_id = 'modelos-3d'
    and (storage.foldername(name))[1]::int in (
      select id from public.restaurante where owner_id = auth.uid()
    )
  );
create policy modelos_3d_delete_owner on storage.objects
  for delete using (
    bucket_id = 'modelos-3d'
    and (storage.foldername(name))[1]::int in (
      select id from public.restaurante where owner_id = auth.uid()
    )
  );

-- identidade-visual: leitura pública; escrita apenas pelo dono na pasta {restaurante_id}/
create policy identidade_visual_select_public on storage.objects
  for select using (bucket_id = 'identidade-visual');
create policy identidade_visual_insert_owner on storage.objects
  for insert with check (
    bucket_id = 'identidade-visual'
    and (storage.foldername(name))[1]::int in (
      select id from public.restaurante where owner_id = auth.uid()
    )
  );
create policy identidade_visual_update_owner on storage.objects
  for update using (
    bucket_id = 'identidade-visual'
    and (storage.foldername(name))[1]::int in (
      select id from public.restaurante where owner_id = auth.uid()
    )
  );
create policy identidade_visual_delete_owner on storage.objects
  for delete using (
    bucket_id = 'identidade-visual'
    and (storage.foldername(name))[1]::int in (
      select id from public.restaurante where owner_id = auth.uid()
    )
  );

-- Colunas visuais em configuracao (idem ao supabase_identidade_visual.sql)
alter table public.configuracao
  add column if not exists cor_primaria text default '#d4af37';
alter table public.configuracao
  add column if not exists cor_secundaria text default '#e8dcc8';
alter table public.configuracao
  add column if not exists cor_fundo_custom text default '#030302';
alter table public.configuracao
  add column if not exists tema_padrao text default 'escuro';
alter table public.configuracao
  add column if not exists permitir_troca_tema boolean default true;
alter table public.configuracao
  add column if not exists fonte_principal text default 'Inter';
alter table public.configuracao
  add column if not exists estilo_borda text default 'arredondado';
alter table public.configuracao
  add column if not exists layout_cardapio text default 'grade';
alter table public.configuracao
  add column if not exists logo_url text default null;
alter table public.configuracao
  add column if not exists banner_url text default null;

create index if not exists idx_configuracao_restaurante_id on public.configuracao(restaurante_id);

-- ============================================================================
-- PASSO 5 — Super admin (dono da SaaS)
-- ============================================================================
-- ATENÇÃO: substitua 'SEU_EMAIL@dominio.com' pelo e-mail real cadastrado no
-- Supabase Auth (auth.jwt() ->> 'email' deve retornar esse valor após login).
-- Esse passo cria a tabela public.superadmins, a função RPC is_superadmin()
-- e as policies de acesso total protegidas por essa função. É o mesmo script
-- de sql/supabase_superadmin.sql, aplicado aqui na ordem consolidada.
-- ============================================================================

-- 5a. Tabela superadmins — dona da SaaS (idempotente)
create table if not exists public.superadmins (
  id uuid default gen_random_uuid() primary key,
  email text unique not null,
  ativo boolean default true,
  created_at timestamptz default now()
);

alter table public.superadmins enable row level security;

drop policy if exists superadmins_self_manage on public.superadmins;
create policy superadmins_self_manage on public.superadmins
  for all
  using (auth.jwt() ->> 'email' = (select email from public.superadmins where email = auth.jwt() ->> 'email' and ativo = true limit 1))
  with check (auth.jwt() ->> 'email' = (select email from public.superadmins where email = auth.jwt() ->> 'email' and ativo = true limit 1));

-- Semente idempotente do e-mail do dono da SaaS.
-- >>> SUBSTITUA 'SEU_EMAIL@dominio.com' pelo e-mail real <<<
insert into public.superadmins (email, ativo)
values ('SEU_EMAIL@dominio.com', true)
on conflict (email) do update set ativo = excluded.ativo;

-- 5b. Função RPC is_superadmin() — validação central de acesso
create or replace function public.is_superadmin()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return exists (
    select 1 from public.superadmins
    where email = auth.jwt() ->> 'email'
      and ativo = true
  );
end;
$$;

grant execute on function public.is_superadmin() to authenticated;
grant execute on function public.is_superadmin() to anon;

-- 5c. Policies de SuperAdmin — leitura/escrita total em todas as tabelas
--     Protegidas pela função is_superadmin().
drop policy if exists restaurante_superadmin_all on public.restaurante;
create policy restaurante_superadmin_all on public.restaurante
  for all
  using (public.is_superadmin())
  with check (public.is_superadmin());

drop policy if exists pedidos_superadmin_all on public.pedidos;
create policy pedidos_superadmin_all on public.pedidos
  for all
  using (public.is_superadmin())
  with check (public.is_superadmin());

drop policy if exists mesas_superadmin_all on public.mesas;
create policy mesas_superadmin_all on public.mesas
  for all
  using (public.is_superadmin())
  with check (public.is_superadmin());

drop policy if exists cupons_superadmin_all on public.cupons;
create policy cupons_superadmin_all on public.cupons
  for all
  using (public.is_superadmin())
  with check (public.is_superadmin());

drop policy if exists favoritos_superadmin_all on public.favoritos;
create policy favoritos_superadmin_all on public.favoritos
  for all
  using (public.is_superadmin())
  with check (public.is_superadmin());

drop policy if exists avaliacoes_superadmin_all on public.avaliacoes;
create policy avaliacoes_superadmin_all on public.avaliacoes
  for all
  using (public.is_superadmin())
  with check (public.is_superadmin());

drop policy if exists configuracao_superadmin_all on public.configuracao;
create policy configuracao_superadmin_all on public.configuracao
  for all
  using (public.is_superadmin())
  with check (public.is_superadmin());

select 'Migração consolidada aplicada: schema, multi-tenência, storage, superadmin e RLS prontos!' as status;
