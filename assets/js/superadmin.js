/* ========================================================================
   SUPER-ADMIN — lógica de negócio (extraída de super-admin.html)
   Gestão centralizada de clientes enterprise da SaaS Cardápio Petry 3D.
   ======================================================================== */

/* ---------- estado ---------- */
let restaurantes = [];
const CHAVE_LISTA = "petry3d_superadmin_restaurantes";
let editandoId = null;
let filtroAtivo = ""; // texto de busca/filtro (nome, slug ou status)
let secaoAtual = "visao";

/* ---------- cardápios modelo (nichos) ---------- */
const PRATOS_MODELO = {
  bistro: [
    { id: 1, cat: "destaques", nome: "Moqueca de Peixe", preco: "R$ 68,00", tag: "mais-pedido", has3d: true, glb: "assets/models/prato.glb", dieta: "sem-lactose", descricao: "Peixe fresco com leite de coco, dendê e farofa de banana. Acompanha arroz e pirão.", dimensao: "Prato 27 cm", imagem: "" },
    { id: 2, cat: "pratos", nome: "Salmão Grelhado", preco: "R$ 54,00", tag: "", has3d: true, glb: "assets/models/prato.glb", dieta: "sem-lactose", descricao: "Salmão ao molho de maracujá com legumes grelhados e arroz branco.", dimensao: "Prato 26 cm", imagem: "" },
    { id: 3, cat: "pratos", nome: "Risoto de Frutos do Mar", preco: "R$ 62,00", tag: "", has3d: true, glb: "assets/models/prato.glb", dieta: "contem-gluten", descricao: "Arbóreo com camarão, lula e mexilhões ao molho de bisque.", dimensao: "Prato 27 cm", imagem: "" },
    { id: 4, cat: "pratos", nome: "Polvo à Lagareiro", preco: "R$ 74,00", tag: "", has3d: true, glb: "assets/models/prato.glb", dieta: "sem-lactose", descricao: "Polvo ao forno com batata a murro, alho, azeite e coentro.", dimensao: "Prato 28 cm", imagem: "" },
    { id: 5, cat: "sobremesas", nome: "Petit Gateau de Chocolate", preco: "R$ 22,00", tag: "", has3d: false, glb: "", dieta: "contem-gluten", descricao: "Bolo quente com centro cremoso, servido com sorvete de creme.", dimensao: "Porção 120 ml", imagem: "" }
  ],
  burger: [
    { id: 1, cat: "lanches", nome: "X-Bacon", preco: "R$ 28,00", tag: "", has3d: true, glb: "assets/models/ham__cheese_sandwich.glb", dieta: "contem-gluten", descricao: "Carne 150g, queijo prato, bacon crocante e molho especial.", dimensao: "Lanche 14 cm", imagem: "" },
    { id: 2, cat: "lanches", nome: "X-Tudo", preco: "R$ 34,00", tag: "mais-pedido", has3d: true, glb: "assets/models/ham__cheese_sandwich.glb", dieta: "contem-gluten", descricao: "Carne 150g, queijo, presunto, ovo, bacon, alface, tomate e maionese.", dimensao: "Lanche 16 cm", imagem: "" },
    { id: 3, cat: "pizzas", nome: "Pizza Margherita", preco: "R$ 42,00", tag: "novo", has3d: true, glb: "assets/models/prato.glb", dieta: "vegetariano", descricao: "Molho de tomate, muçarela de búfala e manjericão fresco. Forno a lenha.", dimensao: "Diâmetro 30 cm", imagem: "" },
    { id: 4, cat: "pizzas", nome: "Pizza Calabresa", preco: "R$ 44,00", tag: "", has3d: false, glb: "", dieta: "contem-gluten", descricao: "Calabresa, cebola e queijo mussarela. Forno a lenha.", dimensao: "Diâmetro 30 cm", imagem: "" },
    { id: 5, cat: "pizzas", nome: "Pizza Quatro Queijos", preco: "R$ 48,00", tag: "", has3d: false, glb: "", dieta: "vegetariano", descricao: "Mussarela, gorgonzola, parmesão e catupiry. Forno a lenha.", dimensao: "Diâmetro 30 cm", imagem: "" },
    { id: 6, cat: "bebidas", nome: "Refrigerante Lata", preco: "R$ 6,00", tag: "", has3d: false, glb: "", dieta: "vegano", descricao: "Lata 350 ml gelada.", dimensao: "Lata 350 ml", imagem: "" }
  ],
  sushi: [
    { id: 1, cat: "destaques", nome: "Sashimi Misto", preco: "R$ 58,00", tag: "mais-pedido", has3d: true, glb: "assets/models/prato.glb", dieta: "sem-lactose", descricao: "Seleção de peixes frescos crus em lâminas, com shoyo e gengibre.", dimensao: "Prato 24 cm", imagem: "" },
    { id: 2, cat: "pratos", nome: "Combo Sushi 12 peças", preco: "R$ 42,00", tag: "", has3d: true, glb: "assets/models/extra_chocolate_marshmallow_cupcake.glb", dieta: "", descricao: "Sushi de salmão, atum e camarão com shoyo.", dimensao: "Porção 12 peças", imagem: "" },
    { id: 3, cat: "pratos", nome: "Hot Roll", preco: "R$ 34,00", tag: "", has3d: false, glb: "", dieta: "contem-gluten", descricao: "Salmão, cream cheese e pepino empanado, ao molho tarê.", dimensao: "Porção 8 peças", imagem: "" },
    { id: 4, cat: "pratos", nome: "Temaki de Salmão", preco: "R$ 26,00", tag: "", has3d: false, glb: "", dieta: "", descricao: "Cone de alga com arroz, salmão e cream cheese.", dimensao: "Unidade", imagem: "" },
    { id: 5, cat: "pratos", nome: "Lamen Tonkotsu", preco: "R$ 38,00", tag: "", has3d: false, glb: "", dieta: "contem-gluten", descricao: "Caldo de suíno por 12h, macarrão, ovo, cebolinha e nori.", dimensao: "Tigela 900 ml", imagem: "" }
  ]
};

/* ---------- toast ---------- */
function mostrarToast(texto, tipo = "info"){
  let t = document.getElementById("toast-sa");
  if(!t){
    t = document.createElement("div");
    t.id = "toast-sa";
    Object.assign(t.style, {
      position:"fixed", top:"24px", right:"24px", zIndex:"1100",
      display:"flex", flexDirection:"column", gap:"10px", pointerEvents:"none"
    });
    document.body.appendChild(t);
  }
  const icone = tipo === "sucesso" ? "✓" : tipo === "erro" ? "✕" : "ℹ";
  const el = document.createElement("div");
  el.className = `toast-admin ${tipo}`;
  el.innerHTML = `<span class="icone">${icone}</span><span class="msg">${escapeHtml(texto)}</span>`;
  t.appendChild(el);
  requestAnimationFrame(() => el.classList.add("mostrar"));
  setTimeout(() => {
    el.classList.remove("mostrar");
    setTimeout(() => el.remove(), 500);
  }, 3000);
}

/* ---------- auth gate ---------- */
// Tipo de erro de acesso do Super Admin, para mostrar ao usuario com clareza:
// "nao-logado" -> nao ha sessao (redireciona ao login)
// "sem-permissao" -> esta logado, mas nao e super admin (RLS/tabela superadmins)
// "rpc-ausente" -> a funcao is_superadmin() nao existe no banco
window.SA_ERRO_ACESSO = null;

async function iniciarSuperAdmin(){
  await supabaseClient.init();
  const sb = supabaseClient.cliente();
  const { data: { session }, error } = await sb.auth.getSession();
  if (error || !session) {
    window.SA_ERRO_ACESSO = { tipo: "nao-logado" };
    localStorage.removeItem("petry3d_login_sessao");
    localStorage.removeItem("petry3d_login_expira");
    location.replace("admin-login.html?sa=1");
    return;
  }
  window.SA_USUARIO = { id: session.user.id, email: session.user.email };
  let ehSuper = false;
  let rpcErro = null;
  let rpcAusente = false;
  try {
    const { data: eh, error: rpcErr } = await sb.rpc("is_superadmin");
    ehSuper = !rpcErr && eh === true;
    rpcErro = rpcErr;
  } catch (e) {
    rpcErro = e;
    const msg = String(e.message || e);
    // Postgres 42883 / PostgREST PGRST205: funcao nao encontrada
    rpcAusente = /function|does not exist|PGRST205|42883|is_superadmin/i.test(msg);
    console.warn("[SuperAdmin] RPC is_superadmin indisponível:", e.message);
    console.info("[SuperAdmin] Dica: rode o script sql/supabase_unlock.sql no SQL Editor do Supabase para criar a tabela public.superadmins e a função is_superadmin().");
  }
  // Fallback: se o RPC nao existir (BD não configurado), valida por e-mail do dono da SaaS.
  if(!ehSuper && window.SA_USUARIO && window.SA_USUARIO.email){
    ehSuper = window.SA_USUARIO.email.toLowerCase() === (window.SUPER_ADMIN_EMAIL || "").toLowerCase();
    if(ehSuper && rpcAusente) console.info("[SuperAdmin] Acesso liberado por correspondência de e-mail (RPC indisponível).");
  }
  window.EH_SUPER_ADMIN = ehSuper;

  const gate = document.getElementById("gate-negado");
  const app = document.getElementById("app");
  const badge = document.getElementById("sa-usuario-badge");
  if (badge) badge.textContent = window.SA_USUARIO.email || "—";
  const motivo = document.getElementById("gate-motivo");

  if (!ehSuper) {
    gate.style.display = "flex";
    app.style.display = "none";
    if (motivo) {
      const email = window.SA_USUARIO ? window.SA_USUARIO.email : "—";
      if (rpcAusente) {
        window.SA_ERRO_ACESSO = { tipo: "rpc-ausente", email };
        motivo.innerHTML = "<b>Função is_superadmin() não encontrada no banco de dados.</b><br>" +
          "O Super Admin exige a tabela <code>public.superadmins</code> e a função RPC <code>is_superadmin()</code>.<br>" +
          "Rode o script <b>sql/supabase_unlock.sql</b> no SQL Editor do Supabase e tente novamente.";
      } else {
        window.SA_ERRO_ACESSO = { tipo: "sem-permissao", email };
        motivo.innerHTML = "Você está logado como <b>" + escapeHtml(email) + "</b>, mas esta conta não tem permissão de Super Admin.<br>" +
          "Somente o dono da SaaS (<b>" + escapeHtml(window.SUPER_ADMIN_EMAIL || "") + "</b>) acessa este painel.<br>" +
          "Se for o dono, cadastre este e-mail em <code>public.superadmins</code> (ativo = true) ou rode o script <b>sql/supabase_unlock.sql</b>.";
      }
    }
    return;
  }
  window.SA_ERRO_ACESSO = null;
  gate.style.display = "none";
  app.style.display = "flex";
  vincularNav();
  iniciarPainel();
}

async function sairSuperAdmin(){
  const sb = supabaseClient.disponivel() ? supabaseClient.cliente() : null;
  if (sb) {
    try { await sb.auth.signOut(); } catch (e) {}
  }
  localStorage.removeItem("petry3d_login_sessao");
  localStorage.removeItem("petry3d_login_expira");
  window.EH_SUPER_ADMIN = false;
  window.SA_USUARIO = null;
  document.getElementById("app").style.display = "none";
  document.getElementById("gate-negado").style.display = "flex";
  location.replace("admin-login.html");
}

/* ---------- restaurantes ---------- */
async function iniciarPainel(){
  await carregarRestaurantes();
}

async function carregarRestaurantes(){
  let lista = null;
  if (supabaseClient.disponivel()) {
    try {
      lista = await supabaseClient.restaurante.listar();
    } catch (e) {
      console.warn("[SuperAdmin] listar falhou:", e.message);
    }
  }
  if (!Array.isArray(lista)) {
    lista = JSON.parse(localStorage.getItem(CHAVE_LISTA) || "[]");
  }
  restaurantes = lista.map(normalizarRestaurante);
  renderVisao();
  renderListaSecao();
}

function normalizarRestaurante(r){
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const venc = r.data_vencimento ? new Date(r.data_vencimento) : null;
  const statusBanco = r.status_assinatura ?? r.status;
  let status = statusBanco || (r.ativo !== false ? "ativo" : "suspenso");
  if (status === "trial" && venc && venc < hoje) status = "inadimplente";
  return {
    id: r.id || Date.now(),
    slug: String(r.slug || "").trim(),
    nome: String(r.nome || "Restaurante sem nome").trim(),
    telefone: String(r.telefone || "").trim(),
    pix: String(r.pix || "").trim(),
    emailDono: String(r.emailDono || r.email_dono || "").trim(),
    dominio: String(r.dominio_customizado || "").trim(),
    tema: String(r.tema || "escuro"),
    status,
    ativo: r.ativo !== false,
    dataVencimento: r.data_vencimento ?? (r.dataVencimento || null),
    valor: Number(r.valor_mensalidade ?? (r.valor || 0)) || 0,
    owner_id: r.owner_id || null,
    created_at: r.created_at || new Date().toISOString()
  };
}

function formatarData(iso){
  if (!iso) return "—";
  try { return new Date(iso).toLocaleDateString("pt-BR"); } catch (e) { return "—"; }
}
function formatarMoeda(v){
  try { return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); }
  catch (e) { return "R$ 0,00"; }
}
function chipClass(status){
  switch (status) {
    case "trial": return "chip-trial";
    case "ativo": return "chip-ativo-sa";
    case "inadimplente": return "chip-inadimplente";
    case "suspenso": return "chip-suspenso";
    default: return "chip-nenhum";
  }
}
function chipLabel(status){
  switch (status) {
    case "trial": return "Trial";
    case "ativo": return "Ativo";
    case "inadimplente": return "Inadimplente";
    case "suspenso": return "Suspenso";
    default: return "—";
  }
}

/* ---------- helpers: trial, senha, kit de acesso ---------- */
function diasRestantesTrial(r){
  if(r.status !== "trial" || !r.dataVencimento) return 0;
  const hoje = new Date(); hoje.setHours(0,0,0,0);
  const venc = new Date(r.dataVencimento); venc.setHours(0,0,0,0);
  return Math.max(0, Math.ceil((venc - hoje)/(1000*60*60*24)));
}
function gerarSenhaForte(len=12){
  const chars="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
  let s=""; for(let i=0;i<len;i++) s+=chars.charAt(Math.floor(Math.random()*chars.length));
  return s;
}
function preencherSenhaForte(){
  const el = document.getElementById("sa-senha") || document.getElementById("sa-ed-senha");
  if(el){ el.value = gerarSenhaForte(); mostrarToast("Senha forte gerada", "info"); }
}
function copiarKitAcesso(r){
  const kit = [
    "🍽️ Cardápio Petry 3D — Kit de acesso",
    "",
    "Restaurante: " + r.nome,
    "Slug: " + r.slug,
    "Cardápio público: index.html?r=" + r.slug,
    "Painel admin: admin.html?r=" + r.slug,
    "E-mail do dono: " + (r.emailDono||"—"),
    "Senha: definida no cadastro do dono",
    "",
    "Acesse o painel admin para gerenciar cardápio, mesas, comandas e pedidos."
  ].join("\n");
  navigator.clipboard.writeText(kit).then(()=>mostrarToast("Kit de acesso copiado! Cole no WhatsApp do dono.", "sucesso"))
  .catch(()=>mostrarToast("Não foi possível copiar o kit", "erro"));
}

/* ---------- diagnóstico de saúde do sistema (SuperAdmin) ---------- */
async function executarDiagnosticoSA(){
  const statusEl = document.getElementById("sa-diagnostico-status");
  const detalheEl = document.getElementById("sa-diagnostico-detalhe");
  if(!statusEl || !detalheEl) return;
  statusEl.textContent = "Executando...";
  statusEl.style.color = "var(--sa-trial)";
  detalheEl.innerHTML = "";

  const sb = typeof supabaseClient.disponivel === "function" && supabaseClient.disponivel()
    ? supabaseClient.cliente() : null;
  if(!sb){
    renderDiagnostico([
      { nome: "Conexão Supabase", ok: false, erro: "Supabase não disponível (config.js não carregado ou sem credenciais)." },
    ]);
    return;
  }

  const testes = [
    { nome: "Conexão Supabase", fn: async () => {
      if(!sb) throw new Error("Supabase indisponível");
      const { error } = await sb.from("restaurante").select("id").limit(1);
      if(error) throw error;
    }},
    { nome: "RPC is_superadmin()", fn: async () => {
      if(!sb) throw new Error("Supabase indisponível");
      const { data, error } = await sb.rpc("is_superadmin");
      if(error) throw error;
      if(data !== true) throw new Error("RPC is_superadmin() não retornou true.");
    }},
    { nome: "Leitura (RLS+GRANT): restaurante", fn: async () => {
      if(!sb) throw new Error("Supabase indisponível");
      const { error } = await sb.from("restaurante").select("id").limit(1);
      if(error) throw error;
    }},
    { nome: "Leitura (RLS+GRANT): comandas", fn: async () => {
      if(!sb) throw new Error("Supabase indisponível");
      const { error } = await sb.from("comandas").select("id").limit(1);
      if(error) throw error;
    }},
    { nome: "Leitura (RLS+GRANT): pedidos", fn: async () => {
      if(!sb) throw new Error("Supabase indisponível");
      const { error } = await sb.from("pedidos").select("id").limit(1);
      if(error) throw error;
    }},
    { nome: "Leitura (RLS+GRANT): chamados_garcom", fn: async () => {
      if(!sb) throw new Error("Supabase indisponível");
      const { error } = await sb.from("chamados_garcom").select("id").limit(1);
      if(error) throw error;
    }},
    { nome: "Acesso Storage/buckets", fn: async () => {
      if(!sb) throw new Error("Supabase indisponível");
      const { data, error } = await sb.storage.listBuckets();
      if(error) throw error;
    }}
  ];

  const resultados = [];
  let todosOk = true;
  for (const t of testes) {
    try {
      await t.fn();
      resultados.push({ nome: t.nome, ok: true });
    } catch (e) {
      todosOk = false;
      resultados.push({ nome: t.nome, ok: false, erro: e.message });
    }
  }
  renderDiagnostico(resultados, todosOk);
}

function renderDiagnostico(resultados, todosOk){
  const statusEl = document.getElementById("sa-diagnostico-status");
  const detalheEl = document.getElementById("sa-diagnostico-detalhe");
  if(!statusEl || !detalheEl) return;

  const linhas = resultados.map(r => {
    const ok = r.ok;
    const cor = ok ? "var(--success-admin)" : "var(--sa-suspenso)";
    const icone = ok ? "✓" : "⚠";
    const msg = ok ? "OK" : "Atenção: " + (r.erro || "falhou");
    return `<div style="margin:4px 0; display:flex; align-items:center; gap:8px;">
      <span style="color:${cor}; font-weight:800;">${icone}</span>
      <span style="color:var(--text-admin);">${escapeHtml(r.nome)}:</span>
      <span style="color:${cor}; font-weight:700;">${escapeHtml(msg)}</span>
    </div>`;
  }).join("");

  let resumo = "";
  if (todosOk) {
    resumo = "Todos os testes passaram — sistema saudável.";
    statusEl.textContent = "Sistema saudável";
    statusEl.style.color = "var(--success-admin)";
  } else {
    resumo = "Atenção: falhas detectadas no diagnóstico.";
    statusEl.textContent = "Atenção — falhas detectadas";
    statusEl.style.color = "var(--sa-suspenso)";
    resumo += " <b>Dica:</b> se houver falhas de conexão, RPC, leitura (RLS/GRANT) ou Storage, rode o script <b>sql/supabase_unlock.sql</b> no SQL Editor do Supabase e repita o diagnóstico.";
  }
  detalheEl.innerHTML = linhas + "<div style='margin-top:8px; padding-top:8px; border-top:1px solid var(--glass-border-admin); font-size:12px;'>" + resumo + "</div>";
}

/* ---------- busca/filtro ---------- */
function limparBuscaSA(){
  const el = document.getElementById("sa-busca");
  if (el) el.value = "";
  aplicarFiltro();
}

function aplicarFiltro(texto){
  if (texto === undefined) {
    const el = document.getElementById("sa-busca");
    texto = el ? el.value : "";
  }
  filtroAtivo = (texto || "").trim().toLowerCase();
  renderListaSecao();
}

function restaurantesFiltrados(){
  if (!filtroAtivo) return restaurantes;
  return restaurantes.filter(r => {
    const nome = String(r.nome || "").toLowerCase();
    const slug = String(r.slug || "").toLowerCase();
    const status = String(r.status || "").toLowerCase();
    return nome.includes(filtroAtivo) || slug.includes(filtroAtivo) || status.includes(filtroAtivo);
  });
}

function renderVisao(){
  const lista = restaurantesFiltrados();
  const total = lista.length;
  const trial = lista.filter(r => r.status === "trial").length;
  const inad = lista.filter(r => r.status === "inadimplente").length;
  const susp = lista.filter(r => r.status === "suspenso").length;
  const ativosPagos = lista.filter(r => r.status === "ativo");
  const mrr = ativosPagos.reduce((acc, r) => acc + r.valor, 0);
  document.getElementById("sa-total").textContent = total;
  document.getElementById("sa-trial").textContent = trial;
  document.getElementById("sa-inadimplentes").textContent = inad;
  document.getElementById("sa-suspensos").textContent = susp;
  document.getElementById("sa-mrr").textContent = formatarMoeda(mrr);
  document.getElementById("sa-ativos-pagos").textContent = ativosPagos.length;

  // Alertas: trials vencendo (<= 7 dias) e inadimplentes
  const alertasEl = document.getElementById("sa-alertas");
  if(alertasEl){
    const vencendo = restaurantesFiltrados().filter(r => r.status === "trial" && diasRestantesTrial(r) <= 7 && diasRestantesTrial(r) > 0);
    const expirados = restaurantesFiltrados().filter(r => r.status === "trial" && diasRestantesTrial(r) === 0);
    const partes = [];
    if(vencendo.length) partes.push("⚠ " + vencendo.length + " trial(es) vencendo em " + vencendo.map(r=>diasRestantesTrial(r)+"d ("+escapeHtml(r.nome)+")").join(", "));
    if(expirados.length) partes.push("𔒃 " + expirados.length + " trial(es) expirado(s): " + expirados.map(r=>escapeHtml(r.nome)).join(", "));
    if(inad) partes.push("𒑘 " + inad + " inadimplente(s)");
    alertasEl.textContent = partes.length ? partes.join(" · ") : "Sem alertas pendentes.";
    alertasEl.style.color = partes.length ? "var(--sa-inadimplente)" : "var(--muted-admin)";
    alertasEl.style.fontWeight = partes.length ? "700" : "400";
  }
}

/* ---------- botões de status por linha (tabela Restaurantes) ---------- */
function acaoButtonsHTML(r){
  const id = r.id;
  const botoes = [];
  if (r.status === "trial") {
    botoes.push(`<button class="btn-sm" style="color:var(--success-admin);" onclick="acaoRapida(${id},'ativo')" title="Ativar por 30 dias">Ativo +30d</button>`);
    botoes.push(`<button class="btn-sm" style="color:var(--sa-suspenso);" onclick="acaoRapida(${id},'suspenso')" title="Suspender restaurante">Suspender</button>`);
  } else if (r.status === "ativo") {
    botoes.push(`<button class="btn-sm" style="color:var(--sa-inadimplente);" onclick="acaoRapida(${id},'inadimplente')" title="Marcar como inadimplente">Inadimplente</button>`);
    botoes.push(`<button class="btn-sm" style="color:var(--sa-suspenso);" onclick="acaoRapida(${id},'suspenso')" title="Suspender restaurante">Suspender</button>`);
    botoes.push(`<button class="btn-sm" style="color:var(--sa-trial);" onclick="acaoRapida(${id},'trial')" title="Definir trial (7 dias)">Trial</button>`);
  } else {
    botoes.push(`<button class="btn-sm" style="color:var(--success-admin);" onclick="acaoRapida(${id},'ativo')" title="Reativar por 30 dias">Ativo +30d</button>`);
    botoes.push(`<button class="btn-sm" style="color:var(--sa-trial);" onclick="acaoRapida(${id},'trial')" title="Definir trial (7 dias)">Trial</button>`);
  }
  return botoes.join("");
}

function renderListaSecao(){
  const tbody = document.getElementById("tbody-restaurantes");
  const vazio = document.getElementById("vazio-restaurantes");
  if (!tbody) return;
  const lista = restaurantesFiltrados();
  if (lista.length === 0) {
    tbody.innerHTML = "";
    vazio.style.display = "block";
    return;
  }
  vazio.style.display = "none";
  tbody.innerHTML = lista.map(r => {
    const dominioLink = r.dominio
      ? `<a href="https://${escapeHtml(r.dominio)}" target="_blank" class="acao" title="Abrir domínio">${escapeHtml(r.dominio)}</a>`
      : `<span class="acao" style="color:var(--muted-admin);">—</span>`;
    return `
      <tr>
        <td data-label="Nome" style="font-weight:700; color:var(--text-admin);">${escapeHtml(r.nome)}</td>
        <td data-label="Slug" style="font-family:'Courier New',Courier,monospace; font-size:12px; color:var(--muted-admin);">${escapeHtml(r.slug)}</td>
        <td data-label="Domínio" style="font-size:12px; color:var(--text-admin);">${dominioLink}</td>
        <td data-label="Status"><span class="tag-chip ${chipClass(r.status)}">${chipLabel(r.status)}</span></td>
        <td data-label="Vencimento" style="font-size:12px; color:var(--muted-admin);">
          ${formatarData(r.dataVencimento)}
          ${r.status === "trial" ? "<br><span style='font-size:10px; color:var(--sa-trial); font-weight:800;'>Trial: " + diasRestantesTrial(r) + " dia(s)</span>" : ""}
        </td>
        <td data-label="Valor mensal" style="font-size:12px; font-variant-numeric:tabular-nums; color:var(--text-admin);">${formatarMoeda(r.valor)}</td>
        <td data-label="MRR contrib." style="font-size:12px; font-variant-numeric:tabular-nums; color:var(--muted-admin);">${r.status === "ativo" ? formatarMoeda(r.valor) : "—"}</td>
        <td data-label="Ações" style="text-align:right; vertical-align: middle;">
          <div class="sa-acoes">
            <div class="sa-acoes-linha">
              <a href="index.html?r=${encodeURIComponent(r.slug)}" target="_blank" rel="noopener noreferrer" class="acao" title="Abrir cardápio público">Cardápio</a>
              <a href="admin.html?r=${encodeURIComponent(r.slug)}" target="_blank" rel="noopener noreferrer" class="acao" title="Abrir painel do restaurante">Admin</a>
              <span class="acao" onclick="abrirModalEditar(${r.id})" title="Editar configurações">⚙ Editar</span>
              <button class="acao sa-excluir" onclick="excluirRestaurante(${r.id})" title="Excluir restaurante">🗑️ Excluir</button>
            </div>
            <div class="sa-acoes-linha">
              <span class="sa-status"><strong>Status:</strong> ${chipLabel(r.status)}</span>
              ${acaoButtonsHTML(r)}
            </div>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

/* ---------- financeiro ---------- */
function renderFinanceiro(){
  const lista = restaurantesFiltrados();
  const ativosPagos = lista.filter(r => r.status === "ativo");
  const mrr = ativosPagos.reduce((acc, r) => acc + r.valor, 0);
  const trial = lista.filter(r => r.status === "trial").length;
  const mrrPotencial = trial ? lista.filter(r => r.status === "trial").reduce((acc, r) => acc + r.valor, 0) : 0;
  const inad = lista.filter(r => r.status === "inadimplente").length;
  const susp = lista.filter(r => r.status === "suspenso").length;

  const elMRR = document.getElementById("fin-mrr");
  if (elMRR) elMRR.textContent = formatarMoeda(mrr);
  const elPot = document.getElementById("fin-mrr-potencial");
  if (elPot) elPot.textContent = formatarMoeda(mrrPotencial);
  const elTotal = document.getElementById("fin-total");
  if (elTotal) elTotal.textContent = lista.length;
  const elIS = document.getElementById("fin-inad-susp");
  if (elIS) elIS.textContent = (inad + susp) || "0";

  const tbody = document.getElementById("tbody-financeiro");
  if(!tbody) return;
  tbody.innerHTML = lista.map(r => {
    const telefone = r.telefone ? encodeURIComponent(r.telefone.replace(/\D/g,"")) : "";
    const msg = encodeURIComponent("Olá " + escapeHtml(r.nome) + "! Seu plano do Cardápio Petry 3D está pendente. Regularize para continuar usando o cardápio e o PDV. Obrigado!");
    const waUrl = telefone ? ("https://wa.me/"+telefone+"?text="+msg) : "#";
    return `
    <tr>
      <td data-label="Nome" style="font-weight:700; color:var(--text-admin);">${escapeHtml(r.nome)}</td>
      <td data-label="Vencimento" style="font-size:12px; color:var(--muted-admin);">${r.status}</td>
      <td data-label="Valor mensal" style="font-size:12px; font-variant-numeric:tabular-nums; color:var(--text-admin);">${formatarMoeda(r.valor)}</td>
      <td data-label="Status"><span class="tag-chip ${chipClass(r.status)}">${chipLabel(r.status)}</span></td>
      <td data-label="Vencimento" style="font-size:12px; color:var(--muted-admin);">${formatarData(r.dataVencimento)}</td>
      <td data-label="Ações" style="text-align:right;">
        ${telefone ? `<a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="acao sa-wa" title="Cobrar via WhatsApp">💬 Cobrar</a>` : `<span class="acao" style="color:var(--muted-admin);">—</span>`}
      </td>
    </tr>
  `;
  }).join("");
}

/* ---------- white-label / temas ---------- */
function renderWhitelabel(){
  const temaSalvo = localStorage.getItem("petry3d_wl_tema") || "escuro";
  const dominioSalvo = localStorage.getItem("petry3d_wl_dominio") || "";
  const elTema = document.getElementById("wl-tema-padrao");
  const elDom = document.getElementById("wl-dominio-padrao");
  if (elDom) elDom.value = dominioSalvo;

  const previewAtivo = localStorage.getItem("petry3d_wl_preview") || "";

  // Lista de temas disponíveis em assets/css/themes/
  const temas = [
    { arquivo: "escuro",        nome: "Escuro (Dark & Gold)", desc: "Padrão da plataforma. Fundo profundo com brilho dourado." },
    { arquivo: "bistro-dourado", nome: "Bistro Dourado", desc: "Ouro quente, âmbar e fundo escuro profundo." },
    { arquivo: "burger-ember",  nome: "Burger Ember", desc: "Brasa laranja e ouro quente (Dark & Gold)." },
    { arquivo: "sushi-obsidian",nome: "Sushi Obsidian", desc: "Obsidiana escura, verde esmeralda e azul profundo." }
  ];
  if (elTema) {
    elTema.innerHTML = temas.map(t =>
      `<option value="${escapeHtml(t.arquivo)}" ${t.arquivo === temaSalvo ? "selected" : ""}>${escapeHtml(t.nome)}</option>`
    ).join("");
    elTema.value = temaSalvo;
  }
  const listaEl = document.getElementById("wl-lista-temas");
  if(listaEl){
    listaEl.innerHTML = temas.map(t => {
      const selecionado = (t.arquivo === temaSalvo || t.arquivo === previewAtivo);
      const cls = selecionado ? "wl-tema-selecionado" : "";
      const estiloBtn = selecionado ? "background:var(--gold-admin); color:#040404;" : "";
      if (t.arquivo === "escuro") {
        return `
        <div class="${cls}" style="display:flex; align-items:center; gap:12px; padding:10px 14px; border:1px solid var(--border-admin); border-radius:12px; background:var(--surface-admin); margin-bottom:8px;">
          <div style="flex:1;">
            <div style="font-weight:800; color:var(--text-admin);">${escapeHtml(t.nome)}</div>
            <div style="font-size:11px; color:var(--muted-admin);">${escapeHtml(t.desc)}</div>
            <div style="font-size:11px; font-family:'Courier New',Courier,monospace; color:var(--gold-admin); margin-top:4px;">assets/css/design-tokens.css (padrão)</div>
          </div>
          <button class="btn btn-sm btn-outline" onclick="copiarTexto('assets/css/design-tokens.css')" style="font-size:11px; padding:6px 10px;">Copiar caminho</button>
          <button class="btn btn-sm" style="font-size:11px; padding:6px 10px; ${estiloBtn}" onclick="aplicarTemaPreview('escuro')">Aplicar preview</button>
        </div>`;
      }
      return `
      <div class="${cls}" style="display:flex; align-items:center; gap:12px; padding:10px 14px; border:1px solid var(--border-admin); border-radius:12px; background:var(--surface-admin); margin-bottom:8px;">
        <div style="flex:1;">
          <div style="font-weight:800; color:var(--text-admin);">${escapeHtml(t.nome)}</div>
          <div style="font-size:11px; color:var(--muted-admin);">${escapeHtml(t.desc)}</div>
          <div style="font-size:11px; font-family:'Courier New',Courier,monospace; color:var(--gold-admin); margin-top:4px;">assets/css/themes/${t.arquivo}.css</div>
        </div>
        <button class="btn btn-sm btn-outline" onclick="copiarTexto('assets/css/themes/${t.arquivo}.css')" style="font-size:11px; padding:6px 10px;">Copiar caminho</button>
        <button class="btn btn-sm" style="font-size:11px; padding:6px 10px; ${estiloBtn}" onclick="aplicarTemaPreview('${t.arquivo}')">Aplicar preview</button>
      </div>`;
    }).join("");
  }

  // Instrução CNAME / DNS para domínios customizados
  const dnsEl = document.getElementById("wl-dns-instrucao");
  if(dnsEl){
    dnsEl.innerHTML = `
      <div style="padding:14px 18px; border:1px solid var(--border-admin); border-radius:12px; background:var(--surface-admin); margin-top:14px;">
        <div style="display:flex; align-items:flex-start; gap:10px;">
          <div style="flex:1;">
            <div style="font-weight:800; color:var(--gold-admin); margin-bottom:6px;">🔗 Domínio customizado (CNAME / DNS)</div>
            <div style="font-size:12px; color:var(--muted-admin); line-height:1.6; margin-bottom:8px;">
              Para whitelabel de um restaurante, crie um registro <b>CNAME</b> no DNS do domínio do cliente (ex: <code>cardapio.seumarca.com.br</code>) apontando para o endereço alvo da plataforma (ex: <code>seu-app.vercel.app</code> ou o domínio do GitHub Pages).
            </div>
            <div style="font-size:12px; color:var(--muted-admin); line-height:1.6;">
              Depois, informe o domínio no cadastro/edição do restaurante (campo "Domínio customizado") e salve. O cardápio público será servido sob esse domínio com o tema selecionado.
            </div>
          </div>
          <button class="btn btn-sm btn-outline" onclick="copiarInstrucaoDNS()" style="flex-shrink:0; font-size:11px; padding:8px 14px; white-space:nowrap;">Copiar instrução CNAME</button>
        </div>
        <div style="margin-top:10px; display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <div style="font-size:12px; color:var(--muted-admin);">Domínio padrão vinculado: <strong style="color:var(--text-admin);">${escapeHtml(dominioSalvo || "—")}</strong></div>
        </div>
      </div>`;
  }
}

function salvarWhiteLabel(){
  const elTema = document.getElementById("wl-tema-padrao");
  const elDom = document.getElementById("wl-dominio-padrao");
  const tema = elTema ? (elTema.value || "escuro") : "escuro";
  const dominio = elDom ? elDom.value.trim() : "";
  localStorage.setItem("petry3d_wl_tema", tema);
  localStorage.setItem("petry3d_wl_dominio", dominio || "");
  mostrarToast("Configurações de white-label salvas (tema: " + tema + ")", "sucesso");
}

function copiarTexto(texto){
  navigator.clipboard.writeText(texto).then(()=>mostrarToast("Copiado: "+texto, "sucesso")).catch(()=>mostrarToast("Não foi possível copiar", "erro"));
}

function copiarInstrucaoDNS(){
  const el = document.getElementById("wl-dns-instrucao");
  if (!el) return;
  navigator.clipboard.writeText(el.textContent).then(()=>mostrarToast("Instrução CNAME copiada para a área de transferência", "sucesso"))
  .catch(()=>mostrarToast("Não foi possível copiar a instrução", "erro"));
}

function aplicarTemaPreview(arquivo){
  const link = document.getElementById("wl-preview-link");
  if (arquivo === "escuro") {
    if (link) link.remove();
    localStorage.removeItem("petry3d_wl_preview");
    mostrarToast("Preview: tema padrão Escuro (Dark & Gold)", "info");
  } else {
    const href = "assets/css/themes/" + arquivo + ".css";
    if (link) link.href = href;
    else {
      const l = document.createElement("link");
      l.id = "wl-preview-link";
      l.rel = "stylesheet";
      l.href = href;
      document.head.appendChild(l);
    }
    localStorage.setItem("petry3d_wl_preview", arquivo);
    mostrarToast("Pré-visualizando tema: " + arquivo, "info");
  }
  renderWhitelabel();
}

/* ---------- navegação por abas ---------- */
function abrirSecao(sec){
  secaoAtual = sec;
  document.querySelectorAll("section.section").forEach(s=>s.classList.remove("ativa"));
  const el = document.getElementById("sec-"+sec);
  if(el) el.classList.add("ativa");
  document.querySelectorAll("nav a").forEach(a=>a.classList.remove("ativa"));
  const ativo = document.querySelector(`nav a[data-sec="${sec}"]`);
  if(ativo) ativo.classList.add("ativa");
  const tit = document.getElementById("pagina-titulo");
  if(tit) tit.textContent = sec==="visao" ? "Visão Geral" : sec==="restaurantes" ? "Restaurantes" : sec==="financeiro" ? "Financeiro & Cobrança" : sec==="whitelabel" ? "White-Label & Temas" : sec;
  try {
    if(sec==="visao") renderVisao();
    if(sec==="restaurantes") renderListaSecao();
    if(sec==="financeiro") renderFinanceiro();
    if(sec==="whitelabel") renderWhitelabel();
  } catch(e){
    console.warn("[SuperAdmin] abrirSecao("+sec+") falhou:", e.message);
  }
}
function vincularNav(){
  document.querySelectorAll("aside nav a").forEach(a=>{
    a.addEventListener("click", (e)=>{
      e.preventDefault();
      abrirSecao(a.dataset.sec);
    });
  });
}

function salvarListaLocal(){
  localStorage.setItem(CHAVE_LISTA, JSON.stringify(restaurantes));
}

/* ---------- modal novo ---------- */
function abrirModalNovo(){
  const el = document.getElementById("modal-novo");
  el.style.display = "flex";
  document.getElementById("sa-nome").value = "";
  document.getElementById("sa-slug").value = "";
  document.getElementById("sa-email-dono").value = "";
  document.getElementById("sa-telefone").value = "";
  document.getElementById("sa-pix").value = "";
  document.getElementById("sa-dominio").value = "";
  document.getElementById("sa-status").value = "trial";
  document.getElementById("sa-valor").value = "350";
  document.getElementById("sa-modelo-cardapio").value = "vazio";
}
function fecharModalNovo(){ document.getElementById("modal-novo").style.display = "none"; }

async function cadastrarRestaurante(){
  const nome = document.getElementById("sa-nome").value.trim();
  const slug = document.getElementById("sa-slug").value.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const emailDono = document.getElementById("sa-email-dono").value.trim();
  const telefone = document.getElementById("sa-telefone").value.trim();
  const pix = document.getElementById("sa-pix").value.trim();
  const dominio = document.getElementById("sa-dominio").value.trim();
  const tema = document.getElementById("sa-tema").value;
  const senha = document.getElementById("sa-senha").value.trim();
  const status = document.getElementById("sa-status").value;
  const valor = parseFloat(document.getElementById("sa-valor").value || 0);
  const modeloCardapio = document.getElementById("sa-modelo-cardapio").value;

  if (!nome || !slug) { mostrarToast("Nome e slug são obrigatórios", "erro"); return; }
  if (!/^[a-z0-9-]+$/.test(slug)) { mostrarToast("Slug inválido (use apenas letras, números e hífens)", "erro"); return; }
  if (restaurantes.find(r => r.slug === slug)) { mostrarToast("Este slug já está em uso", "erro"); return; }

  const agora = new Date().toISOString();
  let dataVencimento = null;
  if (status === "trial") {
    const d = new Date(); d.setDate(d.getDate() + 7); dataVencimento = d.toISOString();
  }

  // Cria a conta de acesso do dono no Supabase Auth, quando e-mail e senha são informados.
  let ownerId = null;
  if (emailDono && senha && supabaseClient.disponivel()) {
    try {
      const { data: authData, error: authError } = await supabaseClient.cliente().auth.signUp({
        email: emailDono, password: senha
      });
      if (authError) throw authError;
      if (authData.user) ownerId = authData.user.id;
      mostrarToast(ownerId ? "Conta de acesso do dono criada (confirme o e-mail, se exigido)" : "Conta do dono não criada", "info");
    } catch (e) {
      console.warn("[SuperAdmin] signUp dono falhou:", e.message);
      mostrarToast("Não foi possível criar a conta de autenticação do dono", "erro");
    }
  }

  const pratosIniciais = modeloCardapio !== "vazio" && Array.isArray(PRATOS_MODELO[modeloCardapio])
    ? PRATOS_MODELO[modeloCardapio].map((p, i) => ({ ...p, id: i + 1 }))
    : [];

  const novo = {
    id: Date.now(), slug, nome, telefone, pix, emailDono, dominio, tema, status,
    ativo: status !== "suspenso", dataVencimento, valor, owner_id: ownerId, created_at: agora,
    pratos: pratosIniciais
  };

  if (supabaseClient.disponivel()) {
    try {
      await supabaseClient.restaurante.salvar({
        id: novo.id, slug, nome, telefone, mesa: "", pix, pratos: novo.pratos, owner_id: ownerId,
        dominio_customizado: dominio || null, tema,
        status_assinatura: status,
        data_vencimento: dataVencimento,
        valor_mensalidade: valor,
        ativo: novo.ativo, updated_at: agora
      });
    } catch (e) {
      console.warn("[SuperAdmin] salvar restaurante falhou:", e.message);
      mostrarToast("Supabase indisponível — salvo apenas localmente", "info");
    }
  }

  restaurantes.push(normalizarRestaurante(novo));
  salvarListaLocal();
  fecharModalNovo();
  renderVisao();
  renderListaSecao();
  mostrarToast("Restaurante cadastrado: " + nome, "sucesso");
}

/* ---------- modal editar ---------- */
function abrirModalEditar(id){
  const r = restaurantes.find(x => x.id === id);
  if (!r) return;
  editandoId = id;
  document.getElementById("modal-editar-titulo").textContent = "Editar · " + escapeHtml(r.nome);
  document.getElementById("sa-ed-id").value = r.id;
  document.getElementById("sa-ed-nome").value = r.nome;
  document.getElementById("sa-ed-slug").value = r.slug;
  document.getElementById("sa-ed-email").value = r.emailDono;
  document.getElementById("sa-ed-telefone").value = r.telefone;
  document.getElementById("sa-ed-pix").value = r.pix;
  document.getElementById("sa-ed-dominio").value = r.dominio;
  document.getElementById("sa-ed-tema").value = r.tema;
  document.getElementById("sa-ed-status").value = r.status;
  document.getElementById("sa-ed-vencimento").value = r.dataVencimento ? r.dataVencimento.slice(0, 10) : "";
  document.getElementById("sa-ed-valor").value = r.valor;
  document.getElementById("modal-editar").style.display = "flex";
}
function fecharModalEditar(){ document.getElementById("modal-editar").style.display = "none"; editandoId = null; }

async function acaoRapida(id, novoStatus){
  const r = restaurantes.find(x => x.id === id);
  if (!r) return;
  let novaVenc = r.dataVencimento;
  const rotulos = { ativo: "Ativo (+30d)", inadimplente: "Inadimplente", suspenso: "Suspenso", trial: "Trial (7d)" };
  if (novoStatus === "ativo" && r.status !== "ativo") {
    const d = new Date(); d.setDate(d.getDate() + 30); novaVenc = d.toISOString();
  } else if (novoStatus === "trial" && r.status !== "trial") {
    const d = new Date(); d.setDate(d.getDate() + 7); novaVenc = d.toISOString();
  }
  const payload = {
    id: r.id, slug: r.slug, nome: r.nome, telefone: r.telefone, pix: r.pix,
    emailDono: r.emailDono, dominio: r.dominio, tema: r.tema, status: novoStatus,
    ativo: novoStatus !== "suspenso", dataVencimento: novaVenc, valor: r.valor
  };
  await salvarEdicaoPayload(payload, true, "Status de " + escapeHtml(r.nome) + " → " + (rotulos[novoStatus] || novoStatus));
}

async function salvarEdicao(){
  if (editandoId == null) return;
  const r = restaurantes.find(x => x.id === editandoId);
  if (!r) return;
  const payload = {
    id: r.id,
    owner_id: r.owner_id || null,
    slug: document.getElementById("sa-ed-slug").value.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-") || r.slug,
    nome: document.getElementById("sa-ed-nome").value.trim() || r.nome,
    telefone: document.getElementById("sa-ed-telefone").value.trim(),
    pix: document.getElementById("sa-ed-pix").value.trim(),
    emailDono: document.getElementById("sa-ed-email").value.trim(),
    dominio: document.getElementById("sa-ed-dominio").value.trim(),
    tema: document.getElementById("sa-ed-tema").value,
    status: document.getElementById("sa-ed-status").value,
    ativo: document.getElementById("sa-ed-status").value !== "suspenso",
    dataVencimento: document.getElementById("sa-ed-vencimento").value || null,
    valor: parseFloat(document.getElementById("sa-ed-valor").value || 0)
  };
  await salvarEdicaoPayload(payload);
}

async function salvarEdicaoPayload(payload, fechar = true, textoToast = "Alterações salvas"){
  const idx = restaurantes.findIndex(x => x.id === payload.id);
  const existente = idx >= 0 ? restaurantes[idx] : null;

  if (supabaseClient.disponivel()) {
    try {
      await supabaseClient.restaurante.salvar({
        id: payload.id, slug: payload.slug, nome: payload.nome, telefone: payload.telefone,
        mesa: "", pix: payload.pix,
        pratos: (existente && Array.isArray(existente.pratos) ? existente.pratos : []),
        owner_id: payload.owner_id || null,
        dominio_customizado: payload.dominio || null, tema: payload.tema || "escuro",
        status_assinatura: payload.status,
        data_vencimento: payload.dataVencimento,
        valor_mensalidade: payload.valor,
        ativo: payload.ativo, updated_at: new Date().toISOString()
      });
    } catch (e) {
      console.warn("[SuperAdmin] atualizar falhou:", e.message);
      mostrarToast("Supabase indisponível — alteração salva apenas localmente", "info");
    }
  }

  if (idx >= 0) {
    restaurantes[idx] = normalizarRestaurante({ ...restaurantes[idx], ...payload, data_vencimento: payload.dataVencimento });
    if (existente && Array.isArray(existente.pratos)) restaurantes[idx].pratos = existente.pratos;
  }
  salvarListaLocal();
  renderVisao();
  renderListaSecao();
  renderFinanceiro();
  if (fechar) fecharModalEditar();
  mostrarToast(textoToast, "sucesso");
}

async function excluirRestaurante(id){
  if (!id) return;
  const r = restaurantes.find(x => x.id === id);
  if (!r) return;
  if (!confirm("Tem certeza que deseja excluir o restaurante \"" + escapeHtml(r.nome) + "\"? Essa ação apaga todos os seus dados (cardápio, pedidos, mesas e comandas).")) return;

  const foiRemovido = supabaseClient.disponivel()
    ? await supabaseClient.restaurante.remover(id)
    : false;

  restaurantes = restaurantes.filter(x => x.id !== id);
  salvarListaLocal();
  renderVisao();
  renderListaSecao();

  if (editandoId === id) fecharModalEditar();
  if (foiRemovido) mostrarToast("Restaurante excluído: " + escapeHtml(r.nome), "sucesso");
  else mostrarToast("Restaurante removido localmente (Supabase indisponível)", "info");
}

/* ---------- helpers ---------- */
function escapeHtml(texto){
  if (texto == null) return "";
  const div = document.createElement("div");
  div.textContent = String(texto);
  return div.innerHTML;
}

/* ---------- drawer sidebar mobile (super-admin) ---------- */
function toggleDrawerSA(){
  const sidebar=document.getElementById("sidebar-admin");
  const backdrop=document.getElementById("drawer-backdrop-sa");
  const aberto = sidebar && sidebar.classList.contains("aberto");
  if(aberto){ fecharDrawerSA(); } else { abrirDrawerSA(); }
}
function abrirDrawerSA(){
  const sidebar=document.getElementById("sidebar-admin");
  const backdrop=document.getElementById("drawer-backdrop-sa");
  if(sidebar) sidebar.classList.add("aberto");
  if(backdrop) backdrop.classList.add("aberto");
  document.body.classList.add("drawer-aberto");
}
function fecharDrawerSA(){
  const sidebar=document.getElementById("sidebar-admin");
  const backdrop=document.getElementById("drawer-backdrop-sa");
  if(sidebar) sidebar.classList.remove("aberto");
  if(backdrop) backdrop.classList.remove("aberto");
  document.body.classList.remove("drawer-aberto");
}

/* ---------- bootstrap (executa ao carregar o script) ---------- */
document.addEventListener("DOMContentLoaded", () => {
  iniciarSuperAdmin();
  document.addEventListener("keydown",(e)=>{ if(e.key==="Escape") fecharDrawerSA(); });
});

// Exponibiliza funções chamadas via onclick no HTML
window.iniciarSuperAdmin = iniciarSuperAdmin;
window.sairSuperAdmin = sairSuperAdmin;
window.iniciarPainel = iniciarPainel;
window.carregarRestaurantes = carregarRestaurantes;
window.renderVisao = renderVisao;
window.renderListaSecao = renderListaSecao;
window.aplicarFiltro = aplicarFiltro;
window.abrirModalNovo = abrirModalNovo;
window.fecharModalNovo = fecharModalNovo;
window.cadastrarRestaurante = cadastrarRestaurante;
window.abrirModalEditar = abrirModalEditar;
window.fecharModalEditar = fecharModalEditar;
window.acaoRapida = acaoRapida;
window.salvarEdicao = salvarEdicao;
window.excluirRestaurante = excluirRestaurante;
window.mostrarToast = mostrarToast;
window.abrirSecao = abrirSecao;
window.vincularNav = vincularNav;
window.renderFinanceiro = renderFinanceiro;
window.renderWhitelabel = renderWhitelabel;
window.limparBuscaSA = limparBuscaSA;
window.salvarWhiteLabel = salvarWhiteLabel;
window.aplicarTemaPreview = aplicarTemaPreview;
window.copiarInstrucaoDNS = copiarInstrucaoDNS;
window.executarDiagnosticoSA = executarDiagnosticoSA;
window.toggleDrawerSA = toggleDrawerSA;
window.abrirDrawerSA = abrirDrawerSA;
window.fecharDrawerSA = fecharDrawerSA;
