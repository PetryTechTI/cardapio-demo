/* ============ AVALIAÇÕES PÓS-VENDA (NPS + Prova Social) ============
 * Cardápio Petry 3D — Sistema de avaliações pós-venda.
 *
 * Funcionalidades:
 *   • Tela de agradecimento após o pedido: seletor de estrelas 1-5 (NPS),
 *     comentário opcional e botão "Enviar Avaliação".
 *   • Grava a avaliação na tabela public.avaliacoes com restaurante_id
 *     (isolamento multi-tenant). Notas 4-5 entram aprovadas na vitrine;
 *     notas 1-3 ficam sujeitas à moderação do dono (aprovado_vitrine = false).
 *   • Ao concluir, exibe link para compartilhar no WhatsApp / copiar link do cardápio (PWA).
 *   • Widget de prova social na página principal: média geral + depoimentos aprovados.
 *
 * Depende (carregado após): supabase-client.js → core.js → viewer.js → ui.js.
 * Não modifica config.js (gitignorado, credenciais reais).
 */

let npsNotaSelecionada = 0;
let npsRestauranteId = null;
let npsPedidoId = null;
let npsNomeCliente = "Cliente";

/* ---------- Elementos do DOM (cacheados após carregar) ---------- */
function el(id){ return document.getElementById(id); }

/* ---------- Seletor de estrelas NPS (1-5) ---------- */
function npsSelecionarEstrela(nota){
  npsNotaSelecionada = nota;
  const container = el("nps-estrelas");
  if(!container) return;
  container.querySelectorAll(".nps-estrela").forEach(star=>{
    const v = Number(star.getAttribute("data-valor"));
    star.classList.toggle("ativo", v <= nota);
    star.classList.toggle("selecionando", v === nota);
  });
  const btn = el("btn-enviar-pos-venda");
  if(btn) btn.disabled = nota === 0;
}

/* ---------- Abre a tela de agradecimento pós-venda ---------- */
window.abrirTelaAposVenda = function(restauranteId, pedidoId, nomeCliente){
  npsRestauranteId = restauranteId
    || (RESTAURANTE && RESTAURANTE.id)
    || window.RESTAURANTE_ATIVO_ID
    || null;
  npsPedidoId = pedidoId || null;
  npsNomeCliente = (nomeCliente && nomeCliente.trim()) || "Cliente";
  npsNotaSelecionada = 0;

  const overlay = el("avaliacao-pos-venda-overlay");
  const card = el("avaliacao-pos-venda-card");
  const sucesso = el("nps-sucesso");
  const estrelas = el("nps-estrelas");
  const comentario = el("nps-comentario");
  const btnEnviar = el("btn-enviar-pos-venda");
  const nomeEl = el("avaliacao-pos-venda-nome");
  if(!overlay || !card || !estrelas) return;

  const tc = TRADUCOES[CONFIG.idioma] || TRADUCOES["pt-BR"];
  const nomeRestaurante = (RESTAURANTE && RESTAURANTE.nome) || "este restaurante";
  if(nomeEl) nomeEl.textContent = nomeRestaurante;
  if(el("avaliacao-pos-venda-titulo")){
    el("avaliacao-pos-venda-titulo").textContent =
      (tc["nps-titulo"]||"Quanto você recomendaria o {nome}?").replace("{nome}", escapeHtml(nomeRestaurante));
  }
  if(el("avaliacao-pos-venda-sub")){
    el("avaliacao-pos-venda-sub").textContent =
      (tc["nps-sub"]||"Sua nota ajuda outros clientes a conhecer o {nome}.").replace("{nome}", escapeHtml(nomeRestaurante));
  }
  if(el("nps-comentario-label")){
    el("nps-comentario-label").textContent = tc["nps-comentario-label"]||"Comentário (opcional)";
  }
  if(el("nps-estrelas-aria")){ el("nps-estrelas-aria").textContent = tc["nps-estrelas-label"]||"Nota de 1 a 5"; }

  estrelas.innerHTML = [1,2,3,4,5].map(n=>
    `<span class="nps-estrela" data-valor="${n}" onclick="npsSelecionarEstrela(${n})" role="radio" aria-label="${n} estrelas">★</span>`
  ).join("");
  if(comentario) comentario.value = "";
  if(btnEnviar){ btnEnviar.disabled = true; btnEnviar.textContent = tc["btn-enviar-avaliacao"]||"Enviar Avaliação"; }
  if(sucesso) sucesso.style.display = "none";

  overlay.classList.add("shown");
  overlay.style.display = "flex";
  card.classList.add("shown");
  document.body.style.overflow = "hidden";
};

window.fecharTelaAposVenda = function(){
  const overlay = el("avaliacao-pos-venda-overlay");
  const card = el("avaliacao-pos-venda-card");
  const sucesso = el("nps-sucesso");
  if(overlay){ overlay.classList.remove("shown"); overlay.style.display = "none"; }
  if(card) card.classList.remove("shown");
  if(sucesso) sucesso.style.display = "none";
  document.body.style.overflow = "";
  npsNotaSelecionada = 0;
};

/* ---------- Envia a avaliação (Salva no Supabase) ---------- */
(el("btn-enviar-pos-venda")||{}).addEventListener && (function(){
  const btn = el("btn-enviar-pos-venda");
  if(!btn) return;
  btn.addEventListener("click", async ()=>{
    if(!npsNotaSelecionada) return;
    if(!supabaseClient || !supabaseClient.disponivel()){
      mostrarToast("Supabase não configurado. Avaliação não pôde ser salva.");
      fecharTelaAposVenda();
      return;
    }
    const tc = TRADUCOES[CONFIG.idioma] || TRADUCOES["pt-BR"];
    const textoOriginal = btn.textContent;
    btn.disabled = true;
    btn.textContent = tc["nps-enviando"]||"Enviando...";

    const comentario = el("nps-comentario") ? el("nps-comentario").value.trim() : "";
    const aprovadoVitrine = npsNotaSelecionada >= 4; // 4-5 aprovadas; 1-3 sujeitas a moderação do dono

    const ok = await supabaseClient.avaliacoes.salvarPosVenda({
      restaurante_id: npsRestauranteId,
      pedido_id: npsPedidoId,
      nome_cliente: npsNomeCliente,
      nota: npsNotaSelecionada,
      comentario: comentario || null,
      aprovado_vitrine: aprovadoVitrine
    });

    btn.disabled = false;
    btn.textContent = textoOriginal;

    if(ok){
      mostrarToast(tc["avaliacao-obrigado"]||"Obrigado pela sua avaliação!");
      mostrarTelaSucesso();
    } else {
      mostrarToast("Não foi possível enviar a avaliação. Tente novamente.");
    }
  });
})();

function mostrarTelaSucesso(){
  const sucesso = el("nps-sucesso");
  const card = el("avaliacao-pos-venda-card");
  const estrelas = el("nps-estrelas");
  const btnCompartilhar = el("btn-compartilhar-whatsapp");
  const btnFechar = el("btn-fechar-sucesso");
  const tc = TRADUCOES[CONFIG.idioma] || TRADUCOES["pt-BR"];

  if(sucesso){
    sucesso.querySelectorAll("h3").forEach(h=>{ h.textContent = tc["nps-sucesso-titulo"]||"Obrigado pela sua avaliação!"; });
    sucesso.querySelectorAll("p").forEach(p=>{ p.textContent = tc["nps-sucesso-texto"]||"Ajude outros clientes a nos encontrar:"; });
  }
  if(btnCompartilhar){
    btnCompartilhar.textContent = tc["btn-compartilhar-whatsapp"]||"Compartilhar no WhatsApp";
    btnCompartilhar.onclick = ()=>compartilharLinkCardapio();
  }
  if(btnFechar){
    btnFechar.textContent = tc["btn-fechar-sucesso"]||"Fechar";
    btnFechar.onclick = fecharTelaAposVenda;
  }
  if(estrelas) estrelas.style.display = "none";
  el("nps-comentario") && (el("nps-comentario").style.display = "none");
  el("btn-enviar-pos-venda") && (el("btn-enviar-pos-venda").style.display = "none");
  el("btn-pular-pos-venda") && (el("btn-pular-pos-venda").style.display = "none");
  if(sucesso) sucesso.style.display = "block";
  if(card) card.classList.add("sucesso-ativo");
}

function compartilharLinkCardapio(){
  const tc = TRADUCOES[CONFIG.idioma] || TRADUCOES["pt-BR"];
  const nomeRestaurante = (RESTAURANTE && RESTAURANTE.nome) || "este restaurante";
  const slug = (RESTAURANTE && RESTAURANTE.slug) || window.RESTAURANTE_ATIVO_SLUG || "demo";
  const url = window.location.origin + window.location.pathname + "?r=" + encodeURIComponent(slug);
  const notaTexto = npsNotaSelecionada ? `Avaliei com ${npsNotaSelecionada}/5 estrelas. ` : "";
  const comentario = el("nps-comentario") ? el("nps-comentario").value.trim() : "";
  const comentarioTexto = comentario ? `“${comentario}” ` : "";
  const texto = `Experiência no ${escapeHtml(nomeRestaurante)}! ${notaTexto}${comentarioTexto}Confira o cardápio: ${url}`;

  // Tenta WhatsApp nativo/web; caso contrário copia o link.
  const waUrl = "https://wa.me/?text=" + encodeURIComponent(texto);
  if(navigator.share){
    navigator.share({ title: nomeRestaurante, text: texto, url }).catch(()=>{
      abrirWhatsApp(waUrl);
    });
  } else {
    abrirWhatsApp(waUrl);
  }
}

function abrirWhatsApp(waUrl){
  try{
    window.open(waUrl, "_blank");
  }catch(e){
    navigator.clipboard.writeText(waUrl).then(()=>{
      mostrarToast("Link copiado para a área de transferência.");
    }).catch(()=>{ mostrarToast("Não foi possível abrir o WhatsApp."); });
  }
}

/* ---------- Widget de prova social (vitrine de depoimentos aprovados) ---------- */
window.renderProvaSocial = async function(containerId, restauranteId){
  const container = el(containerId);
  if(!container) return;
  const id = restauranteId
    || (RESTAURANTE && RESTAURANTE.id)
    || window.RESTAURANTE_ATIVO_ID
    || null;
  if(!id){ container.style.display = "none"; return; }
  container.style.display = "";

  const tc = TRADUCOES[CONFIG.idioma] || TRADUCOES["pt-BR"];
  let dados = [];
  if(supabaseClient && supabaseClient.disponivel()){
    try{
      const carregado = await supabaseClient.avaliacoes.carregar(id, { apenasAprovadas: true });
      if(Array.isArray(carregado)) dados = carregado;
    }catch(e){ console.warn("[Prova social] carregar avaliações falhou:", e.message); }
  }

  // Sem avaliações: oculta todo o bloco de prova social (evita "⭐ 0.0/5.0 (0 avaliações)")
  if(!dados.length){ container.style.display = "none"; return; }

  const media = dados.length
    ? (dados.reduce((s,a)=>s+Number(a.nota||0),0)/dados.length).toFixed(1)
    : "0.0";

  const depoimentos = dados.slice(0, 6).map(a=>{
    const nota = Number(a.nota||0);
    const estrelasHtml = "★".repeat(nota) + "☆".repeat(5-nota);
    return `<div class="depoimento">
      <div class="depoimento-estrelas" aria-label="${nota} estrelas">${estrelasHtml}</div>
      ${a.comentario ? `<div class="depoimento-texto">"${escapeHtml(a.comentario)}"</div>` : ""}
      <div class="depoimento-autoria">- ${escapeHtml(a.nome_cliente||"Cliente")}</div>
    </div>`;
  }).join("");

  const semDepoimentos = tc["vitrine-sem-depoimentos"]||"Ainda não há depoimentos publicados.";
  container.innerHTML = `
    <div class="prova-social">
      <h3 class="prova-titulo">${tc["vitrine-titulo"]||"Avaliações de Clientes"}</h3>
      <div class="prova-media">⭐ <span class="media-numero">${media}</span>/5.0</div>
      <div class="prova-contagem">(${dados.length} ${tc["vitrine-avaliacoes"]||"avaliações"})</div>
      <div class="prova-depoimentos">${dados.length ? depoimentos : `<div class="depoimento-vazio">${escapeHtml(semDepoimentos)}</div>`}</div>
    </div>`;
  if(typeof aplicarIdioma === "function") aplicarIdioma(CONFIG.idioma);
};

/* ---------- Inicialização: render vitrine quando o restaurante estiver pronto ---------- */
(function aguardarERenderVitrine(tentativas){
  const id = (RESTAURANTE && RESTAURANTE.id) || window.RESTAURANTE_ATIVO_ID || null;
  if(id || tentativas <= 0){
    renderProvaSocial("secao-avaliacoes-vitrine", id);
    return;
  }
  setTimeout(()=>aguardarERenderVitrine(tentativas-1), 150);
})(30);
