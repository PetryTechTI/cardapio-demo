-- ============================================================================
-- SUPABASE SCHEMA — Cardápio Petry 3D (com Row Level Security)
-- Rode este script no SQL Editor do seu projeto Supabase.
-- https://app.supabase.com/project/_/sql
-- ============================================================================

-- ------------------------------------------------------------
-- 1. restaurante — dados do estabelecimento + pratos (JSONB)
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 2. pedidos — histórico de pedidos
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 3. mesas — controle de mesas do salão
-- ------------------------------------------------------------
create table if not exists public.mesas (
  id          bigint primary key generated always as identity,
  numero      text not null,
  ativa       boolean default true,
  updated_at  timestamptz default now()
);

create index if not exists idx_mesas_numero on public.mesas(numero);

-- ------------------------------------------------------------
-- 4. cupons — cupons de desconto
-- ------------------------------------------------------------
create table if not exists public.cupons (
  id          bigint primary key generated always as identity,
  codigo      text not null unique,
  tipo        text default 'percentual', -- percentual | fixo
  valor       numeric default 0,
  valido_ate  timestamptz default null,
  ativo       boolean default true,
  updated_at  timestamptz default now()
);

-- ------------------------------------------------------------
-- 5. favoritos — pratos favoritos (prato_id referencia o id do prato no JSON)
-- ------------------------------------------------------------
create table if not exists public.favoritos (
  id          bigint primary key generated always as identity,
  prato_id    integer not null,
  restaurante_id integer references public.restaurante(id),
  updated_at  timestamptz default now()
);

create index if not exists idx_favoritos_prato_id on public.favoritos(prato_id);
create index if not exists idx_favoritos_restaurante_id on public.favoritos(restaurante_id);

-- ------------------------------------------------------------
-- 6. avaliacoes — notas de 1 a 5 por prato
-- ------------------------------------------------------------
create table if not exists public.avaliacoes (
  id          bigint primary key generated always as identity,
  prato_id    integer not null,
  restaurante_id integer references public.restaurante(id),
  nota        integer check (nota >= 1 and nota <= 5),
  created_at  timestamptz default now()
);

create index if not exists idx_avaliacoes_prato_id on public.avaliacoes(prato_id);
create index if not exists idx_avaliacoes_restaurante_id on public.avaliacoes(restaurante_id);

-- ------------------------------------------------------------
-- 7. configuracao — configurações do cardápio (tema, idioma, modo, etc.)
-- ------------------------------------------------------------
create table if not exists public.configuracao (
  id                   integer primary key default 1,
  restaurante_id       integer references public.restaurante(id),
  tema                 text default 'escuro',
  idioma               text default 'pt-BR',
  modo                 text default '3d',
  ar                   boolean default true,
  quiosque             boolean default false,
  aceita_delivery      boolean default true,
  aceita_retirada      boolean default true,
  aceita_mesa          boolean default true,
  tempo_preparo_estimado integer default 30,
  hora_abertura        text,
  hora_fechamento      text,
  updated_at           timestamptz default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY — ativar em todas as tabelas
-- ============================================================================
alter table public.restaurante enable row level security;
alter table public.pedidos enable row level security;
alter table public.mesas enable row level security;
alter table public.cupons enable row level security;
alter table public.favoritos enable row level security;
alter table public.avaliacoes enable row level security;
alter table public.configuracao enable row level security;

-- ============================================================================
-- POLÍTICAS PÚBLICAS (anon key pode ler e gravar em tudo)
-- O site não tem login de cliente, então permitimos acesso público a todas
-- as tabelas. Se quiser restringir depois, edite estas políticas.
-- ============================================================================

-- restaurante: leitura e gravação pública
create policy "restaurante_select_all" on public.restaurante
  for select using (true);
create policy "restaurante_insert_all" on public.restaurante
  for insert with check (true);
create policy "restaurante_update_all" on public.restaurante
  for update using (true);
create policy "restaurante_delete_all" on public.restaurante
  for delete using (true);

-- pedidos: leitura e gravação pública
create policy "pedidos_select_all" on public.pedidos
  for select using (true);
create policy "pedidos_insert_all" on public.pedidos
  for insert with check (true);
create policy "pedidos_update_all" on public.pedidos
  for update using (true);
create policy "pedidos_delete_all" on public.pedidos
  for delete using (true);

-- mesas: leitura e gravação pública
create policy "mesas_select_all" on public.mesas
  for select using (true);
create policy "mesas_insert_all" on public.mesas
  for insert with check (true);
create policy "mesas_update_all" on public.mesas
  for update using (true);
create policy "mesas_delete_all" on public.mesas
  for delete using (true);

-- cupons: leitura e gravação pública
create policy "cupons_select_all" on public.cupons
  for select using (true);
create policy "cupons_insert_all" on public.cupons
  for insert with check (true);
create policy "cupons_update_all" on public.cupons
  for update using (true);
create policy "cupons_delete_all" on public.cupons
  for delete using (true);

-- favoritos: leitura e gravação pública
create policy "favoritos_select_all" on public.favoritos
  for select using (true);
create policy "favoritos_insert_all" on public.favoritos
  for insert with check (true);
create policy "favoritos_update_all" on public.favoritos
  for update using (true);
create policy "favoritos_delete_all" on public.favoritos
  for delete using (true);

-- avaliacoes: leitura e gravação pública
create policy "avaliacoes_select_all" on public.avaliacoes
  for select using (true);
create policy "avaliacoes_insert_all" on public.avaliacoes
  for insert with check (true);
create policy "avaliacoes_update_all" on public.avaliacoes
  for update using (true);
create policy "avaliacoes_delete_all" on public.avaliacoes
  for delete using (true);

-- configuracao: leitura e gravação pública
create policy "configuracao_select_all" on public.configuracao
  for select using (true);
create policy "configuracao_insert_all" on public.configuracao
  for insert with check (true);
create policy "configuracao_update_all" on public.configuracao
  for update using (true);
create policy "configuracao_delete_all" on public.configuracao
  for delete using (true);

-- ============================================================================
-- Dados iniciais (restaurante com pratos padrão)
-- ============================================================================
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
    {"id":1,"cat":"destaques","nome":"Moqueca de Peixe","preco":"R$ 48,00","tag":"mais-pedido","has3d":true,"glb":"prato.glb","dieta":"sem-lactose","descricao":"Peixe fresco com leite de coco, dendê e farofa de banana. Acompanha arroz e pirão.","dimensao":"Prato 27 cm","imagem":""},
    {"id":2,"cat":"destaques","nome":"Pizza Margherita","preco":"R$ 42,00","tag":"novo","has3d":true,"glb":"prato.glb","dieta":"vegetariano","descricao":"Molho de tomate, muçarela de búfala e manjericão fresco. Forno a lenha.","dimensao":"Diâmetro 30 cm","imagem":""},
    {"id":3,"cat":"pratos","nome":"Feijoada Completa","preco":"R$ 52,00","tag":"mais-pedido","has3d":true,"glb":"prato.glb","dieta":"contem-gluten","descricao":"Feijão preto com carnes suínas, acompanhamentos e farofa.","dimensao":"Prato 27 cm","imagem":""},
    {"id":4,"cat":"pratos","nome":"Strogonoff de Frango","preco":"R$ 38,00","tag":"","has3d":true,"glb":"prato.glb","dieta":"sem-lactose","descricao":"Frango ao molho cremoso com batata palha e arroz branco.","dimensao":"Prato 24 cm","imagem":""},
    {"id":5,"cat":"lanches","nome":"X-Bacon","preco":"R$ 26,00","tag":"","has3d":false,"glb":"","dieta":"contem-gluten","descricao":"Carne 150g, queijo prato, bacon crocante e molho especial.","dimensao":"Lanche 14 cm","imagem":""},
    {"id":6,"cat":"pizzas","nome":"Pizza Calabresa","preco":"R$ 44,00","tag":"","has3d":false,"glb":"","dieta":"contem-gluten","descricao":"Calabresa, cebola e queijo mussarela. Forno a lenha.","dimensao":"Diâmetro 30 cm","imagem":""},
    {"id":7,"cat":"sobremesas","nome":"Pudim de Leite","preco":"R$ 14,00","tag":"","has3d":false,"glb":"","dieta":"vegetariano","descricao":"Pudim clássico com calda de caramelo.","dimensao":"Porção 100 ml","imagem":""},
    {"id":8,"cat":"bebidas","nome":"Refrigerante Lata","preco":"R$ 6,00","tag":"","has3d":false,"glb":"","dieta":"vegano","descricao":"Lata 350 ml gelada.","dimensao":"Lata 350 ml","imagem":""}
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

-- ------------------------------------------------------------
-- Configuração inicial
-- ------------------------------------------------------------
insert into public.configuracao (id, tema, idioma, modo, ar, quiosque)
values (1, 'escuro', 'pt-BR', '3d', true, false)
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- Mensagem de confirmação
-- ------------------------------------------------------------
select 'Schema do Petry 3D criado com RLS e políticas públicas!' as status;
