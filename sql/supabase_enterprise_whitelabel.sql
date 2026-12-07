-- ============================================================================
-- SUPABASE ENTERPRISE WHITELABEL — Domínios customizados, assinaturas e temas
-- Rode este script no SQL Editor do seu projeto Supabase.
-- https://app.supabase.com/project/_/sql
-- ============================================================================
-- Atenção: este script assume que supabase_schema.sql e supabase_multitenant.sql
-- já foram executados (tabela restaurante com slug e owner_id).
-- ============================================================================

-- ------------------------------------------------------------
-- 1. restaurante — colunas de white-label (idempotente)
-- ------------------------------------------------------------
alter table public.restaurante
  add column if not exists dominio_customizado text;

alter table public.restaurante
  add column if not exists status_assinatura text default 'trial';

alter table public.restaurante
  add column if not exists data_vencimento timestamptz;

alter table public.restaurante
  add column if not exists tema_arquivo text;

alter table public.restaurante
  add column if not exists tema_config jsonb default '{}'::jsonb;

-- Índice único parcial para dominio_customizado (ignora NULLs, idempotente)
create unique index if not exists idx_restaurante_dominio_customizado
  on public.restaurante(dominio_customizado)
  where dominio_customizado is not null;

-- Índice para consulta por status de assinatura
create index if not exists idx_restaurante_status_assinatura
  on public.restaurante(status_assinatura);

-- ------------------------------------------------------------
-- 2. RLS — política de leitura pública consciente de whitelabel
--    Permite SELECT público por slug OU dominio_customizado quando
--    status_assinatura estiver em ('trial','ativo','inadimplente','suspenso').
--    Restaurantes suspensos ainda são legíveis para exibir tela amigável.
-- ------------------------------------------------------------
drop policy if exists "restaurante_select_all" on public.restaurante;
drop policy if exists "restaurante_select_public" on public.restaurante;
create policy "restaurante_select_public" on public.restaurante
  for select using (
    (slug is not null or dominio_customizado is not null)
    and status_assinatura in ('trial', 'ativo', 'inadimplente', 'suspenso')
  );

-- Mantém políticas de gravação existentes (dono do restaurante)
-- restaurante_insert_all/update_all/delete_all já existem via supabase_multitenant.sql

-- ------------------------------------------------------------
-- 3. Comentário de confirmação
-- ------------------------------------------------------------
select 'White-label configurado: colunas, índice único e RLS de leitura pública prontos!' as status;
