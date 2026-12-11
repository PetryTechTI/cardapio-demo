// Gera assets/js/config.js (ignorado pelo Git) a partir das variáveis de
// ambiente do ambiente de build (Netlify: SUPABASE_URL e SUPABASE_ANON_KEY).
// Nunca escreve segredos no repositório. Quando as variáveis não estão
// definidas (build local sem credenciais), gera um config.js vazio e o app
// continua funcionando em modo offline/localStorage (Supabase indisponível).
const fs = require("fs");
const path = require("path");

const dir = path.resolve(__dirname, "..", "assets", "js");
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

const url = process.env.SUPABASE_URL || "";
const key = process.env.SUPABASE_ANON_KEY || "";

if (!url || !key) {
  console.warn("[generate-config] SUPABASE_URL/SUPABASE_ANON_KEY não definidas no ambiente de build. Gerando assets/js/config.js vazio — Supabase ficará indisponível em produção (modo offline/localStorage).");
}

fs.writeFileSync(
  path.join(dir, "config.js"),
  `window.APP_CONFIG = {\n  SUPABASE_URL: ${JSON.stringify(url)},\n  SUPABASE_ANON_KEY: ${JSON.stringify(key)}\n};\n`
);

console.log("[generate-config] assets/js/config.js gerado.");
process.exit(!url || !key ? 0 : 0);
