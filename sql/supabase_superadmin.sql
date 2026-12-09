-- ============================================================================
-- SUPABASE SUPERADMIN — Gestão centralizada de clientes enterprise
-- Rode este script no SQL Editor do seu projeto Supabase.
-- https://app.supabase.com/project/_/sql
--
-- ATENÇÃO: substitua 'testpetrytech@gmail.com' pelo e-mail real do dono da SaaS
-- (cadastrado no Supabase Auth). auth.jwt() ->> 'email' retorna esse valor.
-- ============================================================================
-- Pressupõe que supabase_multitenant.sql e supabase_enterprise_whitelabel.sql
-- já foram executados (tabela restaurante com slug/owner_id e colunas
-- whitelabel: dominio_customizado, status_assinatura, data_vencimento,
-- tema_arquivo, tema_config).
-- ============================================================================

-- ------------------------------------------------------------
-- 1. Tabela superadmins — dona da SaaS (idempotente)
-- ------------------------------------------------------------
create table if not exists public.superadmins (
  id uuid default gen_random_uuid() primary key,
  email text unique not null,
  ativo boolean default true,
  created_at timestamptz default now()
);

alter table public.superadmins enable row level security;

-- Somente superadmins (pela própria tabela) gerenciam esta lista.
drop policy if exists superadmins_self_manage on public.superadmins;
create policy superadmins_self_manage on public.superadmins
  for all
  using (auth.jwt() ->> 'email' = (select email from public.superadmins where email = auth.jwt() ->> 'email' and ativo = true limit 1))
  with check (auth.jwt() ->> 'email' = (select email from public.superadmins where email = auth.jwt() ->> 'email' and ativo = true limit 1));

-- Semente idempotente do e-mail do dono da SaaS.
insert into public.superadmins (email, ativo)
values ('testpetrytech@gmail.com', true)
on conflict (email) do update set ativo = excluded.ativo;

-- ------------------------------------------------------------
-- 2. Função RPC is_superadmin() — validação central de acesso
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 3. restaurante — coluna valor_mensalidade para cálculo de MRR
-- ------------------------------------------------------------
alter table public.restaurante
  add column if not exists valor_mensalidade numeric default 350;

-- ------------------------------------------------------------
-- 4. Policies de SuperAdmin — leitura/escrita total em todas as tabelas
--    Protegidas pela função is_superadmin().
-- ------------------------------------------------------------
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

drop policy if exists favoritos_superadmin_all on public.favoritos;
create policy favoritos_superadmin_all on public.favoritos
  for all
  using (public.is_superadmin())
  with check (public.is_superadmin());

-- ------------------------------------------------------------
-- 5. Comentário de confirmação
-- ------------------------------------------------------------
select 'SuperAdmin pronto: tabela superadmins, RPC is_superadmin(), valor_mensalidade e policies de acesso total criados.' as status;
