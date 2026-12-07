# 🚀 Guia de Implantação e Homologação — Cardápio Petry 3D

Roteiro passo a passo para colocar o site estático multi-tenant no ar no GitHub Pages com backend Supabase, incluindo auditoria de CI/CD, migrações SQL e validação de isolamento multi-tenant.

---

## 1. Auditoria de CI/CD e configuração de deploy

### 1.1 Workflow `.github/workflows/deploy-pages.yml`

O workflow foi inspecionado e está **correto**:

- Dispara em `push` na branch `main` e via `workflow_dispatch`.
- Gera `assets/js/config.js` dinamicamente a partir dos Secrets do repositório (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) — **nunca commita credenciais**.
- Faz upload do artefato (raiz do projeto `.`) e publica no GitHub Pages via `actions/deploy-pages@v4`.
- Permissões mínimas: `contents: read`, `pages: write`, `id-token: write`.

**Ordem de carregamento dos scripts em `index.html` (não alterar):**
```
supabase-js CDN → config.js → supabase-client.js → core.js → viewer.js → ui.js
```

### 1.2 `.gitignore`

O arquivo `.gitignore` já contém `assets/js/config.js` (linha 6), impedindo que credenciais sejam versionadas:

```
# Configuração local do Supabase (gerada em produção pelo GitHub Actions)
assets/js/config.js
```

✅ Verificado: `config.js` **não está** tracked pelo Git.

---

## 2. Segredos do GitHub (obrigatório antes do push)

No GitHub, acesse: **Settings → Secrets and variables → Actions** e adicione:

| Secret | Valor | Descrição |
|--------|-------|-----------|
| `SUPABASE_URL` | `https://<projeto>.supabase.co` | URL do projeto Supabase |
| `SUPABASE_ANON_KEY` | `eyJ...` | Chave pública anônima (anon key) do Supabase |

⚠️ Nunca insira esses valores no código-fonte. Eles são injetados somente no build de produção pelo GitHub Actions.

---

## 3. Migrações SQL — execução no Supabase

Acesse o **SQL Editor** do seu projeto Supabase: `https://app.supabase.com/project/_/sql`

### Ordem recomendada

Execute os scripts **nesta ordem** para evitar erros de dependência de chaves estrangeiras:

1. `sql/supabase_schema.sql` — cria as tabelas base, ativa RLS e insere dados iniciais.
2. `sql/supabase_multitenant.sql` — adiciona `slug`, `owner_id` e `restaurante_id`, cria índices, restaurante semente `demo` e políticas RLS consolidadas por restaurante.
3. `sql/supabase_storage_modelos_3d.sql` — cria bucket público `modelos-3d` + políticas RLS do Storage.
4. `sql/supabase_identidade_visual.sql` — adiciona colunas de identidade visual a `configuracao`, cria bucket público `identidade-visual` + políticas RLS do Storage.
5. `sql/supabase_superadmin.sql` — adiciona políticas de super admin (dono da SaaS).

### Arquivo consolidado (fonte única)

`sql/supabase_consolidado.sql` reúne os 5 passos acima em um único script idempotente, na ordem correta. Pode ser re-executado com segurança em um banco já configurado (`IF NOT EXISTS`, `ON CONFLICT`, `DROP IF EXISTS`).

> ⚠️ No `supabase_superadmin.sql` (e no passo 5 do consolidado), substitua `'SEU_EMAIL@dominio.com'` pelo e-mail real cadastrado no Supabase Auth do dono da SaaS. Após login, `auth.jwt() ->> 'email'` deve retornar esse valor.

---

## 4. Buckets públicos no Supabase Storage

Mesmo que os scripts SQL criem os buckets com `on conflict do nothing`, confirme manualmente no painel:

1. Acesse **Storage** no painel do Supabase.
2. Confirme existência dos buckets:
   - `modelos-3d` → **Público** (qualquer visitante baixa/visualiza modelos `.glb`).
   - `identidade-visual` → **Público** (qualquer visitante vê logo/banner dos restaurantes).
3. Se algum bucket não existir, crie-o com a opção **Public bucket** marcada.

Caminhos de upload usados pelo app: `{restaurante_id}/{timestamp}-{random}.ext`

---

## 5. Publicação (push + GitHub Actions)

1. No terminal, na pasta do projeto:
   ```sh
   git add .
   git commit -m "feat: ..."
   git push origin main
   ```
2. Acompanhe o deploy em **Actions → Deploy to GitHub Pages**.
3. Após sucesso, o site fica disponível em: `https://<usuario>.github.io/cardapio-demo/`
4. Teste o cardápio do demo: `https://<usuario>.github.io/cardapio-demo/index.html?r=demo`

> Se o push for bloqueado por regras de classificação de permissão, o usuário pode fazer o push manualmente fora do Claude Code.

---

## 6. Roteiro de teste prático (dois slugs) — valida RLS e identidade visual

Este roteiro valida: isolamento por restaurante, personalização visual (cores/fonte/logo/banner/layout) e que um restaurante não vê dados do outro.

### Pré-requisitos
- Dois restaurantes cadastrados no Supabase com `slug` e `owner_id` distintos (ex.: `demo` e `sushiya`).
- Cada um com seu próprio `configuracao` (cores, fonte, logo, banner) associado ao seu `restaurante_id`.
- Um usuário autenticado como dono de cada restaurante (para testar escrita/admin).

### Passo a passo

| # | Ação | Resultado esperado |
|---|------|-------------------|
| 1 | Abra `index.html?r=demo` em uma janela anônima. | Cardápio do restaurante "Petry/demo" carrega. Sem credenciais. |
| 2 | Abra `index.html?r=sushiya` em outra janela anônima. | Cardápio do restaurante "sushiya" carrega. **Nenhum dado do `demo` aparece.** |
| 3 | Confira as cores/fonte de cada um. | Cada cardápio exibe as cores/fonte definidas no seu `configuracao` (variáveis CSS `--brand-primary`, `--bg-custom`, `--font-family-base` etc.). |
| 4 | Confira logo e banner. | O `hero-logo` e `hero-banner` aparecem com as URLs do Storage de cada restaurante (ou permanecem ocultos se não houver). |
| 5 | Confira o layout (grade vs lista). | O grid de pratos usa `layout-grade` ou `layout-lista` conforme `layout_cardapio` de cada restaurante. |
| 6 | (Admin) Faça login como dono do `demo` em `admin.html`. | Consegue editar configuração, upload de logo/banner, pratos do `demo`. |
| 7 | (Admin) Tente acessar dados do `sushiya` autenticado como dono do `demo`. | **Bloqueado.** RLS impede leitura/escrita de `restaurante_id` alheio. |
| 8 | (Cliente anônimo) Insira um pedido em `index.html?r=demo`. | Pedido gravado com `restaurante_id` do `demo`. |
| 9 | (Cliente anônimo) Tente ler pedidos de outro slug via console. | **Bloqueado.** SELECT de `pedidos` é restrito ao dono (autenticado). |

### O que considerar falha (bug de isolamento)

- Ver dados (pratos, pedidos, mesas, cupons, configuração) de um restaurante ao acessar o slug de outro.
- Conseguir gravar `restaurante_id` de um restaurante diferente do próprio (admin autenticado).
- Um cliente anônimo conseguir listar pedidos/favoritos/avaliações de outro restaurante.

---

## 7. Checklist de homologação pré-produção

- [ ] GitHub Secrets `SUPABASE_URL` e `SUPABASE_ANON_KEY` configurados.
- [ ] `.gitignore` contém `assets/js/config.js` e o arquivo não está tracked.
- [ ] Scripts SQL executados na ordem correta (ou consolidado rodado com sucesso).
- [ ] Buckets `modelos-3d` e `identidade-visual` criados como públicos no Storage.
- [ ] E-mail do super admin preenchido em `supabase_superadmin.sql` (passo 5).
- [ ] `git push origin main` executado e GitHub Pages publicado com sucesso.
- [ ] Cardápio demo carrega em `index.html?r=demo`.
- [ ] Teste com dois slugs aprovado (isolamento + identidade visual).
- [ ] Admin autenticado consegue editar apenas seu próprio restaurante.

---

## 8. Arquivos envolvidos nesta etapa

- `.github/workflows/deploy-pages.yml` — CI/CD de deploy (auditado, sem alterações).
- `.gitignore` — já protege `assets/js/config.js`.
- `sql/supabase_schema.sql` — corrigido: `restaurante_id` adicionado a `favoritos` e `avaliacoes`.
- `sql/supabase_multitenant.sql` — corrigido: políticas de gravação `check (true)` substituídas por filtro por `restaurante_id` ao dono.
- `sql/supabase_storage_modelos_3d.sql` — mantido (bucket modelos-3d).
- `sql/supabase_identidade_visual.sql` — mantido (colunas visuais + bucket identidade-visual).
- `sql/supabase_consolidado.sql` — **novo**: fonte única, ordem correta, idempotente.
- `docs/DEPLOY_E_HOMOLOGACAO.md` — **novo**: este guia.
