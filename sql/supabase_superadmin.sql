-- ============================================================================
-- SUPABASE SUPERADMIN — Políticas de RLS para o dono da SaaS
-- Rode este script no SQL Editor do seu projeto Supabase.
-- https://app.supabase.com/project/_/sql
--
-- ATENÇÃO: substitua 'testpetrytech@gmail.com' pelo e-mail do dono da SaaS
-- (mesmo e-mail cadastrado no Supabase Auth).
-- Depois de fazer login com essa conta, auth.jwt() ->> 'email' retorna esse valor.
-- ============================================================================
-- Pressupõe que supabase_multitenant.sql já foi executado (tabelas com
-- restaurante_id/slug/owner_id e políticas públicas já criadas).
-- ============================================================================

-- ------------------------------------------------------------
-- restaurante — super admin lê e escreve TODOS os restaurantes
-- ------------------------------------------------------------
drop policy if exists restaurante_superadmin_all on public.restaurante;
create policy restaurante_superadmin_all on public.restaurante
  for all
  using (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com')
  with check (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com');

-- ------------------------------------------------------------
-- pedidos — super admin lê e escreve pedidos de todos os restaurantes
-- ------------------------------------------------------------
drop policy if exists pedidos_superadmin_all on public.pedidos;
create policy pedidos_superadmin_all on public.pedidos
  for all
  using (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com')
  with check (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com');

-- ------------------------------------------------------------
-- mesas — super admin lê e escreve mesas de todos os restaurantes
-- ------------------------------------------------------------
drop policy if exists mesas_superadmin_all on public.mesas;
create policy mesas_superadmin_all on public.mesas
  for all
  using (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com')
  with check (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com');

-- ------------------------------------------------------------
-- cupons — super admin lê e escreve cupons de todos os restaurantes
-- ------------------------------------------------------------
drop policy if exists cupons_superadmin_all on public.cupons;
create policy cupons_superadmin_all on public.cupons
  for all
  using (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com')
  with check (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com');

-- ------------------------------------------------------------
-- avaliacoes — super admin lê e escreve avaliações de todos os restaurantes
-- ------------------------------------------------------------
drop policy if exists avaliacoes_superadmin_all on public.avaliacoes;
create policy avaliacoes_superadmin_all on public.avaliacoes
  for all
  using (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com')
  with check (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com');

-- ------------------------------------------------------------
-- configuracao — super admin lê e escreve configuração de todos os restaurantes
-- ------------------------------------------------------------
drop policy if exists configuracao_superadmin_all on public.configuracao;
create policy configuracao_superadmin_all on public.configuracao
  for all
  using (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com')
  with check (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com');

-- ------------------------------------------------------------
-- favoritos — super admin lê e escreve favoritos de todos os restaurantes
-- ------------------------------------------------------------
drop policy if exists favoritos_superadmin_all on public.favoritos;
create policy favoritos_superadmin_all on public.favoritos
  for all
  using (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com')
  with check (auth.jwt() ->> 'email' = 'testpetrytech@gmail.com');

-- ============================================================================
-- Fim — políticas de super-admin aplicadas.
-- ============================================================================
select 'Políticas de super-admin criadas. Lembre-se: substitua <SEU_EMAIL_AQUI> pelo e-mail real do dono da SaaS.' as status;
