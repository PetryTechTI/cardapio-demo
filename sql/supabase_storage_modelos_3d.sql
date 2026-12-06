-- ============================================================================
-- SUPABASE STORAGE — Modelos 3D (.glb) por prato
-- Rode este script no SQL Editor do seu projeto Supabase.
-- https://app.supabase.com/project/_/sql
-- ============================================================================

-- ------------------------------------------------------------
-- 1. Criar bucket público modelos-3d (se ainda não existir)
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('modelos-3d', 'modelos-3d', true)
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- 2. Políticas de RLS em storage.objects para o bucket modelos-3d
-- ------------------------------------------------------------

-- Leitura pública: qualquer visitante pode baixar/visualizar os modelos
create policy "modelos_3d_select_public" on storage.objects
  for select using (bucket_id = 'modelos-3d');

-- Inserção: apenas usuários autenticados, na pasta do próprio restaurante
-- O caminho é {restaurante_id}/{timestamp}-{random}.glb
create policy "modelos_3d_insert_owner" on storage.objects
  for insert with check (
    bucket_id = 'modelos-3d'
    and (storage.foldername(name))[1]::int in (
      select id from public.restaurante where owner_id = auth.uid()
    )
  );

-- Atualização: apenas o dono do restaurante pode substituir seu próprio arquivo
create policy "modelos_3d_update_owner" on storage.objects
  for update using (
    bucket_id = 'modelos-3d'
    and (storage.foldername(name))[1]::int in (
      select id from public.restaurante where owner_id = auth.uid()
    )
  );

-- Exclusão: apenas o dono do restaurante pode deletar seu próprio arquivo
create policy "modelos_3d_delete_owner" on storage.objects
  for delete using (
    bucket_id = 'modelos-3d'
    and (storage.foldername(name))[1]::int in (
      select id from public.restaurante where owner_id = auth.uid()
    )
  );

-- ------------------------------------------------------------
-- 3. Adicionar campo modelo_url aos pratos existentes (JSONB)
-- pratos é armazenado como jsonb na tabela restaurante, então não
-- precisa de ALTER TABLE. Atualizamos os registros para garantir
-- que o campo exista (null por padrão).
-- ------------------------------------------------------------
update public.restaurante
set pratos = pratos || jsonb_build_array()::jsonb -- garante que pratos seja um array
where pratos is null;

-- Nota: como pratos é jsonb, o campo modelo_url será adicionado
-- automaticamente nos pratos novos/atualizados via admin.html.
-- Este script apenas garante que o bucket e as políticas estejam prontos.

select 'Storage modelos-3d configurado com RLS!' as status;
