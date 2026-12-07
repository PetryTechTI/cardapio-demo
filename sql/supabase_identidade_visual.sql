-- ============================================================================
-- SUPABASE — Identidade Visual (White-Label / Customizador de Tema)
-- Rode este script no SQL Editor do seu projeto Supabase.
-- https://app.supabase.com/project/_/sql
-- ============================================================================

-- ------------------------------------------------------------
-- 1. Colunas de customização visual na tabela configuracao
--    Cada restaurante tem sua própria identidade (restaurante_id).
-- ------------------------------------------------------------
alter table public.configuracao
  add column if not exists restaurante_id integer;

alter table public.configuracao
  add column if not exists cor_primaria text default '#d4af37';      -- dourado primário
alter table public.configuracao
  add column if not exists cor_secundaria text default '#e8dcc8';    -- dourado claro
alter table public.configuracao
  add column if not exists cor_fundo_custom text default '#030302';  -- fundo customizado
alter table public.configuracao
  add column if not exists tema_padrao text default 'escuro';        -- 'escuro' | 'claro'
alter table public.configuracao
  add column if not exists permitir_troca_tema boolean default true; -- cliente pode trocar tema
alter table public.configuracao
  add column if not exists fonte_principal text default 'Inter';     -- Inter | Poppins | Montserrat | Playfair Display
alter table public.configuracao
  add column if not exists estilo_borda text default 'arredondado';  -- reto | medio | arredondado
alter table public.configuracao
  add column if not exists layout_cardapio text default 'grade';     -- grade | lista
alter table public.configuracao
  add column if not exists logo_url text default null;               -- URL do logo no Storage
alter table public.configuracao
  add column if not exists banner_url text default null;             -- URL do banner no Storage

-- Garante que a linha de default (id=1) exista
insert into public.configuracao (id, tema, idioma, modo, ar, quiosque, restaurante_id)
values (1, 'escuro', 'pt-BR', '3d', true, false, null)
on conflict (id) do nothing;

-- Índice para consultas por restaurante
create index if not exists idx_configuracao_restaurante_id on public.configuracao(restaurante_id);

-- ------------------------------------------------------------
-- 2. Bucket público identidade-visual (logo e banner dos restaurantes)
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('identidade-visual', 'identidade-visual', true)
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- 3. Políticas de RLS em storage.objects para identidade-visual
-- ------------------------------------------------------------
-- Leitura pública: qualquer visitante pode ver logo/banner de qualquer restaurante
create policy "identidade_visual_select_public" on storage.objects
  for select using (bucket_id = 'identidade-visual');

-- Inserção: apenas usuários autenticados, na pasta do próprio restaurante {restaurante_id}/
create policy "identidade_visual_insert_owner" on storage.objects
  for insert with check (
    bucket_id = 'identidade-visual'
    and (storage.foldername(name))[1]::int in (
      select id from public.restaurante where owner_id = auth.uid()
    )
  );

-- Atualização: apenas o dono do restaurante substitui seu próprio arquivo
create policy "identidade_visual_update_owner" on storage.objects
  for update using (
    bucket_id = 'identidade-visual'
    and (storage.foldername(name))[1]::int in (
      select id from public.restaurante where owner_id = auth.uid()
    )
  );

-- Exclusão: apenas o dono do restaurante deleta seu próprio arquivo
create policy "identidade_visual_delete_owner" on storage.objects
  for delete using (
    bucket_id = 'identidade-visual'
    and (storage.foldername(name))[1]::int in (
      select id from public.restaurante where owner_id = auth.uid()
    )
  );

-- ------------------------------------------------------------
-- 4. RLS da tabela configuracao por restaurante
-- ------------------------------------------------------------
-- Leitura pública: o cardápio do cliente precisa ler a identidade visual
drop policy if exists "configuracao_select_public" on public.configuracao;
create policy "configuracao_select_public" on public.configuracao
  for select using (true);

-- Gravação: apenas autenticados que são donos do restaurante (ou linha default id=1 sem restaurante_id)
drop policy if exists "configuracao_insert_owner" on public.configuracao;
create policy "configuracao_insert_owner" on public.configuracao
  for insert with check (
    restaurante_id is null
    or restaurante_id in (select id from public.restaurante where owner_id = auth.uid())
  );

drop policy if exists "configuracao_update_owner" on public.configuracao;
create policy "configuracao_update_owner" on public.configuracao
  for update using (
    restaurante_id is null
    or restaurante_id in (select id from public.restaurante where owner_id = auth.uid())
  );

drop policy if exists "configuracao_delete_owner" on public.configuracao;
create policy "configuracao_delete_owner" on public.configuracao
  for delete using (
    restaurante_id is null
    or restaurante_id in (select id from public.restaurante where owner_id = auth.uid())
  );

select 'Identidade Visual configurada: colunas, bucket e RLS prontos!' as status;
