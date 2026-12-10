/* ============================================================================
   COMANDA COLABORATIVA + DIVISÃO DE CONTA (Split Bill)
   Cardápio Petry 3D — modo mesa (?r=<slug>&mesa=X)

   Fluxo:
   1. Ao abrir o cardápio com ?mesa=X, detecta/cria a comanda da mesa
      (nome + PIN de 4 dígitos).
   2. Botão flutuante "Ver Comanda da Mesa" abre o painel da comanda.
   3. Calculadora de split: divisão igual (÷2/3/4/n) ou por consumo
      (agrupado por nome_cliente de cada item).
   4. "Pedir a Conta" → fechamento_solicitado + aviso ao restaurante por
      WhatsApp.

   Persistência híbrida: Supabase (tabela comandas) + localStorage
   (petry3d_comandas / petry3d_comanda_ativa).
   ============================================================================ */

/* ── Estado ── */
let comandaAtiva = null;        // { id, codigo_comanda, mesa, nome_cliente, pin, status, consumo_total, restaurante_id, slug }
let modoMesa = false;           // true quando acessado via ?mesa=
let servicoAtivo = CONFIG.servicoPadraoAtivo !== false;   // +10% serviço no split (padrão do CONFIG)
let cooldownGarcom = 0;         // timestamp (ms) de expiração do cooldown "Chamar Garçom"
let cooldownConta = 0;          // timestamp (ms) de expiração do cooldown "Pedir a Conta"
const COOLDOWN_MS = 45 * 1000;  // 45 segundos

const CHAVE_COMANDAS = "petry3d_comandas";
const CHAVE_COMANDA_ATIVA = "petry3d_comanda_ativa";

/* ── TRADUÇÕES (pt-BR padrão) ── */
const COMANDA_TR = {
  "pt-BR": {
    titulo: "Comanda da Mesa",
    entrar: "Entrar na Comanda",
    criar: "Criar Comanda",
    nomeLabel: "Seu nome",
    pinLabel: "PIN de 4 dígitos",
    pinDica: "Use esse PIN para entrar na comanda depois",
    mesaExistente: "Já há uma comanda aberta nesta mesa.",
    mesaNova: "Não há comanda aberta nesta mesa. Crie uma para começar.",
    btnEntrar: "Entrar na comanda",
    btnCriar: "Criar comanda",
    btnVerComanda: "🧾 Ver Comanda da Mesa",
    btnFechar: "Fechar",
    consumoTotal: "Consumo da comanda",
    dividir: "Dividir conta",
    igual: "Igual entre {n} pessoas",
    consumo: "Por consumo (por pessoa)",
    addNome: "Nome da pessoa (p/ dividir por consumo)",
    btnPedirConta: "📋 Pedir a Conta",
    contaPedida: "Conta solicitada! O restaurante foi avisado.",
    erroPin: "PIN incorreto. Tente novamente.",
    erroNome: "Informe seu nome.",
    erroPin4: "O PIN deve ter 4 dígitos.",
    semItens: "A comanda ainda não tem itens.",
    itemLabel: "Item",
    qtdLabel: "Qtd",
    subLabel: "Subtotal",
    porPessoa: "por pessoa",
    taxa: "Proporção da taxa / serviço"
  },
  "en": {
    titulo: "Table Tab",
    entrar: "Open Tab",
    criar: "Create Tab",
    nomeLabel: "Your name",
    pinLabel: "4-digit PIN",
    pinDica: "Use this PIN to reopen the tab",
    mesaExistente: "There is already an open tab for this table.",
    mesaNova: "No open tab for this table yet. Create one to start.",
    btnEntrar: "Open tab",
    btnCriar: "Create tab",
    btnVerComanda: "🧾 View Table Tab",
    btnFechar: "Close",
    consumoTotal: "Tab consumption",
    dividir: "Split bill",
    igual: "Equal among {n} people",
    consumo: "By consumption (per person)",
    addNome: "Person's name (to split by consumption)",
    btnPedirConta: "📋 Ask for the check",
    contaPedida: "Check requested! The restaurant was notified.",
    erroPin: "Incorrect PIN. Try again.",
    erroNome: "Enter your name.",
    erroPin4: "PIN must have 4 digits.",
    semItens: "The tab has no items yet.",
    itemLabel: "Item",
    qtdLabel: "Qty",
    subLabel: "Subtotal",
    porPessoa: "per person",
    taxa: "Tax / service share"
  },
  "es": {
    titulo: "Comanda de la Mesa",
    entrar: "Abrir Comanda",
    criar: "Crear Comanda",
    nomeLabel: "Su nombre",
    pinLabel: "PIN de 4 dígitos",
    pinDica: "Use este PIN para entrar en la comanda después",
    mesaExistente: "Ya hay una comanda abierta en esta mesa.",
    mesaNova: "No hay comanda abierta en esta mesa. Cree una para empezar.",
    btnEntrar: "Entrar en la comanda",
    btnCriar: "Crear comanda",
    btnVerComanda: "🧾 Ver Comanda de la Mesa",
    btnFechar: "Cerrar",
    consumoTotal: "Consumo de la comanda",
    dividir: "Dividir cuenta",
    igual: "Igual entre {n} personas",
    consumo: "Por consumo (por persona)",
    addNome: "Nombre de la persona (para dividir por consumo)",
    btnPedirConta: "📋 Pedir la Cuenta",
    contaPedida: "¡Cuenta solicitada! El restaurante fue avisado.",
    erroPin: "PIN incorrecto. Intente de nuevo.",
    erroNome: "Ingrese su nombre.",
    erroPin4: "El PIN debe tener 4 dígitos.",
    semItens: "La comanda aún no tiene ítems.",
    itemLabel: "Ítem",
    qtdLabel: "Cant",
    subLabel: "Subtotal",
    porPessoa: "por persona",
    taxa: "Proporción del impuesto / servicio"
  }
};
function C(key){ const t=(COMANDA_TR[CONFIG.idioma]||COMANDA_TR["pt-BR"]); return t[key]||key; }

/* ── Utilitários ── */
function gerarCodigoComanda(slug, mesa){
  const ale = Math.random().toString(36).slice(2,8).toUpperCase();
  return `COM-${String(slug||"demo").toUpperCase()}-${String(mesa).toUpperCase()}-${ale}`;
}
function pinHash(pin){
  let h=0;
  for(let i=0;i<pin.length;i++){ h=((h<<5)-h)+pin.charCodeAt(i); h|=0; }
  return String(h);
}
function carregarComandasLocal(){
  try{ const s=localStorage.getItem(CHAVE_COMANDAS); if(s){ const d=JSON.parse(s); if(Array.isArray(d)) return d; } }catch(e){}
  return [];
}
function salvarComandasLocal(lista){
  try{ localStorage.setItem(CHAVE_COMANDAS, JSON.stringify(lista)); }catch(e){}
}

/* ── CSS injetado ── */
function injectCSS(){
  if(document.getElementById("comanda-style")) return;
  const style=document.createElement("style");
  style.id="comanda-style";
  style.textContent=`
    #comanda-fab{
      position:fixed; right:20px; bottom:20px; z-index:1150;
      background:linear-gradient(135deg,var(--gold),var(--gold-dim)); color:#040404;
      border:none; border-radius:50px; padding:12px 20px; font-weight:800; font-size:14px;
      box-shadow:0 10px 30px rgba(212,175,55,0.45); cursor:pointer; min-height:44px; min-width:44px;
      display:none; align-items:center; gap:8px; transition:var(--transition-fast);
    }
    #comanda-fab.show{ display:flex; }
    #comanda-fab:hover{ transform:translateY(-2px); box-shadow:0 14px 36px rgba(212,175,55,0.6); }
    #comanda-fab::before{ content:"🧾"; }
    .comanda-overlay{
      position:fixed; inset:0; z-index:1200; display:none; align-items:center; justify-content:center;
      background:rgba(5,5,5,0.7); backdrop-filter:blur(8px); padding:16px;
    }
    .comanda-overlay.ativo{ display:flex; }
    .comanda-card{
      background:var(--surface); border:1px solid var(--border-gold); border-radius:var(--radius);
      padding:24px; width:100%; max-width:430px; max-height:88vh; overflow-y:auto;
      box-shadow:var(--shadow); color:var(--text);
    }
    .comanda-card h2{ font-family:var(--font-family-display); font-size:20px; color:var(--gold); margin:0 0 10px; }
    .comanda-card p{ font-size:13.5px; color:var(--muted); margin:0 0 12px; line-height:1.5; }
    .comanda-card .mesa-chip{ display:inline-block; font-size:11px; font-weight:800; letter-spacing:0.8px;
      text-transform:uppercase; padding:4px 10px; border-radius:10px; border:1px solid var(--border-gold);
      color:var(--gold); margin-bottom:14px; }
    .comanda-card input{
      width:100%; padding:12px 14px; border-radius:12px; border:1px solid var(--border); background:#000;
      color:var(--text); font-size:14px; margin-bottom:10px; font-family:inherit;
    }
    .comanda-card .linha-botoes{ display:flex; gap:8px; }
    .comanda-card .linha-botoes button{ flex:1; padding:12px; border-radius:12px; font-weight:800; font-size:13px; cursor:pointer; }
    .comanda-card .btn-primario{ background:linear-gradient(135deg,var(--gold),var(--gold-dim)); color:#040404; border:none; }
    .comanda-card .btn-secundario{ background:transparent; border:1px solid var(--border); color:var(--text); }
    .comanda-card .btn-secundario:hover{ border-color:var(--gold); color:var(--gold); }
    .comanda-chip-aberto{ display:inline-flex; align-items:center; gap:6px; font-size:11px; font-weight:800;
      padding:5px 12px; border-radius:10px; background:rgba(74,222,128,0.12); color:var(--success); border:1px solid rgba(74,222,128,0.35); margin-bottom:10px; }
    .comanda-chip-solicitado{ background:rgba(244,162,97,0.12); color:#f4a261; border:1px solid rgba(244,162,97,0.35); }
    .comanda-itens{ margin:12px 0; max-height:260px; overflow-y:auto; border:1px solid var(--border); border-radius:12px; padding:8px; background:#000; }
    .comanda-item{ display:flex; align-items:center; gap:10px; padding:8px 6px; border-bottom:1px solid var(--border); font-size:13px; }
    .comanda-item:last-child{ border-bottom:none; }
    .comanda-item-nome{ flex:1; color:var(--text); }
    .comanda-item-cliente{ font-size:11px; color:var(--muted); font-style:italic; }
    .comanda-item-qtd{ color:var(--gold); font-weight:800; min-width:28px; text-align:center; }
    .comanda-item-sub{ text-align:right; min-width:70px; color:var(--text); }
    .comanda-total{ display:flex; justify-content:space-between; font-size:16px; font-weight:800; color:var(--text);
      margin:14px 0 10px; padding-top:10px; border-top:1px solid var(--border-gold); }
    .comanda-total span:last-child{ color:var(--gold); }
    .split-row{ display:flex; gap:8px; margin:10px 0; flex-wrap:wrap; }
    .split-row button{ flex:1; min-width:70px; padding:10px 8px; border-radius:12px; border:1px solid var(--border);
      background:#000; color:var(--text); font-weight:700; font-size:12.5px; cursor:pointer; }
    .split-row button.ativo{ border-color:var(--gold); color:var(--gold); background:rgba(212,175,55,0.1); }
    .split-row button:hover{ border-color:var(--gold-dim); }
    .split-pessoa{ display:flex; align-items:center; gap:8px; margin:8px 0; padding:8px 10px; background:var(--surface-2);
      border:1px solid var(--border); border-radius:12px; }
    .split-pessoa input{ flex:1; background:transparent; border:none; color:var(--text); font-size:13px; }
    .split-valor{ font-weight:800; color:var(--gold); min-width:70px; text-align:right; }
    .btn-pedir-conta{ width:100%; margin-top:12px; padding:14px; border-radius:14px; border:none;
      background:linear-gradient(135deg,var(--error),#c0392b); color:#fff; font-weight:800; font-size:14px;
      cursor:pointer; box-shadow:0 8px 24px rgba(255,107,107,0.35); }
    .btn-pedir-conta:hover{ filter:brightness(1.1); transform:translateY(-1px); }
    .btn-pedir-conta:disabled{ opacity:.6; cursor:not-allowed; filter:none; transform:none; }
    .comanda-hint{ font-size:11.5px; color:var(--muted); margin-top:6px; }
    body.comanda-panel-aberto{ overflow:hidden; }
  `;
  document.head.appendChild(style);
}

/* ── Supabase / localStorage ── */
async function buscarComandaPorCodigo(codigo){
  if(typeof supabaseClient !== "undefined" && supabaseClient.disponivel()){
    try{
      const c = await supabaseClient.comandas.carregarPorCodigo(codigo);
      if(c) return c;
    }catch(e){ console.warn("[Comanda] Supabase buscar falhou:", e.message); }
  }
  const lista = carregarComandasLocal();
  return lista.find(c=>c.codigo_comanda===codigo) || null;
}
async function salvarComanda(comanda){
  const lista = carregarComandasLocal();
  const idx = lista.findIndex(c=>c.codigo_comanda===comanda.codigo_comanda);
  if(idx>=0) lista[idx]={...lista[idx], ...comanda, updated_at:new Date().toISOString()};
  else lista.push({...comanda, created_at:new Date().toISOString(), updated_at:new Date().toISOString()});
  salvarComandasLocal(lista);
  if(typeof supabaseClient !== "undefined" && supabaseClient.disponivel()){
    try{
      await supabaseClient.comandas.salvar({...comanda, restaurante_id: (RESTAURANTE&&RESTAURANTE.id)||null});
    }catch(e){ console.warn("[Comanda] Supabase salvar falhou:", e.message); }
  }
}
async function atualizarComandaServidor(codigo, campos){
  const lista = carregarComandasLocal();
  const idx = lista.findIndex(c=>c.codigo_comanda===codigo);
  if(idx>=0){
    lista[idx]={...lista[idx], ...campos, updated_at:new Date().toISOString()};
    salvarComandasLocal(lista);
  }
  if(typeof supabaseClient !== "undefined" && supabaseClient.disponivel()){
    try{
      // localiza o id pela comanda carregada
      const c = await supabaseClient.comandas.carregarPorCodigo(codigo);
      if(c){
        await supabaseClient.comandas.atualizar(c.id, campos, (RESTAURANTE&&RESTAURANTE.id)||null);
      }
    }catch(e){ console.warn("[Comanda] Supabase atualizar falhou:", e.message); }
  }
}

/* ── Modal: entrar / criar comanda ── */
function criarModalComanda(){
  if(document.getElementById("comanda-modal")) return;
  const el=document.createElement("div");
  el.id="comanda-modal"; el.className="comanda-overlay";
  el.innerHTML=`
    <div class="comanda-card" onclick="event.stopPropagation()">
      <h2 id="comanda-modal-titulo">${C("titulo")}</h2>
      <div class="mesa-chip" id="comanda-modal-chip"></div>
      <p id="comanda-modal-mensagem"></p>
      <input type="text" id="comanda-nome" placeholder="${C("nomeLabel")}" maxlength="60">
      <input type="password" id="comanda-pin" placeholder="${C("pinLabel")}" maxlength="4" inputmode="numeric">
      <div class="comanda-hint" id="comanda-pin-dica" style="display:block;">${C("pinDica")}</div>
      <div class="linha-botoes">
        <button id="comanda-btn-entrar" class="btn-secundario">${C("btnEntrar")}</button>
        <button id="comanda-btn-criar" class="btn-primario">${C("btnCriar")}</button>
      </div>
      <div class="comanda-hint" id="comanda-modal-erro" style="color:var(--error); display:none; margin-top:8px;"></div>
      <button id="comanda-btn-fechar" style="margin-top:10px; width:100%; padding:10px; border-radius:12px; border:1px solid var(--border); background:transparent; color:var(--muted); font-weight:700; cursor:pointer;">${C("btnFechar")}</button>
    </div>
  `;
  document.body.appendChild(el);
  const btnFechar=el.querySelector("#comanda-btn-fechar");
  btnFechar.addEventListener("click", fecharModalComanda);
  el.querySelector(".comanda-overlay")===el && el.addEventListener("click",(e)=>{ if(e.target===el) fecharModalComanda(); });
  document.getElementById("comanda-btn-entrar").addEventListener("click",()=>entrarComanda());
  document.getElementById("comanda-btn-criar").addEventListener("click",()=>criarComanda());
  // Enter no PIN submete
  document.getElementById("comanda-pin").addEventListener("keydown",(e)=>{ if(e.key==="Enter"){ const btn=document.getElementById("comanda-btn-criar").style.display==="none"?document.getElementById("comanda-btn-entrar"):document.getElementById("comanda-btn-criar"); btn.click(); } });
}
function fecharModalComanda(){
  const el=document.getElementById("comanda-modal");
  if(el){ el.classList.remove("ativo"); el.style.display=""; }
  document.body.style.overflow="";
}
function mostrarErroComanda(texto){
  const el=document.getElementById("comanda-modal-erro");
  if(el){ el.textContent=texto; el.style.display="block"; }
}
function limparErroComanda(){
  const el=document.getElementById("comanda-modal-erro");
  if(el){ el.style.display="none"; }
}

async function entrarComanda(){
  const nome=document.getElementById("comanda-nome").value.trim();
  const pin=document.getElementById("comanda-pin").value.trim();
  if(!nome){ mostrarErroComanda(C("erroNome")); return; }
  if(!/^\d{4}$/.test(pin)){ mostrarErroComanda(C("erroPin4")); return; }
  const params=new URLSearchParams(location.search); const mesa=params.get("mesa"); const slug=params.get("r")||"demo";
  const codigo=gerarCodigoComanda(slug,mesa);
  limparErroComanda();
  const comanda=await buscarComandaPorCodigo(codigo);
  if(!comanda){ mostrarErroComanda("Comanda não encontrada. Crie uma primeiro."); return; }
  if(comanda.pin && comanda.pin!==pinHash(pin)){ mostrarErroComanda(C("erroPin")); return; }
  comanda.nome_cliente=comanda.nome_cliente||nome;
  comanda.status=comanda.status||"aberta";
  await ativarComanda(comanda);
  fecharModalComanda();
  mostrarToast("Comanda aberta: "+comanda.mesa);
  inicializarFab();
}
async function criarComanda(){
  const nome=document.getElementById("comanda-nome").value.trim();
  const pin=document.getElementById("comanda-pin").value.trim();
  if(!nome){ mostrarErroComanda(C("erroNome")); return; }
  if(!/^\d{4}$/.test(pin)){ mostrarErroComanda(C("erroPin4")); return; }
  const params=new URLSearchParams(location.search); const mesa=params.get("mesa"); const slug=params.get("r")||"demo";
  const codigo=gerarCodigoComanda(slug,mesa);
  const existente=await buscarComandaPorCodigo(codigo);
  if(existente){ mostrarErroComanda("Já existe uma comanda para esta mesa. Use 'Entrar'."); return; }
  limparErroComanda();
  const comanda={
    codigo_comanda:codigo, mesa, nome_cliente:nome, pin:pinHash(pin), status:"aberta",
    consumo_total:0, fechamento_solicitado:false, restaurante_id:(RESTAURANTE&&RESTAURANTE.id)||null, slug
  };
  await salvarComanda(comanda);
  await ativarComanda(comanda);
  fecharModalComanda();
  mostrarToast("Comanda criada: "+comanda.mesa);
  inicializarFab();
}

async function ativarComanda(comanda){
  comandaAtiva=comanda;
  window.comandaAtiva=comanda;
  try{ localStorage.setItem(CHAVE_COMANDA_ATIVA, JSON.stringify(comanda)); }catch(e){}
  // atualiza consumo com itens do carrinho atual (se houver)
  atualizarConsumoComanda();
  inicializarFab();
}
function desativarComanda(){
  comandaAtiva=null;
  window.comandaAtiva=null;
  try{ localStorage.removeItem(CHAVE_COMANDA_ATIVA); }catch(e){}
  inicializarFab();
}

/* ── Painel da comanda (split bill + pedir conta) ── */
function criarPainelComanda(){
  if(document.getElementById("comanda-panel")) return;
  const el=document.createElement("div");
  el.id="comanda-panel"; el.className="comanda-overlay";
  el.innerHTML=`
    <div class="comanda-card" onclick="event.stopPropagation()">
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
        <h2 id="comanda-painel-titulo">${C("titulo")}</h2>
        <button id="comanda-btn-fechar-painel" style="background:transparent;border:none;color:var(--muted);font-size:22px;cursor:pointer;line-height:1;">✕</button>
      </div>
      <div class="mesa-chip" id="comanda-painel-chip"></div>
      <div id="comanda-painel-status" class="comanda-chip-aberto">● ${C("mesaExistente")}</div>
      <div style="font-size:12px; color:var(--muted); margin-bottom:8px;">${C("nomeLabel")}: <b id="comanda-painel-cliente"></b></div>
      <div style="font-size:12px; color:var(--muted); margin-bottom:10px;">${C("consumoTotal")}: <b id="comanda-painel-total">R$ 0,00</b></div>
      <div id="comanda-painel-itens" class="comanda-itens">
        <div style="font-size:12px; color:var(--muted); padding:8px;">${C("semItens")}</div>
      </div>
      <div style="margin:12px 0;">
        <div style="font-size:12px; font-weight:800; color:var(--muted); text-transform:uppercase; letter-spacing:0.6px; margin-bottom:8px;">${C("dividir")}</div>
        <div class="split-row">
          <button class="split-btn ativo" data-tipo="igual" data-n="2">${C("igual").replace("{n}","2")}</button>
          <button class="split-btn" data-tipo="igual" data-n="3">÷3</button>
          <button class="split-btn" data-tipo="igual" data-n="4">÷4</button>
          <button class="split-btn" data-tipo="igual" data-n="custom">÷n</button>
        </div>
        <div id="split-custom" style="display:none; margin-top:8px;" class="split-row">
          <input type="number" id="split-n" min="1" placeholder="n pessoas" style="padding:8px 10px;border-radius:10px;border:1px solid var(--border);background:#000;color:var(--text);width:110px;">
          <button id="split-aplicar" style="padding:10px 12px;border-radius:10px;border:1px solid var(--border-gold);background:transparent;color:var(--gold);font-weight:800;cursor:pointer;">Aplicar</button>
        </div>
        <div style="font-size:11.5px; color:var(--muted); margin-top:6px;">${C("porPessoa")}</div>
        <div id="split-resultado" style="font-size:14px; font-weight:800; color:var(--gold); margin-top:6px; min-height:20px;">—</div>
        <div style="margin-top:10px; display:flex; align-items:center; gap:10px;">
          <label style="display:flex; align-items:center; gap:8px; font-size:12px; color:var(--text); font-weight:700; cursor:pointer;">
            <input type="checkbox" id="toggle-servico" style="accent-color:var(--gold); width:18px; height:18px;">
            <span>+10% Serviço</span>
          </label>
          <span id="split-servico-valor" style="font-size:12px; color:var(--gold); font-weight:800;">+ R$ 0,00</span>
        </div>
      </div>
      <div style="margin:14px 0 6px; border-top:1px solid var(--border); padding-top:8px;">
        <div style="font-size:12px; font-weight:800; color:var(--muted); text-transform:uppercase; letter-spacing:0.6px; margin-bottom:8px;">${C("consumo")}</div>
        <div id="split-consumo-lista" style="max-height:150px; overflow-y:auto; margin-bottom:6px;"></div>
        <div style="display:flex; gap:8px; align-items:center;">
          <input type="text" id="split-item-nome" placeholder="${C("addNome")}" maxlength="40">
          <button id="split-add-pessoa" style="padding:8px 12px;border-radius:10px;border:1px solid var(--border-gold);background:transparent;color:var(--gold);font-weight:800;cursor:pointer;">Adicionar</button>
        </div>
      </div>
      <button id="comanda-btn-pedir-conta" class="btn-pedir-conta">${C("btnPedirConta")}</button>
      <button id="comanda-btn-encerrar-local" style="width:100%; margin-top:8px; padding:12px; border-radius:12px; border:1px solid var(--border); background:transparent; color:var(--muted); font-weight:700; cursor:pointer;">Sair da comanda</button>
    </div>
  `;
  document.body.appendChild(el);
  el.querySelector("#comanda-btn-fechar-painel").addEventListener("click", fecharPainelComanda);
  el.addEventListener("click",(e)=>{ if(e.target===el) fecharPainelComanda(); });
  document.getElementById("comanda-btn-pedir-conta").addEventListener("click", pedirConta);
  document.getElementById("comanda-btn-encerrar-local").addEventListener("click", ()=>{ fecharPainelComanda(); });
  // split igual
  document.querySelectorAll("#comanda-panel .split-btn").forEach(b=>{
    b.addEventListener("click",()=>{
      document.querySelectorAll("#comanda-panel .split-btn").forEach(x=>x.classList.remove("ativo"));
      b.classList.add("ativo");
      const custom=document.getElementById("split-custom");
      if(b.dataset.tipo==="custom"){ custom.style.display="flex"; } else { custom.style.display="none"; }
      calcularSplitIgual(parseInt(b.dataset.n,10));
    });
  });
  document.getElementById("split-aplicar").addEventListener("click",()=>{
    const n=parseInt(document.getElementById("split-n").value,10)||1;
    calcularSplitIgual(n);
  });
  document.getElementById("split-add-pessoa").addEventListener("click", adicionarPessoaConsumo);
  document.getElementById("split-item-nome").addEventListener("keydown",(e)=>{ if(e.key==="Enter") adicionarPessoaConsumo(); });
  // switch +10% serviço
  const toggleServico=document.getElementById("toggle-servico");
  if(toggleServico){
    toggleServico.checked = servicoAtivo;
    toggleServico.addEventListener("change",()=>{
      servicoAtivo = toggleServico.checked;
      calcularSplitIgual(document.querySelector("#comanda-panel .split-btn.ativo")?.dataset.n ? parseInt(document.querySelector("#comanda-panel .split-btn.ativo").dataset.n,10) : 2);
    });
  }
}
function fecharPainelComanda(){
  const el=document.getElementById("comanda-panel");
  if(el){ el.classList.remove("ativo"); el.style.display=""; }
  document.body.style.overflow="";
  document.getElementById("split-custom")&&(document.getElementById("split-custom").style.display="none");
  document.querySelectorAll("#comanda-panel .split-btn").forEach(b=>b.classList.remove("ativo"));
  document.querySelector("#comanda-panel .split-btn[data-n='2']")&&(document.querySelector("#comanda-panel .split-btn[data-n='2']").classList.add("ativo"));
}
function abrirPainelComanda(){
  const el=document.getElementById("comanda-panel");
  if(!el) return;
  renderPainelComanda();
  el.classList.add("ativo"); el.style.display="flex";
  document.body.style.overflow="hidden";
  document.body.classList.add("comanda-panel-aberto");
}

/* ── Render do painel ── */
function renderPainelComanda(){
  const c=comandaAtiva;
  if(!c) return;
  document.getElementById("comanda-painel-titulo").textContent=`${C("titulo")} — Mesa ${escapeHtml(c.mesa)}`;
  document.getElementById("comanda-painel-chip").textContent=c.mesa;
  const chip=document.getElementById("comanda-painel-status");
  chip.textContent = c.fechamento_solicitado ? `● ${C("btnPedirConta")} (solicitado)` : "● Comanda aberta";
  chip.className = c.fechamento_solicitado ? "comanda-chip-solicitado" : "comanda-chip-aberto";
  document.getElementById("comanda-painel-cliente").textContent = c.nome_cliente||"—";
  const total = Number(c.consumo_total||0);
  document.getElementById("comanda-painel-total").textContent = formatarPreco(total);
  const btn=document.getElementById("comanda-btn-pedir-conta");
  btn.disabled = c.fechamento_solicitado;
  btn.textContent = c.fechamento_solicitado ? "Conta solicitada ✓" : C("btnPedirConta");
  // itens (do carrinho local + consumo gravado)
  renderItensComanda();
  calcularSplitIgual(2);
  renderSplitConsumo();
}

function renderItensComanda(){
  const container=document.getElementById("comanda-painel-itens");
  if(!container) return;
  const itens = (carrinho||[]).slice();
  if(itens.length===0){
    container.innerHTML=`<div style="font-size:12px; color:var(--muted); padding:8px;">${C("semItens")}</div>`;
    return;
  }
  container.innerHTML = itens.map(i=>{
    const sub=(i.precoNumero||0)*(i.qtd||1);
    const cliente=i.nome_cliente?`<span class="comanda-item-cliente">· ${escapeHtml(i.nome_cliente)}</span>`:"";
    return `<div class="comanda-item">
      <span class="comanda-item-nome">${escapeHtml(i.nome)}${cliente}</span>
      <span class="comanda-item-qtd">x${i.qtd}</span>
      <span class="comanda-item-sub">${formatarPreco(sub)}</span>
    </div>`;
  }).join("");
}

/* ── Split bill ── */
function calcularSplitIgual(n){
  if(!n||n<1) n=1;
  const total=Number((comandaAtiva&&comandaAtiva.consumo_total)||0);
  const servico = servicoAtivo ? total * 0.10 : 0;
  const totalComServico = total + servico;
  const cada=totalComServico/n;
  document.getElementById("split-resultado").textContent = `${C("igual").replace("{n}",n)}: ${formatarPreco(cada)} ${C("porPessoa")}`;
  const servicoEl=document.getElementById("split-servico-valor");
  if(servicoEl){
    servicoEl.textContent = servicoAtivo ? `+ ${formatarPreco(servico)} serviço` : "+ R$ 0,00";
    servicoEl.style.color = servicoAtivo ? "var(--gold)" : "var(--muted)";
  }
}
function renderSplitConsumo(){
  const container=document.getElementById("split-consumo-lista");
  if(!container) return;
  const itens=(carrinho||[]).slice();
  const grupos={};
  let semNome=0, semNomeSubtotal=0;
  itens.forEach(i=>{
    const sub=(i.precoNumero||0)*(i.qtd||1);
    const nome=i.nome_cliente||"";
    if(nome){ if(!grupos[nome]) grupos[nome]=0; grupos[nome]+=sub; }
    else { semNome++; semNomeSubtotal+=sub; }
  });
  if(semNome>0){ grupos["__semnome__"]=semNomeSubtotal; }
  const total=Object.values(grupos).reduce((a,b)=>a+b,0);
  const nomes=Object.keys(grupos);
  if(nomes.length===0){ container.innerHTML=`<div style="font-size:12px;color:var(--muted);padding:6px;">${C("semItens")}</div>`; return; }
  const nPessoas=nomes.length;
  container.innerHTML=nomes.map(nome=>{
    const valor=grupos[nome];
    const label=nome==="__semnome__"?`${C("addNome")} (não informado)`:nome;
    return `<div class="split-pessoa">
      <span style="flex:1;">${escapeHtml(label)}</span>
      <span class="split-valor">${formatarPreco(valor)}</span>
      ${nPessoas>1?`<span style="font-size:11px;color:var(--muted);">(${((valor/total)*100).toFixed(0)}%)</span>`:""}
    </div>`;
  }).join("");
  // total por consumo
  const totEl=document.createElement("div");
  totEl.style.cssText="display:flex;justify-content:space-between;font-size:13px;font-weight:800;color:var(--text);margin-top:6px;padding-top:6px;border-top:1px solid var(--border);";
  totEl.innerHTML=`<span>Total</span><span class="split-valor">${formatarPreco(total)}</span>`;
  container.appendChild(totEl);
}
function adicionarPessoaConsumo(){
  const input=document.getElementById("split-item-nome");
  const nome=input.value.trim();
  if(!nome){ mostrarToast(C("erroNome")); return; }
  // atribui o nome ao último item do carrinho sem nome (ou cria atribuição simples)
  const carr=carrinho||[];
  let alvo=null;
  for(let i=carr.length-1;i>=0;i--){ if(!carr[i].nome_cliente){ alvo=carr[i]; break; } }
  if(alvo){ alvo.nome_cliente=nome; }
  atualizarCarrinho();
  input.value="";
  renderPainelComanda();
  mostrarToast(`Itens atribuídos a ${nome}`);
}

/* ── Atualiza consumo da comanda com o carrinho ── */
function atualizarConsumoComanda(){
  if(!comandaAtiva) return;
  let total=0; (carrinho||[]).forEach(i=>{ total+=(i.precoNumero||0)*(i.qtd||1); });
  comandaAtiva.consumo_total=total;
  salvarComanda(comandaAtiva);
  const el=document.getElementById("comanda-painel-total");
  if(el) el.textContent=formatarPreco(total);
  // Re-renderiza itens e split se o painel estiver aberto
  const painel=document.getElementById("comanda-panel");
  if(painel && painel.classList.contains("ativo")){
    renderItensComanda();
    calcularSplitIgual(2);
    renderSplitConsumo();
  }
}

/* ── Pedir a Conta ── */
async function pedirConta(){
  if(!comandaAtiva) return;
  // Cooldown de 45s
  if(cooldownConta > Date.now()){
    const s = Math.max(0, Math.ceil((cooldownConta - Date.now())/1000));
    mostrarToast("Aguarde "+s+"s antes de solicitar a conta novamente.");
    return;
  }
  const btn=document.getElementById("comanda-btn-pedir-conta");
  if(comandaAtiva.fechamento_solicitado) return;
  btn.disabled=true; btn.textContent="Enviando…";
  try{
    await atualizarComandaServidor(comandaAtiva.codigo_comanda, { fechamento_solicitado:true, status:"fechamento_solicitado", fechado_em:new Date().toISOString() });
    comandaAtiva.fechamento_solicitado=true;
    renderPainelComanda();
    // Notifica restaurante via WhatsApp
    const tel=(RESTAURANTE&&RESTAURANTE.telefone)?String(RESTAURANTE.telefone).replace(/\D/g,""):"";
    let msg=`*Conta solicitada — ${RESTAURANTE&&RESTAURANTE.nome?RESTAURANTE.nome:"Petry 3D"}*\n\n*Mesa:* ${escapeHtml(comandaAtiva.mesa)}\n*Comanda:* ${escapeHtml(comandaAtiva.nome_cliente||"—")}\n*Consumo:* ${formatarPreco(Number(comandaAtiva.consumo_total||0))}\n\nO cliente solicitou a conta. Código da comanda: ${escapeHtml(comandaAtiva.codigo_comanda)}`;
    if(tel){
      const url=`https://wa.me/${tel}?text=${encodeURIComponent(msg)}`;
      window.open(url,"_blank");
    }
    mostrarToast(C("contaPedida"));
  }catch(e){
    console.error("[Comanda] pedir conta falhou:", e);
    btn.disabled=false; btn.textContent=C("btnPedirConta");
    mostrarToast("Não foi possível solicitar a conta.");
  }
  window.iniciarCooldownConta();
  _aplicarCooldownBotaoComanda(btn);
}

/* Aplica contagem regressiva no botão Pedir a Conta (painel da comanda). */
function _aplicarCooldownBotaoComanda(btn){
  if(!btn) return;
  let restante=45;
  const textoOriginal=btn.textContent;
  btn.disabled=true;
  const atualizar=()=>{
    btn.textContent=`Aguarde ${restante}s`;
    restante--;
    if(restante<0){
      btn.textContent = (comandaAtiva&&comandaAtiva.fechamento_solicitado) ? "Conta solicitada ✓" : C("btnPedirConta");
      btn.disabled = !!(comandaAtiva&&comandaAtiva.fechamento_solicitado);
      return;
    }
    setTimeout(atualizar,1000);
  };
  atualizar();
}

/* ── FAB (botão flutuante) ── */
function criarFAB(){
  if(document.getElementById("comanda-fab")) return;
  const b=document.createElement("button");
  b.id="comanda-fab";
  b.className="comanda-fab";
  b.setAttribute("aria-label",C("btnVerComanda"));
  b.addEventListener("click",abrirPainelComanda);
  document.body.appendChild(b);
}
function inicializarFab(){
  const b=document.getElementById("comanda-fab");
  if(!b) return;
  const ativo = modoMesa && comandaAtiva;
  if(ativo){
    b.classList.add("show");
  } else {
    b.classList.remove("show");
  }
  // Botão de comanda no cabeçalho (mesma condição de visibilidade do FAB)
  const btnCabecalho=document.getElementById("btn-comanda");
  if(btnCabecalho){
    btnCabecalho.style.display = ativo ? "inline-flex" : "none";
  }
  // Botão de comanda na barra rodapé mobile
  const btnRodape=document.getElementById("footer-item-comanda");
  if(btnRodape){
    btnRodape.style.display = ativo ? "flex" : "none";
  }
}

/* ── Inicialização ── */
async function initComanda(){
  injectCSS();
  criarModalComanda();
  criarPainelComanda();
  criarFAB();
  const params=new URLSearchParams(location.search);
  const mesa=params.get("mesa");
  if(!mesa) return;
  modoMesa=true;
  // Se já há comanda ativa guardada no localStorage, restaura
  try{
    const salva=localStorage.getItem(CHAVE_COMANDA_ATIVA);
    if(salva){ const c=JSON.parse(salva); if(c&&c.mesa===mesa){ comandaAtiva=c; } }
  }catch(e){}
  const slug=params.get("r")||"demo";
  const codigo=gerarCodigoComanda(slug,mesa);
  const existente=await buscarComandaPorCodigo(codigo);
  if(existente){
    comandaAtiva=comandaAtiva||existente;
    await ativarComanda(comandaAtiva);
    // Mostra modal de entrar (PIN) se a comanda exigir
    if(existente.pin){
      const modal=document.getElementById("comanda-modal");
      if(modal){ modal.classList.add("ativo"); modal.style.display="flex"; document.body.style.overflow="hidden"; }
      document.getElementById("comanda-modal-mensagem").textContent=C("mesaExistente");
      document.getElementById("comanda-btn-entrar").style.display="inline-flex";
      document.getElementById("comanda-btn-criar").style.display="none";
    } else {
      await ativarComanda(existente);
      inicializarFab();
      mostrarToast("Comanda da mesa "+mesa+" aberta");
    }
  } else {
    // Não existe: mostra modal para criar
    const modal=document.getElementById("comanda-modal");
    if(modal){
      modal.classList.add("ativo"); modal.style.display="flex"; document.body.style.overflow="hidden";
    }
    document.getElementById("comanda-modal-mensagem").textContent=C("mesaNova");
    document.getElementById("comanda-btn-entrar").style.display="none";
    document.getElementById("comanda-btn-criar").style.display="inline-flex";
  }
}

/* Exporta globalmente para uso em ui.js e carrinho.js */
window.initComanda=initComanda;
window.comandaAtiva=comandaAtiva;
window.abrirPainelComanda=abrirPainelComanda;
window.desativarComanda=desativarComanda;
window.atualizarConsumoComanda=atualizarConsumoComanda;
/* Helpers de cooldown (usados por ui.js e pelo próprio comanda.js) */
window.cooldownGarcomAtivo = () => cooldownGarcom > Date.now();
window.segundosRestanteGarcom = () => Math.max(0, Math.ceil((cooldownGarcom - Date.now())/1000));
window.iniciarCooldownGarcom = () => { cooldownGarcom = Date.now() + COOLDOWN_MS; };
window.cooldownContaAtivo = () => cooldownConta > Date.now();
window.segundosRestanteConta = () => Math.max(0, Math.ceil((cooldownConta - Date.now())/1000));
window.iniciarCooldownConta = () => { cooldownConta = Date.now() + COOLDOWN_MS; };
