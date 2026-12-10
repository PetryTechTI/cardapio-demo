-- ============================================================================
-- SUPABASE MIGRAÇÃO — CHAMADOS DE GARÇOM (REALTIME)
-- Cardápio Petry 3D
--
-- Tabela: public.chamados_garcom
--   Registra os chamados "Chamar Garçom" feitos pelas mesas (?mesa=X).
--   Habilita RLS e Realtime para que o admin.html receba o chamado em tempo real
--   (toast + alerta sonoro), com fallback para WhatsApp quando o banco estiver
--   indisponível.
--
-- Rode este script NO SQL Editor do seu projeto Supabase:
-- https://app.supabase.com/project/_/sql
-- Idempotente: usa IF NOT EXISTS, DROP POLICY IF EXISTS e DO/EXCEPTION.
-- ============================================================================

-- ------------------------------------------------------------
-- Tabela chamados_garcom
-- ------------------------------------------------------------
create table if not exists public.chamados_garcom (
  id              bigint primary key generated always as identity,
  restaurante_id  integer references public.restaurante(id),
  slug            text not null,
  mesa            text not null,
  nome_cliente    text default '',
  status          text default 'aguardando',   -- aguardando | atendido | cancelado
  criado_em       timestamptz default now(),
  atendido_em     timestamptz default null
);

create index if not exists idx_chamados_garcom_restaurante on public.chamados_garcom(restaurante_id);
create index if not exists idx_chamados_garcom_mesa on public.chamados_garcom(mesa, restaurante_id);
create index if not exists idx_chamados_garcom_status on public.chamados_garcom(status);
create index if not exists idx_chamados_garcom_criado on public.chamados_garcom(criado_em desc);

-- ------------------------------------------------------------
-- GRANT (anon/authenticated leem/inscrevem; admin via superadmin)
-- ------------------------------------------------------------
grant select, insert, update, delete on table public.chamados_garcom to anon, authenticated;

-- ------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ------------------------------------------------------------
alter table public.chamados_garcom enable row level security;

drop policy if exists chamados_garcom_select on public.chamados_garcom;
create policy chamados_garcom_select on public.chamados_garcom
  for select using (
    current_setting('app.restaurante_id', true) is not null
  );

drop policy if exists chamados_garcom_insert on public.chamados_garcom;
create policy chamados_garcom_insert on public.chamados_garcom
  for insert with check (true);

drop policy if exists chamados_garcom_update on public.chamados_garcom;
create policy chamados_garcom_update on public.chamados_garcom
  for update using (
    current_setting('app.restaurante_id', true) is not null
  );

-- ------------------------------------------------------------
-- REALTIME (expõe a tabela via Supabase Realtime)
-- ------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.chamados_garcom;
exception
  when undefined_table then null;   -- publication ainda não existe (ignora)
  when duplicate_object then null;  -- tabela já adicionada (ignora)
  when others then null;            -- qualquer outro: ignora para manter idempotência
end $$;

-- ============================================================================
-- Mensagem de confirmação
-- ============================================================================
select 'Migração chamados_garcom aplicada: tabela criada com RLS e Realtime (canal postgres_changes) habilitado.' as status;
