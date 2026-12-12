/* ============ UI: DOM REFS (not declared in other modules) ============ */
const buscaEl=document.getElementById("busca");
const selCat=document.querySelector('.filtro-select[data-filtro="categoria"]');
const selPreco=document.querySelector('.filtro-select[data-filtro="preco"]');
const selOrd=document.querySelector('.filtro-select[data-filtro="ordenacao"]');
const selDieta=document.querySelector('.filtro-select[data-filtro="dieta"]');
const btnTopo=document.getElementById("voltar-topo");
const entrada=document.getElementById("entrada");
const btnSurpresa=document.getElementById("btn-surpresa");
const toggleTema=document.getElementById("toggle-tema");
const toggleModo=document.getElementById("toggle-modo");
const toggleAr=document.getElementById("toggle-ar");
const toggleQuiosque=document.getElementById("toggle-quiosque");
const btnConfig=document.getElementById("btn-config");
const btnFecharConfig=document.getElementById("btn-fechar-config");
const configOverlay=document.getElementById("config-overlay");
const configPanel=document.getElementById("config-panel");

/* ============ UI STATE ============ */
let buscaAtual="";
let filtroPreco=""; let ordenacao=""; let filtroDieta="";
const CHAVE_CATEGORIA="petry3d_categoria";

/* ============ CURSOR: --mx/--my brilho dourado dos cards (desktop) ============ */
const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
document.addEventListener('mousemove', (e) => {
  if (prefersReduced.matches) return;
  document.documentElement.style.setProperty('--mx', e.clientX + 'px');
  document.documentElement.style.setProperty('--my', e.clientY + 'px');
});

/* ============ HEADER: backdrop-filter dourado ao rolar ============ */
const headerEl = document.querySelector('header');
let scrollTicking = false;
function atualizarHeaderScroll(){
  if(!headerEl) return;
  headerEl.classList.toggle('scrolled', window.scrollY > 44);
  scrollTicking = false;
}
window.addEventListener('scroll', () => {
  if(!scrollTicking){
    window.requestAnimationFrame(atualizarHeaderScroll);
    scrollTicking = true;
  }
}, { passive: true });

/* ============ PRECO / FILTROS ============ */
function precoNumero(p){ return parseFloat(p.preco.replace("R$","").replace(".","").replace(",",".")); }
function passaFiltroPreco(p){
  if(!filtroPreco) return true;
  const v=precoNumero(p);
  if(filtroPreco==="maximo-30") return v<=30;
  if(filtroPreco==="30-60") return v>30&&v<=60;
  if(filtroPreco==="acima-60") return v>60;
  return true;
}
function passaFiltroDieta(p){
  if(!filtroDieta) return true;
  return p.dieta===filtroDieta;
}
function ordenarPratos(arr){
  if(!ordenacao) return arr;
  return [...arr].sort((a,b)=>{
    const pa=precoNumero(a), pb=precoNumero(b);
    if(ordenacao==="barato") return pa-pb;
    if(ordenacao==="caro") return pb-pa;
    return 0;
  });
}

/* ============ CARD / RENDERIZAR ============ */
function criarCard(p){
  const tc=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const card=document.createElement("article");
  card.className="prato-card";
  card.style.animationDelay=(Math.random()*0.15)+"s";
  const modo2d = document.body.classList.contains("modo-2d");
  const indisponivel = p.disponivel===false;
  const esgotadoHoje = p.esgotadoHoje === true;
  let badgeTopRight = "";
  if(esgotadoHoje) badgeTopRight = "<div class='badge-esgotado-hoje'>"+tr("esgotado-hoje")+"</div>";
  else if(indisponivel) badgeTopRight = "<div class='badge-indisponivel'>"+tr("indisponivel")+"</div>";
  else if(p.has3d && p.glb && p.glb.endsWith(".glb") && !modo2d) badgeTopRight = "<div class='badge-3d'>3D</div>";
  else if(!p.imagem) badgeTopRight = "<div class='badge-sem3d'>"+tr("sem-3d")+"</div>";
  if(esgotadoHoje) card.classList.add("esgotado-hoje");
  const badgeDestaque = (p.tag==="mais-pedido" || p.tag==="novo") ? "<span class='tag-destaque'>"+tr(p.tag==="mais-pedido"?"tag-mais-pedido":"tag-novo")+"</span>" : "";
  const badgeDieta = p.dieta ? "<div class='badge-dieta'>"+escapeHtml(dietaLabel(p.dieta))+"</div>" : "";
  const tagSeguro = String(p.tag||"").replace(/[^a-z0-9-]/gi,"-");
  const tagHtml=p.tag && p.tag!=="mais-pedido" && p.tag!=="novo" ? `<span class="tag ${tagSeguro}">${escapeHtml(tagLabel(p.tag))}</span>`:"";
  let nomeDisplay = escapeHtml(p.nome);
  if(buscaAtual){
    const t=normalizarTexto(buscaAtual);
    const n=normalizarTexto(nomeDisplay);
    const idx=n.indexOf(t);
    if(idx>=0){
      const trecho = nomeDisplay.slice(idx, idx+String(buscaAtual).length);
      nomeDisplay = nomeDisplay.slice(0,idx) + '<mark>'+trecho+'</mark>' + nomeDisplay.slice(idx+String(buscaAtual).length);
    }
  }
  const nomeDestacado = nomeDisplay;
  const imgStr = String(p.imagem || "");
  const imagemSegura = p.imagem && (imgStr.startsWith("http") || imgStr.startsWith("/") || imgStr.startsWith(".") || imgStr.indexOf("://")<0) ? imgStr : "";
  const svgPlaceholder = `<svg width="100%" height="100%" viewBox="0 0 170 170" fill="none" xmlns="http://www.w3.org/2000/svg"><rect width="170" height="170" fill="#0a0a08"/><path d="M85 50c-19 0-35 14.5-35 33s16 33 35 33 35-14.5 35-33-16-33-35-33ZM85 92c-11 0-20-7-20-16s9-16 20-16 20 7 20 16-9 16-20 16Z" fill="#2a2a22"/><circle cx="85" cy="115" r="14" fill="#1a1a16"/><circle cx="60" cy="115" r="8" fill="#1a1a16"/><circle cx="110" cy="115" r="8" fill="#1a1a16"/></svg>`;
  const imgHtml = p.imagem && imagemSegura
    ? `<img class="prato-imagem-real" src="${escapeHtml(imagemSegura)}" alt="${escapeHtml(p.nome)}" loading="eager" decoding="async" onload="this.classList.add('loaded')" onerror="this.style.display='none';this.parentElement.querySelector('.placeholder-2d').style.display='grid';"><div class="placeholder-2d" aria-hidden="true" style="display:none;position:absolute;inset:0;">${svgPlaceholder}</div>`
    : `<div class="placeholder-2d" aria-hidden="true">${svgPlaceholder}</div>`;
  const dietaLin = p.dieta ? `<div class="prato-dieta-small">${escapeHtml(dietaLabel(p.dieta))}</div>` : "";
  card.innerHTML=`
    <div class="prato-info">
      <div class="prato-meta">${tagHtml}${badgeDestaque}</div>
      <div class="prato-nome">${nomeDestacado}</div>
      <div class="prato-preco">${p.preco}</div>
      ${estrelasHtml(p.id,"estrelas-pequena")}
      ${p.dimensao?`<div class="prato-dimensao">${p.dimensao}</div>`:""}
    </div>
    <div class="prato-img">${badgeTopRight}${badgeDieta}${imgHtml}</div>`;
  // Card inteiro clicável: abre o modal completo (bottom sheet no mobile, modal no desktop).
  card.addEventListener("click",()=>{
    if(window.innerWidth<=768){ abrirBottomSheet(p); }
    else { abrirDetalhes(p); }
  });
  return card;
}

/* ============ BOTTOM SHEET DETALHES (mobile) ============ */
function abrirBottomSheet(p){
  pratoSelecionado=p;
  const nomeEl=document.getElementById("bottom-sheet-nome");
  const precoEl=document.getElementById("bottom-sheet-preco");
  const descEl=document.getElementById("bottom-sheet-desc");
  const tagsEl=document.getElementById("bottom-sheet-tags");
  const dietaEl=document.getElementById("bottom-sheet-dieta");
  const badgeEl=document.getElementById("bottom-sheet-badge");
  const imgReal=document.getElementById("bottom-sheet-imagem-real");
  const placeholder=document.getElementById("bottom-sheet-placeholder");
  const imgContainer=document.getElementById("bottom-sheet-img");
  if(nomeEl) nomeEl.textContent=p.nome;
  if(precoEl) precoEl.textContent=p.preco;
  if(descEl) descEl.textContent=p.descricao||"";
  if(badgeEl){ const tem3d = !!(p.has3d && p.glb && p.glb.endsWith(".glb")); badgeEl.textContent=tem3d?"3D":""; badgeEl.style.display=tem3d?"block":"none"; }
  tagsEl.innerHTML=""; if(p.tag){ const t=document.createElement("span"); t.className="tag "+p.tag; t.textContent=tagLabel(p.tag); tagsEl.appendChild(t); }
  if(dietaEl){ dietaEl.textContent=p.dieta?escapeHtml(dietaLabel(p.dieta)):""; dietaEl.style.display=p.dieta?"inline-block":"none"; }
  if(p.imagem){ imgReal.src=p.imagem; imgReal.style.display="block"; placeholder.style.display="none"; imgReal.onload=()=>imgReal.classList.add("loaded"); imgReal.onerror=()=>{ imgReal.style.display="none"; placeholder.style.display="block"; }; }
  else { imgReal.style.display="none"; placeholder.style.display="block"; }
  const overlay=document.getElementById("bottom-sheet-overlay");
  const sheet=document.getElementById("bottom-sheet");
  if(overlay) overlay.classList.add("ativo");
  if(sheet) sheet.classList.add("ativo");
  document.body.style.overflow="hidden";
}
function fecharBottomSheet(){
  const overlay=document.getElementById("bottom-sheet-overlay");
  const sheet=document.getElementById("bottom-sheet");
  if(overlay) overlay.classList.remove("ativo");
  if(sheet) sheet.classList.remove("ativo");
  document.body.style.overflow="";
}

function renderizar(categoria="todos",busca=""){
  buscaAtual=busca;
  // Se estiver mostrando esqueletos, desfaz com fade antes de renderizar os dados reais
  if(esqueletosAtivos){
    esqueletosAtivos=false;
    document.querySelectorAll(".pratos-grid.carregando").forEach(g=>{
      g.style.opacity="0"; g.style.transition="opacity 0.28s ease";
    });
    setTimeout(()=>{
      renderizarExec(categoria,busca);
      document.querySelectorAll(".pratos-grid").forEach(g=>{ g.style.opacity=""; g.style.transition=""; g.classList.remove("carregando"); });
    },280);
    return;
  }
  renderizarExec(categoria,busca);
}
function renderizarExec(categoria="todos",busca=""){
  ["destaques","pratos","lanches","pizzas","sobremesas","bebidas"].forEach(id=>{
    const el=document.getElementById("grid-"+id); if(el) el.innerHTML="";
    const s=document.getElementById("secao-"+id); if(s) s.style.display="none";
  });
  let algo=false;
  const lista=ordenarPratos(PRATOS.filter(p=>passaFiltroPreco(p)&&passaFiltroDieta(p)));
  lista.forEach((p,i)=>{
    const mc=(categoria==="todos"||p.cat===categoria);
    const mb=pratoCorrespondeBusca(p, busca);
    if(!mc||!mb) return;
    // Destaques exibe apenas itens com modelo 3D valido (.glb) — nao mostra pratos sem 3D.
    if(p.cat==="destaques" && !(p.has3d && p.glb && p.glb.endsWith(".glb"))) return;
    const grid=document.getElementById("grid-"+p.cat); const secao=document.getElementById("secao-"+p.cat);
    if(grid&&secao){
      const card=criarCard(p); card.style.animationDelay=(i*0.08)+"s"; grid.appendChild(card);
      secao.style.display=""; algo=true;
    }
  });
  if(!algo){
    const g=document.getElementById("grid-destaques"); if(g){
      const termoBusca = busca ? escapeHtml(busca) : "";
      g.innerHTML="<div class='estado-vazio' style='grid-column:1/-1;'><p class='estado-vazio-titulo'>Nenhum prato encontrado"+(termoBusca?" para \""+termoBusca+"\"":".")+"</p><p style='font-size:12px;' data-i18n='sem-pratos-sub'>Ajuste os filtros ou volte mais tarde.</p><button class='btn btn-outline estado-vazio-limpar' type='button' onclick='limparFiltrosBusca()'>Limpar filtros</button></div>";
      document.getElementById("secao-destaques").style.display=""; document.getElementById("secao-destaques").classList.add("visible");
    }
  }
  aplicarIdioma(CONFIG.idioma);
}

/* ============ ESTADO DA PERSONALIZAÇÃO ============ */
let pratoPers = null;
let qtdPers = 1;

/* ============ MODAL DE PERSONALIZAÇÃO DE PRATO ============ */
function abrirPersonalizacao(id){
  pratoPers = PRATOS.find(x=>x.id==id);
  if(!pratoPers){ mostrarToast((TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"])["toast-prato-nao-encontrado"]); return; }
  if(pratoPers.esgotadoHoje === true){ mostrarToast((TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"])["toast-prato-esgotado"]||"Este prato está esgotado hoje."); return; }
  const overlay=document.getElementById("personalizacao-overlay"); const panel=document.getElementById("modal-personalizacao");
  if(!overlay||!panel) return;
  const imgEl=document.getElementById("pers-imagem"); const ph=document.getElementById("pers-placeholder");
  const imgSegura = pratoPers.imagem && (String(pratoPers.imagem).startsWith("http")||String(pratoPers.imagem).startsWith("/")||String(pratoPers.imagem).startsWith(".")) ? pratoPers.imagem : "";
  if(imgSegura){ imgEl.src=imgSegura; imgEl.style.display="block"; ph.style.display="none"; }
  else { imgEl.style.display="none"; ph.style.display="block"; }
  document.getElementById("pers-nome").textContent=escapeHtml(pratoPers.nome);
  document.getElementById("pers-preco-base").textContent=pratoPers.preco;
  document.getElementById("pers-desc").textContent=escapeHtml(pratoPers.descricao||"");
  const gruposEl=document.getElementById("pers-grupos"); gruposEl.innerHTML="";
  const opcionais = Array.isArray(pratoPers.opcionais)?pratoPers.opcionais:[];
  if(opcionais.length){
    opcionais.forEach(g=>{
      const box=document.createElement("div"); box.className="pers-grupo";
      const label=document.createElement("span"); label.className="pers-grupo-label"; label.textContent=escapeHtml(g.grupo||"Opções"); box.appendChild(label);
      const tipo = g.tipo==="checkbox"?"checkbox":"radio";
      const name = "pers_"+pratoPers.id+"_"+String(g.grupo||"").replace(/\s+/g,"_");
      g.itens.forEach(o=>{
        const item=document.createElement("label"); item.className="pers-opcao";
        const input=document.createElement("input"); input.type=tipo; input.name=name; input.value=o.id;
        input.dataset.preco=o.preco||0; input.dataset.nome=escapeHtml(o.nome);
        item.appendChild(input);
        const nm=document.createElement("span"); nm.className="pers-opcao-nome"; nm.textContent=escapeHtml(o.nome); item.appendChild(nm);
        const pr=document.createElement("span"); pr.className="pers-opcao-preco";
        const precoO=parseFloat(o.preco||0);
        pr.textContent = precoO>0 ? "+ "+formatarPreco(precoO) : "incluído";
        item.appendChild(pr);
        input.addEventListener("change",()=>{ atualizarSelecaoPers(); calcularPrecoPers(); });
        box.appendChild(item);
      });
      gruposEl.appendChild(box);
    });
  } else {
    gruposEl.innerHTML="<p style='font-size:0.85rem;color:var(--muted);'>Sem opções de personalização para este prato.</p>";
  }
  document.getElementById("pers-obs").value="";
  qtdPers=1; document.getElementById("pers-qtd").textContent="1";
  calcularPrecoPers();
  overlay.classList.add("shown"); panel.classList.add("ativo"); document.body.style.overflow="hidden";
}
function atualizarSelecaoPers(){
  document.querySelectorAll("#pers-grupos .pers-opcao").forEach(item=>{
    const input=item.querySelector("input");
    item.classList.toggle("selected", input.checked);
  });
}
function obterSelecaoPers(){
  const sel=[];
  document.querySelectorAll("#pers-grupos .pers-opcao input:checked").forEach(input=>{
    sel.push({ id: input.value, nome: input.dataset.nome, preco: parseFloat(input.dataset.preco||0) });
  });
  return sel;
}
function calcularPrecoPers(){
  if(!pratoPers) return;
  const base=parseFloat(pratoPers.preco.replace("R$","").replace(".","").replace(",","."));
  const adicionais=obterSelecaoPers().reduce((s,o)=>s+o.preco,0);
  const total=(base+adicionais)*qtdPers;
  const el=document.querySelector(".pers-preco-total .valor"); if(el) el.textContent="R$ "+total.toFixed(2).replace(".",",");
  const vb=document.getElementById("pers-valor-btn"); if(vb) vb.textContent=total.toFixed(2).replace(".",",");
}
function alterarQtdPers(delta){
  qtdPers=Math.max(1,qtdPers+delta); document.getElementById("pers-qtd").textContent=qtdPers; calcularPrecoPers();
}
function fecharPersonalizacao(){
  const overlay=document.getElementById("personalizacao-overlay"); const panel=document.getElementById("modal-personalizacao");
  if(overlay) overlay.classList.remove("shown");
  if(panel) panel.classList.remove("ativo");
  document.body.style.overflow="";
  pratoPers=null; qtdPers=1;
}
function confirmarPersonalizacao(){
  if(!pratoPers) return;
  const opcionais=obterSelecaoPers();
  const obs=document.getElementById("pers-obs").value.trim();
  adicionarAoCarrinho(pratoPers, qtdPers, opcionais, obs);
  fecharPersonalizacao();
  const ta=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  mostrarToast(pratoPers.nome+" adicionado ao carrinho");
  const btnAdd=document.querySelector(`button.btn-add-rapido[onclick="abrirPersonalizacao(${pratoPers.id})"]`);
  if(btnAdd){
    btnAdd.classList.add("adicionado"); btnAdd.textContent="✓";
    setTimeout(()=>{ btnAdd.classList.remove("adicionado"); btnAdd.textContent=ta["adicionar"]; },900);
  }
}

/* ============ COMPARTILHAMENTO DE PRATO ============ */
window.compartilharPrato = function(id){
  const ct=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const p = PRATOS.find(x=>x.id==id);
  if(!p){ mostrarToast(ct["toast-prato-nao-encontrado"]); return; }
  const params = new URLSearchParams(window.location.search);
  const slug = params.get("r") || "demo";
  const mesa = params.get("mesa") || "";
  const shareParams = new URLSearchParams();
  shareParams.set("r", slug);
  shareParams.set("prato", p.id);
  if(mesa) shareParams.set("mesa", mesa);
  const shareUrl = window.location.origin + window.location.pathname + "?" + shareParams.toString();
  const texto = `${p.nome} — ${p.preco}\n${p.descricao}\n\n${RESTAURANTE.nome}\n${shareUrl}`;
  if(navigator.share){
    navigator.share({ title:p.nome, text:texto, url:shareUrl })
      .catch(()=>{});
    return;
  }
  // Fallback (desktop): copia link com toast e oferece ação direta no WhatsApp
  navigator.clipboard.writeText(shareUrl).then(()=>{
    mostrarToast(ct["toast-link-copiado"]);
    const msg = `Olha esse prato em 3D: ${p.nome} — ${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  }).catch(()=>{
    mostrarToast(ct["toast-erro-compartilhar"]);
  });
};

/* ============ SORTEAR PRATO ============ */
function getCategoriaAtiva(){
  const pilla = document.querySelector('.pill[data-cat].active');
  return pilla ? pilla.getAttribute('data-cat') : 'todos';
}
function sortearPrato(){
  const ts=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const cat = getCategoriaAtiva();
  const busca = buscaEl ? buscaEl.value.trim() : "";
  const candidatos = PRATOS.filter(p=>{
    const mc = (cat==="todos" || p.cat===cat);
    const mb = pratoCorrespondeBusca(p, busca);
    const disp = p.disponivel!==false;
    return mc && mb && disp;
  });
  if(candidatos.length===0){
    mostrarToast(ts["toast-sorteio-nenhum"]);
    return;
  }
  const p = candidatos[Math.floor(Math.random()*candidatos.length)];
  mostrarToast("Sorteado: "+p.nome);
  setTimeout(()=>{
    if(p.has3d && !document.body.classList.contains("modo-2d")) abrirViewer(p);
    else abrirDetalhes(p);
  }, 600);
}

function processarURLInicial(){
  const params=new URLSearchParams(window.location.search); const id=params.get("prato");
  if(id){ const p=PRATOS.find(x=>x.id==id); if(p){ setTimeout(()=>(p.has3d?abrirViewer(p):abrirDetalhes(p)),300); } }
  // Suporte a link direto de mesa: ?mesa=X preenche o número da mesa no carrinho (separação Mesa vs Delivery)
  const mesa = params.get("mesa");
  if(mesa){
    const im=document.getElementById("carrinho-input-mesa");
    if(im){ im.value=mesa; im.dispatchEvent(new Event("input")); }
  }
}

/* ============ GATE: CHAMAR GARÇOM ============
   Só está disponível quando há uma mesa informada (modalidade Mesa) e
   CONFIG.aceitaGarcom estiver ligado. Registra o chamado no Supabase
   (tabela chamados_garcom, com Realtime) e, se o banco estiver indisponível,
   cai no localStorage e abre o WhatsApp da mesa como fallback.
*/
window.chamarGarcom = async function(){
  if(CONFIG.aceitaGarcom === false){
    mostrarToast((TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"])["garcom-desativado"]||"Chamar Garçom está desativado neste restaurante.");
    return;
  }
  // Cooldown de 45s
  if(window.cooldownGarcomAtivo && window.cooldownGarcomAtivo()){
    const s = window.segundosRestanteGarcom ? window.segundosRestanteGarcom() : 45;
    mostrarToast("Aguarde "+s+"s antes de chamar o garçom novamente.");
    return;
  }
  const im=document.getElementById("carrinho-input-mesa");
  const mesa = (im && im.value.trim()) || localStorage.getItem("petry3d_mesa") || "";
  if(!mesa){
    mostrarToast((TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"])["toast-informe-mesa"]);
    if(im) im.focus();
    return;
  }
  // Desabilita botão com contagem regressiva
  _aplicarCooldownBotao("btn-chamar-garcom", 45);
  const chamada = { mesa, hora: new Date().toISOString(), status: "aguardando" };
  let salvo = false;
  // Tenta Supabase primeiro
  if(typeof window.supabaseClient !== "undefined" && window.supabaseClient.disponivel()){
    try{
      salvo = await window.supabaseClient.chamadosGarcom.salvar({
        restaurante_id: (RESTAURANTE&&RESTAURANTE.id)||null,
        slug: (RESTAURANTE&&RESTAURANTE.slug)||"demo",
        mesa: mesa,
        nome_cliente: ""
      });
    }catch(e){ console.warn("[Garcom] Supabase salvar falhou:", e.message); }
  }
  if(!salvo){
    // Fallback localStorage
    let chamadas = [];
    try{ chamadas = JSON.parse(localStorage.getItem("petry3d_chamadas_garcom")||"[]"); }catch(e){ chamadas = []; }
    chamadas.push(chamada);
    try{ localStorage.setItem("petry3d_chamadas_garcom", JSON.stringify(chamadas)); }catch(e){}
    // Fallback WhatsApp da mesa
    const tel=(RESTAURANTE&&RESTAURANTE.telefone)?String(RESTAURANTE.telefone).replace(/\D/g,""):"";
    const t=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
    let msg=`*Chamado de Garçom — ${RESTAURANTE&&RESTAURANTE.nome?RESTAURANTE.nome:"Petry 3D"}*\n\n*Mesa:* ${escapeHtml(mesa)}\nO cliente chamou o garçom.`;
    if(tel){
      window.open(`https://wa.me/${tel}?text=${encodeURIComponent(msg)}`,"_blank");
    }
    mostrarToast((t["garcom-chamado"]||"Garçom chamado")+" para a mesa "+mesa+" (via WhatsApp)");
  } else {
    const t=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
    mostrarToast((t["garcom-chamado"]||"Garçom chamado")+" para a mesa "+mesa);
  }
  window.iniciarCooldownGarcom();
};

/* Aplica contagem regressiva de cooldown em um botão (Chamar Garçom / Pedir a Conta). */
function _aplicarCooldownBotao(idBotao, segundos){
  const btn=document.getElementById(idBotao);
  if(!btn) return;
  let restante=segundos;
  const textoOriginal=btn.textContent;
  btn.disabled=true;
  const atualizar=()=>{
    btn.textContent=`Aguarde ${restante}s`;
    restante--;
    if(restante<0){
      btn.textContent=textoOriginal;
      btn.disabled=false;
      return;
    }
    setTimeout(atualizar,1000);
  };
  atualizar();
}

/* ============ CATEGORIA PERSISTENTE ============ */
function carregarCategoria(){
  try{
    const s=localStorage.getItem(CHAVE_CATEGORIA)||"todos";
    aplicarPillAtiva(s);
    renderizar(s,buscaEl.value.trim());
    return;
  }catch(e){}
  renderizar("todos","");
}
function aplicarPillAtiva(cat){
  document.querySelectorAll('.pill[data-cat]').forEach(p=>{
    p.classList.toggle('active', p.getAttribute('data-cat')===cat);
    p.setAttribute('aria-pressed', p.getAttribute('data-cat')===cat);
  });
}
function salvarCategoria(cat){
  try{ localStorage.setItem(CHAVE_CATEGORIA,cat); }catch(e){}
}
// Limpa busca, volta para a categoria "Todos" e re-renderiza todos os pratos
function limparFiltrosBusca(){
  if(buscaEl){ buscaEl.value=""; buscaAtual=""; }
  aplicarPillAtiva("todos");
  renderizar("todos","");
  window.scrollTo({top:0,behavior:"smooth"});
}

/* ============ EVENTOS UI ============ */
if(btnSurpresa){
  btnSurpresa.addEventListener("click",()=>{
    btnSurpresa.classList.add("tocando");
    setTimeout(()=>btnSurpresa.classList.remove("tocando"), 400);
    sortearPrato();
  });
}

document.querySelectorAll('.pill[data-cat]').forEach(pill=>{
  pill.addEventListener('click',()=>{
    const cat=pill.getAttribute('data-cat');
    salvarCategoria(cat);
    aplicarPillAtiva(cat);
    renderizar(cat,buscaEl.value.trim());
    window.scrollTo({top:0,behavior:"smooth"});
  });
});
buscaEl.addEventListener("input",()=>{ renderizar(getCategoriaAtiva(),buscaEl.value.trim()); });
/* ============ PREÇO: dropdown custom (Dark & Gold) ============ */
const btnPreco=document.querySelector('.filtro-select-btn[data-filtro="preco"]');
const wrapPreco=btnPreco?btnPreco.closest('.filtro-select-wrap'):null;
const listPreco=wrapPreco?wrapPreco.querySelector('.filtro-select-list'):null;
const displayPreco=btnPreco?btnPreco.querySelector('.filtro-select-display'):null;
function abrirListaPreco(){ if(listPreco){ listPreco.classList.add('shown'); listPreco.setAttribute('open',''); listPreco.style.display='flex'; } if(btnPreco) btnPreco.setAttribute('aria-expanded','true'); }
function fecharListaPreco(){ if(listPreco){ listPreco.classList.remove('shown'); listPreco.removeAttribute('open'); listPreco.style.display='none'; } if(btnPreco) btnPreco.setAttribute('aria-expanded','false'); }
if(btnPreco&&listPreco&&displayPreco){
  btnPreco.addEventListener("click",(e)=>{ e.stopPropagation(); listPreco.classList.contains('shown')?fecharListaPreco():abrirListaPreco(); });
  listPreco.querySelectorAll('button[role="option"]').forEach(opt=>{
    opt.addEventListener("click",(e)=>{ e.stopPropagation();
      filtroPreco=opt.value;
      ordenacao="";
      displayPreco.textContent=opt.textContent.trim();
      listPreco.querySelectorAll('button[role="option"]').forEach(o=>o.classList.toggle('active',o===opt));
      fecharListaPreco();
      renderizar(getCategoriaAtiva(),buscaEl.value.trim());
      window.scrollTo({top:0,behavior:"smooth"});
    });
  });
}
document.addEventListener("click",(e)=>{
  if(listPreco&&listPreco.classList.contains('shown')&&!btnPreco.contains(e.target)&&!listPreco.contains(e.target)) fecharListaPreco();
});
if(selOrd){
  selOrd.addEventListener("change",()=>{
    ordenacao=selOrd.value;
    filtroPreco="";
    renderizar(getCategoriaAtiva(),buscaEl.value.trim());
    window.scrollTo({top:0,behavior:"smooth"});
  });
}
if(selDieta){
  selDieta.addEventListener("change",()=>{
    filtroDieta=selDieta.value;
    renderizar(getCategoriaAtiva(),buscaEl.value.trim());
    window.scrollTo({top:0,behavior:"smooth"});
  });
}

/* ============ MODAL DE PERSONALIZAÇÃO (listeners) ============ */
const personalizacaoOverlay=document.getElementById("personalizacao-overlay");
const btnFecharPers=document.getElementById("btn-fechar-personalizacao");
const btnFecharPersTexto=document.getElementById("btn-fechar-personalizacao-texto");
const btnConfirmarPers=document.getElementById("btn-confirmar-personalizacao");
if(btnFecharPers) btnFecharPers.addEventListener("click",fecharPersonalizacao);
if(btnFecharPersTexto) btnFecharPersTexto.addEventListener("click",fecharPersonalizacao);
if(btnConfirmarPers) btnConfirmarPers.addEventListener("click",confirmarPersonalizacao);
if(personalizacaoOverlay) personalizacaoOverlay.addEventListener("click",fecharPersonalizacao);

/* ============ BOTTOM SHEET (listeners) ============ */
const bottomSheetOverlay=document.getElementById("bottom-sheet-overlay");
const btnFecharBottomSheet=document.getElementById("fechar-bottom-sheet");
const btnBottomSheetAdd=document.getElementById("bottom-sheet-add-carrinho");
if(btnFecharBottomSheet) btnFecharBottomSheet.addEventListener("click",fecharBottomSheet);
if(bottomSheetOverlay) bottomSheetOverlay.addEventListener("click",fecharBottomSheet);
if(btnBottomSheetAdd) btnBottomSheetAdd.addEventListener("click",()=>{
  if(!pratoSelecionado) return;
  adicionarAoCarrinho(pratoSelecionado,1);
  fecharBottomSheet();
});

document.addEventListener("keydown",(e)=>{
  if(e.key==="Escape" && personalizacaoOverlay && personalizacaoOverlay.classList.contains("shown")) fecharPersonalizacao();
});

/* ============ CONFIG EVENTS ============ */
if(btnConfig&&configOverlay&&configPanel&&btnFecharConfig){
  btnConfig.addEventListener("click",()=>{
    configOverlay.classList.add("shown");
    configPanel.classList.add("shown");
    document.body.style.overflow="hidden";
  });
  function fecharConfig(){
    configOverlay.classList.remove("shown");
    configPanel.classList.remove("shown");
    document.body.style.overflow="";
  }
  btnFecharConfig.addEventListener("click",fecharConfig);
  configOverlay.addEventListener("click",fecharConfig);
}

if(toggleTema){
  toggleTema.addEventListener("click",()=>{
    CONFIG.tema = CONFIG.tema==="claro"?"escuro":"claro";
    document.body.classList.toggle("tema-claro", CONFIG.tema==="claro");
    toggleTema.classList.toggle("ativo", CONFIG.tema==="claro");
    salvarConfig();
    mostrarToast(CONFIG.tema==="claro"?tr("config-nome-tema-claro"):tr("config-desc-tema-claro"));
  });
}
if(toggleModo){
  toggleModo.addEventListener("click",()=>{
    CONFIG.modo = CONFIG.modo==="3d"?"2d":"3d";
    document.body.classList.toggle("modo-2d", CONFIG.modo==="2d");
    toggleModo.classList.toggle("ativo", CONFIG.modo==="3d");
    salvarConfig();
    renderizar(getCategoriaAtiva(), buscaEl.value.trim());
    mostrarToast(CONFIG.modo==="3d"?"Modo 3D":"Modo 2D");
  });
}
if(toggleAr){
  toggleAr.addEventListener("click",()=>{
    CONFIG.ar = !CONFIG.ar;
    toggleAr.classList.toggle("ativo", CONFIG.ar);
    salvarConfig();
    mostrarToast(CONFIG.ar?"AR ativada":"AR desativada");
  });
}
if(toggleQuiosque){
  toggleQuiosque.addEventListener("click",()=>{
    CONFIG.quiosque = !CONFIG.quiosque;
    document.body.classList.toggle("modo-quiosque", CONFIG.quiosque===true);
    toggleQuiosque.classList.toggle("ativo", CONFIG.quiosque===true);
    salvarConfig();
    mostrarToast(CONFIG.quiosque?"Modo Quiosque ativado":"Modo Quiosque desativado");
  });
}

/* ============ PAINEL INFORMAÇÕES ============ */
const btnInfos=document.getElementById("btn-infos");
const infosOverlay=document.getElementById("infos-overlay");
const infosPanel=document.getElementById("infos-panel");
const btnFecharInfos=document.getElementById("btn-fechar-infos");
function abrirInfos(){
  if(infosOverlay) infosOverlay.classList.add("shown");
  if(infosPanel) infosPanel.classList.add("shown");
  document.body.style.overflow="hidden";
}
function fecharInfos(){
  if(infosOverlay) infosOverlay.classList.remove("shown");
  if(infosPanel) infosPanel.classList.remove("shown");
  document.body.style.overflow="";
}
if(btnInfos) btnInfos.addEventListener("click",(e)=>{ e.stopPropagation(); abrirInfos(); });
if(btnFecharInfos) btnFecharInfos.addEventListener("click",fecharInfos);
if(infosOverlay) infosOverlay.addEventListener("click",fecharInfos);
document.addEventListener("keydown",(e)=>{
  if(e.key==="Escape" && infosPanel && infosPanel.classList.contains("shown")) fecharInfos();
});
document.addEventListener("click",(e)=>{
  if(infosPanel && !infosPanel.contains(e.target) && infosOverlay) fecharInfos();
});

/* ============ SCROLL & HEADER ============ */
let ultimoScroll = 0;
const header = document.querySelector("header");
window.addEventListener("scroll",()=>{
  const scrolled = window.scrollY;
  if(btnTopo){
    if(scrolled>300) btnTopo.classList.add("visivel"); else btnTopo.classList.remove("visivel");
  }
  if(header){
    if(scrolled>60){
      header.classList.add("header-compacto","scrolled");
    } else {
      header.classList.remove("header-compacto","scrolled");
    }
    if(scrolled > ultimoScroll && scrolled > 100){
      header.classList.add("header-oculto");
    } else {
      header.classList.remove("header-oculto");
    }
  }
  ultimoScroll=scrolled;
},{passive:true});
if(btnTopo){
  btnTopo.addEventListener("click",()=>{ window.scrollTo({top:0,behavior:"smooth"}); });
}

/* ============ ENTRADA / SAÍDA (white-label, rápida, <= 700ms) ============ */
if(entrada){
  let saindo = false;
  const params = new URLSearchParams(location.search);
  const isDemo = params.has("r");
  const duracao = Math.min(isDemo ? 400 : 700, 700);
  const nomeEl = document.getElementById("entrada-logo");
  // White-label: exibe apenas o nome do restaurante ativo (sem terceiros, sem "Máquina Neural")
  if(nomeEl && typeof RESTAURANTE !== "undefined"){
    const texto = RESTAURANTE.nome || "Cardápio 3D";
    const span = nomeEl.querySelector("span");
    if(span){
      const textoNode = nomeEl.firstChild;
      if(textoNode && textoNode.nodeType === Node.TEXT_NODE) textoNode.textContent = texto;
      span.textContent = "3D";
    } else {
      nomeEl.textContent = texto;
    }
  }
  // Clique para entrar na hora — não bloqueia o cardápio
  const entrar = () => {
    if(saindo) return; saindo = true;
    entrada.classList.add("saida");
    setTimeout(()=>{ entrada.style.display="none"; }, 300);
  };
  entrada.addEventListener("click", entrar, { once: true });
  // Saída automática rápida (<= 700ms)
  setTimeout(()=>{
    if(!saindo){ saindo = true; entrada.classList.add("saida"); setTimeout(()=>{ entrada.style.display="none"; }, 300); }
  }, duracao);
}

/* ============ MODALS PARA FECHAR AO RECARREGAR ============ */
const modaisParaFechar = [
  configOverlay, configPanel, pixOverlay, pixPanel,
  propostaOverlay, propostaPanel, historicoOverlay, historicoPanel,
  reservaOverlay, reservaCard, modal, viewerOverlay,
  personalizacaoOverlay, document.getElementById("modal-personalizacao")
];
modaisParaFechar.forEach(el=>{ if(el){ el.classList.remove("shown","ativo"); el.style.display=""; } });
document.body.style.overflow="";

/* ============ BARRA RODAPÉ MOBILE ============ */
function atualizarFooterBar(){
  const cc=document.getElementById("carrinho-contador");
  const fc=document.getElementById("footer-contador");
  if(fc && cc){ fc.textContent = cc.textContent || "0"; }
}
function initFooterBar(){
  const fc=document.getElementById("footer-item-carrinho");
  if(fc){ fc.addEventListener("click",(e)=>{ e.preventDefault(); if(typeof abrirCarrinho==="function") abrirCarrinho(); }); }
  const fcm=document.getElementById("footer-item-comanda");
  if(fcm){ fcm.addEventListener("click",(e)=>{ e.preventDefault(); if(typeof abrirPainelComanda==="function") abrirPainelComanda(); }); }
  atualizarFooterBar();
}
window.atualizarFooterBar=atualizarFooterBar;

/* ============ SCROLL REVEAL (IntersectionObserver com fallback) ============ */
function initScrollReveal(){
  const targets=document.querySelectorAll(".secao");
  if(window.IntersectionObserver){
    const io=new IntersectionObserver((entries)=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    },{ threshold:0.05, rootMargin:"0px 0px -100px 0px" });
    targets.forEach(el=>io.observe(el));
  }else{
    targets.forEach(el=>el.classList.add("visible"));
  }
}

/* ============ INIT ============ */
(async()=>{
  await supabaseClient.init();
  const params = new URLSearchParams(location.search);
  const slug = params.get("r") || "demo";
  const mesa = params.get("mesa");
  if(mesa){
    try{ localStorage.setItem("petry3d_mesa", mesa); }catch(e){}
  }
  await carregarDadosAdmin(slug);
  definirChaveCarrinho(slug); // isola o carrinho por restaurante (slug): petry3d_carrinho_<slug>
  carregarCarrinho();
  carregarFavoritos();
  carregarAvaliacoes();
  sincronizarMesaHeader();
  aplicarConfiguracao();
  if(RESTAURANTE && RESTAURANTE.ativo === false){
    const aviso = document.createElement("div");
    aviso.className="aviso-indisponivel";
    aviso.innerHTML = `
      <div class="aviso-box">
        <h2>Cardápio temporariamente indisponível</h2>
        <p>O restaurante <strong>${escapeHtml(RESTAURANTE.nome||"")}</strong> está pausado no momento. Volte mais tarde ou tente outro cardápio.</p>
      </div>
    `;
    const estilo = document.createElement("style");
    estilo.textContent = `
      .aviso-indisponivel{position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:1rem;color:#fff;font-family:Inter,sans-serif}
      .aviso-box{background:#111;border:1px solid #333;border-radius:16px;padding:2rem 2.5rem;max-width:420px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,0.6)}
      .aviso-box h2{margin:0 0 .5rem;font-family:Playfair Display,serif;color:#d4af37;font-size:1.5rem}
      .aviso-box p{margin:0;color:#ccc;font-size:1rem}
      .aviso-box strong{color:#fff}
    `;
    document.head.appendChild(estilo);
    document.body.appendChild(aviso);
    return;
  }
  carregarConfig();
  carregarCategoria();
  processarURLInicial();
  await initComanda();
  initFooterBar();
  // Carrinho do header (desktop): abre o painel lateral do carrinho
  const carrinhoHeader=document.getElementById("carrinho-header");
  if(carrinhoHeader){ carrinhoHeader.addEventListener("click",(e)=>{ e.preventDefault(); e.stopPropagation(); if(typeof abrirCarrinho==="function") abrirCarrinho(); }); }
  initScrollReveal();
  // Hero: garante que o quadro de preview 3D nunca fique vazio/preto. Se o
  // model-viewer não carregar o .glb, exibe a imagem de fallback (prato-hero.svg).
  (function(){
    const model=document.getElementById("hero-model");
    const fallback=document.querySelector(".hero-fallback");
    if(!model||!fallback) return;
    const showModel=()=>{ model.style.display="block"; fallback.style.display="none"; };
    const showFallback=()=>{ model.style.display="none"; fallback.style.display="block"; };
    model.addEventListener("load",showModel);
    model.addEventListener("error",showFallback);
  })();

  /* ============ RIPPLE premium nos botões .btn ============ */
  function initRipple(){
    document.querySelectorAll(".btn").forEach(btn=>{
      btn.addEventListener("click",(e)=>{
        const rect=btn.getBoundingClientRect();
        const size=Math.max(rect.width,rect.height);
        const x=e.clientX-rect.left-size/2;
        const y=e.clientY-rect.top-size/2;
        const ripple=document.createElement("span");
        ripple.className="btn-ripple";
        ripple.style.width=ripple.style.height=size+"px";
        ripple.style.left=x+"px"; ripple.style.top=y+"px";
        btn.appendChild(ripple);
        setTimeout(()=>ripple.remove(),700);
      },{passive:true});
    });
  }
  initRipple();
})();