# Infraestrutura — Cardápio Petry 3D

Documentação de implantação do cardápio estático (multi-tenant / white-label) em VPS.

## Visão geral

- **Frontend:** site estático (HTML/CSS/JS puro), sem build step.
- **Backend:** Supabase (PostgreSQL + Auth + RLS).
- **Servidor web:** Caddy (recomendado) ou Nginx, com SSL automático via Let's Encrypt.
- **Deploy:** GitHub Actions → rsync via SSH para o VPS.
- **Multi-domínio:** domínio principal da SaaS + domínios customizados (white-label) por restaurante.

## Arquivos desta pasta

| Arquivo | Função |
|---------|--------|
| `Caddyfile` | Configuração do Caddy (SSL automático, múltiplos domínios, headers de segurança). |
| `nginx-whitelabel.conf` | Configuração alternativa do Nginx (blocos por domínio, certbot). |
| `setup-vps.sh` | Script de provisionamento de VPS limpo (Ubuntu 22.04+). |
| `README_INFRA.md` | Este documento. |

## Fluxo de deploy

1. Push na branch `main`.
2. GitHub Actions (`.github/workflows/deploy-vps.yml`):
   - Gera `assets/js/config.js` a partir dos Secrets do repositório (`SUPABASE_URL`, `SUPABASE_ANON_KEY`).
   - Sincroniza os arquivos via rsync para o VPS (`VPS_HOST`, `VPS_USER`, `VPS_SSH_PRIVATE_KEY`).
   - Recarrega o servidor web (Caddy ou Nginx).

## Secrets necessários no GitHub

Vá em **Settings → Secrets and variables → Actions** do repositório e adicione:

| Secret | Descrição | Exemplo |
|--------|-----------|---------|
| `SUPABASE_URL` | URL do projeto Supabase | `https://abc123.supabase.co` |
| `SUPABASE_ANON_KEY` | Chave anônima (anon/public) do Supabase | `eyJhbG...` |
| `VPS_HOST` | Host/IP do VPS | `203.0.113.42` |
| `VPS_USER` | Usuário SSH do VPS | `ubuntu` |
| `VPS_SSH_PRIVATE_KEY` | Chave privada SSH (sem senha) para acesso ao VPS | `-----BEGIN OPENSSH PRIVATE KEY-----...` |
| `VPS_DEPLOY_DIR` | (opcional) Diretório de deploy no VPS | `/var/www/cardapio-petry` |

## Provisionamento manual do VPS (primeira vez)

```bash
# No VPS (como root ou com sudo):
chmod +x deploy/setup-vps.sh
sudo ./deploy/setup-vps.sh caddy app.seudominio.com.br seu@email.com
```

Ou com Nginx:

```bash
sudo ./deploy/setup-vps.sh nginx app.seudominio.com.br seu@email.com
```

Após o provisionamento:

1. Copie `assets/js/config.js.example` → `assets/js/config.js` no VPS e preencha com os segredos do Supabase.
2. Aponte o DNS dos domínios (principal e whitelabel) para o IP do VPS.
3. Adicione blocos de domínio em `deploy/Caddyfile` (ou `nginx-whitelabel.conf`) para cada cliente whitelabel.
4. Rode `sql/supabase_superadmin.sql` no SQL Editor do Supabase.

## Bancos de dados (Supabase)

Execute, nesta ordem, no **SQL Editor** do Supabase:

1. `sql/supabase_multitenant.sql` — base multi-tenant (tabela `restaurante`).
2. `sql/supabase_enterprise_whitelabel.sql` — colunas whitelabel (`dominio_customizado`, `status_assinatura`, `data_vencimento`, `tema_arquivo`, `tema_config`) e políticas RLS.
3. `sql/supabase_superadmin.sql` — tabela `superadmins`, RPC `is_superadmin()`, coluna `valor_mensalidade` e policies de acesso total.

**Atenção:** o e-mail da semente do super admin é `testpetrytech@gmail.com`. Altere nos arquivos SQL e nas constantes `SUPER_ADMIN_EMAIL` do frontend se necessário.

## White-label / domínios customizados

Cada restaurante pode ter seu próprio domínio (ex: `cardapio.petry.com.br`):

- **Caddy:** adicione um bloco `dominio.cliente.com.br { ... }` em `deploy/Caddyfile` apontando para o mesmo `root`. O Caddy emite o certificado Let's Encrypt automaticamente.
- **Nginx:** adicione um bloco `server { ... }` em `deploy/nginx-whitelabel.conf` com `server_name` do domínio e emita o certificado com `certbot --nginx -d dominio.cliente.com.br`.

O `core.js` do frontend lê `?r=slug` da URL e injeta dinamicamente `assets/css/themes/<tema_arquivo>.css` quando o restaurante tem tema definido.

## Segurança

- `assets/js/config.js` é **gitignorado** e nunca deve ser commitado.
- Chaves SSH e segredos do Supabase via GitHub Secrets (não no código).
- Headers de segurança: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Content-Security-Policy`.
- Acesso ao SuperAdmin restrito via Supabase Auth + RPC `is_superadmin()`.

## Manutenção

- Renovações de certificado: automáticas (Caddy) ou `certbot renew` (Nginx, via cron).
- Atualizar o app: novo push na `main` dispara o deploy automático.
- Logs: Caddy (`journalctl -u caddy`) ou Nginx (`/var/log/nginx/cardapio-petry*.log`).
