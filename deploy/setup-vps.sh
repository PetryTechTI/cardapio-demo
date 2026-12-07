#!/usr/bin/env bash
# ============================================================================
# setup-vps.sh — Provisionamento de VPS para o Cardápio Petry 3D
#
# Objetivo: preparar um VPS limpo (Ubuntu 22.04+) para hospedar o
# cardápio estático com SSL (Let's Encrypt), usando Caddy ou Nginx.
#
# Uso:
#   chmod +x deploy/setup-vps.sh
#   sudo ./deploy/setup-vps.sh <caddy|nginx> <dominio_principal> <email>
#
# Exemplo:
#   sudo ./deploy/setup-vps.sh caddy app.seudominio.com.br seu@email.com
# ============================================================================
set -euo pipefail

WEB_SERVER="${1:-caddy}"        # caddy | nginx
DOMAIN="${2:?Informe o domínio principal (ex: app.seudominio.com.br)}"
EMAIL="${3:?Informe o e-mail para Let's Encrypt (ex: seu@email.com)}"
APP_DIR="/var/www/cardapio-petry"
REPO_URL="${REPO_URL:-https://github.com/SEU_USUARIO/cardapio-petry.git}"
BRANCH="${BRANCH:-main}"

log() { echo "[setup-vps] $*"; }

# ------------------------------------------------------------
# 1. Atualiza o sistema e instala pacotes base
# ------------------------------------------------------------
log "Atualizando pacotes do sistema..."
apt-get update -y
DEBIAN_FRONTEND=noninteractive apt-get upgrade -y
DEBIAN_FRONTEND=noninteractive apt-get install -y \
  curl wget gnupg2 ca-certificates lsb-release ubuntu-keyring \
  git rsync ufw fail2ban

# ------------------------------------------------------------
# 2. Configura firewall (ufw)
# ------------------------------------------------------------
log "Configurando firewall..."
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp      # SSH
ufw allow 80/tcp      # HTTP
ufw allow 443/tcp     # HTTPS
ufw --force enable

# ------------------------------------------------------------
# 3. Instala o servidor web escolhido
# ------------------------------------------------------------
if [ "$WEB_SERVER" = "caddy" ]; then
  log "Instalando Caddy..."
  apt-get install -y debian-keyring debian-archive-keyring apt-transport-https
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list > /dev/null
  apt-get update -y
  DEBIAN_FRONTEND=noninteractive apt-get install -y caddy

  log "Copiando Caddyfile..."
  mkdir -p /etc/caddy
  cp deploy/Caddyfile /etc/caddy/Caddyfile
  sed -i "s|seu@email.com|$EMAIL|g" /etc/caddy/Caddyfile
  sed -i "s|app.seudominio.com.br|$DOMAIN|g" /etc/caddy/Caddyfile
  sed -i "s|seudominio.com.br|${DOMAIN#*.*.}|g" /etc/caddy/Caddyfile  # raiz (ajuste manual se necessário)

  systemctl enable --now caddy
  systemctl reload caddy

elif [ "$WEB_SERVER" = "nginx" ]; then
  log "Instalando Nginx + Certbot..."
  DEBIAN_FRONTEND=noninteractive apt-get install -y nginx certbot python3-certbot-nginx

  log "Copiando config do Nginx..."
  cp deploy/nginx-whitelabel.conf /etc/nginx/sites-available/cardapio-petry
  ln -sf /etc/nginx/sites-available/cardapio-petry /etc/nginx/sites-enabled/cardapio-petry
  rm -f /etc/nginx/sites-enabled/default

  # Emite certificado inicial para o domínio principal (HTTP desafio)
  log "Emitindo certificado SSL (Let's Encrypt) para $DOMAIN..."
  certbot --nginx -d "$DOMAIN" --email "$EMAIL" --agree-tos --non-interactive --redirect || true

  nginx -t
  systemctl enable --now nginx
  systemctl reload nginx
else
  log "Servidor web inválido: $WEB_SERVER (use caddy ou nginx)"
  exit 1
fi

# ------------------------------------------------------------
# 4. Cria o diretório da aplicação e clona o repositório
# ------------------------------------------------------------
log "Preparando diretório da aplicação em $APP_DIR..."
mkdir -p "$APP_DIR"
if [ ! -d "$APP_DIR/.git" ]; then
  git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
else
  log "Repositório já clonado; atualizando..."
  git -C "$APP_DIR" fetch origin
  git -C "$APP_DIR" checkout "$BRANCH"
  git -C "$APP_DIR" pull origin "$BRANCH"
fi

# config.js NÃO é versionado. Crie um exemplo se não existir.
if [ ! -f "$APP_DIR/assets/js/config.js" ]; then
  cat > "$APP_DIR/assets/js/config.js.example" <<EOF
window.APP_CONFIG = {
  SUPABASE_URL: "https://SEU_PROJETO.supabase.co",
  SUPABASE_ANON_KEY: "SUA_ANON_KEY"
};
EOF
  log "Criado assets/js/config.js.example (copie para config.js e preencha com seus segredos do Supabase)."
fi

# ------------------------------------------------------------
# 5. Ajusta permissões
# ------------------------------------------------------------
chown -R www-data:www-data "$APP_DIR"
chmod -R 755 "$APP_DIR"

# ------------------------------------------------------------
# 6. Recarrega o servidor web
# ------------------------------------------------------------
if [ "$WEB_SERVER" = "caddy" ]; then
  systemctl reload caddy
else
  systemctl reload nginx
fi

# ------------------------------------------------------------
# 7. Instruções finais
# ------------------------------------------------------------
log "============================================================"
log "PROVISIONAMENTO CONCLUÍDO"
log "============================================================"
log "Servidor web: $WEB_SERVER"
log "Diretório da app: $APP_DIR"
log "Domínio principal: https://$DOMAIN"
log ""
log "PRÓXIMOS PASSOS:"
log "  1. Copie deploy/config.js.example -> $APP_DIR/assets/js/config.js"
log "     e preencha com SUPABASE_URL e SUPABASE_ANON_KEY do seu projeto."
log "  2. Configure o DNS dos domínios (principal + whitelabel) apontando para o IP deste VPS."
log "  3. Para domínios whitelabel, adicione blocos em deploy/Caddyfile (ou nginx-whitelabel.conf)"
log "     e emita certificados SSL (certbot --nginx ou caddy fará automaticamente)."
log "  4. Rode o script sql/supabase_superadmin.sql no SQL Editor do Supabase."
log "============================================================"
