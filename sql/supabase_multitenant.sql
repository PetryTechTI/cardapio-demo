-- ============================================================================
-- SUPABASE MULTI-TENANT — Migração para vários restaurantes (SaaS)
-- Rode este script no SQL Editor do seu projeto Supabase.
-- https://app.supabase.com/project/_/sql
-- ============================================================================
-- Atenção: este script assume que supabase_schema.sql já foi executado.
-- Ele adiciona colunas de particionamento por restaurante e ajusta a RLS.

-- ------------------------------------------------------------
-- 1. restaurante — adicionar slug (único) e owner_id (dono autenticado)
-- ------------------------------------------------------------
alter table public.restaurante
  add column if not exists slug text unique,
  add column if not exists owner_id uuid references auth.users(id);

alter table public.restaurante
  alter column id drop default;

-- ------------------------------------------------------------
-- 2. Tabelas relacionadas — adicionar restaurante_id (partição por restaurante)
-- ------------------------------------------------------------
alter table public.pedidos
  add column if not exists restaurante_id bigint references public.restaurante(id);

-- ------------------------------------------------------------
-- 2b. Novas colunas de modalidade de pedido (retrocompatível: nulláveis)
--     Pedidos antigos continuam funcionando (colunas novas = null).
--     RLS existente (pedidos_select_owner etc.) já isola por restaurante_id.
-- ------------------------------------------------------------
alter table public.pedidos
  add column if not exists status_pedido text,
  add column if not exists modalidade text,
  add column if not exists horario_agendamento text,
  add column if not exists numero_mesa text;

-- ------------------------------------------------------------
-- 2c. Configurações de modalidade por restaurante (configuracao)
-- ------------------------------------------------------------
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

alter table public.avaliacoes
  add column if not exists restaurante_id bigint references public.restaurante(id);

alter table public.configuracao
  add column if not exists restaurante_id integer references public.restaurante(id);

-- ------------------------------------------------------------
-- 3. Índices para consultas por restaurante
-- ------------------------------------------------------------
create index if not exists idx_restaurante_slug on public.restaurante(slug);
create index if not exists idx_pedidos_restaurante_id on public.pedidos(restaurante_id);
create index if not exists idx_mesas_restaurante_id on public.mesas(restaurante_id);
create index if not exists idx_cupons_restaurante_id on public.cupons(restaurante_id);
create index if not exists idx_avaliacoes_restaurante_id on public.avaliacoes(restaurante_id);
create index if not exists idx_configuracao_restaurante_id on public.configuracao(restaurante_id);

-- ------------------------------------------------------------
-- 4. Restaurante semente "demo" (slug usado quando não há ?r= na URL)
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 5. Configuração inicial do restaurante demo
-- ------------------------------------------------------------
insert into public.configuracao (id, restaurante_id, tema, idioma, modo, ar, quiosque)
values (1, 1, 'escuro', 'pt-BR', '3d', true, false)
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- 6. RLS — recriar políticas com filtro por restaurante
-- ------------------------------------------------------------
-- restaurante: leitura pública (cardápio), escrita restrita ao dono
drop policy if exists restaurante_select_all on public.restaurante;
drop policy if exists restaurante_insert_all on public.restaurante;
drop policy if exists restaurante_update_all on public.restaurante;
drop policy if exists restaurante_delete_all on public.restaurante;
create policy restaurante_select_all on public.restaurante
  for select using (true);
create policy restaurante_insert_all on public.restaurante
  for insert with check (auth.uid() = owner_id);
create policy restaurante_update_all on public.restaurante
  for update using (auth.uid() = owner_id);
create policy restaurante_delete_all on public.restaurante
  for delete using (auth.uid() = owner_id);

-- pedidos: leitura restrita ao dono; inserção pública (cliente faz pedido);
-- atualização/exclusão restritas ao dono, filtrado por restaurante_id
drop policy if exists pedidos_select_all on public.pedidos;
drop policy if exists pedidos_insert_all on public.pedidos;
drop policy if exists pedidos_update_all on public.pedidos;
drop policy if exists pedidos_delete_all on public.pedidos;
create policy pedidos_select_owner on public.pedidos
  for select using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy pedidos_insert_public on public.pedidos
  for insert with check (true);
create policy pedidos_update_owner on public.pedidos
  for update using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy pedidos_delete_owner on public.pedidos
  for delete using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));

-- mesas: leitura pública (cliente vê mesas disponíveis), escrita restrita ao dono
drop policy if exists mesas_select_all on public.mesas;
drop policy if exists mesas_insert_all on public.mesas;
drop policy if exists mesas_update_all on public.mesas;
drop policy if exists mesas_delete_all on public.mesas;
create policy mesas_select_public on public.mesas
  for select using (true);
create policy mesas_insert_owner on public.mesas
  for insert with check (auth.uid() = (select owner_id from public.restaurante where id = restaurante_id limit 1));
create policy mesas_update_owner on public.mesas
  for update using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy mesas_delete_owner on public.mesas
  for delete using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));

-- cupons: leitura pública (cliente valida cupom), escrita restrita ao dono
drop policy if exists cupons_select_all on public.cupons;
drop policy if exists cupons_insert_all on public.cupons;
drop policy if exists cupons_update_all on public.cupons;
drop policy if exists cupons_delete_all on public.cupons;
create policy cupons_select_public on public.cupons
  for select using (true);
create policy cupons_insert_owner on public.cupons
  for insert with check (auth.uid() = (select owner_id from public.restaurante where id = restaurante_id limit 1));
create policy cupons_update_owner on public.cupons
  for update using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy cupons_delete_owner on public.cupons
  for delete using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));

-- favoritos: leitura pública (app filtra por restaurante_id), escrita restrita ao dono
drop policy if exists favoritos_select_all on public.favoritos;
drop policy if exists favoritos_insert_all on public.favoritos;
drop policy if exists favoritos_update_all on public.favoritos;
drop policy if exists favoritos_delete_all on public.favoritos;
create policy favoritos_select_public on public.favoritos
  for select using (true);
create policy favoritos_insert_owner on public.favoritos
  for insert with check (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy favoritos_update_owner on public.favoritos
  for update using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy favoritos_delete_owner on public.favoritos
  for delete using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));

-- avaliacoes: leitura pública (app filtra por restaurante_id), escrita restrita ao dono
drop policy if exists avaliacoes_select_all on public.avaliacoes;
drop policy if exists avaliacoes_insert_all on public.avaliacoes;
drop policy if exists avaliacoes_update_all on public.avaliacoes;
drop policy if exists avaliacoes_delete_all on public.avaliacoes;
create policy avaliacoes_select_public on public.avaliacoes
  for select using (true);
create policy avaliacoes_insert_owner on public.avaliacoes
  for insert with check (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy avaliacoes_update_owner on public.avaliacoes
  for update using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));
create policy avaliacoes_delete_owner on public.avaliacoes
  for delete using (restaurante_id in (select id from public.restaurante where owner_id = auth.uid()));

-- configuracao: leitura pública (cardápio lê identidade visual), escrita restrita ao dono
drop policy if exists configuracao_select_all on public.configuracao;
drop policy if exists configuracao_insert_all on public.configuracao;
drop policy if exists configuracao_update_all on public.configuracao;
drop policy if exists configuracao_delete_all on public.configuracao;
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
-- Fim da migração multi-tenant
-- ============================================================================
select 'Migração multi-tenant aplicada: slug, owner_id e restaurante_id criados!' as status;
