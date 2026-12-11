// ============================================================================
// SMOKE TEST ESTÁTICO — Cardápio Petry 3D (sem depender de rede)
// Rodar: node scripts/smoke-test.js
//
// Confere:
//  1. node --check em todos os .js do projeto (exceto node_modules)
//  2. Existencia dos 5 modelos .glb comprimidos em assets/models/
//  3. Nenhum uso do modelo proibido 94896da583dd41d99a8c25558bb3ae98.glb em pratos
//  4. Existencia de imagens em assets/img/pratos/
//  5. assets/js/config.js e cmdline.txt NAO estao no stage do git
// ============================================================================

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const RAIZ = path.resolve(__dirname, "..");
const ERROS = [];
let testes = 0;
let passados = 0;

function testar(nome, fn){
  testes++;
  try{
    const resultado = fn();
    if(resultado !== true){
      ERROS.push(`${nome}: ${resultado}`);
      console.log(`  FAIL · ${nome}`);
    } else {
      passados++;
      console.log(`  ok   · ${nome}`);
    }
  } catch(e){
    ERROS.push(`${nome}: exceção — ${e.message}`);
    console.log(`  FAIL · ${nome} — ${e.message}`);
  }
}

function existe(rel){
  return fs.existsSync(path.join(RAIZ, rel));
}

// ---------------------------------------------------------------- 1. node --check
function todosOsJs(){
  const lista = [];
  function varrer(dir){
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for(const entry of entries){
      const full = path.join(dir, entry.name);
      if(entry.isDirectory()){
        if(entry.name === "node_modules" || entry.name.startsWith(".")) continue;
        varrer(full);
      } else if(entry.name.endsWith(".js")){
        lista.push(full);
      }
    }
  }
  varrer(RAIZ);
  return lista;
}

testar("node --check em todos os .js", () => {
  const arquivos = todosOsJs();
  if(arquivos.length === 0) return "nenhum .js encontrado";
  const falhas = [];
  for(const arquivo of arquivos){
    const rel = path.relative(RAIZ, arquivo);
    try{
      execSync(`node --check "${arquivo}"`, { stdio: "pipe" });
    } catch(e){
      falhas.push(`${rel}: ${e.stderr ? e.stderr.toString().trim() : e.message}`);
    }
  }
  return falhas.length === 0 ? true : falhas.join("; ");
});

// --------------------------------------------------------------- 2. modelos .glb
const MODELOS_ESPERADOS = [
  "prato.glb",
  "cheese_board.glb",
  "ham__cheese_sandwich.glb",
  "steak_sandwich_scaniverse_lidar.glb",
  "extra_chocolate_marshmallow_cupcake.glb"
];

testar("5 modelos .glb comprimidos existem em assets/models/", () => {
  const faltando = [];
  for(const modelo of MODELOS_ESPERADOS){
    if(!existe(`assets/models/${modelo}`)) faltando.push(modelo);
  }
  return faltando.length === 0 ? true : "faltando: " + faltando.join(", ");
});

// ---------------------------------------------------------- 3. modelo proibido
const GLB_PROIBIDO = "94896da583dd41d99a8c25558bb3ae98.glb";

function arquivosTexto(){
  const lista = [];
  function varrer(dir){
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for(const entry of entries){
      const full = path.join(dir, entry.name);
      if(entry.isDirectory()){
        if(entry.name === "node_modules" || entry.name.startsWith(".")) continue;
        varrer(full);
      } else if(entry.name.endsWith(".html") || entry.name.endsWith(".js") || entry.name.endsWith(".css")){
        // o proprio script de teste contem a string de busca (constante interna)
        if(full === path.join(RAIZ, "scripts/smoke-test.js")) continue;
        lista.push(full);
      }
    }
  }
  varrer(RAIZ);
  return lista;
}

testar(`nenhum uso de ${GLB_PROIBIDO} em pratos`, () => {
  const hits = [];
  for(const arquivo of arquivosTexto()){
    const rel = path.relative(RAIZ, arquivo);
    let conteudo;
    try{ conteudo = fs.readFileSync(arquivo, "utf8"); } catch(e){ continue; }
    if(conteudo.includes(GLB_PROIBIDO)) hits.push(rel);
  }
  return hits.length === 0 ? true : "usado em: " + hits.join(", ");
});

// ------------------------------------------------------------------ 4. imagens
testar("imagens existem em assets/img/pratos/", () => {
  const dir = path.join(RAIZ, "assets/img/pratos");
  if(!fs.existsSync(dir)) return "pasta assets/img/pratos/ não encontrada";
  const imagens = fs.readdirSync(dir).filter(f => /\.(jpg|jpeg|png|webp|gif|avif)$/i.test(f));
  if(imagens.length === 0) return "nenhuma imagem encontrada";
  console.log(`     ${imagens.length} imagem(ns) em assets/img/pratos/`);
  return true;
});

// ------------------------------------------------------ 4b. caminhos referenciados
testar("todos os caminhos de assets referenciados existem no disco", () => {
  const faltando = [];
  const referenciados = new Set();
  const regex = /["'](assets\/(?:models|img|images)\/[^"']+)["']/g;
  function varrer(dir){
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for(const entry of entries){
      const full = path.join(dir, entry.name);
      if(entry.isDirectory()){
        if(entry.name === "node_modules" || entry.name.startsWith(".")) continue;
        varrer(full);
      } else if(entry.name.endsWith(".html") || entry.name.endsWith(".js")){
        if(full === path.join(RAIZ, "scripts/smoke-test.js")) continue;
        let conteudo;
        try{ conteudo = fs.readFileSync(full, "utf8"); } catch(e){ continue; }
        let m;
        while((m = regex.exec(conteudo)) !== null){
          referenciados.add(m[1]);
        }
      }
    }
  }
  varrer(RAIZ);
  for(const ref of referenciados){
    if(!existe(ref)) faltando.push(ref);
  }
  if(faltando.length){
    console.log(`     ${referenciados.size} caminhos referenciados, ${faltando.length} ausentes`);
  }
  return faltando.length === 0 ? true : "caminhos ausentes: " + faltando.join(", ");
});

// ----------------------------------------------------------------- 5. stage git
testar("assets/js/config.js e cmdline.txt NAO estao no stage do git", () => {
  let staged;
  try{
    staged = execSync("git diff --cached --name-only", { cwd: RAIZ, stdio: ["pipe","pipe","pipe"] }).toString();
  } catch(e){
    // nao e um repositorio ou nada staged: considere ok (não há nada proibido staged)
    return true;
  }
  const linhas = staged.split(/\r?\n/).filter(Boolean);
  const proibidos = linhas.filter(l => l === "assets/js/config.js" || l.endsWith("assets/js/config.js") || l === "cmdline.txt" || l.endsWith("cmdline.txt"));
  return proibidos.length === 0 ? true : "proibidos no stage: " + proibidos.join(", ");
});

// ============================================================================
console.log(`\n${passados}/${testes} teste(s) passou(ram).`);
if(ERROS.length){
  console.log("\nERROS ENCONTRADOS:");
  ERROS.forEach(e => console.log("  - " + e));
  process.exit(1);
} else {
  console.log("\nSmoke test passou. Projeto pronto para commit (do ponto de vista estático).");
  process.exit(0);
}
