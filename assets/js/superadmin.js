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
async function iniciarSuperAdmin(){
  await supabaseClient.init();
  const sb = supabaseClient.cliente();
  const { data: { session }, error } = await sb.auth.getSession();
  if (error || !session) {
    localStorage.removeItem("petry3d_login_sessao");
    localStorage.removeItem("petry3d_login_expira");
    location.replace("admin-login.html");
    return;
  }
  window.SA_USUARIO = { id: session.user.id, email: session.user.email };
  let ehSuper = false;
  let rpcErro = null;
  try {
    const { data: eh, error: rpcErr } = await sb.rpc("is_superadmin");
    ehSuper = !rpcErr && eh === true;
    rpcErro = rpcErr;
  } catch (e) {
    rpcErro = e;
    console.warn("[SuperAdmin] RPC is_superadmin indisponível:", e.message);
    console.info("[SuperAdmin] Dica: rode o script sql/supabase_unlock.sql no SQL Editor do Supabase para criar a tabela public.superadmins e a função is_superadmin().");
  }
  // Fallback: se o RPC não existir (BD não configurado), valida por e-mail do dono da SaaS.
  if(!ehSuper && window.SA_USUARIO && window.SA_USUARIO.email){
    ehSuper = window.SA_USUARIO.email.toLowerCase() === (window.SUPER_ADMIN_EMAIL || "").toLowerCase();
    if(ehSuper) console.info("[SuperAdmin] Acesso liberado por correspondência de e-mail (RPC indisponível).");
  }
  window.EH_SUPER_ADMIN = ehSuper;

  const gate = document.getElementById("gate-negado");
  const app = document.getElementById("app");
  const badge = document.getElementById("sa-usuario-badge");
  badge.textContent = window.SA_USUARIO.email || "—";

  if (!ehSuper) {
    gate.style.display = "flex";
    app.style.display = "none";
    return;
  }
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
  let status = r.status_assinatura || (r.ativo !== false ? "ativo" : "suspenso");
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
    dataVencimento: r.data_vencimento || null,
    valor: Number(r.valor_mensalidade || 0) || 0,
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

/* ---------- busca/filtro ---------- */
function aplicarFiltro(texto){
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
        <td style="font-weight:700; color:var(--text-admin);">${escapeHtml(r.nome)}</td>
        <td style="font-family:'Courier New',Courier,monospace; font-size:12px; color:var(--muted-admin);">${escapeHtml(r.slug)}</td>
        <td style="font-size:12px; color:var(--text-admin);">${dominioLink}</td>
        <td><span class="tag-chip ${chipClass(r.status)}">${chipLabel(r.status)}</span></td>
        <td style="font-size:12px; color:var(--muted-admin);">${formatarData(r.dataVencimento)}</td>
        <td style="font-size:12px; font-variant-numeric:tabular-nums; color:var(--text-admin);">${formatarMoeda(r.valor)}</td>
        <td style="font-size:12px; font-variant-numeric:tabular-nums; color:var(--muted-admin);">${r.status === "ativo" ? formatarMoeda(r.valor) : "—"}</td>
        <td style="text-align:right;">
          <a href="index.html?r=${encodeURIComponent(r.slug)}" target="_blank" class="acao" title="Cardápio">Cardápio</a>
          <a href="admin.html?r=${encodeURIComponent(r.slug)}" target="_blank" class="acao" title="Editar cardápio">Editar</a>
          <span class="acao" onclick="abrirModalEditar(${r.id})" title="Configurações">⚙</span>
          <button class="acao" onclick="excluirRestaurante(${r.id})" title="Excluir restaurante" style="color:var(--error-admin); cursor:pointer;">🗑️</button>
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
  const inad = lista.filter(r => r.status === "inadimplente").length;
  const susp = lista.filter(r => r.status === "suspenso").length;
  document.getElementById("fin-mrr").textContent = formatarMoeda(mrr);
  document.getElementById("fin-trial").textContent = trial;
  document.getElementById("fin-inadimplentes").textContent = inad;
  document.getElementById("fin-suspensos").textContent = susp;
  const tbody = document.getElementById("tbody-financeiro");
  if(!tbody) return;
  tbody.innerHTML = lista.map(r => `
    <tr>
      <td style="font-weight:700; color:var(--text-admin);">${escapeHtml(r.nome)}</td>
      <td style="font-size:12px; color:var(--muted-admin);">${r.status}</td>
      <td style="font-size:12px; font-variant-numeric:tabular-nums; color:var(--text-admin);">${formatarMoeda(r.valor)}</td>
      <td><span class="tag-chip ${chipClass(r.status)}">${chipLabel(r.status)}</span></td>
      <td style="font-size:12px; color:var(--muted-admin);">${formatarData(r.dataVencimento)}</td>
    </tr>
  `).join("");
}

/* ---------- white-label / temas ---------- */
function renderWhitelabel(){
  // Placeholder para configurações de white-label.
  // Os inputs estão no HTML; a leitura/salva persiste via localStorage quando Supabase estiver offline.
  const temaSalvo = localStorage.getItem("petry3d_wl_tema") || "escuro";
  document.getElementById("wl-tema-padrao").value = temaSalvo;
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

  const novo = {
    id: Date.now(), slug, nome, telefone, pix, emailDono, dominio, tema, status,
    ativo: status !== "suspenso", dataVencimento, valor, owner_id: ownerId, created_at: agora
  };

  if (supabaseClient.disponivel()) {
    try {
      await supabaseClient.restaurante.salvar({
        id: novo.id, slug, nome, telefone, mesa: "", pix, pratos: [], owner_id: ownerId,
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

async function acaoRapida(novoStatus){
  if (editandoId == null) return;
  const r = restaurantes.find(x => x.id === editandoId);
  if (!r) return;
  let novaVenc = r.dataVencimento;
  if (novoStatus === "ativo" && r.status !== "ativo") {
    const d = new Date(); d.setDate(d.getDate() + 30); novaVenc = d.toISOString();
  }
  const payload = {
    id: r.id, slug: r.slug, nome: r.nome, telefone: r.telefone, pix: r.pix,
    emailDono: r.emailDono, dominio: r.dominio, status: novoStatus,
    ativo: novoStatus !== "suspenso", dataVencimento: novaVenc, valor: r.valor
  };
  await salvarEdicaoPayload(payload, true);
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

async function salvarEdicaoPayload(payload, fechar = true){
  if (supabaseClient.disponivel()) {
    try {
      await supabaseClient.restaurante.salvar({
        id: payload.id, slug: payload.slug, nome: payload.nome, telefone: payload.telefone,
        mesa: "", pix: payload.pix, pratos: [], owner_id: payload.owner_id || null,
        dominio_customizado: payload.dominio || null, tema: payload.tema || "escuro",
        status_assinatura: payload.status,
        data_vencimento: payload.dataVencimento,
        valor_mensalidade: payload.valor,
        ativo: payload.ativo, updated_at: new Date().toISOString()
      });
    } catch (e) {
      console.warn("[SuperAdmin] atualizar falhou:", e.message);
      mostrarToast("Atualização salva apenas localmente", "info");
    }
  }
  const idx = restaurantes.findIndex(x => x.id === payload.id);
  if (idx >= 0) {
    restaurantes[idx] = normalizarRestaurante({ ...restaurantes[idx], ...payload, data_vencimento: payload.dataVencimento });
  }
  salvarListaLocal();
  renderVisao();
  renderListaSecao();
  if (fechar) fecharModalEditar();
  mostrarToast("Alterações salvas", "sucesso");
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

/* ---------- bootstrap (executa ao carregar o script) ---------- */
document.addEventListener("DOMContentLoaded", () => {
  iniciarSuperAdmin();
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
