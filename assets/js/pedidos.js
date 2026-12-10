/* ============ HISTÓRICO DE PEDIDOS ============ */
const historicoOverlay=document.getElementById("historico-overlay");
const historicoPanel=document.getElementById("historico-panel");
const historicoLista=document.getElementById("historico-lista");
const btnFecharHistorico=document.getElementById("btn-fechar-historico");
const btnLimparHistorico=document.getElementById("btn-limpar-historico");
function carregarHistorico(){
  try{
    const salvo = localStorage.getItem(CHAVE_PEDIDOS);
    if(salvo) PEDIDOS = JSON.parse(salvo);
  }catch(e){ PEDIDOS = []; }
  renderHistorico();
}
async function salvarHistorico(){
  try{ localStorage.setItem(CHAVE_PEDIDOS, JSON.stringify(PEDIDOS)); }catch(e){}
  const restauranteId = (typeof RESTAURANTE !== "undefined" && RESTAURANTE.id) ? RESTAURANTE.id : null;
  if(typeof supabaseClient !== "undefined" && supabaseClient.disponivel()){
    try{
      for(const p of PEDIDOS){
        await supabaseClient.pedidos.salvar({...p, restaurante_id: restauranteId});
      }
    }catch(e){ console.warn("[Supabase] salvarHistorico falhou:", e.message); }
  }
}
async function adicionarPedido(subtotal,desconto,total,mesa,obs,itens, modalidadeParam, horarioAgendamento, numeroMesa){
  const restauranteId = (typeof RESTAURANTE !== "undefined" && RESTAURANTE.id) ? RESTAURANTE.id : null;
  const comanda = (typeof window !== "undefined" && window.comandaAtiva) || null;
  const nomeCliente = (comanda && comanda.nome_cliente) || "";
  const modalidade = modalidadeParam || (comanda ? "mesa" : "balcao");
  const pedido={
    id:Date.now(), data:new Date().toISOString(), mesa, obs, subtotal, desconto, total,
    status:"recebido",
    status_pedido:"pendente",
    modalidade: modalidade,
    horario_agendamento: horarioAgendamento||null,
    numero_mesa: numeroMesa||null,
    itens:itens.map(i=>({
      nome:i.nome, qtd:i.qtd, subtotal:i.precoNumero*i.qtd,
      nome_cliente: (i.nome_cliente||nomeCliente)
    })),
    restaurante_id: restauranteId,
    comanda_id: (comanda && comanda.id) || null,
    nome_cliente: nomeCliente,
  };
  PEDIDOS.unshift(pedido);
  if(PEDIDOS.length>50) PEDIDOS.length=50;
  salvarHistorico();
  // Atualiza consumo da comanda quando um pedido é finalizado
  if(comanda){
    try{
      comanda.consumo_total = Number(comanda.consumo_total||0) + total;
      if(typeof window.atualizarConsumoComanda === "function") window.atualizarConsumoComanda();
      if(typeof supabaseClient !== "undefined" && supabaseClient.disponivel()){
        try{ await supabaseClient.comandas.atualizar(comanda.id, { consumo_total: comanda.consumo_total, updated_at:new Date().toISOString() }, restauranteId); }
        catch(e){ console.warn("[Supabase] atualizar consumo comanda falhou:", e.message); }
      }
    }catch(e){ console.warn("[Comanda] atualizar consumo falhou:", e.message); }
  }
  // Sincroniza com Supabase se disponível
  if(typeof supabaseClient !== "undefined" && supabaseClient.disponivel()){
    try{
      await supabaseClient.pedidos.salvar({...pedido, restaurante_id: restauranteId});
    }catch(e){ console.warn("[Supabase] adicionarPedido falhou:", e.message); }
  }
}

/* ============ AVALIAÇÃO DE PRATOS (ESTRELAS) ============ */
function carregarAvaliacoes(){
  try{
    const salvo = localStorage.getItem(CHAVE_AVALIACOES);
    if(salvo){ const d = JSON.parse(salvo); if(typeof d==="object") AVALIACOES = d; }
  }catch(e){ AVALIACOES = {}; }
}
function salvarAvaliacoes(){
  try{ localStorage.setItem(CHAVE_AVALIACOES, JSON.stringify(AVALIACOES)); }catch(e){}
}
function mediaEstrelas(pratoId){
  const notas = AVALIACOES[pratoId];
  if(!notas || notas.length===0) return null;
  const soma = notas.reduce((a,b)=>a+b,0);
  return soma / notas.length;
}
function estrelasHtml(pratoId, classe="estrelas"){
  const media = mediaEstrelas(pratoId);
  // Esconde estrelas quando não há avaliações (media null) ou nota zero
  if(media === null || media === 0) return "";
  let html = `<div class="${classe}" data-prato="${pratoId}" title="Avaliação média">`;
  for(let i=1;i<=5;i++){
    const ativo = media !== null && i <= Math.round(media);
    html += `<span class="estrela${ativo?' ativo':''}" aria-label="${i} estrela">${ativo?'★':'☆'}</span>`;
  }
  if(media!==null){
    html += `</div><div class="media-avaliacao"><span class="numero">${media.toFixed(1)}</span><span class="contagem">(${AVALIACOES[pratoId].length} avaliações)</span></div>`;
  } else {
    html += `</div>`;
  }
  return html;
}
function avaliarPrato(pratoId, nota){
  if(!AVALIACOES[pratoId]) AVALIACOES[pratoId] = [];
  AVALIACOES[pratoId].push(nota);
  salvarAvaliacoes();
}
function mostrarModalAvaliacao(itens){
  if(!itens || itens.length===0) return;
  const lista = document.getElementById("avaliacao-lista");
  const btnEnviar = document.getElementById("btn-avaliar");
  const btnPular = document.getElementById("btn-pular-avaliacao");
  const overlay = document.getElementById("avaliacao-overlay");
  const card = document.getElementById("avaliacao-card");
  if(!lista||!btnEnviar||!btnPular||!overlay||!card) return;
  let avaliacoesPendentes = {};
  itens.forEach(i=>{ avaliacoesPendentes[i.id] = null; });
  lista.innerHTML = itens.map(i=>`
    <div class="avaliacao-item" data-item-id="${escapeHtml(i.id)}">
      <div class="avaliacao-item-info">
        <span class="avaliacao-item-nome">${escapeHtml(i.nome)}</span>
        <span class="avaliacao-item-qtd">x${escapeHtml(i.qtd)}</span>
      </div>
      <div class="avaliacao-estrelas" data-prato-id="${escapeHtml(i.id)}">
        ${[1,2,3,4,5].map(n=>`<span class="estrela" data-valor="${n}" onclick="selecionarEstrela('${String(i.id).replace(/'/g,"\\'")}',${n})">★</span>`).join("")}
      </div>
    </div>
  `).join("");
  btnEnviar.disabled = true;
  window.avaliacoesPendentes = avaliacoesPendentes;
  overlay.classList.add("shown");
  overlay.style.display = "flex";
  card.classList.add("shown");
  document.body.style.overflow = "hidden";
}
window.selecionarEstrela = function(pratoId, nota){
  const pendentes = window.avaliacoesPendentes || {};
  pendentes[pratoId] = nota;
  window.avaliacoesPendentes = pendentes;
  // Atualiza visual das estrelas
  const estrelas = document.querySelectorAll(`.avaliacao-estrelas[data-prato-id="${pratoId}"] .estrela`);
  estrelas.forEach(el=>{
    const v = parseInt(el.getAttribute("data-valor"),10);
    el.classList.toggle("ativo", v <= nota);
    el.classList.toggle("selecionando", v === nota);
  });
  // Habilita botão se todos forem avaliados
  const todosAvaliados = Object.values(pendentes).every(n=>n!==null);
  document.getElementById("btn-avaliar").disabled = !todosAvaliados;
};
function fecharAvaliacao(){
  const overlay = document.getElementById("avaliacao-overlay");
  const card = document.getElementById("avaliacao-card");
  if(overlay){ overlay.classList.remove("shown"); overlay.style.display="none"; }
  if(card){ card.classList.remove("shown"); }
  document.body.style.overflow = "";
  window.avaliacoesPendentes = {};
}
document.getElementById("btn-avaliar").addEventListener("click",()=>{
  const av=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const pendentes = window.avaliacoesPendentes || {};
  Object.entries(pendentes).forEach(([pratoId,nota])=>{
    if(nota!==null) avaliarPrato(pratoId, nota);
  });
  fecharAvaliacao();
  mostrarToast(av["avaliacao-obrigado"]);
});
document.getElementById("btn-pular-avaliacao").addEventListener("click",()=>{
  fecharAvaliacao();
});
function renderHistorico(){
  if(!historicoLista) return;
  const th=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  historicoLista.innerHTML="";
  if(PEDIDOS.length===0){
    historicoLista.innerHTML=`<div class="historico-vazio"><p data-i18n="historico-vazio-titulo">Nenhum pedido ainda</p><p style="font-size:12px; color:var(--muted);" data-i18n="historico-vazio-sub">Seus pedidos concluídos aparecem aqui.</p></div>`;
    aplicarIdioma(CONFIG.idioma);
    return;
  }
  PEDIDOS.forEach(p=>{
    const d=new Date(p.data).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", hour12: false });
    const itensHtml=p.itens.map(i=>escapeHtml(i.nome)+" x"+escapeHtml(i.qtd)).join(" · ");
    const el=document.createElement("div"); el.className="historico-item";
    el.innerHTML=`
      <div class="historico-meta"><span>${escapeHtml(d)}</span><span>${th["label-mesa"]} ${escapeHtml(p.mesa||"-")}</span></div>
      <div class="historico-itens">${itensHtml}</div>
      <div class="historico-total">${th["resumo-total-label"]} ${formatarPreco(p.total)}</div>
      <button class="btn-pedir-novamente" onclick="pedirNovamente('${escapeHtml(JSON.stringify(p.itens)).replace(/'/g,"\\'")}')" data-i18n="btn-pedir-novamente">🔁 Pedir Novamente</button>
    `;
    historicoLista.appendChild(el);
  });
  aplicarIdioma(CONFIG.idioma);
}
function pedirNovamente(itensJson){
  let itens=[];
  try{ itens=JSON.parse(itensJson); if(!Array.isArray(itens)) itens=[]; }catch(e){ itens=[]; }
  carrinho=[];
  itens.forEach(i=>{
    const p=PRATOS.find(x=>x.id===i.id||x.nome===i.nome);
    if(p) carrinho.push({id:p.id,nome:p.nome,precoNumero:p.precoNumero||parseFloat(p.preco.replace("R$","").replace(".","").replace(",",".")),qtd:i.qtd||1});
  });
  atualizarCarrinho();
  fecharHistorico();
  abrirCarrinho();
  mostrarToast(itens.length+" item(ns) adicionado(s) ao carrinho");
}
function abrirHistorico(){ carregarHistorico(); historicoOverlay.classList.add("shown"); historicoPanel.classList.add("shown"); document.body.style.overflow="hidden"; }
function fecharHistorico(){ historicoOverlay.classList.remove("shown"); historicoPanel.classList.remove("shown"); document.body.style.overflow=""; }
async function limparHistorico(){ PEDIDOS=[]; await salvarHistorico(); renderHistorico(); mostrarToast((TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"])["toast-historico-limpo"]); }

