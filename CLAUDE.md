Crie e salve o arquivo `CLAUDE.md` na raiz do repositório (`cardapio_demo`) com as diretrizes permanentes do projeto **Cardápio Petry 3D**, garantindo que qualquer nova sessão ou compactação de contexto siga exatamente estas regras:

1. Identidade & Arquitetura:
   - SaaS B2B White-Label multi-tenant em HTML5, CSS3 e JavaScript Vanilla modular + **Supabase** (Auth, Storage, PostgreSQL, RLS e Realtime), focado em Cabo Frio e Região dos Lagos (RJ).
   - Arquivos principais: `index.html`, `admin.html`, `admin-login.html`, `super-admin.html`, `sw.js`, `assets/css/design-tokens.css`, `assets/css/main.css`, `assets/css/admin.css`, `assets/css/themes/*.css`, `assets/js/core.js`, `assets/js/ui.js`, `assets/js/viewer.js`, `assets/js/carrinho.js`, `assets/js/comanda.js`, `assets/js/pix.js`, `assets/js/admin.js`, `assets/js/superadmin.js` e `sql/supabase_unlock.sql`.

2. Regras de Produto & UX (Imutáveis):
   - Idioma: **100% Português** (NÃO reintroduzir seletor de idiomas, traduções multi-idioma ou filtros de tags alimentares).
   - Estética: Dark & Gold unificado (`design-tokens.css`), 2 colunas no desktop / 1 no mobile, sem linhas secas de divisão, sem sobreposição de badges e sem bloquear o scroll/modal.
   - Modo Mesa (`?mesa=X`): vitrine 3D/AR, Comanda + Split Bill (`+10%` opcional), Pedir a Conta e Chamar Garçom opcional (Supabase Realtime + fallback WhatsApp, cooldown 45s) — **ZERO pagamento online dentro do app**.
   - Modo Delivery: campo de Observações sempre ativo, taxa por bairro, Pix configurável pelo dono (CPF/CNPJ, Celular, E-mail, Chave Aleatória + Copiar) e resumo organizado no WhatsApp.
   - Cobrança SaaS: `inadimplente` NÃO bloqueia `index.html` (exibe aviso discreto apenas no topo do `admin.html`); apenas `suspenso` bloqueia o cardápio público.

3. Segurança Multi-Tenant & Arquivos Sensíveis:
   - `admin.html` / `assets/js/admin.js` carrega dados exclusivamente pelo `owner_id` autenticado no Supabase Auth (ignora `?r=` para troca de loja).
   - `super-admin.html` / `assets/js/superadmin.js` exige `is_superadmin()` (semente `testpetrytech@gmail.com`).
   - **Nunca** commitar `assets/js/config.js` nem `cmdline.txt`.

4. Mídia, 3D/AR & Cache:
   - Modelos `.glb` (`assets/models/`): usar apenas modelos reais de comida comprimidos e válidos (`prato.glb`, `cheese_board.glb`, `ham__cheese_sandwich.glb`, `steak_sandwich_scaniverse_lidar.glb`, `extra_chocolate_marshmallow_cupcake.glb`, `apple-pie.glb`, `bacon-strips.glb`, `agave-plant.glb`); **nunca** usar `94896da583dd41d99a8c25558bb3ae98.glb` em pratos.
   - `<model-viewer>`: manter `ar ar-modes="webxr scene-viewer quick-look" ar-scale="fixed"`, `poster`, barra de progresso dourada e QR Code local no desktop.
   - Fotos: usar caminhos locais em `assets/img/pratos/` (evitar URLs externas bloqueadas).
   - `sw.js`: manter Network-First para HTML/CSS/JS.

5. Infraestrutura & Validação:
   - **Sem VPS, Caddy/Nginx ou custos de DevOps** até conclusão do QA local e primeiro contrato com sinal pago.
   - Antes de commitar na `main`, rodar `node --check` em todos os `.js` alterados e conferir ausência de erros novos no Console.
   - Se for commitar, inclua `CLAUDE.md` no `git add` (respeitando as exclusões acima) e me informe o status final.
