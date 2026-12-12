/* ========================================================================
   admin.js — Todo o JavaScript do Painel Admin extraído de admin.html
   Extraído na Etapa 4 (modularização do painel). Mantido 100% Dark & Gold.
   ======================================================================== */

/* ============ LOGOUT ============ */
async function fazerLogout(){
  try{
    const sb = supabaseClient.cliente();
    if(sb) await sb.auth.signOut();
  }catch(e){ console.warn("[Admin] logout falhou:", e.message); }
  localStorage.removeItem("petry3d_login_sessao");
  localStorage.removeItem("petry3d_login_expira");
  localStorage.removeItem("petry3d_super_admin");
  window.ADMIN_USUARIO = null;
  window.EH_SUPER_ADMIN = false;
  window.RESTAURANTE_ATIVO_ID = null;
  window.RESTAURANTE_ATIVO_SLUG = null;
  location.href = "admin-login.html";
}

/* ============ DRAWER SIDEBAR MOBILE ============ */
function toggleDrawer(){
  const sidebar=document.getElementById("sidebar-admin");
  const backdrop=document.getElementById("drawer-backdrop");
  const aberto = sidebar && sidebar.classList.contains("aberto");
  if(aberto){ fecharDrawer(); } else { abrirDrawer(); }
}
function abrirDrawer(){
  const sidebar=document.getElementById("sidebar-admin");
  const backdrop=document.getElementById("drawer-backdrop");
  if(sidebar) sidebar.classList.add("aberto");
  if(backdrop) backdrop.classList.add("aberto");
  document.body.classList.add("drawer-aberto");
}
function fecharDrawer(){
  const sidebar=document.getElementById("sidebar-admin");
  const backdrop=document.getElementById("drawer-backdrop");
  if(sidebar) sidebar.classList.remove("aberto");
  if(backdrop) backdrop.classList.remove("aberto");
  document.body.classList.remove("drawer-aberto");
}
document.addEventListener("keydown",(e)=>{ if(e.key==="Escape") fecharDrawer(); });

/* ============ ESTADO ============ */
const CHAVE = "petry3d_admin";
const CHAVE_PEDIDOS = "petry3d_pedidos";
const CHAVE_MESAS = "petry3d_mesas";
const CHAVE_CUPOMS = "petry3d_cupons";
const FUSO_SP = "America/Sao_Paulo";

/* ============ SANITIZAÇÃO (previne XSS) ============ */
function escapeHtml(texto){
  if(texto == null) return "";
  const div = document.createElement("div");
  div.textContent = String(texto);
  return div.innerHTML;
}
function ehDataUrlImagem(valor){
  return typeof valor === "string" && valor.startsWith("data:image/") && valor.includes(";base64,");
}

const PADRAO = {
  nome: "Petry", endereco: "Cabo Frio · Rua da Abobrinha, 7",
  enderecoMaps: "Cabo Frio, Rua da Abobrinha, 7, RJ", horario: "24h / 7 dias",
  telefone: "5522999999999", mesa: "Sua Mesa", modelo: "prato.glb", pix: "",
  pratos: [
    { id:1, nome:"Moqueca de Peixe", cat:"pratos", preco:"R$ 48,00", tag:"mais-pedido", has3d:false, glb:"assets/models/prato.glb", modelo_url:"", descricao:"Peixe fresco com leite de coco, dendê e farofa de banana. Acompanha arroz e pirão.", dimensao:"Prato 27 cm", imagem:"assets/img/pratos/moqueca-de-peixe.jpg", disponivel:true, esgotadoHoje:false },
    { id:2, nome:"Pizza Margherita", cat:"pizzas", preco:"R$ 42,00", tag:"novo", has3d:false, glb:"assets/models/cheese_board.glb", modelo_url:"", descricao:"Molho de tomate, muçarela de búfala e manjericão fresco. Forno a lenha.", dimensao:"Diâmetro 30 cm", imagem:"assets/img/pratos/pizza-margherita.jpg", disponivel:true, esgotadoHoje:false },
    { id:3, nome:"Feijoada Completa", cat:"pratos", preco:"R$ 52,00", tag:"mais-pedido", has3d:false, glb:"assets/models/steak_sandwich_scaniverse_lidar.glb", modelo_url:"", descricao:"Feijão preto com carnes suínas, acompanhamentos e farofa.", dimensao:"Prato 27 cm", imagem:"assets/img/pratos/feijoada.jpg", disponivel:true, esgotadoHoje:false },
    { id:4, nome:"Strogonoff de Frango", cat:"pratos", preco:"R$ 38,00", tag:"", has3d:false, glb:"assets/models/prato.glb", modelo_url:"", descricao:"Frango ao molho cremoso com batata palha e arroz branco.", dimensao:"Prato 24 cm", imagem:"assets/img/pratos/strogonoff.jpg", disponivel:true, esgotadoHoje:false },
    { id:5, nome:"X-Bacon", cat:"destaques", preco:"R$ 26,00", tag:"", has3d:true, glb:"assets/models/bacon-strips.glb", modelo_url:"", descricao:"Carne 150g, queijo prato, bacon crocante e molho especial.", dimensao:"Lanche 14 cm", imagem:"assets/img/pratos/x-bacon.jpg", disponivel:true, esgotadoHoje:false },
    { id:6, nome:"Pizza Calabresa", cat:"pizzas", preco:"R$ 44,00", tag:"", has3d:false, glb:"assets/models/prato.glb", modelo_url:"", descricao:"Calabresa, cebola e queijo mussarela. Forno a lenha.", dimensao:"Diâmetro 30 cm", imagem:"assets/img/pratos/pizza-calabresa.jpg", disponivel:true, esgotadoHoje:false },
    { id:7, nome:"Pudim de Leite", cat:"destaques", preco:"R$ 14,00", tag:"", has3d:true, glb:"assets/models/apple-pie.glb", modelo_url:"", descricao:"Pudim clássico com calda de caramelo.", dimensao:"Porção 100 ml", imagem:"assets/img/pratos/pudim-de-leite.jpg", disponivel:true, esgotadoHoje:false },
    { id:8, nome:"Refrigerante Lata", cat:"bebidas", preco:"R$ 6,00", tag:"", has3d:false, glb:"", modelo_url:"", descricao:"Lata 350 ml gelada.", dimensao:"Lata 350 ml", imagem:"assets/img/pratos/refrigerante.jpg", disponivel:true, esgotadoHoje:false },
  ]
};

let pratosAdmin = [];
let pedidos = [];
let mesas = [];
let cupons = [];
let secaoAtual = "visao";

/* ============ ESTADO DO RESTAURANTE ATIVO (painel admin) ============
   O admin NÃO carrega core.js, portanto mantém seu próprio registro do
   restaurante ativo em window.RESTAURANTE, preenchido por carregarDadosAdmin().
   Todos os dados são lidos/gravados pelo owner_id (ou slug) — nunca via ?r=.
   Campos espelham preencherRestauranteDoRegistro() do core.js para que o
   cardápio público (index.html) exiba exatamente o que o dono salva aqui.
*/
window.RESTAURANTE = {
  id: null, slug: null, nome: "", descricao: "", mesa: "",
  endereco: "", enderecoMaps: "", horario: "", telefone: "", pix: "",
  pixTipo: "cpf", ativo: true, owner_id: null,
  status_assinatura: "trial", data_vencimento: null,
  tema_arquivo: null, tema_config: {}, pratos: []
};

// Carrega o registro do restaurante ativo (Supabase primeiro, localStorage como fallback)
// e popula window.RESTAURANTE + pratosAdmin. Retorna true quando há registro.
async function carregarDadosAdmin(slug){
  if(!slug) return false;
  let dados = null;
  if(supabaseClient.disponivel()){
    try{
      dados = await supabaseClient.restaurante.carregar(slug);
    }catch(e){ console.warn("[Admin] carregarDadosAdmin supabase falhou:", e.message); dados = null; }
  }
  if(!dados || !dados.nome){
    try{ dados = JSON.parse(localStorage.getItem(CHAVE) || "null"); }catch(e){ dados = null; }
    if(!dados || !dados.nome){
      dados = { ...PADRAO, slug };
    }
  }
  window.RESTAURANTE.id = dados.id || null;
  window.RESTAURANTE.slug = dados.slug || slug;
  window.RESTAURANTE.nome = dados.nome || "";
  window.RESTAURANTE.descricao = dados.descricao || "";
  window.RESTAURANTE.mesa = dados.mesa || PADRAO.mesa;
  window.RESTAURANTE.endereco = dados.endereco || PADRAO.endereco;
  window.RESTAURANTE.enderecoMaps = dados.enderecoMaps || PADRAO.enderecoMaps;
  window.RESTAURANTE.horario = dados.horario || PADRAO.horario;
  window.RESTAURANTE.telefone = dados.telefone || PADRAO.telefone;
  window.RESTAURANTE.pix = dados.pix || "";
  window.RESTAURANTE.pixTipo = dados.pixTipo || "cpf";
  window.RESTAURANTE.ativo = dados.ativo !== false;
  window.RESTAURANTE.owner_id = dados.owner_id || null;
  window.RESTAURANTE.status_assinatura = dados.status_assinatura || "trial";
  window.RESTAURANTE.data_vencimento = dados.data_vencimento || null;
  window.RESTAURANTE.tema_arquivo = dados.tema_arquivo || null;
  window.RESTAURANTE.tema_config = typeof dados.tema_config === "string"
    ? JSON.parse(dados.tema_config || "{}")
    : (dados.tema_config || {});
  if(Array.isArray(dados.pratos) && dados.pratos.length){
    pratosAdmin = dados.pratos.map(p => ({
      id: p.id, nome: p.nome, preco: p.preco, cat: p.cat || "pratos", tag: p.tag || "",
      has3d: !!p.has3d, glb: p.glb || "", modelo_url: p.modelo_url || "",
      descricao: p.descricao || "", dimensao: p.dimensao || "", imagem: p.imagem || "",
      disponivel: p.disponivel !== false, esgotadoHoje: !!p.esgotadoHoje
    }));
  } else {
    pratosAdmin = (Array.isArray(pratosAdmin) && pratosAdmin.length) ? pratosAdmin : [...PADRAO.pratos];
  }
  if(dados.id) window.RESTAURANTE_ATIVO_ID = dados.id;
  if(dados.slug) window.RESTAURANTE_ATIVO_SLUG = dados.slug;
  window.RESTAURANTE_ATIVO_SLUG = window.RESTAURANTE_ATIVO_SLUG || slug;
  try{ localStorage.setItem(CHAVE, JSON.stringify(window.RESTAURANTE)); }catch(e){}
  return true;
}

function carregarDados(){
  const salvo = localStorage.getItem(CHAVE);
  if(salvo){
    try{
      const d = JSON.parse(salvo);
      if(d && typeof d === "object" && d.nome) return d;
    }catch(e){ console.warn("Falha ao ler dados do restaurante:", e); }
  }
  return PADRAO;
}
function salvarDadosLocal(dados){ localStorage.setItem(CHAVE, JSON.stringify(dados)); }

async function carregarPratos(){
  const slug = window.RESTAURANTE_ATIVO_SLUG;
  if(supabaseClient.disponivel()){
    try{
      const dados = await supabaseClient.restaurante.carregar(slug);
      if(dados && Array.isArray(dados.pratos)){
        pratosAdmin = dados.pratos;
        return;
      }
    }catch(e){ console.warn("[Supabase] carregarPratos fallback:", e.message); }
  }
  const d = carregarDados();
  pratosAdmin = Array.isArray(d.pratos) ? d.pratos : PADRAO.pratos;
}

async function carregarPedidos(){
  const restauranteId = window.RESTAURANTE_ATIVO_ID;
  if(supabaseClient.disponivel()){
    try{
      const dados = await supabaseClient.pedidos.carregar(restauranteId);
      if(Array.isArray(dados)){
        pedidos = dados.map(p=>({
          id: p.id,
          data: p.data,
          mesa: p.mesa,
          obs: p.obs,
          subtotal: p.subtotal,
          desconto: p.desconto,
          total: p.total,
          status: p.status || "recebido",
          itens: Array.isArray(p.itens) ? p.itens : [],
          comprovante: p.comprovante || null
        }));
        return;
      }
    }catch(e){ console.warn("[Supabase] carregarPedidos fallback:", e.message); }
  }
  try{
    const salvo = localStorage.getItem(CHAVE_PEDIDOS);
    if(salvo){ pedidos = JSON.parse(salvo); if(!Array.isArray(pedidos)) pedidos = []; }
    else pedidos = [];
  }catch(e){ pedidos = []; }
}
async function salvarPedidos(){
  const restauranteId = window.RESTAURANTE_ATIVO_ID;
  try{ localStorage.setItem(CHAVE_PEDIDOS, JSON.stringify(pedidos)); }catch(e){}
  if(supabaseClient.disponivel()){
    try{
      for(const p of pedidos){
        await supabaseClient.pedidos.salvar({ ...p, restaurante_id: restauranteId });
      }
    }catch(e){ console.warn("[Supabase] salvarPedidos falhou:", e.message); }
  }
}

async function carregarMesas(){
  const restauranteId = window.RESTAURANTE_ATIVO_ID;
  if(supabaseClient.disponivel()){
    try{
      const dados = await supabaseClient.mesas.carregar(restauranteId);
      if(Array.isArray(dados)){
        mesas = dados.map(m=>({
          id: m.id,
          numero: m.numero,
          ativa: m.ativa === true
        }));
        return;
      }
    }catch(e){ console.warn("[Supabase] carregarMesas fallback:", e.message); }
  }
  try{
    const salvo = localStorage.getItem(CHAVE_MESAS);
    const todas = salvo ? JSON.parse(salvo) : [];
    if(!Array.isArray(todas)) mesas = [];
    else if(restauranteId){
      // Multi-tenant: cada restaurante vê apenas suas próprias mesas
      mesas = todas.filter(m => m.restaurante_id === restauranteId).map(m => ({
        id: m.id, numero: m.numero, ativa: m.ativa === true, restaurante_id: m.restaurante_id
      }));
    } else {
      mesas = todas.map(m => ({ id: m.id, numero: m.numero, ativa: m.ativa === true, restaurante_id: m.restaurante_id }));
    }
  }catch(e){ mesas = []; }
}
async function salvarMesas(){
  const restauranteId = window.RESTAURANTE_ATIVO_ID;
  try{ localStorage.setItem(CHAVE_MESAS, JSON.stringify(mesas)); }catch(e){}
  if(supabaseClient.disponivel()){
    try{
      await supabaseClient.mesas.salvar(mesas, restauranteId);
    }catch(e){ console.warn("[Supabase] salvarMesas falhou:", e.message); }
  }
}

async function carregarCupons(){
  const restauranteId = window.RESTAURANTE_ATIVO_ID;
  if(supabaseClient.disponivel()){
    try{
      const dados = await supabaseClient.cupons.carregar(restauranteId);
      if(Array.isArray(dados)){
        cupons = dados.map(c=>({
          id: c.id,
          codigo: c.codigo,
          tipo: c.tipo,
          valor: c.valor,
          validoAte: c.valido_ate || null,
          ativo: c.ativo !== false
        }));
        return;
      }
    }catch(e){ console.warn("[Supabase] carregarCupons fallback:", e.message); }
  }
  try{
    const salvo = localStorage.getItem(CHAVE_CUPOMS);
    if(salvo){ cupons = JSON.parse(salvo); if(!Array.isArray(cupons)) cupons = []; }
    else cupons = [];
  }catch(e){ cupons = []; }
}
async function salvarCupons(){
  const restauranteId = window.RESTAURANTE_ATIVO_ID;
  try{ localStorage.setItem(CHAVE_CUPOMS, JSON.stringify(cupons)); }catch(e){}
  if(supabaseClient.disponivel()){
    try{
      await supabaseClient.cupons.salvar(cupons, restauranteId);
    }catch(e){ console.warn("[Supabase] salvarCupons falhou:", e.message); }
  }
  // Notifica outras abas (ex: cardápio público aberto) de que os cupons mudaram
  try{ window.dispatchEvent(new Event("petry3d_cupons_atualizados")); }catch(e){}
}

/* ============ HORÁRIO (corrigido: Brasília) ============ */
function agoraBrasilia(){
  return new Date().toLocaleString("pt-BR", { timeZone: FUSO_SP, hour12: false });
}
function agoraISO(){
  return new Date().toISOString();
}
function formatarHoraBrasilia(iso){
  if(!iso) return "—";
  return new Date(iso).toLocaleString("pt-BR", { timeZone: FUSO_SP, hour12: false });
}

/* ============ NAVEGAÇÃO POR ABAS ============ */
const navLinks = document.querySelectorAll("nav a");
navLinks.forEach(a=>{
  a.addEventListener("click",(e)=>{
    e.preventDefault();
    const sec = a.dataset.sec;
    abrirSecao(sec);
    fecharDrawer();
  });
});
function abrirSecao(sec){
  secaoAtual = sec;
  document.querySelectorAll("section.section").forEach(s=>s.classList.remove("ativa"));
  document.getElementById("sec-"+sec).classList.add("ativa");
  navLinks.forEach(a=>a.classList.remove("ativa"));
  const ativo = document.querySelector(`nav a[data-sec="${sec}"]`);
  if(ativo) ativo.classList.add("ativa");
  document.getElementById("pagina-titulo").textContent =
    {"visao":"Visão Geral","cardapio":"Cardápio","pedidos":"Pedidos","mesas":"Mesas","comandas":"Comandas","cupons":"Cupons","dados":"Dados","identidade-visual":"Identidade Visual","qr":"QR Code","backup":"Backup","relatorios":"Relatórios","estatisticas":"Estatísticas e Métricas","avaliacoes":"Avaliações & NPS"}[sec]||sec;

  try {
    if(sec==="visao") renderVisao();
    if(sec==="cardapio") renderTabelaPratos();
    if(sec==="pedidos") renderPedidos();
    if(sec==="mesas") renderMesas();
    if(sec==="comandas") renderComandas();
    if(sec==="cupons") renderCupons();
    if(sec==="dados") preencherFormulario();
    if(sec==="qr") atualizarLink();
    if(sec==="relatorios") renderRelatorios();
    if(sec==="estatisticas") renderEstatisticas();
    if(sec==="avaliacoes") renderAvaliacoes();
  } catch(e){
    console.warn("[Admin] abrirSecao("+sec+") falhou:", e.message);
  }
}
function abrirCardapio(){ location.href="index.html"; }

/* ============ PREENCHER FORMULÁRIO ============ */
function preencherFormulario(){
  const d = carregarDados();
  document.getElementById("input-nome").value = d.nome;
  document.getElementById("input-endereco").value = d.endereco;
  document.getElementById("input-endereçomaps").value = d.enderecoMaps || PADRAO.enderecoMaps || "";
  document.getElementById("input-horario").value = d.horario;
  document.getElementById("input-telefone").value = d.telefone;
  document.getElementById("input-mesa").value = d.mesa;
  document.getElementById("input-pix").value = d.pix || "";
  document.getElementById("input-pix-tipo").value = d.pixTipo || "cpf";
  document.getElementById("admin-nome") && (document.getElementById("admin-nome").textContent = d.nome);
  document.getElementById("admin-endereco") && (document.getElementById("admin-endereco").textContent = d.endereco);
  document.getElementById("admin-horario") && (document.getElementById("admin-horario").textContent = d.horario);
  document.getElementById("admin-modelo") && (document.getElementById("admin-modelo").textContent = d.modelo);
}

/* ============ VISÃO GERAL ============ */
function renderVisao(){
  carregarPedidos();
  carregarMesas();

  const totalVendas = pedidos.reduce((s,p)=>s+(p.total||0),0);
  const totalPedidos = pedidos.length;
  const mesasAtivas = mesas.filter(m=>m.ativa).length;
  const totalPratos = pratosAdmin.length || PADRAO.pratos.length;

  document.getElementById("card-total-vendas").textContent = formatarPreco(totalVendas);
  document.getElementById("card-total-pedidos").textContent = totalPedidos;
  document.getElementById("card-mesas-ativas").textContent = mesasAtivas;
  document.getElementById("card-total-pratos").textContent = totalPratos;

  const tbody = document.getElementById("tbody-vendas-recentes");
  const vazio = document.getElementById("vazio-vendas");
  const recentes = [...pedidos].sort((a,b)=>new Date(b.data||0)-new Date(a.data||0)).slice(0,6);
  if(recentes.length===0){ tbody.innerHTML=""; vazio.style.display="block"; return; }
  vazio.style.display="none";
  tbody.innerHTML = recentes.map(p=>{
    const itens = (p.itens||[]).map(i=>escapeHtml(i.nome)+" x"+escapeHtml(i.qtd)).join(" · ");
    const status = p.status||"recebido";
    const sm = { recebido:"chip-recebido", preparando:"chip-preparando", pronto:"chip-pronto", entregue:"chip-entregue", pendente:"chip-pendente", concluido:"chip-entregue" }[status]||"chip-recebido";
    const label = { recebido:"Recebido", preparando:"Preparando", pronto:"Pronto", entregue:"Entregue", pendente:"Pendente", concluido:"Entregue" }[status]||"Recebido";
    return `<tr>
      <td>${formatarHoraBrasilia(p.data)}</td>
      <td>${escapeHtml(p.mesa||"—")}</td>
      <td style="font-size:12px; color:var(--muted);">${itens||"—"}</td>
      <td>${formatarPreco(p.total||0)}</td>
      <td><span class="label-chip ${sm}" style="cursor:default;">${label}</span></td>
    </tr>`;
  }).join("");
}

/* ============ CARDÁPIO / PRATOS ============ */
function tagLabel(t){ if(t==="exclusivo")return "Exclusivo"; if(t==="mais-pedido")return "Mais pedido"; if(t==="novo")return "Novo"; return "—"; }
function catLabel(c){ const m={destaques:"Destaques",pratos:"Pratos",lanches:"Lanches",pizzas:"Pizzas",sobremesas:"Sobremesas",bebidas:"Bebidas"}; return m[c]||c; }

function renderTabelaPratos(){
  const tbody = document.getElementById("tbody-pratos");
  if(!tbody) return;
  tbody.innerHTML = pratosAdmin.map(p => `
    <tr>
      <td>
        <div style="display:flex; align-items:center; gap:10px;">
          <div style="width:36px; height:36px; background:#000; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:20px; color:var(--muted); flex-shrink:0;">🍽️</div>
          <div>${escapeHtml(p.nome)}</div>
        </div>
      </td>
      <td>${escapeHtml(catLabel(p.cat))}</td>
      <td>${escapeHtml(p.preco)}</td>
      <td>${escapeHtml(p.dimensao||"—")}</td>
      <td><span class="arquivo-nome" style="font-size:11px;">${escapeHtml(p.modelo_url ? p.modelo_url.split("/").pop() : p.glb||"—")}</span></td>
      <td><span class="label-chip ${p.has3d?'chip-sim':'chip-nao'}">${p.has3d?'Sim':'Não'}</span></td>
      <td><span class="tag-chip ${String(p.tag||"").replace(/[^a-z0-9-]/gi,"-")}">${escapeHtml(tagLabel(p.tag))}</span></td>
      <td>
        <span class="label-chip ${p.disponivel!==false?'chip-sim':'chip-nao'}" onclick="toggleDisponivel(${p.id})" title="Alternar disponível/indisponível" style="cursor:pointer;">
          ${p.disponivel!==false?'Sim':'Não'}
        </span>
      </td>
      <td>
        <span class="label-chip ${p.esgotadoHoje?'chip-sim':'chip-nao'}" onclick="toggleEsgotadoHoje(${p.id})" title="Alternar Esgotado Hoje" style="cursor:pointer;">
          ${p.esgotadoHoje?'ESGOTADO':'Disponível'}
        </span>
      </td>
      <td>
        <a href="#" class="acao" onclick="moverPrato(${p.id},-1)" title="Mover para cima">↑</a>
        <a href="#" class="acao" onclick="moverPrato(${p.id},1)" title="Mover para baixo">↓</a>
        <a href="#" class="acao" onclick="editarPrato(${p.id})">Editar</a>
        <a href="#" class="acao" style="color:rgba(244,162,97,0.6);" onclick="excluirPrato(${p.id})">Excluir</a>
      </td>
    </tr>
  `).join("");
}

let editandoId = null;
async function editarPrato(id){
  editandoId = id;
  abrirModalPrato(id);
}

async function adicionarPrato(){
  editandoId = null;
  abrirModalPrato(null);
}

/* ---------- Modal Dark & Gold de cadastro/edição de prato ---------- */
function abrirModalPrato(id){
  const p = id ? pratosAdmin.find(x=>x.id===id) : null;
  const el = document.getElementById("modal-prato");
  if(!el) return;
  document.getElementById("prato-titulo").textContent = p ? "Editar prato" : "Novo prato";
  document.getElementById("prato-id").value = p ? p.id : "";
  document.getElementById("prato-nome").value = p ? p.nome : "";
  document.getElementById("prato-preco").value = p ? p.preco : "";
  document.getElementById("prato-cat").value = p ? p.cat : "pratos";
  document.getElementById("prato-desc").value = p ? p.descricao || "" : "";
  document.getElementById("prato-dim").value = p ? p.dimensao || "" : "";
  document.getElementById("prato-tag").value = p ? p.tag || "" : "";
  document.getElementById("prato-glb").value = p ? p.glb : "";
  document.getElementById("prato-has3d").checked = p ? !!p.has3d : false;
  document.getElementById("prato-imagem").value = p ? p.imagem || "" : "";
  el.classList.add("ativo");
}
function fecharModalPrato(){
  const el = document.getElementById("modal-prato");
  if(el) el.classList.remove("ativo");
  editandoId = null;
}
async function salvarPratoModal(){
  const idInput = document.getElementById("prato-id");
  const nome = document.getElementById("prato-nome").value.trim();
  const preco = document.getElementById("prato-preco").value.trim();
  const cat = document.getElementById("prato-cat").value;
  const desc = document.getElementById("prato-desc").value.trim();
  const dim = document.getElementById("prato-dim").value.trim();
  const tag = document.getElementById("prato-tag").value.trim();
  const glb = document.getElementById("prato-glb").value.trim();
  const has3d = document.getElementById("prato-has3d").checked;
  const imagem = document.getElementById("prato-imagem").value.trim();
  if(!nome){ mostrarToast("Informe o nome do prato", "erro"); return; }
  if(!preco){ mostrarToast("Informe o preço do prato", "erro"); return; }
  const prato = {
    id: idInput.value ? Number(idInput.value) : (pratosAdmin.length ? Math.max(...pratosAdmin.map(x=>x.id)) + 1 : 1),
    nome, preco, cat: cat || "pratos", tag: tag || "", has3d,
    glb: glb || "", modelo_url: "", descricao: desc || "", dimensao: dim || "",
    imagem: imagem || "", disponivel: true, esgotadoHoje: false
  };
  if(idInput.value){
    const idx = pratosAdmin.findIndex(x=>x.id === prato.id);
    if(idx >= 0) pratosAdmin[idx] = { ...pratosAdmin[idx], ...prato, id: prato.id };
  } else {
    pratosAdmin.push(prato);
  }
  renderTabelaPratos();
  fecharModalPrato();
  mostrarToast((idInput.value ? "Prato editado" : "Prato adicionado") + " — clique em Salvar pratos para persistir");
}

/* ============ SUPABASE STORAGE — MODELOS 3D ============ */

function extrairCaminhoStorage(url){
  if(!url) return null;
  const match = url.match(/\/storage\/v1\/object\/public\/modelos-3d\/(.+)$/);
  return match ? match[1] : null;
}

async function excluirArquivoGlbStorage(url){
  const caminho = extrairCaminhoStorage(url);
  if(!caminho) return;
  try{
    const sb = supabaseClient.cliente();
    await sb.storage.from("modelos-3d").remove([caminho]);
  }catch(e){ console.warn("[Storage] excluir falhou:", e.message); }
}

async function uploadArquivoGlb(){
  return new Promise((resolve)=>{
    const input = document.getElementById("input-upload-glb");
    const status = document.getElementById("upload-status");
    input.value = "";
    status.textContent = "";
    const arquivoSolto = typeof window.obterArquivoGlbSelecionado === "function" ? window.obterArquivoGlbSelecionado() : null;
    if(arquivoSolto){
      processarUploadArquivo(arquivoSolto, resolve, status);
      return;
    }
    input.onchange = async (e)=>{
      const file = e.target.files[0];
      if(!file){ resolve(null); return; }
      processarUploadArquivo(file, resolve, status);
    };
    input.click();
  });
}

function processarUploadArquivo(file, resolve, status){
  if(!file.name.toLowerCase().endsWith(".glb")){
    status.textContent = "Selecione um arquivo .glb";
    status.style.color = "var(--error)";
    mostrarToast("Selecione um arquivo .glb");
    resolve(null);
    return;
  }
  if(file.size > 15 * 1024 * 1024){
    status.textContent = "Arquivo muito grande (máximo 15 MB)";
    status.style.color = "var(--error)";
    mostrarToast("Arquivo excede 15 MB");
    resolve(null);
    return;
  }
  status.textContent = "Enviando modelo 3D...";
  status.style.color = "var(--gold)";
  (async()=>{
    try{
      const restauranteId = window.RESTAURANTE_ATIVO_ID;
      if(!restauranteId){
        throw new Error("Restaurante não identificado");
      }
      const nomeArquivo = `${restauranteId}/${Date.now()}-${Math.random().toString(36).slice(2)}.glb`;
      const sb = supabaseClient.cliente();
      const { error } = await sb.storage.from("modelos-3d").upload(nomeArquivo, file, {
        contentType: "model/gltf-binary",
        upsert: false
      });
      if(error) throw error;
      const { data: urlData } = sb.storage.from("modelos-3d").getPublicUrl(nomeArquivo);
      status.textContent = "Modelo enviado com sucesso.";
      status.style.color = "var(--success)";
      mostrarToast("Modelo 3D enviado para o Supabase Storage");
      resolve(urlData.publicUrl);
    }catch(err){
      console.error("[Storage] upload falhou:", err);
      status.textContent = "Erro no upload: " + err.message;
      status.style.color = "var(--error)";
      mostrarToast("Erro ao enviar modelo 3D");
      resolve(null);
    }
  })();
}

/* ============ PRÉ-VISUALIZAÇÃO AO VIVO DE .GLB (arraste ou solte) ============ */
(function(){
  const drop = document.getElementById("drop-glb-card");
  const preview = document.getElementById("drop-glb-preview");
  const nomeEl = document.getElementById("drop-glb-nome");
  let arquivoSelecionado = null;

  function destacar(ativa){
    drop.style.borderColor = ativa ? "var(--gold-admin)" : "var(--border-admin)";
    drop.style.background = ativa ? "rgba(212,175,55,0.08)" : "var(--surface-2-admin)";
  }

  ["dragenter","dragover"].forEach((ev)=>{
    drop.addEventListener(ev, (e)=>{ e.preventDefault(); destacar(true); });
  });
  ["dragleave","drop"].forEach((ev)=>{
    drop.addEventListener(ev, (e)=>{ e.preventDefault(); destacar(false); });
  });

  drop.addEventListener("drop", (e)=>{
    const files = e.dataTransfer.files;
    if(files.length){ processarArquivo(files[0]); }
  });

  drop.addEventListener("click", ()=>{
    document.getElementById("input-upload-glb").click();
  });

  const input = document.getElementById("input-upload-glb");
  const status = document.getElementById("upload-status");
  input.onchange = (e)=>{
    const file = e.target.files[0];
    const nomeEl = document.getElementById("arquivo-glb-selecionado");
    if(nomeEl) nomeEl.textContent = file ? "Selecionado: " + file.name : "";
    if(file){ processarArquivo(file); }
  };

  function processarArquivo(file){
    if(!file){
      return;
    }
    if(!file.name.toLowerCase().endsWith(".glb")){
      status.textContent = "Selecione um arquivo .glb";
      status.style.color = "var(--error)";
      mostrarToast("Selecione um arquivo .glb");
      arquivoSelecionado = null;
      preview.src = "";
      nomeEl.textContent = "";
      return;
    }
    if(file.size > 15 * 1024 * 1024){
      status.textContent = "Arquivo muito grande (máximo 15 MB)";
      status.style.color = "var(--error)";
      mostrarToast("Arquivo excede 15 MB");
      arquivoSelecionado = null;
      preview.src = "";
      nomeEl.textContent = "";
      return;
    }
    arquivoSelecionado = file;
    nomeEl.textContent = file.name + "  (" + (file.size/1024/1024).toFixed(2) + " MB)";
    status.textContent = "";
    preview.src = URL.createObjectURL(file);
    preview.addEventListener("load", ()=>{
      status.textContent = "Pré-visualização carregada.";
      status.style.color = "var(--success)";
    }, {once:true});
    preview.addEventListener("error", ()=>{
      status.textContent = "Não foi possível renderizar este .glb";
      status.style.color = "var(--error)";
    }, {once:true});
    mostrarToast("Modelo carregado para pré-visualização");
  }

  window.obterArquivoGlbSelecionado = function(){
    return arquivoSelecionado;
  };
})();

function excluirPrato(id){
  if(!confirm("Excluir este prato do cardápio?")) return;
  const p = pratosAdmin.find(x=>x.id===id);
  if(p && p.modelo_url && p.modelo_url.includes("supabase.co/storage/v1/object/public/modelos-3d/")){
    excluirArquivoGlbStorage(p.modelo_url);
  }
  pratosAdmin = pratosAdmin.filter(x=>x.id!==id);
  renderTabelaPratos();
  mostrarToast("Prato removido (salve para persistir)");
}

function moverPrato(id, direcao){
  const idx = pratosAdmin.findIndex(x=>x.id===id);
  if(idx===-1) return;
  const novoIdx = idx + direcao;
  if(novoIdx<0 || novoIdx>=pratosAdmin.length) return;
  const [mover] = pratosAdmin.splice(idx,1);
  pratosAdmin.splice(novoIdx,0,mover);
  renderTabelaPratos();
  mostrarToast("Ordem atualizada — clique em Salvar pratos para persistir");
}

function toggleDisponivel(id){
  const p = pratosAdmin.find(x=>x.id===id);
  if(!p) return;
  p.disponivel = p.disponivel !== true;
  renderTabelaPratos();
  mostrarToast(p.disponivel?"Prato disponível":"Prato indisponível (não aparece no cardápio)");
}

function toggleEsgotadoHoje(id){
  const p = pratosAdmin.find(x=>x.id===id);
  if(!p) return;
  p.esgotadoHoje = p.esgotadoHoje === true;
  renderTabelaPratos();
  mostrarToast(p.esgotadoHoje?"Esgotado hoje — prato com badge no cardápio público":"Prato disponível novamente");
}

/* ============ PEDIDOS ============ */
function renderPedidos(){
  carregarPedidos();
  const filtroMesa = document.getElementById("filtro-mesa")?.value.trim()||"";
  const filtroStatus = document.getElementById("filtro-status")?.value||"todos";
  const tbody = document.getElementById("tbody-pedidos");
  const vazio = document.getElementById("vazio-pedidos");
  let lista = [...pedidos].sort((a,b)=>new Date(b.data||0)-new Date(a.data||0));
  if(filtroMesa) lista = lista.filter(p=>String(p.mesa||"").includes(filtroMesa));
  if(filtroStatus!=="todos") lista = lista.filter(p=>(p.status||"pendente")===filtroStatus);
  if(!tbody) return;
  if(lista.length===0){ tbody.innerHTML=""; vazio.style.display="block"; return; }
  vazio.style.display="none";
  function chipClasse(s){ return { pendente:"chip-pendente", preparando:"chip-preparando", pronto:"chip-pronto", "entregue_retirado":"chip-entregue-retirado", cancelado:"chip-cancelado", recebido:"chip-pendente" }[s]||"chip-pendente"; }
  function labelStatus(s){ return { pendente:"Pendente", preparando:"Preparando", pronto:"Pronto", "entregue_retirado":"Entregue / Retirado", cancelado:"Cancelado", recebido:"Pendente" }[s]||s; }
  function badgeModalidade(p){
    const m=p.modalidade||null;
    const lbl = m==="delivery"?"🛵 Delivery": m==="retirada"?"🛍️ Retirada": m==="mesa"?("🪑 Mesa "+(p.numero_mesa||p.mesa||"")):"";
    return m?`<span class="badge-modalidade badge-modalidade-${m}">${escapeHtml(lbl)}</span>`:"<span class=\"badge-modalidade\" style=\"opacity:.45;\">—</span>";
  }
  function botoesStatus(s,id){
    const classes="btn btn-sm";
    const cancelar=`<button class="${classes} btn-outline" onclick="toggleStatusPedido(${id},'cancelado')" style="color:var(--error);border-color:var(--error);" title="Cancelar">Cancelar</button>`;
    if(s==="pendente") return `<button class="${classes}" style="background:var(--gold);color:#040404;" onclick="toggleStatusPedido(${id},'preparando')" title="Aceitar / Preparar">Aceitar</button> ${cancelar}`;
    if(s==="preparando") return `<button class="${classes}" style="background:var(--gold);color:#040404;" onclick="toggleStatusPedido(${id},'pronto')" title="Marcar como Pronto">Pronto</button> ${cancelar}`;
    if(s==="pronto") return `<button class="${classes}" style="background:var(--success);color:#040404;" onclick="toggleStatusPedido(${id},'entregue_retirado')" title="Finalizar">Finalizar</button> ${cancelar}`;
    if(s==="cancelado") return `<button class="${classes}" style="background:var(--gold);color:#040404;" onclick="toggleStatusPedido(${id},'pendente')" title="Reabrir">Reabrir</button>`;
    return `<span style="color:var(--muted);font-size:11px;">Finalizado</span> ${cancelar}`;
  }
  tbody.innerHTML = lista.map(p=>{
    const itens = (p.itens||[]).map(i=>escapeHtml(i.nome)+" x"+escapeHtml(i.qtd)).join(" · ");
    const status = p.status_pedido||p.status||"pendente";
    const obs = p.obs?`<span title="${escapeHtml(p.obs)}">${escapeHtml(p.obs)}</span>`:"—";
    const comp = p.comprovante && ehDataUrlImagem(p.comprovante.dataUrl)
      ? `<img src="${escapeHtml(p.comprovante.dataUrl)}" class="comprovante-thumb" alt="Comprovante" onclick="abrirComprovante(${p.id})" title="Ver comprovante"><span style="color:var(--gold);font-weight:700;font-size:11px;display:block;margin-top:4px;">Enviado</span>`
      : `<span class="comprovante-vazio">—</span>`;
    return `<tr>
      <td style="font-family:'monospace';">${formatarHoraBrasilia(p.data)}</td>
      <td>${escapeHtml(p.mesa||"—")}</td>
      <td>${badgeModalidade(p)}</td>
      <td style="font-size:12px; color:var(--muted);">${itens||"—"}</td>
      <td>${formatarPreco(p.subtotal||0)}</td>
      <td>${p.desconto?`- ${formatarPreco(p.desconto)}`:"—"}</td>
      <td style="font-weight:700; color:var(--text);">${formatarPreco(p.total||0)}</td>
      <td style="font-size:12px; color:var(--muted);">${obs}</td>
      <td><span class="label-chip ${chipClasse(status)}" style="cursor:default;" onclick="toggleStatusPedido(${p.id})">${labelStatus(status)}</span></td>
      <td style="font-size:12px;">${botoesStatus(status,p.id)}</td>
      <td class="comprovante-cell">${comp}</td>
      <td>
        <a href="#" class="acao" style="color:var(--error);" onclick="excluirPedido(${p.id})">Excluir</a>
      </td>
    </tr>`;
  }).join("");
}

/* ============ RELATÓRIOS DE VENDAS ============ */
function renderRelatorios(){
  carregarPedidos();
  const periodo = document.getElementById("filtro-periodo")?.value||"dia";
  const agora = new Date();
  const fusoSP = "America/Sao_Paulo";

  let filtrados = [...pedidos];
  if(periodo === "dia"){
    const hoje = agora.toLocaleDateString("pt-BR", { timeZone: fusoSP });
    filtrados = filtrados.filter(p=>{
      const d = new Date(p.data||0).toLocaleDateString("pt-BR", { timeZone: fusoSP });
      return d === hoje;
    });
  } else if(periodo === "semana"){
    const inicioSemana = new Date(agora);
    inicioSemana.setDate(agora.getDate() - agora.getDay());
    inicioSemana.setHours(0,0,0,0);
    filtrados = filtrados.filter(p=>new Date(p.data||0) >= inicioSemana);
  } else if(periodo === "mes"){
    const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1);
    filtrados = filtrados.filter(p=>new Date(p.data||0) >= inicioMes);
  }

  const faturamento = filtrados.reduce((s,p)=>s+(p.total||0),0);
  const totalPedidos = filtrados.length;
  const ticketMedio = totalPedidos>0 ? faturamento/totalPedidos : 0;

  document.getElementById("rel-faturamento").textContent = formatarPreco(faturamento);
  document.getElementById("rel-total-pedidos").textContent = totalPedidos;
  document.getElementById("rel-ticket-medio").textContent = formatarPreco(ticketMedio);

  const porDia = {};
  filtrados.forEach(p=>{
    const d = new Date(p.data||0).toLocaleDateString("pt-BR", { timeZone: fusoSP });
    if(!porDia[d]) porDia[d] = { total:0, qtd:0 };
    porDia[d].total += p.total||0;
    porDia[d].qtd += 1;
  });
  const tbodyDia = document.getElementById("tbody-faturamento-dia");
  tbodyDia.innerHTML = Object.entries(porDia)
    .sort((a,b)=>new Date(b[0].replace(/(\d+)\/(\d+)\/(\d+)/, "$3-$2-$1")) - new Date(a[0].replace(/(\d+)\/(\d+)\/(\d+)/, "$3-$2-$1")))
    .map(([d,v])=>`<tr><td>${d}</td><td>${formatarPreco(v.total)}</td><td>${v.qtd}</td></tr>`).join("");

  const porPrato = {};
  filtrados.forEach(p=>{
    (p.itens||[]).forEach(i=>{
      if(!porPrato[i.nome]) porPrato[i.nome] = { qtd:0, receita:0 };
      porPrato[i.nome].qtd += i.qtd||0;
      porPrato[i.nome].receita += (i.subtotal||0);
    });
  });
  const tbodyPratos = document.getElementById("tbody-pratos-vendidos");
  tbodyPratos.innerHTML = Object.entries(porPrato)
    .sort((a,b)=>b[1].qtd - a[1].qtd)
    .slice(0,10)
    .map(([nome,v])=>`<tr><td>${escapeHtml(nome)}</td><td>${v.qtd}</td><td>${formatarPreco(v.receita)}</td></tr>`).join("");

  const vazio = document.getElementById("vazio-relatorios");
  if(filtrados.length===0){ vazio.style.display="block"; }
  else { vazio.style.display="none"; }
}

/* ============ ESTATÍSTICAS E MÉTRICA ============ */
async function renderEstatisticas(){
  const select = document.getElementById("filtro-analitica-periodo");
  const periodo = select ? select.value : "30_dias";
  const restauranteId = window.RESTAURANTE_ATIVO_ID || null;
  const esqueleto = document.getElementById("analytics-esqueleto");
  const conteudo = document.getElementById("analytics-conteudo");
  const vazio = document.getElementById("analytics-vazio");
  if(!restauranteId){
    if(esqueleto) esqueleto.style.display="none";
    if(conteudo) conteudo.style.display="none";
    if(vazio){ vazio.style.display="block"; document.getElementById("analytics-vazio-trecho").textContent = "Nenhum restaurante vinculado à sua conta."; }
    return;
  }
  await carregarPedidos();
  await Analytics.montar(restauranteId, periodo, pedidos);
}

/* ============ AVALIAÇÕES & NPS ============ */
async function renderAvaliacoes(){
  const restauranteId = window.RESTAURANTE_ATIVO_ID || null;
  const corpo = document.getElementById("tabela-avaliacoes-corpo");
  const vazio = document.getElementById("avaliacoes-vazio");
  const elMedia = document.getElementById("avaliacoes-media");
  const elTotal = document.getElementById("avaliacoes-total");
  const elAprov = document.getElementById("avaliacoes-aprovadas");
  const elPend = document.getElementById("avaliacoes-pendentes");
  if(!corpo) return;
  corpo.innerHTML = "";
  if(!restauranteId){ if(vazio) vazio.style.display = "block"; return; }

  let dados = [];
  if(supabaseClient && supabaseClient.disponivel()){
    try{
      const carregado = await supabaseClient.avaliacoes.carregar(restauranteId);
      if(Array.isArray(carregado)) dados = carregado;
    }catch(e){ console.warn("[Admin] renderAvaliacoes falhou:", e.message); }
  }

  const select = document.getElementById("filtro-avaliacoes-periodo");
  const periodo = select ? select.value : "todos";
  const agora = new Date();
  const filtrados = dados.filter(a=>{
    if(periodo==="todos") return true;
    const d = new Date(a.created_at||0);
    if(isNaN(d.getTime())) return false;
    if(periodo==="7_dias") return agora - d <= 7*24*60*60*1000;
    if(periodo==="30_dias") return agora - d <= 30*24*60*60*1000;
    if(periodo==="mes_atual"){
      return d.getMonth()===agora.getMonth() && d.getFullYear()===agora.getFullYear();
    }
    return true;
  });

  const total = filtrados.length;
  const media = total ? (filtrados.reduce((s,a)=>s+Number(a.nota||0),0)/total).toFixed(1) : "0.0";
  const aprovadas = filtrados.filter(a=>a.aprovado_vitrine).length;
  const pendentes = total - aprovadas;
  if(elMedia) elMedia.textContent = media;
  if(elTotal) elTotal.textContent = total;
  if(elAprov) elAprov.textContent = aprovadas;
  if(elPend) elPend.textContent = pendentes;
  if(vazio) vazio.style.display = filtrados.length ? "none" : "block";

  filtrados.forEach(a=>{
    const nota = Number(a.nota||0);
    const estrelas = "★".repeat(nota) + "☆".repeat(5-nota);
    const data = new Date(a.created_at||0).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo",hour12:false});
    const pedido = a.pedido_id || "—";
    const comentario = escapeHtml(a.comentario||"");
    const cliente = escapeHtml(a.nome_cliente||"Cliente");
    const aprovado = !!a.aprovado_vitrine;
    const badge = aprovado
      ? '<span style="color:var(--success); font-weight:700;">✓ Visível</span>'
      : '<span style="color:#f43f5e; font-weight:700;">Oculta</span>';
    const btnLabel = aprovado ? "Ocultar da vitrine" : "Exibir na vitrine";
    const btnClass = aprovado ? "btn-outline" : "btn";
    const tr = document.createElement("tr");
    tr.style.borderBottom = "1px solid var(--border)";
    tr.innerHTML = `
      <td style="padding:10px 14px; color:var(--muted);">${escapeHtml(data)}</td>
      <td style="padding:10px 14px; color:var(--text);">${cliente}</td>
      <td style="padding:10px 14px;"><span style="font-weight:700;">${estrelas}</span> <span style="color:var(--muted); font-size:11px;">${nota}</span></td>
      <td style="padding:10px 14px; color:var(--muted);">${pedido}</td>
      <td style="padding:10px 14px; color:var(--text);">${comentario||"—"}</td>
      <td style="padding:10px 14px;">${badge}</td>
      <td style="padding:10px 14px;"><button class="btn ${btnClass}" style="font-size:11px; padding:6px 10px;" onclick="window.alternarAvaliacaoAdmin('${escapeHtml(String(a.id))}', ${!aprovado}, ${restauranteId})">${btnLabel}</button></td>
    `;
    corpo.appendChild(tr);
  });
}

window.alternarAvaliacaoAdmin = async function(id, aprovado, restauranteId){
  const ok = await supabaseClient.avaliacoes.alternarAprovacao(id, aprovado, restauranteId);
  if(ok){
    mostrarToast(aprovado ? "Avaliação exibida na vitrine." : "Avaliação ocultada da vitrine.");
    renderAvaliacoes();
  } else {
    mostrarToast("Não foi possível atualizar a avaliação.");
  }
};

function exportarPDPDia(){
  carregarPedidos();
  const agora = new Date();
  const hoje = agora.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const filtrados = pedidos.filter(p=>{
    const d = new Date(p.data||0).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    return d === hoje;
  });

  if(filtrados.length===0){
    mostrarToast("Nenhuma venda hoje para exportar.");
    return;
  }

  const faturamento = filtrados.reduce((s,p)=>s+(p.total||0),0);
  const ticketMedio = faturamento/filtrados.length;

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(197, 160, 89);
  doc.text("Relatório de Vendas — " + hoje, 20, 20);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(100, 100, 100);
  doc.text("Petry 3D Cardápio Digital · Gerado em " + agora.toLocaleString("pt-BR"), 20, 32);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(30, 30, 30);
  doc.text("Resumo do Dia", 20, 48);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("Faturamento total: " + formatarPreco(faturamento), 20, 58);
  doc.text("Pedidos: " + filtrados.length, 20, 68);
  doc.text("Ticket médio: " + formatarPreco(ticketMedio), 20, 78);

  let y = 95;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Pedidos Detalhados", 20, y);
  y += 8;
  filtrados.forEach(p=>{
    const data = new Date(p.data||0).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", hour12:false });
    const itens = (p.itens||[]).map(i=>i.nome+" x"+i.qtd).join(", ");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`${data} · Mesa ${p.mesa||"-"} · ${formatarPreco(p.total||0)}`, 20, y);
    doc.text("  Itens: " + itens, 20, y+6);
    y += 16;
    if(y > 280){ doc.addPage(); y = 30; }
  });

  doc.save("relatorio_vendas_" + hoje.replace(/\//g,"-") + ".pdf");
  mostrarToast("PDF do dia exportado com sucesso.");
}

async function toggleStatusPedido(id, novoStatus){
  const p = pedidos.find(x=>x.id===id);
  if(!p) return;
  const fluxo = { pendente:"preparando", preparando:"pronto", pronto:"entregue_retirado", "entregue_retirado":"entregue_retirado", cancelado:"cancelado", recebido:"pendente" };
  const atual = p.status_pedido||p.status||"pendente";
  const alvo = novoStatus || fluxo[atual]||"pendente";
  p.status_pedido = alvo;
  p.status = alvo==="entregue_retirado" ? "entregue" : alvo==="cancelado" ? "recebido" : alvo;
  await salvarPedidos();
  renderPedidos();
  renderVisao();
  const rotulos = { pendente:"Pendente", preparando:"Preparando", pronto:"Pronto", "entregue_retirado":"Entregue / Retirado", cancelado:"Cancelado" };
  mostrarToast("Pedido: "+(rotulos[alvo]||alvo));
}

async function excluirPedido(id){
  if(!confirm("Excluir este pedido?")) return;
  pedidos = pedidos.filter(x=>x.id!==id);
  await salvarPedidos();
  renderPedidos();
  renderVisao();
  mostrarToast("Pedido excluído");
}

function abrirComprovante(id){
  const p = pedidos.find(x=>x.id===id);
  if(!p || !p.comprovante){ mostrarToast("Comprovante não encontrado."); return; }
  document.getElementById("comprovante-img").src = p.comprovante.dataUrl;
  document.getElementById("comprovante-meta").innerHTML = `<b>${escapeHtml(p.comprovante.nome||"comprovante")}</b><br>Enviado em ${escapeHtml(new Date(p.comprovante.data||p.data).toLocaleString("pt-BR"))}`;
  document.getElementById("modal-comprovante").classList.add("ativo");
}

function fecharComprovante(){
  document.getElementById("modal-comprovante").classList.remove("ativo");
  document.getElementById("comprovante-img").src = "";
}

async function limparPedidos(){
  if(!confirm("Tem certeza que deseja limpar todos os pedidos?")) return;
  pedidos = [];
  await salvarPedidos();
  renderPedidos();
  renderVisao();
  mostrarToast("Pedidos limpos");
}

/* ============ MESAS E COMANDAS ============ */
let comandasAdmin = [];

async function carregarComandasAdmin(){
  const restauranteId = window.RESTAURANTE_ATIVO_ID;
  if(!restauranteId) return;
  if(typeof supabaseClient !== "undefined" && supabaseClient.disponivel()){
    try{
      comandasAdmin = await supabaseClient.comandas.carregar(restauranteId) || [];
    }catch(e){ console.warn("[Admin] carregarComandasAdmin falhou:", e.message); comandasAdmin = []; }
  } else {
    try{
      const s = localStorage.getItem("petry3d_comandas");
      const slug = window.RESTAURANTE_ATIVO_SLUG || "demo";
      const todas = s ? JSON.parse(s) : [];
      comandasAdmin = todas.filter(c=>c.restaurante_id==restauranteId || c.slug===slug);
    }catch(e){ comandasAdmin = []; }
  }
}
function persistirComandaAdmin(comanda){
  try{
    const s = localStorage.getItem("petry3d_comandas");
    const lista = s ? JSON.parse(s) : [];
    const idx = lista.findIndex(c=>c.codigo_comanda===comanda.codigo_comanda);
    if(idx>=0) lista[idx]={...lista[idx], ...comanda, updated_at:new Date().toISOString()};
    else lista.push({...comanda, created_at:comanda.created_at||new Date().toISOString(), updated_at:new Date().toISOString()});
    localStorage.setItem("petry3d_comandas", JSON.stringify(lista));
  }catch(e){}
  if(typeof supabaseClient !== "undefined" && supabaseClient.disponivel()){
    try{ supabaseClient.comandas.salvar({...comanda, restaurante_id: window.RESTAURANTE_ATIVO_ID||null}); }
    catch(e){ console.warn("[Admin] salvar comanda Supabase falhou:", e.message); }
  }
}
function comandaDaMesa(numeroMesa){
  return comandasAdmin.find(c=>String(c.mesa)===String(numeroMesa) && (c.status==="aberta"||c.status==="fechamento_solicitado"));
}
function abrirComandaMesa(numero){
  const nome=prompt("Nome do cliente que abre a comanda da Mesa "+numero+":");
  if(!nome) return;
  const pin=prompt("PIN de 4 dígitos para a comanda:");
  if(!/^\d{4}$/.test(pin||"")){ mostrarToast("PIN deve ter 4 dígitos"); return; }
  const slug=window.RESTAURANTE_ATIVO_SLUG||"demo";
  const codigo=`COM-${String(slug).toUpperCase()}-${String(numero).toUpperCase()}-${Math.random().toString(36).slice(2,6).toUpperCase()}`;
  const comanda={ codigo_comanda:codigo, mesa:String(numero), nome_cliente:nome, pin:pin, status:"aberta", consumo_total:0, fechamento_solicitado:false, restaurante_id:window.RESTAURANTE_ATIVO_ID||null, slug, created_at:new Date().toISOString() };
  comandasAdmin.push(comanda);
  persistirComandaAdmin(comanda);
  const m=mesas.find(x=>String(x.numero)===String(numero));
  if(m){ m.ativa=true; salvarMesas(); }
  renderMesas(); renderVisao();
  mostrarToast("Comanda aberta na Mesa "+numero);
}
async function verComandaMesa(numero){
  const c=comandaDaMesa(numero);
  if(!c){ mostrarToast("Comanda não encontrada"); return; }
  const acao=prompt(`Comanda Mesa ${numero}\nCliente: ${c.nome_cliente||"—"}\nConsumo: ${formatarPreco(Number(c.consumo_total||0))}\nStatus: ${c.status}\n\nDigite: item (adicionar item manual) | imprimir | encerrar | cancelar`);
  if(!acao) return;
  const op=String(acao).trim().toLowerCase();
  if(op==="item"){ adicionarItemComandaMesa(numero); return; }
  if(op==="imprimir"){ imprimirResumoComanda(numero); return; }
  if(op==="encerrar"){ encerrarComandaMesa(numero); return; }
  mostrarToast("Ação cancelada");
}
async function adicionarItemComandaMesa(numero){
  const c=comandaDaMesa(numero);
  if(!c){ mostrarToast("Comanda não encontrada"); return; }
  const nome=prompt("Nome do item:");
  if(!nome) return;
  const preco=parseFloat(prompt("Preço do item (ex: 48.00):")||"0");
  if(!preco||preco<=0){ mostrarToast("Preço inválido"); return; }
  const qtd=parseInt(prompt("Quantidade:")||"1",10)||1;
  const sub=preco*qtd;
  c.consumo_total=Number(c.consumo_total||0)+sub;
  const itens=c.itens||[];
  itens.push({nome, qtd, preco, subtotal:sub});
  c.itens=itens;
  c.updated_at=new Date().toISOString();
  persistirComandaAdmin(c);
  renderMesas();
  mostrarToast(`Item adicionado à Mesa ${numero} (+${formatarPreco(sub)})`);
}
async function encerrarComandaMesa(numero){
  const c=comandaDaMesa(numero);
  if(!c){ mostrarToast("Comanda não encontrada"); return; }
  if(!confirm(`Encerrar a Mesa ${numero} (consumo ${formatarPreco(Number(c.consumo_total||0))})?`)) return;
  c.status="encerrada"; c.fechamento_solicitado=false; c.fechado_em=new Date().toISOString(); c.updated_at=new Date().toISOString();
  persistirComandaAdmin(c);
  const m=mesas.find(x=>String(x.numero)===String(numero));
  if(m){ m.ativa=false; salvarMesas(); }
  renderMesas(); renderVisao();
  mostrarToast("Mesa "+numero+" encerrada e liberada");
}
function imprimirResumoComanda(numero){
  const c=comandaDaMesa(numero);
  if(!c){ mostrarToast("Comanda não encontrada"); return; }
  const itens=c.itens||[];
  const itensHtml=itens.map(i=>`<tr><td style="padding:6px 10px;border-bottom:1px solid #ddd;">${escapeHtml(i.nome)}</td><td style="padding:6px 10px;border-bottom:1px solid #ddd;text-align:right;">x${i.qtd}</td><td style="padding:6px 10px;border-bottom:1px solid #ddd;text-align:right;">${formatarPreco((i.preco||0)*(i.qtd||1))}</td></tr>`).join("");
  const total=Number(c.consumo_total||0);
  const win=window.open("","_blank");
  win.document.write(`<html><head><style>body{font-family:Inter,sans-serif;background:#030302;color:#f7f3ea;padding:20px;}table{width:100%;border-collapse:collapse;}th{text-align:left;color:#8a9e8c;font-size:11px;text-transform:uppercase;padding:8px 10px;}td{padding:8px 10px;}h2{color:#d4af37;font-family:Playfair Display,serif;} .total{font-weight:800;color:#d4af37;font-size:16px;margin-top:16px;text-align:right;}</style></head><body><h2>Resumo da Comanda — Mesa ${escapeHtml(numero)}</h2><p>${escapeHtml(c.nome_cliente||"—")} · ${new Date().toLocaleString("pt-BR")}</p><table><thead><tr><th>Item</th><th>Qtd</th><th>Subtotal</th></tr></thead><tbody>${itensHtml}</tbody></table><div class="total">Total: ${formatarPreco(total)}</div><p style="font-size:11px;color:#8a9e8c;margin-top:20px;">Petry 3D — Comanda ${escapeHtml(c.codigo_comanda)}</p></body></html>`);
  win.document.close();
  win.print();
}
function renderMesas(){
  carregarMesas();
  const restauranteId = window.RESTAURANTE_ATIVO_ID;
  if(restauranteId){ carregarComandasAdmin(); }
  const grid = document.getElementById("grid-mesas");
  if(!grid) return;
  const livre = mesas.filter(m=>!m.ativa).length;
  const ocupada = mesas.filter(m=>m.ativa).length;
  const solicitando = comandasAdmin.filter(c=>c.status==="fechamento_solicitado").length;
  const ordenadas = [...mesas].sort((a,b)=>{
    const ca = comandaDaMesa(a.numero); const cb = comandaDaMesa(b.numero);
    const pa = ca? (ca.status==="fechamento_solicitado"?0: ca.status==="aberta"?1:2) : 2;
    const pb = cb? (cb.status==="fechamento_solicitado"?0: cb.status==="aberta"?1:2) : 2;
    return pa-pb || String(a.numero).localeCompare(String(b.numero));
  });
  grid.innerHTML = `<div class="mesas-resumo" style="display:flex; gap:10px; margin-bottom:14px; flex-wrap:wrap;">
    <div class="mesas-chip"><span>Livres</span><span class="mesas-num">${livre}</span></div>
    <div class="mesas-chip"><span>Ocupadas</span><span class="mesas-num">${ocupada}</span></div>
    <div class="mesas-chip"><span style="color:var(--error-admin)">Conta pedida</span><span class="mesas-num" style="color:var(--error-admin)">${solicitando}</span></div>
  </div>${ordenadas.map(m=>{
    const c = comandaDaMesa(m.numero);
    const aberta = c && (c.status==="aberta"||c.status==="fechamento_solicitado");
    const pedidoConta = c && c.status==="fechamento_solicitado";
    const consumo = c? Number(c.consumo_total||0) : 0;
    const abertaDesde = c? new Date(c.created_at||0) : null;
    const tempo = abertaDesde? ` · ${Math.max(0,Math.floor((Date.now()-abertaDesde.getTime())/60000))} min` : "";
    const acaoPrimaria = pedidoConta ? `onclick="encerrarComandaMesa(${JSON.stringify(m.numero)})" style="background:var(--error-admin);color:#fff"` :
                       aberta ? `onclick="verComandaMesa(${JSON.stringify(m.numero)})"` : `onclick="abrirComandaMesa(${JSON.stringify(m.numero)})"`;
    const acaoTexto = pedidoConta ? "Receber/Encerrar" : (aberta?"Ver Comanda":"Abrir Comanda");
    return `<div class="mesa-card ${pedidoConta?'mesa-pedindo-conta':(aberta?'mesa-ocupada':'mesa-livre')}">
      <div class="mesa-header">
        <div class="mesa-nome">Mesa ${escapeHtml(m.numero)} ${pedidoConta?'<span style="color:var(--error-admin);font-size:11px;margin-left:6px;">⚠ conta pedida</span>':''}</div>
        <span class="mesa-status">${pedidoConta?'Conta pedida':(aberta?'Ocupada':'Livre')}</span>
      </div>
      <div class="mesa-corpo">
        ${aberta?`<div class="mesa-info" style="font-size:12px;">
          <div style="display:flex;justify-content:space-between;">
            <span>${escapeHtml(c.nome_cliente||"Cliente")}</span><span>${formatarPreco(consumo)}${tempo}</span>
          </div>
          <div style="font-size:11px;color:var(--muted-admin);margin-top:3px;">PIN ${escapeHtml(c.pin||"—")} · ${c.status==="fechamento_solicitado"?"aguardando fechamento":"aberta"}</div>
        </div>`:`<div class="mesa-info">Pronta para receber clientes.</div>`}
      </div>
      <div style="display:flex;gap:6px;margin-top:8px;">
        <button class="mesa-toggle" ${acaoPrimaria}>${acaoTexto}</button>
        ${aberta?`<button class="mesa-toggle" style="flex:1;font-size:12px;padding:8px;" onclick="adicionarItemComandaMesa(${JSON.stringify(m.numero)})">+ Item</button>`:""}
        ${aberta?`<button class="mesa-toggle" style="flex:1;font-size:12px;padding:8px;" onclick="imprimirResumoComanda(${JSON.stringify(m.numero)})">Imprimir</button>`:""}
      </div>
    </div>`;
  }).join("")}`;
}
async function adicionarMesa(){
  const el = document.getElementById("nova-mesa");
  const num = el.value.trim();
  if(!num){ mostrarToast("Informe o número da mesa"); el.focus(); return; }
  if(mesas.find(m=>m.numero===num)){ mostrarToast("Esta mesa já existe"); return; }
  mesas.push({ id:Date.now(), numero:num, ativa:false, restaurante_id: window.RESTAURANTE_ATIVO_ID || null });
  await salvarMesas();
  el.value="";
  renderMesas();
  renderVisao();
  mostrarToast("Mesa "+num+" adicionada");
}
async function toggleMesa(id){
  const m = mesas.find(x=>x.id===id);
  if(!m) return;
  const c = comandaDaMesa(m.numero);
  if(c && c.status!=="encerrada"){
    if(!confirm("Esta mesa tem uma comanda aberta. Deseja mesmo liberá-la?")) return;
    c.status="encerrada"; c.fechado_em=new Date().toISOString(); persistirComandaAdmin(c);
  }
  m.ativa = !m.ativa;
  await salvarMesas();
  renderMesas();
  renderVisao();
  renderComandas();
  mostrarToast(m.ativa?"Mesa ocupada":"Mesa liberada");
}

/* ============ COMANDAS (gestão dedicada) ============ */
async function renderComandas(){
  await carregarComandasAdmin();
  const filtroMesa = document.getElementById("filtro-comanda-mesa")?.value.trim()||"";
  const filtroStatus = document.getElementById("filtro-comanda-status")?.value||"todos";
  const tbody = document.getElementById("tbody-comandas");
  const vazio = document.getElementById("vazio-comandas");
  if(!tbody) return;

  let lista = [...comandasAdmin].sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0));
  if(filtroMesa) lista = lista.filter(c=>String(c.mesa||"").includes(filtroMesa));
  if(filtroStatus!=="todos") lista = lista.filter(c=>c.status===filtroStatus);

  const abertas = comandasAdmin.filter(c=>c.status==="aberta").length;
  const pedindo = comandasAdmin.filter(c=>c.status==="fechamento_solicitado").length;
  const encerradas = comandasAdmin.filter(c=>c.status==="encerrada").length;
  const consumoTotal = comandasAdmin.reduce((s,c)=>s+(Number(c.consumo_total||0)),0);
  document.getElementById("comanda-total-abertas").textContent = abertas;
  document.getElementById("comanda-total-pedindo").textContent = pedindo;
  document.getElementById("comanda-consumo-total").textContent = formatarPreco(consumoTotal);
  document.getElementById("comanda-total-encerradas").textContent = encerradas;

  if(lista.length===0){ tbody.innerHTML=""; vazio.style.display="block"; return; }
  vazio.style.display="none";
  const statusLabel = { aberta:"Aberta", fechamento_solicitado:"Conta pedida", encerrada:"Encerrada" };
  const statusChip = { aberta:"chip-pendente", fechamento_solicitado:"chip-preparando", encerrada:"chip-concluido" };
  tbody.innerHTML = lista.map(c=>{
    const itensHtml = (c.itens||[]).map(i=>escapeHtml(i.nome)+" x"+i.qtd).join(", ");
    const acaoPrimaria = c.status==="fechamento_solicitado"
      ? `onclick="encerrarComandaMesa('${escapeHtml(String(c.mesa))}')" style="background:var(--error-admin);color:#fff"`
      : c.status==="aberta"
      ? `onclick="verComandaMesa('${escapeHtml(String(c.mesa))}')" `
      : `onclick="abrirComandaMesa('${escapeHtml(String(c.mesa))}')" `;
    const acaoTexto = c.status==="fechamento_solicitado" ? "Receber/Encerrar" : (c.status==="aberta" ? "Ver Comanda" : "Abrir Comanda");
    return `<tr>
      <td style="font-weight:800; color:var(--text-admin);">Mesa ${escapeHtml(String(c.mesa))}</td>
      <td style="color:var(--text-admin);">${escapeHtml(c.nome_cliente||"—")}</td>
      <td style="color:var(--text-admin); font-weight:700;">${formatarPreco(Number(c.consumo_total||0))}</td>
      <td><span class="label-chip ${statusChip[c.status]||"chip-pendente"}" style="cursor:default;">${statusLabel[c.status]||c.status}</span></td>
      <td style="font-family:monospace; font-size:12px; color:var(--muted-admin);">${escapeHtml(c.pin||"—")}</td>
      <td style="font-family:monospace; font-size:11px; color:var(--muted-admin);">${escapeHtml(c.codigo_comanda||"—")}</td>
      <td style="font-size:12px;">
        <button class="btn btn-sm btn-outline" ${acaoPrimaria} title="${acaoTexto}">${acaoTexto}</button>
        ${c.status==="aberta"||c.status==="fechamento_solicitado"
          ? `<button class="btn btn-sm btn-outline" onclick="adicionarItemComandaMesa('${escapeHtml(String(c.mesa))}')" style="margin-left:6px;">+ Item</button>
             <button class="btn btn-sm btn-outline" onclick="imprimirResumoComanda('${escapeHtml(String(c.mesa))}')" style="margin-left:6px;">Imprimir</button>`
          : ""
        }
      </td>
    </tr>`;
  }).join("");
}

async function limparComandas(){
  if(!confirm("Tem certeza que deseja limpar todas as comandas?")) return;
  try{
    const s = localStorage.getItem("petry3d_comandas");
    if(s){
      const lista = JSON.parse(s);
      const slug = window.RESTAURANTE_ATIVO_SLUG || "demo";
      const restante = lista.filter(c=>!(c.restaurante_id==window.RESTAURANTE_ATIVO_ID || c.slug===slug));
      localStorage.setItem("petry3d_comandas", JSON.stringify(restante));
    }
  }catch(e){}
  comandasAdmin = [];
  renderComandas();
  renderMesas();
  renderVisao();
  mostrarToast("Comandas limpas");
}

/* ============ CUPOM ============ */
function renderCupons(){
  carregarCupons();
  const tbody = document.getElementById("tbody-cupons");
  const vazio = document.getElementById("vazio-cupons");
  if(!tbody) return;
  const hoje=new Date().toISOString().split("T")[0];
  if(cupons.length===0){ tbody.innerHTML=""; vazio.style.display="block"; return; }
  vazio.style.display="none";
  tbody.innerHTML = cupons.map(c=>{
    const expirado = c.validoAte && hoje > c.validoAte;
    const status = !c.ativo ? "Inativo" : (expirado?"Expirado":"Ativo");
    const statusClass = !c.ativo?"inativo":(expirado?"expirado":"ativo");
    return `<tr style="border-bottom:1px solid var(--border);">
      <td style="padding:12px 10px; font-size:13px; color:var(--text); font-weight:700;">${escapeHtml(c.codigo)}</td>
      <td style="padding:12px 10px; font-size:13px; color:var(--text);">${c.tipo==="percentual"?escapeHtml(c.valor)+"%":("R$ "+escapeHtml(c.valor.toFixed(2).replace(".",",")))}</td>
      <td style="padding:12px 10px; font-size:13px; color:var(--text);">${c.tipo==="percentual"?"% desconto":"R$ desconto"}</td>
      <td style="padding:12px 10px; font-size:13px; color:var(--text);">${escapeHtml(c.validoAte||"—")}</td>
      <td style="padding:12px 10px;">
        <span class="chip-cupon ${statusClass}" style="font-size:11px; padding:4px 10px; border-radius:10px; text-transform:uppercase; font-weight:700;">${status}</span>
      </td>
      <td style="padding:12px 10px; text-align:right;">
        <button class="btn-icon" onclick="toggleCupom(${c.id})" title="${c.ativo?'Desativar':'Ativar'}" style="color:${c.ativo?'var(--error)':'var(--success)'};">${c.ativo?'⏸':'▶'}</button>
        <button class="btn-icon" onclick="removerCupom(${c.id})" title="Excluir" style="color:var(--muted); margin-left:6px;">🗑</button>
      </td>
    </tr>`;
  }).join("");
}
async function adicionarCupom(){
  const codigo=document.getElementById("cupom-codigo").value.trim().toUpperCase();
  const tipo=document.getElementById("cupom-tipo").value;
  const valor=parseFloat(document.getElementById("cupom-valor").value);
  const validoAte=document.getElementById("cupom-valido-ate").value;
  if(!codigo){ mostrarToast("Informe o código"); return; }
  if(!valor||valor<=0){ mostrarToast("Informe um valor válido"); return; }
  if(cupons.find(c=>c.codigo===codigo)){ mostrarToast("Este código já existe"); return; }
  cupons.push({ id:Date.now(), codigo, tipo, valor, validoAte:validoAte||null, ativo:true });
  await salvarCupons();
  document.getElementById("cupom-codigo").value="";
  document.getElementById("cupom-valor").value="";
  document.getElementById("cupom-valido-ate").value="";
  renderCupons();
  mostrarToast("Cupom "+codigo+" criado");
}
async function toggleCupom(id){
  const c=cupons.find(x=>x.id===id);
  if(!c) return;
  c.ativo=!c.ativo;
  await salvarCupons();
  renderCupons();
  mostrarToast(c.ativo?"Cupom ativado":"Cupom desativado");
}
async function removerCupom(id){
  if(!confirm("Excluir este cupom?")) return;
  cupons=cupons.filter(x=>x.id!==id);
  await salvarCupons();
  renderCupons();
  mostrarToast("Cupom excluído");
}

/* ============ SALVAR DADOS ============ */
async function salvarDados(){
  btnLoading(document.getElementById("btn-salvar-dados"), true);
  try{
    const dados = {
      id: window.RESTAURANTE_ATIVO_ID,
      slug: window.RESTAURANTE_ATIVO_SLUG,
      restaurante_id: window.RESTAURANTE_ATIVO_ID,
      nome: document.getElementById("input-nome").value.trim() || PADRAO.nome,
      endereco: document.getElementById("input-endereco").value.trim() || PADRAO.endereco,
      enderecoMaps: document.getElementById("input-endereçomaps").value.trim() || PADRAO.enderecoMaps,
      horario: document.getElementById("input-horario").value.trim() || PADRAO.horario,
      telefone: document.getElementById("input-telefone").value.trim() || PADRAO.telefone,
      mesa: document.getElementById("input-mesa").value.trim() || PADRAO.mesa,
      pix: document.getElementById("input-pix").value.trim() || "",
      modelo: document.getElementById("admin-modelo")?.textContent || PADRAO.modelo,
      pratos: pratosAdmin
    };
    salvarDadosLocal(dados);
    if(supabaseClient.disponivel()){
      try{
        await supabaseClient.restaurante.salvar(dados);
      }catch(e){ console.warn("[Supabase] salvarDados falhou:", e.message); }
    }
    const alert = document.getElementById("alert");
    alert.classList.add("show");
    setTimeout(()=>alert.classList.remove("show"), 2500);
    mostrarToast("Dados salvos");
  }finally{
    btnLoading(document.getElementById("btn-salvar-dados"), false);
  }
}
async function salvarPratos(){
  btnLoading(document.getElementById("btn-salvar-pratos"), true);
  try{
    const d = carregarDados();
    d.id = window.RESTAURANTE_ATIVO_ID;
    d.slug = window.RESTAURANTE_ATIVO_SLUG;
    d.restaurante_id = window.RESTAURANTE_ATIVO_ID;
    d.pratos = pratosAdmin;
    salvarDadosLocal(d);
    if(supabaseClient.disponivel()){
      try{
        await supabaseClient.restaurante.salvar(d);
      }catch(e){ console.warn("[Supabase] salvarPratos falhou:", e.message); }
    }
    const alert = document.getElementById("alert");
    alert.textContent = "Pratos salvos com sucesso.";
    alert.classList.add("show");
    setTimeout(()=>{ alert.textContent = "Alterações salvas com sucesso."; alert.classList.remove("show"); }, 2500);
    mostrarToast("Pratos salvos");
  }finally{
    btnLoading(document.getElementById("btn-salvar-pratos"), false);
  }
}

/* ============ IDENTIDADE VISUAL (white-label) ============ */
let visLogoUrlAtual = null;
let visBannerUrlAtual = null;

function setCor(pickerId, hexId, swatchId, valor){
  const picker=document.getElementById(pickerId); const hex=document.getElementById(hexId); const swatch=document.getElementById(swatchId);
  const v = valor || "#d4af37";
  if(picker) picker.value = v;
  if(hex) hex.value = v;
  if(swatch) swatch.style.backgroundColor = v;
}
function sincCor(pickerId, hexId, swatchId){
  const picker=document.getElementById(pickerId); const hex=document.getElementById(hexId); const swatch=document.getElementById(swatchId);
  if(!picker||!hex) return;
  picker.addEventListener("input",()=>{
    hex.value=picker.value; if(swatch) swatch.style.backgroundColor=picker.value; atualizarPreviewIdentidade();
  });
  hex.addEventListener("input",()=>{
    let v=hex.value.trim(); if(!v.startsWith("#")) v="#"+v;
    if(/^#[0-9A-Fa-f]{6}$/.test(v)){ picker.value=v; if(swatch) swatch.style.backgroundColor=v; }
    atualizarPreviewIdentidade();
  });
}
function validarImagemArquivo(file){
  if(!file) return {ok:true};
  const ext=file.name.split(".").pop().toLowerCase();
  if(!["png","jpg","jpeg","webp"].includes(ext)) return {ok:false, msg:"Use apenas .png, .jpg ou .webp."};
  if(file.size>5*1024*1024) return {ok:false, msg:"A imagem deve ter no máximo 5 MB."};
  return {ok:true};
}
function urlPublicoStorage(bucket, caminho){
  if(!supabaseClient.disponivel()) return null;
  try{ const { data } = supabaseClient.cliente().storage.from(bucket).getPublicUrl(caminho); return data && data.publicUrl ? data.publicUrl : null; }catch(e){ return null; }
}
function caminhoDaUrlPublica(url, bucket){
  if(!url) return null;
  const marker=`/object/public/${bucket}/`; const i=url.indexOf(marker);
  if(i<0) return null; return url.slice(i+marker.length);
}
async function removerArquivoIdentidade(urlAntiga, bucket){
  if(!urlAntiga) return;
  const caminho=caminhoDaUrlPublica(urlAntiga, bucket); if(!caminho) return;
  try{ if(supabaseClient.disponivel()){ await supabaseClient.cliente().storage.from(bucket).remove([caminho]); } }catch(e){ console.warn("[Identidade] remoção antiga falhou:", e.message); }
}
async function uploadIdentidade(file, tipo, restauranteId){
  if(!file) return null;
  const val=validarImagemArquivo(file); if(!val.ok){ mostrarToast(val.msg); return null; }
  if(!restauranteId){ mostrarToast("Nenhum restaurante ativo."); return null; }
  const ext=file.name.split(".").pop().toLowerCase();
  const caminho=`${restauranteId}/${tipo}-${Date.now()}-${Math.floor(Math.random()*10000)}.${ext}`;
  try{
    if(!supabaseClient.disponivel()){ mostrarToast("Supabase não configurado."); return null; }
    const { error } = await supabaseClient.cliente().storage.from("identidade-visual").upload(caminho, file, { upsert:false, contentType:file.type });
    if(error) throw error;
    return urlPublicoStorage("identidade-visual", caminho);
  }catch(e){ mostrarToast("Falha ao enviar "+tipo+": "+e.message); return null; }
}
function mostrarPreviewLogo(url){
  const img=document.getElementById("preview-logo"); const txt=document.getElementById("preview-logo-texto");
  if(img){ img.src=url; img.style.display="block"; }
  if(txt) txt.style.display="none";
}
function mostrarPreviewBanner(url){
  const img=document.getElementById("preview-banner"); const txt=document.getElementById("preview-banner-texto");
  if(img){ img.src=url; img.style.display="block"; }
  if(txt) txt.style.display="none";
}
function raioBorda(estilo){ return estilo==="reto"?"2px": estilo==="medio"?"8px":"16px"; }
function atualizarPreviewIdentidade(){
  const corP=document.getElementById("input-cor-primaria").value||"#d4af37";
  const corS=document.getElementById("input-cor-secundaria").value||"#e8dcc8";
  const corF=document.getElementById("input-cor-fundo").value||"#030302";
  const fonte=document.getElementById("select-fonte-principal").value||"Inter";
  const borda=document.getElementById("select-estilo-borda").value||"arredondado";
  const layout=document.getElementById("select-layout-cardapio").value||"grade";
  const logo=document.getElementById("preview-logo").src || "";
  const card=document.getElementById("preview-card"); const prevNome=document.getElementById("prev-nome");
  const prevDesc=document.getElementById("prev-desc"); const prevBtn=document.querySelector("#preview-card .btn-prev");
  const prevTag=document.querySelector("#preview-card .tag-prev"); const prevLogo=document.getElementById("prev-logo");
  if(card){
    card.style.background=corF; card.style.borderRadius=raioBorda(borda);
    card.style.borderColor="rgba(255,255,255,0.08)";
  }
  if(prevNome){ prevNome.style.color=corP; prevNome.style.fontFamily=(fonte==="Playfair Display"?"'Playfair Display', serif":fonte+", sans-serif"); }
  if(prevDesc){ prevDesc.style.color="#8a8a82"; }
  if(prevBtn){ prevBtn.style.background=corP; prevBtn.style.color="#040404"; prevBtn.style.borderRadius=raioBorda(borda); }
  if(prevTag){ prevTag.style.borderColor=corS; prevTag.style.color=corS; prevTag.style.borderRadius=raioBorda(borda); }
  if(prevLogo){ prevLogo.src = logo || ""; prevLogo.style.display = logo ? "block" : "none"; }
  card.style.display = layout==="lista"?"block":"block";
}
function restaurarCoresPadrao(){
  setCor("input-cor-primaria","input-cor-primaria-hex","swatch-primaria","#d4af37");
  setCor("input-cor-secundaria","input-cor-secundaria-hex","swatch-secundaria","#e8dcc8");
  setCor("input-cor-fundo","input-cor-fundo-hex","swatch-fundo","#030302");
  atualizarPreviewIdentidade();
  mostrarToast("Cores restauradas ao padrão");
}
async function carregarIdentidadeVisual(){
  const restauranteId = window.RESTAURANTE_ATIVO_ID; if(!restauranteId) return;
  let cfg = null;
  try{ if(supabaseClient.disponivel()){ cfg = await supabaseClient.configuracao.carregar(restauranteId); } }catch(e){ console.warn("[Identidade] carregar falhou:", e.message); }
  if(!cfg) cfg = {};
  setCor("input-cor-primaria","input-cor-primaria-hex","swatch-primaria", cfg.cor_primaria || "#d4af37");
  setCor("input-cor-secundaria","input-cor-secundaria-hex","swatch-secundaria", cfg.cor_secundaria || "#e8dcc8");
  setCor("input-cor-fundo","input-cor-fundo-hex","swatch-fundo", cfg.cor_fundo_custom || "#030302");
  const selTema=document.getElementById("select-tema-padrao"); if(selTema) selTema.value=cfg.tema_padrao||"escuro";
  const selFonte=document.getElementById("select-fonte-principal"); if(selFonte) selFonte.value=cfg.fonte_principal||"Inter";
  const selBorda=document.getElementById("select-estilo-borda"); if(selBorda) selBorda.value=cfg.estilo_borda||"arredondado";
  const selLayout=document.getElementById("select-layout-cardapio"); if(selLayout) selLayout.value=cfg.layout_cardapio||"grade";
  const toggleTroca=document.getElementById("toggle-permitir-troca-tema"); if(toggleTroca) toggleTroca.classList.toggle("ativo", cfg.permitir_troca_tema!==false);
  const tgDelivery=document.getElementById("toggle-aceita-delivery"); if(tgDelivery) tgDelivery.classList.toggle("ativo", cfg.aceita_delivery!==false);
  const tgRetirada=document.getElementById("toggle-aceita-retirada"); if(tgRetirada) tgRetirada.classList.toggle("ativo", cfg.aceita_retirada!==false);
  const tgMesa=document.getElementById("toggle-aceita-mesa"); if(tgMesa) tgMesa.classList.toggle("ativo", cfg.aceita_mesa!==false);
  const tgGarcom=document.getElementById("toggle-aceita-garcom"); if(tgGarcom) tgGarcom.classList.toggle("ativo", cfg.aceita_garcom!==false);
  const tgServico=document.getElementById("toggle-servico-disponible"); if(tgServico) tgServico.classList.toggle("ativo", cfg.servico_disponible!==false);
  const tgReserva=document.getElementById("toggle-mostrar-reserva"); if(tgReserva) tgReserva.classList.toggle("ativo", cfg.mostrar_reserva!==false);
  const tgFiltroPreco=document.getElementById("toggle-mostrar-filtro-preco"); if(tgFiltroPreco) tgFiltroPreco.classList.toggle("ativo", cfg.mostrar_filtro_preco!==false);
  const inpTempo=document.getElementById("input-tempo-preparo"); if(inpTempo) inpTempo.value=cfg.tempo_preparo_estimado!=null?cfg.tempo_preparo_estimado:30;
  const inpAbertura=document.getElementById("input-hora-abertura"); if(inpAbertura) inpAbertura.value=cfg.hora_abertura||"";
  const inpFechamento=document.getElementById("input-hora-fechamento"); if(inpFechamento) inpFechamento.value=cfg.hora_fechamento||"";
  window.bairrosCadastros = Array.isArray(cfg.bairros) ? cfg.bairros : [];
  renderBairros();
  visLogoUrlAtual = cfg.logo_url || null; visBannerUrlAtual = cfg.banner_url || null;
  if(visLogoUrlAtual) mostrarPreviewLogo(visLogoUrlAtual);
  if(visBannerUrlAtual) mostrarPreviewBanner(visBannerUrlAtual);
  atualizarPreviewIdentidade();
}
async function salvarIdentidadeVisual(){
  const restauranteId = window.RESTAURANTE_ATIVO_ID; if(!restauranteId){ mostrarToast("Nenhum restaurante ativo."); return; }
  btnLoading(document.getElementById("btn-salvar-identidade"), true);
  try{
    const selTema=document.getElementById("select-tema-padrao"); const selFonte=document.getElementById("select-fonte-principal");
    const selBorda=document.getElementById("select-estilo-borda"); const selLayout=document.getElementById("select-layout-cardapio");
    const toggleTroca=document.getElementById("toggle-permitir-troca-tema");
    const tgDelivery=document.getElementById("toggle-aceita-delivery");
    const tgRetirada=document.getElementById("toggle-aceita-retirada");
    const tgMesa=document.getElementById("toggle-aceita-mesa");
    const tgGarcom=document.getElementById("toggle-aceita-garcom");
    const tgServico=document.getElementById("toggle-servico-disponible");
    const tgReserva=document.getElementById("toggle-mostrar-reserva");
    const tgFiltroPreco=document.getElementById("toggle-mostrar-filtro-preco");
    const inpTempo=document.getElementById("input-tempo-preparo");
    const inpAbertura=document.getElementById("input-hora-abertura");
    const inpFechamento=document.getElementById("input-hora-fechamento");
    const temaVal = selTema ? selTema.value : "escuro";
    const cfg = {
      id: 1, restaurante_id: restauranteId, tema: temaVal, idioma:"pt-BR", modo:"3d", ar:true, quiosque:false,
      cor_primaria: document.getElementById("input-cor-primaria").value||"#d4af37",
      cor_secundaria: document.getElementById("input-cor-secundaria").value||"#e8dcc8",
      cor_fundo_custom: document.getElementById("input-cor-fundo").value||"#030302",
      tema_padrao: temaVal,
      permitir_troca_tema: toggleTroca ? toggleTroca.classList.contains("ativo") : true,
      fonte_principal: selFonte ? selFonte.value : "Inter",
      estilo_borda: selBorda ? selBorda.value : "arredondado",
      layout_cardapio: selLayout ? selLayout.value : "grade",
      logo_url: visLogoUrlAtual, banner_url: visBannerUrlAtual,
      aceita_delivery: tgDelivery ? tgDelivery.classList.contains("ativo") : true,
      aceita_retirada: tgRetirada ? tgRetirada.classList.contains("ativo") : true,
      aceita_mesa: tgMesa ? tgMesa.classList.contains("ativo") : true,
      aceita_garcom: tgGarcom ? tgGarcom.classList.contains("ativo") : true,
      servico_disponible: tgServico ? tgServico.classList.contains("ativo") : true,
      servico_padrao_ativo: true,
      mostrar_reserva: tgReserva ? tgReserva.classList.contains("ativo") : true,
      mostrar_filtro_preco: tgFiltroPreco ? tgFiltroPreco.classList.contains("ativo") : true,
      tempo_preparo_estimado: inpTempo ? Number(inpTempo.value)||30 : 30,
      hora_abertura: inpAbertura ? inpAbertura.value : "",
      hora_fechamento: inpFechamento ? inpFechamento.value : "",
      bairros: window.bairrosCadastros || []
    };
    try{ localStorage.setItem("petry3d_vis_"+(window.RESTAURANTE_ATIVO_SLUG||"demo"), JSON.stringify(cfg)); }catch(e){}
    if(supabaseClient.disponivel()){
      try{ await supabaseClient.configuracao.salvar(cfg, restauranteId); }
      catch(e){ console.warn("[Identidade] salvar supabase falhou:", e.message); mostrarToast("Falha ao salvar no Supabase (veja o console)."); return; }
    }
    const alert=document.getElementById("alert-identidade"); if(alert){ alert.classList.add("show"); setTimeout(()=>alert.classList.remove("show"),2500); }
    mostrarToast("Identidade visual salva");
    }finally{
      btnLoading(document.getElementById("btn-salvar-identidade"), false);
    }
}

async function limparDados(){
  const restauranteId = window.RESTAURANTE_ATIVO_ID;
  if(!restauranteId){ mostrarToast("Nenhum restaurante ativo."); return; }
  try{ localStorage.removeItem(CHAVE_PEDIDOS); }catch(e){}
  try{ localStorage.removeItem(CHAVE_MESAS); }catch(e){}
  try{ localStorage.removeItem(CHAVE_CUPOMS); }catch(e){}
  pedidos = []; mesas = []; cupons = [];
  if(supabaseClient.disponivel()){
    try{
      await supabaseClient.cliente().from("pedidos").delete().eq("restaurante_id", restauranteId);
      await supabaseClient.cliente().from("mesas").delete().eq("restaurante_id", restauranteId);
      await supabaseClient.cliente().from("cupons").delete().eq("restaurante_id", restauranteId);
      await supabaseClient.cliente().from("avaliacoes").delete().eq("restaurante_id", restauranteId);
      await supabaseClient.cliente().from("favoritos").delete().eq("restaurante_id", restauranteId);
    }catch(e){ console.warn("[Supabase] limparDados falhou:", e.message); }
  }
  renderPedidos(); renderMesas(); renderCupons(); renderVisao();
  mostrarToast("Dados operacionais limpos");
}
async function exportarBackup(){
  const slug = window.RESTAURANTE_ATIVO_SLUG || "restaurante";
  const hoje = new Date().toISOString().slice(0,10);
  const restauranteId = window.RESTAURANTE_ATIVO_ID || null;

  let configuracao = { tema:"escuro", idioma:"pt-BR", modo:"3d", ar:true, quiosque:false };
  try{
    if(supabaseClient.disponivel() && restauranteId){
      const cfg = await supabaseClient.configuracao.carregar(restauranteId);
      if(cfg){
        configuracao = {
          tema: cfg.tema || configuracao.tema,
          idioma: cfg.idioma || configuracao.idioma,
          modo: cfg.modo || configuracao.modo,
          ar: cfg.ar !== false,
          quiosque: cfg.quiosque === true
        };
      }
    }
  }catch(e){ console.warn("[Backup] carregar configuracao:", e.message); }

  const lerInput = (id)=>{ const el=document.getElementById(id); return el ? el.value.trim() : ""; };
  const restaurante = {
    id: (RESTAURANTE && RESTAURANTE.id) || restauranteId || null,
    slug: (RESTAURANTE && RESTAURANTE.slug) || slug,
    nome: (RESTAURANTE && RESTAURANTE.nome) || lerInput("input-nome") || PADRAO.nome,
    descricao: (RESTAURANTE && RESTAURANTE.descricao) || "",
    endereco: (RESTAURANTE && RESTAURANTE.endereco) || lerInput("input-endereco") || PADRAO.endereco,
    enderecoMaps: (RESTAURANTE && RESTAURANTE.enderecoMaps) || lerInput("input-endereçomaps") || PADRAO.enderecoMaps,
    horario: (RESTAURANTE && RESTAURANTE.horario) || lerInput("input-horario") || PADRAO.horario,
    telefone: (RESTAURANTE && RESTAURANTE.telefone) || lerInput("input-telefone") || PADRAO.telefone,
    mesa: (RESTAURANTE && RESTAURANTE.mesa) || lerInput("input-mesa") || PADRAO.mesa,
    pix: (RESTAURANTE && RESTAURANTE.pix) || lerInput("input-pix") || "",
    ativo: (RESTAURANTE && RESTAURANTE.ativo !== false)
  };

  const dados = {
    versao_schema: "1.0.0",
    data_exportacao: new Date().toISOString(),
    slug_origem: slug,
    restaurante_id: restauranteId,
    restaurante,
    configuracao,
    pratos: Array.isArray(pratosAdmin) ? pratosAdmin : [],
    pedidos: Array.isArray(pedidos) ? pedidos : [],
    mesas: Array.isArray(mesas) ? mesas : [],
    cupons: Array.isArray(cupons) ? cupons : []
  };

  const blob = new Blob([JSON.stringify(dados, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `backup-${slug}-${hoje}.json`;
  a.click();
  URL.revokeObjectURL(url);
  mostrarToast("Backup exportado: "+a.download);
}
async function importarBackup(){
  const f = document.getElementById("file-backup").files[0];
  if(!f){ mostrarToast("Selecione um arquivo JSON"); return; }
  const reader = new FileReader();
  reader.onload = async (e)=>{
    try{
      const dados = JSON.parse(e.target.result);
      if(!dados || typeof dados !== "object"){ throw new Error("Arquivo inválido"); }
      if(!dados.nome && !dados.restaurante){ throw new Error("Arquivo inválido: dados do restaurante ausentes"); }
      if(!Array.isArray(dados.pratos)){ throw new Error("Arquivo inválido: lista de pratos ausente"); }

      const restauranteId = window.RESTAURANTE_ATIVO_ID;
      if(!restauranteId){ throw new Error("Nenhum restaurante ativo. Faça login e selecione um restaurante."); }

      const pratosValidos = dados.pratos.filter(p=>p && p.nome).map(p=>({
        id: Number(p.id) || Date.now(),
        nome: String(p.nome).slice(0,100),
        preco: String(p.preco||"").slice(0,30),
        cat: String(p.cat||"destaques").slice(0,30),
        tag: String(p.tag||"").slice(0,30),
        descricao: String(p.descricao||"").slice(0,500),
        dimensao: String(p.dimensao||"").slice(0,30),
        glb: String(p.glb||"").slice(0,100),
        modelo_url: String(p.modelo_url||"").slice(0,500),
        imagem: String(p.imagem||"").slice(0,200),
        has3d: !!p.has3d,
        disponivel: p.disponivel !== false
      }));
      if(pratosValidos.length===0){ throw new Error("Nenhum prato válido no arquivo"); }

      const restaurante = dados.restaurante || {};
      const dadosRestaurante = {
        id: restauranteId,
        slug: window.RESTAURANTE_ATIVO_SLUG || restaurante.slug || "",
        restaurante_id: restauranteId,
        nome: restaurante.nome || dados.nome || "",
        endereco: restaurante.endereco || "",
        enderecoMaps: restaurante.enderecoMaps || "",
        horario: restaurante.horario || "",
        telefone: restaurante.telefone || "",
        mesa: restaurante.mesa || "",
        pix: restaurante.pix || "",
        pratos: pratosValidos
      };

      const mesasValidas = (Array.isArray(dados.mesas) ? dados.mesas : []).filter(m=>m && m.numero).map((m,i)=>({
        id: Date.now() + i,
        restaurante_id: restauranteId,
        numero: String(m.numero).slice(0,20),
        ativa: m.ativa === true,
        updated_at: new Date().toISOString()
      }));
      const cuponsValidos = (Array.isArray(dados.cupons) ? dados.cupons : []).filter(c=>c && c.codigo).map((c,i)=>({
        id: Date.now() + i + 100000,
        restaurante_id: restauranteId,
        codigo: String(c.codigo).slice(0,40),
        tipo: c.tipo==="fixo"?"fixo":"percentual",
        valor: Number(c.valor)||0,
        valido_ate: c.valido_ate || null,
        ativo: c.ativo !== false,
        updated_at: new Date().toISOString()
      }));
      const pedidosValidos = (Array.isArray(dados.pedidos) ? dados.pedidos : []).map((p,i)=>({
        ...p,
        id: Date.now() + i + 200000,
        restaurante_id: restauranteId
      }));

      const configuracao = {
        id: 1,
        restaurante_id: restauranteId,
        tema: (dados.configuracao && dados.configuracao.tema) || "escuro",
        idioma: (dados.configuracao && dados.configuracao.idioma) || "pt-BR",
        modo: (dados.configuracao && dados.configuracao.modo) || "3d",
        ar: (dados.configuracao && dados.configuracao.ar !== false),
        quiosque: (dados.configuracao && dados.configuracao.quiosque === true),
        updated_at: new Date().toISOString()
      };

      salvarDadosLocal(dadosRestaurante);
      pratosAdmin = pratosValidos;
      mesas = mesasValidas;
      cupons = cuponsValidos;
      pedidos = pedidosValidos;

      if(supabaseClient.disponivel()){
        try{
          await supabaseClient.restaurante.salvar(dadosRestaurante);
          await supabaseClient.configuracao.salvar(configuracao, restauranteId);
          await supabaseClient.mesas.salvar(mesasValidas, restauranteId);
          await supabaseClient.cupons.salvar(cuponsValidos, restauranteId);
          for(const p of pedidosValidos){
            await supabaseClient.pedidos.salvar({ ...p, restaurante_id: restauranteId });
          }
        }catch(err2){ console.warn("[Supabase] importarBackup gravacao falhou:", err2.message); }
      }

      renderTabelaPratos();
      renderPedidos();
      renderMesas();
      renderCupons();
      renderVisao();
      preencherFormulario();
      document.getElementById("file-backup").value = "";
      mostrarToast("Backup importado com sucesso");
    }catch(err){
      mostrarToast("Erro ao importar: "+err.message);
    }
  };
  reader.readAsText(f);
}

/* ============ QR CODE ============ */
const linkTexto = document.getElementById("link-texto");
const qrEl = document.getElementById("qrcode");
function atualizarLink(){
  const link = window.location.origin + window.location.pathname.replace("admin.html","index.html");
  if(linkTexto) linkTexto.textContent = link;
  if(qrEl){
    qrEl.innerHTML = "";
    QRCode.toCanvas(qrEl, link, { width: 220, margin: 2, color: { dark: "#000000", light: "#ffffff" } }, function(error){
      if(error) console.error(error);
    });
  }
}
function copiarLink(){
  const link = linkTexto ? linkTexto.textContent : "";
  navigator.clipboard.writeText(link).then(()=>mostrarToast("Link copiado")).catch(()=>{
    mostrarToast("Não foi possível copiar o link automaticamente.");
  });
}
function baixarQR(){
  const canvas = qrEl.querySelector("canvas");
  if(canvas){
    const link = document.createElement("a");
    link.download = "qr-cardapio-petry.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }
}

/* ============ PLACAS DE MESA ============ */
const placaContainer = document.getElementById("placas-container");
const placaAviso = document.getElementById("placas-aviso");
const mesaUnicaBox = document.getElementById("mesa-unica-box");
const mesaLoteBox = document.getElementById("mesa-lote-box");
const inputMesaPlaca = document.getElementById("input-mesa-placa");

function modoPlaca(modo){
  if(modo === "unica"){
    mesaUnicaBox.style.display = "flex";
    mesaLoteBox.style.display = "none";
  } else {
    mesaUnicaBox.style.display = "none";
    mesaLoteBox.style.display = "block";
  }
  placaContainer.innerHTML = "";
  placaAviso.textContent = "";
}

function placaBaseUrl(){
  return window.location.origin + window.location.pathname.replace("admin.html","index.html");
}

function placaSlug(){
  return window.RESTAURANTE_ATIVO_SLUG || "demo";
}

function placaNomeRestaurante(){
  return (RESTAURANTE && RESTAURANTE.nome) || "Cardápio 3D";
}

function gerarPlacas(){
  if(!placaContainer){ return; }
  placaContainer.innerHTML = "";
  placaAviso.textContent = "";
  const slug = placaSlug();
  const nome = placaNomeRestaurante();
  const modo = document.querySelector('input[name="modo-placa"]:checked').value;
  const mesas = modo === "unica"
    ? [parseInt(inputMesaPlaca.value) || 1]
    : [1,2,3,4,5,6,7,8,9,10];
  if(mesas.some(m => !m || m < 1 || m > 99)){
    placaAviso.textContent = "Informe um número de mesa válido (1 a 99).";
    return;
  }
  mesas.forEach((mesa)=>{
    const plate = document.createElement("div");
    plate.className = "placa-mesa";
    plate.id = "placa-mesa-"+mesa;
    const qrUrl = placaBaseUrl()+"?r="+encodeURIComponent(slug)+"&mesa="+mesa;
    plate.innerHTML =
      '<div class="placa-nome">'+escapeHtml(nome)+'</div>'+
      '<div class="placa-qr" id="qr-placa-'+mesa+'"></div>'+
      '<div class="placa-mesa-num">Mesa '+mesa+'</div>'+
      '<div class="placa-cta">Aponte a câmera e veja os pratos em 3D</div>';
    placaContainer.appendChild(plate);
    QRCode.toCanvas(document.getElementById("qr-placa-"+mesa), qrUrl, {
      width: 150, margin: 2,
      color: { dark: "#000000", light: "#ffffff" }
    }, function(err){
      if(err) console.error("[Placa] QR erro mesa "+mesa, err);
    });
  });
  placaAviso.textContent = modo === "unica"
    ? "Placa da Mesa "+mesas[0]+" gerada."
    : "Placas de Mesa 1 a 10 geradas.";
}

function baixarPNG(){
  const plates = placaContainer ? placaContainer.querySelectorAll(".placa-mesa") : [];
  if(!plates.length){ mostrarToast("Gere as placas primeiro."); return; }
  let i = 0;
  function next(){
    if(i >= plates.length){ mostrarToast("Download concluído ("+plates.length+" placa(s))."); return; }
    const plate = plates[i];
    const mesa = plate.id.replace("placa-mesa-","");
    html2canvas(plate, { scale: 3, backgroundColor: "#ffffff", logging: false, useCORS: true }).then(function(canvas){
      const link = document.createElement("a");
      link.download = "placa-mesa-"+mesa+".png";
      link.href = canvas.toDataURL("image/png");
      link.click();
      i++; setTimeout(next, 250);
    }).catch(function(err){
      console.error("[Placa] erro ao baixar mesa "+mesa, err);
      i++; setTimeout(next, 250);
    });
  }
  next();
}

function imprimirPlacas(){
  if(!placaContainer || !placaContainer.querySelectorAll(".placa-mesa").length){
    mostrarToast("Gere as placas primeiro."); return;
  }
  window.print();
}

/* ============ UPLOAD ============ */
const fileInput = document.getElementById("file-glb");
const arquivoSelecionado = document.getElementById("arquivo-selecionado");
if(fileInput){
  fileInput.addEventListener("change",()=>{
    if(fileInput.files.length){
      const f = fileInput.files[0];
      arquivoSelecionado.textContent = "Selecionado: "+f.name+" ("+(f.size/1024/1024).toFixed(2)+" MB)";
    }
  });
}
function simularUpload(){
  if(!fileInput||!fileInput.files.length){ alert("Selecione um arquivo .glb primeiro."); return; }
  const f = fileInput.files[0];
  if(arquivoSelecionado) arquivoSelecionado.textContent = "Selecionado: "+f.name+" ("+(f.size/1024/1024).toFixed(2)+" MB)";
  alert("Demo: substitua manualmente o arquivo prato.glb na pasta do cardápio por este arquivo.");
}

/* ============ MODAL DE CONFIRMAÇÃO ============ */
let acaoConfirmar = null;
function abrirModalConfirmar(titulo, corpo, fn){
  document.getElementById("modal-confirmar-titulo").textContent = titulo;
  document.getElementById("modal-confirmar-body").textContent = corpo;
  acaoConfirmar = fn;
  document.getElementById("modal-confirmar").classList.add("ativo");
}
function fecharModalConfirmar(){
  acaoConfirmar = null;
  document.getElementById("modal-confirmar").classList.remove("ativo");
}
function executarAcaoConfirmada(){
  if(acaoConfirmar){
    const fn = acaoConfirmar;
    acaoConfirmar = null;
    fecharModalConfirmar();
    fn();
  }
}
document.getElementById("modal-confirmar")?.addEventListener("click",(e)=>{
  if(e.target===document.getElementById("modal-confirmar")) fecharModalConfirmar();
});

function formatarPreco(n){
  const v = Number(n);
  if(!isFinite(v)||isNaN(v)) return "R$ 0,00";
  return "R$ "+v.toFixed(2).replace(".",",");
}

function mostrarToast(texto, tipo = "info"){
  const container = document.getElementById("toast-admin");
  if(!container) return;
  const t = document.createElement("div");
  t.className = "toast-admin " + tipo;
  const iconeMap = { sucesso:"✓", erro:"✕", alerta:"𔔣", info:"ℹ" };
  t.innerHTML = `<span class="icone">${iconeMap[tipo]||"ℹ"}</span><span class="msg">${escapeHtml(texto)}</span>`;
  container.appendChild(t);
  t.classList.add("mostrar");
  setTimeout(()=>{
    t.classList.remove("mostrar");
    setTimeout(()=>t.remove(), 450);
  }, 3000);
}
function btnLoading(btn, ligar){
  if(!btn) return;
  if(ligar){ btn.classList.add("carregando"); btn.disabled = true; btn.setAttribute("aria-busy","true"); }
  else { btn.classList.remove("carregando"); btn.disabled = false; btn.removeAttribute("aria-busy"); }
}

/* ============ NOTIFICAÇÃO DE NOVO PEDIDO (tempo real) ============ */
function notificarNovoPedido(){
  mostrarToast("Novo pedido recebido!");
  const ativa = document.querySelector(".section.ativa");
  if(ativa && ativa.id === "sec-visao"){ renderVisao(); }
  if(ativa && ativa.id === "sec-pedidos"){ renderPedidos(); }
}
window.addEventListener("storage", (e)=>{
  if(e.key === "petry3d_pedidos" && e.newValue){ notificarNovoPedido(); }
  if(e.key === "petry3d_chamadas_garcom" || e.key === "petry3d_comandas"){
    verificarAoVivo();
  }
});

/* -------- Som discreto via Web Audio API (sem arquivo mp3 externo) -------- */
let contextoAudio = null;
function garantirContextoAudio(){
  if(!contextoAudio && typeof AudioContext !== "undefined"){
    try{ contextoAudio = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ contextoAudio = null; }
  }
  return contextoAudio;
}
function tocarSomAlerta(){
  try{
    const ctx = garantirContextoAudio();
    if(!ctx) return;
    const agora = ctx.currentTime;
    const osc1 = ctx.createOscillator(); const g1 = ctx.createGain();
    const osc2 = ctx.createOscillator(); const g2 = ctx.createGain();
    osc1.type="sine"; osc2.type="sine";
    osc1.frequency.setValueAtTime(932, agora);
    osc2.frequency.setValueAtTime(1245, agora);
    g1.gain.setValueAtTime(0.14, agora); g1.gain.exponentialRampToValueAtTime(0.001, agora+0.4);
    g2.gain.setValueAtTime(0.14, agora); g2.gain.exponentialRampToValueAtTime(0.001, agora+0.4);
    osc1.connect(g1); osc2.connect(g2); g1.connect(ctx.destination); g2.connect(ctx.destination);
    osc1.start(agora); osc2.start(agora);
    osc1.stop(agora+0.4); osc2.stop(agora+0.4);
  }catch(e){ /* som não crítico */ }
}

/* -------- Alerta ao vivo: novo pedido, conta pedida e chamado de garçom -------- */
function mostrarAlertaAoVivo(texto){
  tocarSomAlerta();
  mostrarToast(texto, "alerta");
  const ativa = document.querySelector(".section.ativa");
  if(ativa && (ativa.id==="sec-visao" || ativa.id==="sec-pedidos")) renderVisao();
  if(ativa && ativa.id==="sec-comandas") renderComandas();
  if(ativa && ativa.id==="sec-mesas") renderMesas();
}

let aoVivo = { pedidos: 0, chamadas: 0, contas: [] };
function lerContagemPedidos(){
  try{ const l=JSON.parse(localStorage.getItem(CHAVE_PEDIDOS)||"[]"); return Array.isArray(l)?l.length:0; }catch(e){ return 0; }
}
function lerChamadasGarcom(){
  try{ return JSON.parse(localStorage.getItem("petry3d_chamadas_garcom")||"[]"); }catch(e){ return []; }
}
function lerContasPedidas(){
  try{
    const l=JSON.parse(localStorage.getItem("petry3d_comandas")||"[]");
    return Array.isArray(l)?l.filter(c=>c.status==="fechamento_solicitado"):[];
  }catch(e){ return []; }
}
function verificarAoVivo(){
  const np = lerContagemPedidos();
  if(np > aoVivo.pedidos && aoVivo.pedidos > 0) mostrarAlertaAoVivo("Novo pedido recebido!");
  aoVivo.pedidos = np;

  const chamadas = lerChamadasGarcom();
  if(chamadas.length > aoVivo.chamadas && aoVivo.chamadas > 0){
    const ultima = chamadas[chamadas.length-1]||{};
    mostrarAlertaAoVivo("Chamado de garçom para a mesa " + (ultima.mesa||"—") + "!");
  }
  aoVivo.chamadas = chamadas.length;

  const contas = lerContasPedidas();
  contas.filter(c=>!aoVivo.contas.includes(c.id)).forEach(c=>{
    mostrarAlertaAoVivo("Conta pedida na mesa " + (c.mesa||"—") + "!");
  });
  aoVivo.contas = contas.map(c=>c.id);
}

function iniciarAlertaAoVivo(){
  aoVivo.pedidos = lerContagemPedidos();
  aoVivo.chamadas = lerChamadasGarcom().length;
  aoVivo.contas = lerContasPedidas().map(c=>c.id);
  setInterval(verificarAoVivo, 4000);
  if(supabaseClient.disponivel()){
    try{
      const sb = supabaseClient.cliente();
      const canal = sb.channel("admin-ao-vivo-"+(window.RESTAURANTE_ATIVO_ID||"default"));
      canal.on("postgres_changes", { event: "INSERT", schema: "public", table: "pedidos" }, verificarAoVivo);
      canal.on("postgres_changes", { event: "*", schema: "public", table: "comandas" }, verificarAoVivo);
      canal.on("postgres_changes", { event: "INSERT", schema: "public", table: "chamados_garcom" }, verificarAoVivo);
      canal.subscribe();
    }catch(e){ console.warn("[Alerta ao vivo] realtime indisponível:", e.message); }
  }
}

// Inicializa Supabase (se credenciais configuradas) e carrega dados do restaurante ativo
async function inicializarAdmin(){
  await supabaseClient.init();
  const sb = supabaseClient.cliente();

  let slug = window.RESTAURANTE_ATIVO_SLUG || null;

  if(!slug && !window.EH_SUPER_ADMIN){
    const { data: restaurantes, error } = await sb
      .from("restaurante")
      .select("id, slug, nome, ativo")
      .eq("owner_id", window.ADMIN_USUARIO.id)
      .limit(1);
    if(error){
      console.warn("[Admin] busca restaurante por owner_id falhou:", error.message);
    }
    if(restaurantes && restaurantes.length>0){
      const r = restaurantes[0];
      window.RESTAURANTE_ATIVO_ID = r.id;
      window.RESTAURANTE_ATIVO_SLUG = r.slug;
      slug = r.slug;
    }
  }

  // White-label: contexto por domínio customizado (dominio_customizado).
  if(!slug && sb){
    try{
      const host = (location.hostname || "").toLowerCase().replace(/^www\./, "");
      if(host && host !== "localhost" && host !== "127.0.0.1"
        && !host.endsWith(".github.io") && !host.endsWith(".netlify.app") && !host.endsWith(".vercel.app")){
        const { data: rest, error } = await sb
          .from("restaurante")
          .select("id, slug, nome, owner_id")
          .eq("dominio_customizado", host)
          .limit(1);
        if(!error && rest && rest.length>0){
          const r = rest[0];
          if(window.EH_SUPER_ADMIN || r.owner_id === window.ADMIN_USUARIO.id){
            window.RESTAURANTE_ATIVO_ID = r.id;
            window.RESTAURANTE_ATIVO_SLUG = r.slug;
            slug = r.slug;
          }
        }
      }
    }catch(e){ console.warn("[Admin] contexto de domínio falhou:", e.message); }
  }

  const linkCardapio = document.getElementById("link-abrir-cardapio");
  if(linkCardapio && slug){
    linkCardapio.href = `index.html?r=${encodeURIComponent(slug)}`;
  }

  if(slug){
    await carregarDadosAdmin(slug);
    window.RESTAURANTE_ATIVO_ID = RESTAURANTE.id;
    window.RESTAURANTE_ATIVO_SLUG = RESTAURANTE.slug || slug;
  } else {
    mostrarToast("Nenhum restaurante vinculado a esta conta.");
    return;
  }

  await carregarPratos();
  await carregarPedidos();
  await carregarMesas();
  await carregarComandasAdmin();
  await carregarCupons();
  await carregarIdentidadeVisual();
  preencherFormulario();
  renderVisao();
  iniciarAlertaAoVivo();

  const tituloEl = document.getElementById("pagina-titulo");
  if(tituloEl && RESTAURANTE){
    tituloEl.textContent = RESTAURANTE.nome || "Visão Geral";
  }

  // Régua de cobrança: banner discreto quando a assinatura está inadimplente.
  // Inadimplente NÃO bloqueia o cardápio público (apenas 'suspenso' bloqueia em core.js).
  atualizarBannerInadimplente();

  // Renderiza o QR Code do cardápio ao carregar (e sempre que a aba QR é aberta, em abrirSecao).
  atualizarLink();
}

inicializarAdmin();

// Sincronia cor picker <-> input hex
sincCor("input-cor-primaria","input-cor-primaria-hex","swatch-primaria");
sincCor("input-cor-secundaria","input-cor-secundaria-hex","swatch-secundaria");
sincCor("input-cor-fundo","input-cor-fundo-hex","swatch-fundo");

// Toggle: permitir o cliente trocar de tema
const toggleTrocaEl=document.getElementById("toggle-permitir-troca-tema");
if(toggleTrocaEl){ toggleTrocaEl.addEventListener("click",()=>{ toggleTrocaEl.classList.toggle("ativo"); atualizarPreviewIdentidade(); }); }

// Toggles: modalidades de pedido
["toggle-aceita-delivery","toggle-aceita-retirada","toggle-aceita-mesa","toggle-aceita-garcom","toggle-servico-disponible","toggle-mostrar-reserva","toggle-mostrar-filtro-preco"].forEach(function(id){
  const el=document.getElementById(id);
  if(el) el.addEventListener("click",function(){ el.classList.toggle("ativo"); });
});

// Editor de bairros / taxas de entrega
window.bairrosCadastros = [];
function renderBairros(){
  const box=document.getElementById("lista-bairros");
  if(!box) return;
  if(window.bairrosCadastros.length===0){
    box.innerHTML='<div style="font-size:12px;color:var(--muted);padding:8px;">Nenhum bairro cadastrado.</div>';
    return;
  }
  box.innerHTML=window.bairrosCadastros.map(function(b,idx){
    return `<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--border);border-radius:12px;background:#000;margin-bottom:6px;">
      <span style="flex:1;font-size:13px;color:var(--text);">${escapeHtml(b.nome)}</span>
      <span style="color:var(--gold);font-weight:800;min-width:70px;text-align:right;">+ ${formatarPreco(Number(b.taxa||0))}</span>
      <button type="button" onclick="removerBairro(${idx})" style="padding:6px 10px;border-radius:8px;border:1px solid var(--border);background:transparent;color:var(--muted);font-size:12px;cursor:pointer;">Remover</button>
    </div>`;
  }).join("");
}
window.adicionarBairro=function(){
  const inpNome=document.getElementById("input-novo-bairro");
  const inpTaxa=document.getElementById("input-nova-taxa");
  if(!inpNome||!inpTaxa) return;
  const nome=inpNome.value.trim();
  const taxa=Number(inpTaxa.value);
  if(!nome){ mostrarToast("Informe o nome do bairro."); inpNome.focus(); return; }
  if(window.bairrosCadastros.some(b=>b.nome.toLowerCase()===nome.toLowerCase())){ mostrarToast("Bairro já cadastrado."); return; }
  window.bairrosCadastros.push({nome:nome,taxa:isNaN(taxa)?0:taxa});
  inpNome.value=""; inpTaxa.value="";
  renderBairros();
  mostrarToast("Bairro adicionado.");
};
window.removerBairro=function(idx){
  window.bairrosCadastros.splice(idx,1);
  renderBairros();
  mostrarToast("Bairro removido.");
};

// Toggle master: loja aberta / fechada
const toggleLojaEl=document.getElementById("toggle-loja");
const toggleLojaBtn=document.getElementById("toggle-loja-botao");
const textoLojaEl=document.getElementById("texto-loja");
function aplicarEstadoLoja(aberto){
  // Switch lateral (sidebar)
  if(toggleLojaEl){
    if(aberto){
      toggleLojaEl.classList.add("ativo"); toggleLojaEl.style.background="var(--gold)";
      toggleLojaBtn.style.transform="translateX(22px)";
      textoLojaEl.textContent="ABERTO";
    } else {
      toggleLojaEl.classList.remove("ativo"); toggleLojaEl.style.background="var(--gold-dim)";
      toggleLojaBtn.style.transform="translateX(0)";
      textoLojaEl.textContent="FECHADO";
    }
  }
  // Switch fixo no topo
  const toggleTopo = document.getElementById("toggle-loja-topo");
  const btnTopo = document.getElementById("toggle-loja-botao-topo");
  const textoTopo = document.getElementById("texto-loja-topo");
  if(toggleTopo && btnTopo && textoTopo){
    if(aberto){
      toggleTopo.classList.add("ativo"); toggleTopo.style.background="var(--gold)";
      btnTopo.style.transform="translateX(20px)";
      textoTopo.textContent="ABERTO";
    } else {
      toggleTopo.classList.remove("ativo"); toggleTopo.style.background="var(--gold-dim)";
      btnTopo.style.transform="translateX(0)";
      textoTopo.textContent="FECHADO";
    }
  }
}

// Régua de cobrança: exibe/oculta banner de inadimplência no topo do painel do dono.
// Inadimplente NÃO bloqueia o cardápio público (apenas 'suspenso' bloqueia em core.js).
// Exibe apenas um aviso discreto no topo do admin.html, sem travar quando não há registro.
function atualizarBannerInadimplente(){
  const banner = document.getElementById("banner-inadimplente");
  const texto = document.getElementById("texto-banner-inadimplente");
  if(!banner) return;
  const inadimplente = window.RESTAURANTE && window.RESTAURANTE.status_assinatura === "inadimplente";
  if(!inadimplente){
    banner.style.display = "none";
    return;
  }
  banner.style.display = "flex";
  if(texto){
    let msg = "Mensalidade pendente — regularize sua assinatura para evitar a suspensão do cardápio público.";
    if(window.RESTAURANTE.data_vencimento){
      msg += " (vencia em " + new Date(window.RESTAURANTE.data_vencimento).toLocaleDateString("pt-BR") + ")";
    }
    texto.textContent = msg;
  }
}

if(toggleLojaEl){
  toggleLojaEl.addEventListener("click",function(){
    const ativo = !toggleLojaEl.classList.contains("ativo");
    aplicarEstadoLoja(ativo);
    localStorage.setItem("petry3d_loja_ativa", String(ativo));
  });
}
const toggleTopoEl = document.getElementById("toggle-loja-topo");
if(toggleTopoEl){
  toggleTopoEl.addEventListener("click",function(){
    const ativo = !toggleTopoEl.classList.contains("ativo");
    aplicarEstadoLoja(ativo);
    localStorage.setItem("petry3d_loja_ativa", String(ativo));
  });
}
const salvoLoja = localStorage.getItem("petry3d_loja_ativa");
if(salvoLoja !== null) aplicarEstadoLoja(salvoLoja === "true");
else aplicarEstadoLoja(true);

// Horários por dia da semana: combina em input-horario oculto
const DIAS = ["segunda","terca","quarta","quinta","sexta","sabado","domingo"];
function montarHorarioSemana(){
  const partes = DIAS.map(d=>{
    const el=document.getElementById("horario-"+d);
    const v = el ? el.value.trim() : "";
    return d.charAt(0).toUpperCase()+d.slice(1)+": "+(v||"fechado");
  });
  document.getElementById("input-horario").value = partes.join("; ");
}
function carregarHorarioSemana(){
  const h = document.getElementById("input-horario").value;
  if(/^\d+h|\/ 7 dias/i.test(h) && !h.includes(":")){
    DIAS.forEach(d=>{ const el=document.getElementById("horario-"+d); if(el) el.value = "24h"; });
    return;
  }
  const mapa = {};
  h.split(";").forEach(p=>{ const m=p.match(/^(\w+):\s*(.*)$/); if(m) mapa[m[1].toLowerCase()] = m[2]; });
  DIAS.forEach(d=>{ const el=document.getElementById("horario-"+d); if(el) el.value = mapa[d] || "24h"; });
}

// Integra com salvarDados: adiciona ativo + horario da semana
const salvarDadosOriginal = window.salvarDados;
window.salvarDados = async function(){
  montarHorarioSemana();
  const ativo = toggleLojaEl ? toggleLojaEl.classList.contains("ativo") : true;
  localStorage.setItem("petry3d_loja_ativa", ativo);
  const resultado = await salvarDadosOriginal();
  try{
    const dados = {
      id: window.RESTAURANTE_ATIVO_ID,
      slug: window.RESTAURANTE_ATIVO_SLUG,
      restaurante_id: window.RESTAURANTE_ATIVO_ID,
      nome: document.getElementById("input-nome").value.trim() || PADRAO.nome,
      endereco: document.getElementById("input-endereco").value.trim() || PADRAO.endereco,
      enderecoMaps: document.getElementById("input-endereçomaps").value.trim() || PADRAO.enderecoMaps,
      horario: document.getElementById("input-horario").value.trim() || PADRAO.horario,
      telefone: document.getElementById("input-telefone").value.trim() || PADRAO.telefone,
      mesa: document.getElementById("input-mesa").value.trim() || PADRAO.mesa,
      pix: document.getElementById("input-pix").value.trim() || "",
      pixTipo: document.getElementById("input-pix-tipo") ? document.getElementById("input-pix-tipo").value : "cpf",
      ativo: toggleLojaEl ? toggleLojaEl.classList.contains("ativo") : true,
      pratos: pratosAdmin
    };
    salvarDadosLocal(dados);
    if(supabaseClient.disponivel()){
      try{ await supabaseClient.restaurante.salvar(dados); }catch(e){ console.warn("[Supabase] salvarDados(ativo) falhou:", e.message); }
    }
  }catch(e){ console.warn("[Admin] salvarDados ativo falhou:", e.message); }
  return resultado;
};

const preencherFormularioOriginal = window.preencherFormulario;
window.preencherFormulario = function(){
  preencherFormularioOriginal();
  carregarHorarioSemana();
  const d = carregarDados();
  const ativo = d.ativo !== false;
  aplicarEstadoLoja(ativo);
  localStorage.setItem("petry3d_loja_ativa", ativo);
};

// Uploads de logo e banner (substitui o arquivo anterior no Storage)
async function handleUploadImagem(input, tipo){
  input.addEventListener("change", async(e)=>{
    const file=e.target.files[0]; if(!file) return;
    const url = await uploadIdentidade(file, tipo, window.RESTAURANTE_ATIVO_ID);
    if(!url) return;
    const anterior = tipo==="logo" ? visLogoUrlAtual : visBannerUrlAtual;
    if(anterior && anterior!==url) await removerArquivoIdentidade(anterior, "identidade-visual");
    if(tipo==="logo"){ visLogoUrlAtual=url; mostrarPreviewLogo(url); document.getElementById("info-logo").textContent="Enviado: "+file.name; }
    else { visBannerUrlAtual=url; mostrarPreviewBanner(url); document.getElementById("info-banner").textContent="Enviado: "+file.name; }
    atualizarPreviewIdentidade();
  });
}
const inputLogo=document.getElementById("input-logo"); const inputBanner=document.getElementById("input-banner");
if(inputLogo) handleUploadImagem(inputLogo, "logo");
if(inputBanner) handleUploadImagem(inputBanner, "banner");

// Força limpeza de Service Workers antigos (v2 servia index.html no fallback)
function limparCacheSW(){
  if("serviceWorker" in navigator){
    navigator.serviceWorker.getRegistrations().then((regs)=>{
      regs.forEach((r)=>r.unregister());
    });
  }
  if("caches" in window){
    caches.keys().then((keys)=>{
      keys.forEach((key)=>caches.delete(key));
    });
  }
  sessionStorage.removeItem("petry3d_admin_retry");
  document.getElementById("sw-aviso").style.display="none";
  location.reload();
}

// Service Worker unificado: apenas sw.js (registrado no index.html do cardapio público).
// O admin não registra SW próprio com escopo raiz para não interceptar o cardápio público.
// Desregistra SWs antigos (service-worker.js) deixados por versões anteriores.
if("serviceWorker" in navigator){
  navigator.serviceWorker.getRegistrations().then((regs)=>{
    regs.forEach((r)=>r.unregister().then(()=>{
      console.log("SW antigo desregistrado:", r.scope);
    }));
  });
}

// Auto-recuperação: se o Service Worker antigo serviu o index.html
setTimeout(() => {
  const adminLoaded = document.getElementById("sec-visao");
  if (!adminLoaded && !sessionStorage.getItem("petry3d_admin_retry")) {
    sessionStorage.setItem("petry3d_admin_retry", "1");
    const url = new URL(window.location);
    url.searchParams.set("nocache", Date.now().toString());
    window.location.replace(url.toString());
  }
}, 1500);
