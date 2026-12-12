/* ============ CARRINHO (persistente) ============ */
const btnCarrinho=document.getElementById("carrinho-header");
const contadorCarrinho=document.getElementById("carrinho-contador");
const carrinhoLateral=document.getElementById("carrinho-lateral");
const carrinhoOverlay=document.getElementById("carrinho-overlay");
const conteudoCarrinho=document.getElementById("carrinho-conteudo");
const btnFecharCarrinho=document.getElementById("btn-fechar-carrinho");
const carrinhoResumoWrap=document.getElementById("carrinho-resumo-wrap");
const subtotalEl=document.getElementById("carrinho-subtotal");
const totalEl=document.getElementById("carrinho-total");
const carrinhoDescontoEl=document.getElementById("carrinho-desconto");
const mesaCarrinhoEl=document.getElementById("carrinho-mesa");
const inputMesa=document.getElementById("carrinho-input-mesa");
const btnFinalizar=document.getElementById("btn-finalizar");
const btnPdfPedido=document.getElementById("btn-pdf-pedido");
const btnPdfComanda=document.getElementById("btn-pdf-comanda");
const btnWhatsappPedido=document.getElementById("btn-whatsapp-pedido");
const propostaOverlay=document.getElementById("proposta-overlay");
const propostaPanel=document.getElementById("proposta-panel");
const btnFecharProposta=document.getElementById("btn-fechar-proposta");

function carregarCarrinho(){
  try{
    const salvo = localStorage.getItem(chaveCarrinho());
    if(salvo) carrinho = JSON.parse(salvo);
  }catch(e){ carrinho = []; }
  // também restaura mesa se houver
  try{
    const m = localStorage.getItem("petry3d_mesa");
    if(m){ mesaSelecionada = m; inputMesa.value = m; }
  }catch(e){}
  // restaura cupom aplicado
  try{
    const c = localStorage.getItem("petry3d_cupom");
    if(c) cupomAplicado = JSON.parse(c);
  }catch(e){ cupomAplicado = null; }
  // Sincroniza UI da mesa (botão habilitado e texto) ao carregar
  atualizarCarrinho();
}
function salvarCarrinho(){
  try{ localStorage.setItem(chaveCarrinho(), JSON.stringify(carrinho)); }catch(e){}
  try{ localStorage.setItem("petry3d_cupom", JSON.stringify(cupomAplicado)); }catch(e){}
}
function atualizarCarrinho(){
  const t = TRADUCOES[CONFIG.idioma] || TRADUCOES["pt-BR"];
  const totalItens = carrinho.reduce((s,i)=>s+i.qtd,0);
  contadorCarrinho.textContent=totalItens;
  contadorCarrinho.classList.toggle("vazio", totalItens===0);
  if(totalItens>0){
    contadorCarrinho.classList.remove("pulse");
    void contadorCarrinho.offsetHeight; // reflow
    contadorCarrinho.classList.add("pulse");
  }
  conteudoCarrinho.innerHTML="";
  if(carrinho.length===0){
    conteudoCarrinho.innerHTML=`<div class="carrinho-vazio"><p data-i18n="carrinho-vazio-texto">Seu carrinho está vazio</p><p data-i18n="carrinho-vazio-sub">Adicione pratos para começar seu pedido</p></div>`;
    if(carrinhoResumoWrap) carrinhoResumoWrap.style.display="none";
    subtotalEl.textContent=formatarPreco(0); totalEl.textContent=t["resumo-total-label"]+" "+formatarPreco(0);
    mesaCarrinhoEl.textContent="-"; btnFinalizar.disabled=true; salvarCarrinho(); aplicarIdioma(CONFIG.idioma); return;
  }
  if(carrinhoResumoWrap) carrinhoResumoWrap.style.display="block";
  let subtotal=0; carrinho.forEach((item,idx)=>{
    subtotal+=item.precoNumero*item.qtd;
    const el=document.createElement("div"); el.className="item-carrinho";
    el.innerHTML=`
      <div class="item-img">
        🍽️
        <div class="qtd-badge">x${item.qtd}</div>
      </div>
      <div class="item-info">
        <div class="item-nome">${escapeHtml(item.nome)}</div>
        <div class="item-linha-preco">
          <span class="item-preco">${formatarPreco(item.precoNumero)}</span>
          <span class="item-subtotal">${formatarPreco(item.precoNumero*item.qtd)}</span>
        </div>
        <div class="item-qtd"><span data-i18n="label-quantidade">Qtd:</span> ${item.qtd}</div>
        ${(item.opcionais||[]).length?`<div class="item-opcionais">${(item.opcionais||[]).map(o=>`<span class="pedido-opcional" title="${escapeHtml(o.nome)} + ${formatarPreco(o.preco)}">${escapeHtml(o.nome)}</span>`).join("")}</div>`:""}
        ${item.observacao?`<div class="item-obs"><span data-i18n="label-observacao">Obs:</span> ${escapeHtml(item.observacao)}</div>`:""}
      </div>
      <div class="item-acoes">
        <button class="btn-qtd" onclick="alterarQtd(${idx},-1)" data-i18n="qtd-menos">−</button>
        <button class="btn-qtd" onclick="alterarQtd(${idx},1)" data-i18n="qtd-mais">+</button>
        <button class="btn-remover-item" onclick="removerItem(${idx})" title="Remover">×</button>
      </div>`;
    conteudoCarrinho.appendChild(el);
  });
  // Upsell: sugere 1 bebida + 1 sobremesa quando não houver nenhuma no carrinho
  const temBebidaSobremesa = carrinho.some(i => {
    const pp = PRATOS.find(x => x.id === i.id);
    return pp && (pp.cat === "bebidas" || pp.cat === "sobremesas");
  });
  if(carrinho.length > 0 && !temBebidaSobremesa){
    const sugestoes = PRATOS.filter(p =>
      (p.cat === "bebidas" || p.cat === "sobremesas") &&
      !carrinho.some(i => i.id === p.id)
    ).slice(0, 2);
    if(sugestoes.length > 0){
      const upsell = document.createElement("div");
      upsell.className = "carrinho-upsell";
      upsell.innerHTML = `
        <div class="upsell-titulo">Complete seu pedido</div>
        <div class="upsell-lista">
          ${sugestoes.map(s => `
            <div class="upsell-item">
              ${s.imagem ? `<img src="${escapeHtml(s.imagem)}" alt="${escapeHtml(s.nome)}" class="upsell-img" onerror="this.style.display='none'">` : `<div class="upsell-img-placeholder">${s.nome[0]||"?"}</div>`}
              <div class="upsell-info">
                <div class="upsell-nome">${escapeHtml(s.nome)}</div>
                <div class="upsell-preco">${s.preco}</div>
              </div>
              <button class="btn-upsell-add" type="button" onclick="adicionarRapido(${s.id})" title="Adicionar ${escapeHtml(s.nome)}">+</button>
            </div>
          `).join('')}
        </div>
      `;
      conteudoCarrinho.appendChild(upsell);
    }
  }
  let desconto=0;
  if(cupomAplicado){
    if(cupomAplicado.tipo==="percentual") desconto=subtotal*(cupomAplicado.valor/100);
    else desconto=cupomAplicado.valor;
    desconto=Math.min(desconto,subtotal);
  }
  const total=subtotal-desconto+taxaEntrega;
  subtotalEl.textContent=formatarPreco(subtotal);
  carrinhoDescontoEl.textContent="- "+formatarPreco(desconto);
  carrinhoDescontoEl.style.color=desconto>0?"var(--success)":"";
  totalEl.textContent=t["resumo-total-label"]+" "+formatarPreco(total);
  mesaCarrinhoEl.textContent=mesaSelecionada||"Não informada";
  btnFinalizar.disabled=!mesaSelecionada||mesaSelecionada.trim()==="";
  mostrarTaxaEntregaUI();
  // Loja fechada (painel admin): bloqueia finalização do pedido
  if(typeof window.lojaAberta !== "undefined" && !window.lojaAberta) btnFinalizar.disabled = true;
  // Mantém o consumo da comanda sincronizado com o carrinho (modo mesa)
  if(typeof window.atualizarConsumoComanda==="function") window.atualizarConsumoComanda();
  salvarCarrinho();
  aplicarIdioma(CONFIG.idioma);
  // Espelha o contador do carrinho na barra rodapé mobile
  if(typeof window.atualizarFooterBar==="function") window.atualizarFooterBar();
}
window.alterarQtd=function(idx,delta){ carrinho[idx].qtd+=delta; if(carrinho[idx].qtd<=0) carrinho.splice(idx,1); atualizarCarrinho(); mostrarToast((TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"])["toast-carrinho-atualizado"]); };
window.removerItem=function(idx){ const r=carrinho.splice(idx,1)[0]; atualizarCarrinho(); mostrarToast(r.nome+" removido"); };
function adicionarAoCarrinho(p,qtd,opcionais,obs){
  const ar2=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  if(p.esgotadoHoje === true){ mostrarToast(ar2["toast-prato-esgotado"]||"Este prato está esgotado hoje."); return; }
  const precoNumero=parseFloat(p.preco.replace("R$","").replace(".","").replace(",","."));
  const ex=carrinho.find(i=>i.id===p.id);
  if(ex){ ex.qtd+=qtd; } else carrinho.push({id:p.id,nome:p.nome,precoNumero,qtd,opcionais:opcionais||[],observacao:obs||""});
  atualizarCarrinho(); mostrarToast(p.nome+" adicionado ao carrinho"); fecharDetalhes();
  // feedback visual no botão do carrinho
  const bc=document.getElementById("carrinho-header");
  bc.style.transform="scale(1.08)";
  setTimeout(()=>bc.style.transform="",150);
  const cc=document.getElementById("carrinho-contador");
  if(cc){ cc.classList.add("add-anim"); setTimeout(()=>cc.classList.remove("add-anim"),500); }
}
/* Controles rápidos de quantidade */
let qtdRapido = {};
function addQtdRapido(id,delta){
  if(!qtdRapido[id]) qtdRapido[id]=1;
  qtdRapido[id]=Math.max(1,qtdRapido[id]+delta);
  const el=document.getElementById("qtd-rapido-"+id);
  if(el) el.textContent=qtdRapido[id];
}
function adicionarRapido(id){
  const ar2=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const p=PRATOS.find(x=>x.id===id);
  if(!p||p.disponivel===false||p.esgotadoHoje===true){ mostrarToast(ar2["toast-prato-indisponivel"]); return; }
  const qtd=qtdRapido[id]||1;
  adicionarAoCarrinho(p,qtd);
  qtdRapido[id]=1;
  const el=document.getElementById("qtd-rapido-"+id);
  if(el) el.textContent=1;
  // Feedback visual no botão de adicionar rápido
  const ta=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const btnAdd=document.querySelector(`button.btn-add-rapido[onclick="adicionarRapido(${id})"]`);
  if(btnAdd){
    btnAdd.classList.add("adicionado");
    btnAdd.textContent="✓";
    setTimeout(()=>{ btnAdd.classList.remove("adicionado"); btnAdd.textContent=ta["adicionar"]; },900);
  }
  mostrarToast(p.nome+" x"+qtd+" "+ta["toast-adicionado"]);
}
function abrirCarrinho(){ carrinhoLateral.classList.add("aberto"); carrinhoOverlay.classList.add("aberto"); document.body.style.overflow="hidden"; }
btnCarrinho.addEventListener("click",abrirCarrinho);
btnFecharCarrinho.addEventListener("click",fecharCarrinho);
function fecharCarrinho(){ carrinhoLateral.classList.remove("aberto"); carrinhoOverlay.classList.remove("aberto"); document.body.style.overflow=""; }
inputMesa.addEventListener("input",()=>{ mesaSelecionada=inputMesa.value.trim(); try{ localStorage.setItem("petry3d_mesa",mesaSelecionada);}catch(e){}; atualizarCarrinho(); sincronizarMesaHeader(); atualizarEstadoFinalizar(); });

/* ============ MESA NO HEADER ============ */
const mesaTexto=document.getElementById("mesa-badge-texto");
const mesaInputInline=document.getElementById("mesa-input-inline");
const mesaInputNumero=document.getElementById("mesa-input-numero");
const btnConfirmarMesa=document.getElementById("btn-confirmar-mesa");
const btnCancelarMesa=document.getElementById("btn-cancelar-mesa");
const mesaEl=document.getElementById("mesa-badge");

function sincronizarMesaHeader(){
  const tm=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const ativo = !!mesaSelecionada&&mesaSelecionada.trim()!=="";
  if(ativo){
    if(mesaTexto) mesaTexto.textContent=tm["label-mesa"]+" "+mesaSelecionada;
    if(mesaEl){ mesaEl.style.display="inline-flex"; mesaEl.classList.add("fixo-topo"); }
  }else{
    if(mesaTexto) mesaTexto.textContent=tm["mesa-texto"];
    if(mesaEl){ mesaEl.style.display="none"; mesaEl.classList.remove("fixo-topo"); }
  }
}
function abrirInputMesa(){
  mesaInputNumero.value="";
  mesaInputInline.style.display="flex";
  if(mesaEl) mesaEl.style.display="none";
  mesaInputNumero.focus();
}
function fecharInputMesa(){
  mesaInputInline.style.display="none";
  sincronizarMesaHeader();
}
function confirmarMesa(){
  const cm=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const v=mesaInputNumero.value.trim();
  if(!v){ mostrarToast(cm["toast-informe-mesa"]); mesaInputNumero.focus(); return; }
  mesaSelecionada=v;
  inputMesa.value=v;
  try{ localStorage.setItem("petry3d_mesa",v);}catch(e){}
  atualizarCarrinho();
  sincronizarMesaHeader();
  fecharInputMesa();
  mostrarToast(cm["toast-mesa-definida"]+" "+v);
}
if(mesaEl){ mesaEl.addEventListener("click",abrirInputMesa); mesaEl.addEventListener("keydown",(e)=>{ if(e.key==="Enter") abrirInputMesa(); }); }
if(btnConfirmarMesa) btnConfirmarMesa.addEventListener("click",confirmarMesa);
if(btnCancelarMesa) btnCancelarMesa.addEventListener("click",fecharInputMesa);
if(mesaInputNumero) mesaInputNumero.addEventListener("keydown",(e)=>{ if(e.key==="Enter") confirmarMesa(); });
document.addEventListener("click",(e)=>{
  if(mesaInputInline&&mesaInputInline.style.display==="flex"&&!mesaInputInline.contains(e.target)&&!mesaEl.contains(e.target)){
    fecharInputMesa();
  }
});
if(btnFinalizar) btnFinalizar.addEventListener("click",()=>{
  const bf=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  if(carrinho.length===0) return;
  if(modalidadeSelecionada==="mesa"){
    if(!mesaSelecionada||mesaSelecionada.trim()===""){ mostrarToast(bf["toast-informe-mesa"]); inputMesa.focus(); return; }
  }else if(modalidadeSelecionada==="delivery"){
    if(!enderecoEntrega||enderecoEntrega.trim()===""){ mostrarToast(bf["toast-informe-endereco"]); if(inputEndereco) inputEndereco.focus(); return; }
    if(!bairroEntrega||bairroEntrega.trim()===""){ mostrarToast(bf["toast-informe-bairro"]); if(inputBairro) inputBairro.focus(); return; }
  }else if(modalidadeSelecionada==="retirada"){
    if(!horarioAgendamento||horarioAgendamento.trim()===""){ mostrarToast(bf["toast-informe-horario"]); if(inputHorario) inputHorario.focus(); return; }
  }
  // Mostra proposta/termo antes de finalizar
  propostaOverlay.classList.add("shown");
  propostaPanel.classList.add("shown");
  document.body.style.overflow="hidden";
  // Guarda dados para finalizar após aceitar a proposta
  window.pedidoPendente = true;
});
btnFecharProposta.addEventListener("click",()=>{
  const estavaPendente = window.pedidoPendente;
  fecharProposta();
  if(estavaPendente){
    window.pedidoPendente = false;
    const obs=document.getElementById("carrinho-obs").value.trim();
    let subtotal=0; carrinho.forEach((item)=>{ subtotal+=item.precoNumero*item.qtd; });
    let desconto=0;
    if(cupomAplicado){
      if(cupomAplicado.tipo==="percentual") desconto=subtotal*(cupomAplicado.valor/100);
      else desconto=cupomAplicado.valor;
      desconto=Math.min(desconto,subtotal);
    }
    const total=subtotal-desconto;
    const numeroMesa = modalidadeSelecionada==="mesa" ? (mesaSelecionada||"") : "";
    let resumo=`Resumo do pedido — ${RESTAURANTE.nome}\n*Modalidade:* ${modalidadeLabel(modalidadeSelecionada)}\n`;
    if(modalidadeSelecionada==="mesa") resumo+=`Mesa: ${mesaSelecionada}\n`;
    else if(modalidadeSelecionada==="delivery") resumo+=`Endereço: ${enderecoEntrega}\nBairro: ${bairroEntrega}\n`;
    else if(modalidadeSelecionada==="retirada") resumo+=`Horário: ${horarioAgendamento}\n`;
    resumo+=`\nItens:\n`;
    carrinho.forEach((item,i)=>{ const subt=item.precoNumero*item.qtd; resumo+=`${i+1}. ${item.nome} x${item.qtd} — ${formatarPreco(subt)}\n`; });
    if(cupomAplicado) resumo+=`\nDesconto (${cupomAplicado.codigo}): -${formatarPreco(desconto)}`;
    if(obs) resumo+=`\nObservações: ${obs}\n`;
    resumo+=`\nSubtotal: ${formatarPreco(subtotal)}\nTotal: ${formatarPreco(total)}\n\nEnviado pelo cardápio 3D.`;
    adicionarPedido(subtotal,desconto,total,mesaSelecionada,obs,carrinho,modalidadeSelecionada,horarioAgendamento,numeroMesa,enderecoEntrega,bairroEntrega);
    navigator.clipboard.writeText(resumo).then(()=>{
      mostrarToast("Resumo copiado. Abra o Pix para pagar.");
      abrirPix(total);
    }).catch(()=>{
      mostrarToast("Resumo pronto. Copie e envie ao restaurante.");
      abrirPix(total);
    });
  }
});
function fecharProposta(){
  propostaOverlay.classList.remove("shown");
  propostaPanel.classList.remove("shown");
  document.body.style.overflow="";
  window.pedidoPendente = false;
}
document.getElementById("btn-ok-confirmacao").addEventListener("click",()=>{
  document.getElementById("confirmacao-overlay").style.display="none";
  fecharCarrinho();
  if(carrinho.length>0){
    const restauranteId = (typeof RESTAURANTE !== "undefined" && RESTAURANTE.id) ? RESTAURANTE.id : null;
    if(typeof window.abrirTelaAposVenda === "function"){
      window.abrirTelaAposVenda(restauranteId, null, "");
    } else {
      mostrarModalAvaliacao(carrinho);
    }
  }
});
/* ============ MODALIDADE DE PEDIDO ============ */
let modalidadeSelecionada = "mesa";   // "delivery" | "retirada" | "mesa"
let enderecoEntrega = "";
let bairroEntrega = "";
let taxaEntrega = 0;
let horarioAgendamento = "";

const btnModalidadeMesa=document.getElementById("modalidade-mesa");
const btnModalidadeDelivery=document.getElementById("modalidade-delivery");
const btnModalidadeRetirada=document.getElementById("modalidade-retirada");
const camposMesa=document.getElementById("campos-mesa");
const camposDelivery=document.getElementById("campos-delivery");
const inputEndereco=document.getElementById("carrinho-input-endereco");
const inputBairro=document.getElementById("carrinho-input-bairro");
const inputHorario=document.getElementById("carrinho-input-horario");

function ehModalidadeAceita(m){
  if(m==="mesa") return CONFIG.aceitaMesa!==false;
  if(m==="retirada") return CONFIG.aceitaRetirada!==false;
  if(m==="delivery") return CONFIG.aceitaDelivery!==false;
  return true;
}
function modalidadeLabel(m){
  const t=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  if(m==="delivery") return t["modalidade-delivery"]||"Delivery";
  if(m==="retirada") return t["modalidade-retirada"]||"Retirada no Balcão";
  if(m==="mesa") return t["modalidade-mesa"]||"Consumo na Mesa";
  return m;
}
function selecionarModalidade(m){
  if(!ehModalidadeAceita(m)) return;
  modalidadeSelecionada=m;
  [btnModalidadeMesa,btnModalidadeDelivery,btnModalidadeRetirada].forEach(b=>{
    if(b&&b.dataset.modalidade===m) b.classList.add("active"); else if(b) b.classList.remove("active");
  });
  [camposMesa,camposDelivery].forEach(c=>{ if(c) c.classList.remove("visivel"); });
  const ativo=document.getElementById("campos-"+m);
  if(ativo) ativo.classList.add("visivel");
  // Preenche ajuda rápida
  const ajuda=document.getElementById("modalidade-ajuda");
  const t=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  let txt="";
  if(m==="delivery") txt=t["label-endereco-entrega"]+" e "+t["label-bairro"]+" obrigatórios";
  else if(m==="retirada") txt=t["label-horario-agendamento"]+" obrigatório";
  else txt=t["label-numero-mesa-salao"];
  if(ajuda) ajuda.textContent=txt;
  atualizarEstadoFinalizar();
}
function atualizarEstadoFinalizar(){
  if(carrinho.length===0){ btnFinalizar.disabled=true; return; }
  let valido=false;
  if(modalidadeSelecionada==="mesa") valido=!!mesaSelecionada&&mesaSelecionada.trim()!=="";
  else if(modalidadeSelecionada==="delivery") valido=!!enderecoEntrega&&enderecoEntrega.trim()!==""&&!!bairroEntrega&&bairroEntrega.trim()!=="";
  else if(modalidadeSelecionada==="retirada") valido=!!horarioAgendamento&&horarioAgendamento.trim()!=="";
  btnFinalizar.disabled=!valido;
}
// Listeners e inicialização da modalidade (elementos e funções declarados acima)
if(btnModalidadeMesa) btnModalidadeMesa.addEventListener("click",()=>selecionarModalidade("mesa"));
if(btnModalidadeDelivery) btnModalidadeDelivery.addEventListener("click",()=>selecionarModalidade("delivery"));
if(btnModalidadeRetirada) btnModalidadeRetirada.addEventListener("click",()=>selecionarModalidade("retirada"));
if(inputEndereco) inputEndereco.addEventListener("input",()=>{ enderecoEntrega=inputEndereco.value.trim(); atualizarEstadoFinalizar(); });
const selectBairro=document.getElementById("carrinho-select-bairro");
if(selectBairro){
  selectBairro.addEventListener("change",()=>{
    const valor=selectBairro.value;
    bairroEntrega=valor;
    // Busca a taxa do bairro selecionado em CONFIG.bairros
    const b=(Array.isArray(CONFIG.bairros)?CONFIG.bairros:[]).find(x=>x.nome===valor);
    taxaEntrega = b ? Number(b.taxa||0) : 0;
    atualizarEstadoFinalizar();
    atualizarCarrinho(); // re-render resumo com taxa
    mostrarTaxaEntregaUI();
  });
}
function montarBairroSelect(){
  const sel=document.getElementById("carrinho-select-bairro");
  if(!sel) return;
  const t=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const placeholder=t["label-escolha-bairro"]||t["label-bairro"]||"Selecione o bairro...";
  const bairros=Array.isArray(CONFIG.bairros)?CONFIG.bairros:[];
  sel.innerHTML=`<option value="">${placeholder}</option>`;
  if(!bairros.length){
    // Fallback em Português quando o dono não configurou bairros: nunca exibe undefined.
    ["Centro"].forEach(nome=>{
      const opt=document.createElement("option");
      opt.value=nome; opt.textContent=nome; sel.appendChild(opt);
    });
  }
  bairros.forEach(b=>{
    const nome=String(b&&b.nome?b.nome:"");
    if(!nome) return;
    const opt=document.createElement("option");
    opt.value=nome;
    opt.textContent=nome+(b.taxa?` (${formatarPreco(Number(b.taxa||0))})`:"");
    sel.appendChild(opt);
  });
}
function mostrarTaxaEntregaUI(){
  const el=document.getElementById("carrinho-taxa-entrega");
  if(!el) return;
  if(modalidadeSelecionada==="delivery" && taxaEntrega>0){
    el.innerHTML=`<span style="color:var(--gold);font-weight:800;">Taxa de entrega (${bairroEntrega}): + ${formatarPreco(taxaEntrega)}</span>`;
  } else if(modalidadeSelecionada==="delivery" && bairroEntrega){
    el.innerHTML=`<span style="color:var(--muted);font-size:12px;">Taxa de entrega (${bairroEntrega}): R$ 0,00</span>`;
  } else {
    el.innerHTML="";
  }
}
function initModalidade(){ selecionarModalidade(modalidadeSelecionada); montarBairroSelect(); mostrarTaxaEntregaUI(); }
initModalidade();
const btnAddCarrinho=document.getElementById("btn-add-carrinho");
btnAddCarrinho.addEventListener("click",()=>{ if(!pratoSelecionado) return; const qtd=parseInt(document.getElementById("modal-qtd-valor").textContent,10)||1; const obs=document.getElementById("modal-obs")?.value.trim()||""; adicionarAoCarrinho(pratoSelecionado,qtd,[],obs); });
document.getElementById("btn-limpar-carrinho").addEventListener("click",()=>{
  const lc=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  if(carrinho.length===0){ mostrarToast(lc["toast-carrinho-ja-vazio"]); return; }
  carrinho=[]; salvarCarrinho(); atualizarCarrinho();
  fecharCarrinho(); mostrarToast(lc["toast-carrinho-limpo"]);
});
btnPdfPedido.addEventListener("click",()=>{
  const pp=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  if(carrinho.length===0){ mostrarToast(pp["toast-carrinho-vazio"]); return; }
  gerarPDFPedido();
});
btnPdfComanda.addEventListener("click",()=>{
  const pc=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  if(carrinho.length===0){ mostrarToast(pc["toast-carrinho-vazio"]); return; }
  gerarPDFComanda();
});

/* ============ WHATSAPP PEDIDO ============ */
function telefoneRestaurante(){
  const tel = (RESTAURANTE && RESTAURANTE.telefone) ? String(RESTAURANTE.telefone) : RESTAURANTE_PADRAO.telefone;
  return tel.replace(/\D/g,"");
}
function montarMensagemWhatsApp(){
  let subtotal=0; carrinho.forEach((item)=>{ subtotal+=item.precoNumero*item.qtd; });
  let desconto=0;
  if(cupomAplicado){
    if(cupomAplicado.tipo==="percentual") desconto=subtotal*(cupomAplicado.valor/100);
    else desconto=cupomAplicado.valor;
    desconto=Math.min(desconto,subtotal);
  }
  const total=subtotal-desconto+taxaEntrega;
  const mesa=mesaSelecionada||"Não informada";
  const obs=document.getElementById("carrinho-obs").value.trim();
  const formaEl=document.getElementById("forma-pagamento");
  const forma = formaEl ? (formaEl.value==="pix"?"Pix":formaEl.value==="cartao"?"Cartão":"Dinheiro") : "Pix";
  const itens=carrinho.map(i=>{
    let linha=`• ${i.nome} x${i.qtd} – ${formatarPreco(i.precoNumero*i.qtd)}`;
    if((i.opcionais||[]).length) linha+=" · "+(i.opcionais||[]).map(o=>`${escapeHtml(o.nome)}+${formatarPreco(o.preco)}`).join(", ");
    if(i.observacao) linha+=" (obs: "+escapeHtml(i.observacao)+")";
    return linha;
  }).join("\n");
  let detalhesModalidade=`*Mesa:* ${mesa}\n`;
  if(modalidadeSelecionada==="delivery"){
    detalhesModalidade=`*Endereço:* ${enderecoEntrega||"—"}\n*Bairro:* ${bairroEntrega||"—"}\n`;
    if(taxaEntrega>0) detalhesModalidade+=`*Taxa de entrega:* ${formatarPreco(taxaEntrega)}\n`;
  }
  else if(modalidadeSelecionada==="retirada") detalhesModalidade=`*Horário:* ${horarioAgendamento||"—"}\n`;
  const msg=`*Novo Pedido – ${RESTAURANTE && RESTAURANTE.nome ? RESTAURANTE.nome : 'Petry 3D'}*\n\n*Modalidade:* ${modalidadeLabel(modalidadeSelecionada)}\n${detalhesModalidade}*Itens:*\n${itens}\n\n*Forma de pagamento:* ${forma}\n${cupomAplicado?`*Cupom:* ${cupomAplicado.codigo} (-${formatarPreco(desconto)})\n`:""}*Subtotal:* ${formatarPreco(subtotal)}\n*Total:* ${formatarPreco(total)}\n${obs?`*Obs:* ${obs}\n`:""}\n*Enviado via Cardápio Digital 3D*`;
  return msg;
}
btnWhatsappPedido.addEventListener("click",()=>{
  const wp=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  if(carrinho.length===0){ mostrarToast(wp["toast-carrinho-vazio"]); return; }
  if(modalidadeSelecionada==="mesa"){
    if(!mesaSelecionada||mesaSelecionada.trim()===""){ mostrarToast(wp["toast-informe-mesa"]); inputMesa.focus(); return; }
  }else if(modalidadeSelecionada==="delivery"){
    if(!enderecoEntrega||enderecoEntrega.trim()===""){ mostrarToast(wp["toast-informe-endereco"]); if(inputEndereco) inputEndereco.focus(); return; }
    if(!bairroEntrega||bairroEntrega.trim()===""){ mostrarToast(wp["toast-informe-bairro"]); if(inputBairro) inputBairro.focus(); return; }
  }else if(modalidadeSelecionada==="retirada"){
    if(!horarioAgendamento||horarioAgendamento.trim()===""){ mostrarToast(wp["toast-informe-horario"]); if(inputHorario) inputHorario.focus(); return; }
  }
  const tel=telefoneRestaurante();
  if(!tel){ mostrarToast(wp["toast-tel-nao-cadastrado"]); return; }
  // Salva o pedido no Supabase/localStorage antes de abrir o WhatsApp
  let subtotal=0; carrinho.forEach((item)=>{ subtotal+=item.precoNumero*item.qtd; });
  let desconto=0;
  if(cupomAplicado){
    if(cupomAplicado.tipo==="percentual") desconto=subtotal*(cupomAplicado.valor/100);
    else desconto=cupomAplicado.valor;
    desconto=Math.min(desconto,subtotal);
  }
  const total=subtotal-desconto;
  const obs=document.getElementById("carrinho-obs").value.trim();
  const numeroMesaW = modalidadeSelecionada==="mesa" ? (mesaSelecionada||"") : "";
  adicionarPedido(subtotal,desconto,total,mesaSelecionada,obs,carrinho,modalidadeSelecionada,horarioAgendamento,numeroMesaW,enderecoEntrega,bairroEntrega);
  const msg=montarMensagemWhatsApp();
  const url=`https://wa.me/${tel}?text=${encodeURIComponent(msg)}`;
  window.open(url,"_blank");
  fecharCarrinho();
});
propostaOverlay.addEventListener("click",fecharProposta);

/* ============ PDF / IMPRESSÃO DO PEDIDO ============ */
function gerarPDFPedido(){
  const gpdf=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  let subtotal=0; carrinho.forEach((item)=>{ subtotal+=item.precoNumero*item.qtd; });
  let desconto=0;
  if(cupomAplicado){
    if(cupomAplicado.tipo==="percentual") desconto=subtotal*(cupomAplicado.valor/100);
    else desconto=cupomAplicado.valor;
    desconto=Math.min(desconto,subtotal);
  }
  const total=subtotal-desconto;
  const obs=document.getElementById("carrinho-obs").value.trim();
  const el=document.createElement("div");
  el.style.fontFamily="'Inter', sans-serif";
  el.style.padding="24px";
  el.style.background="#050505";
  el.style.color="#f5f5f0";
  el.innerHTML=`
    <div style="text-align:center; margin-bottom:20px;">
      <div style="font-family:'Playfair Display', serif; font-size:20px; font-weight:800; color:#c5a059; letter-spacing:1px;">Petry — Cardápio Digital 3D</div>
      <div style="font-size:12px; color:#8a8a82; margin-top:4px;">Resumo do Pedido · Comprovante</div>
    </div>
    <div style="border:1px solid #1f1f1f; border-radius:16px; padding:18px; margin-bottom:16px;">
      <div style="font-size:12px; color:#8a8a82; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:8px;">Pedido</div>
      <div style="font-size:13px; color:#f5f5f0;"><strong>Modalidade:</strong> ${escapeHtml(modalidadeLabel(modalidadeSelecionada))}</div>
      <div style="font-size:13px; color:#f5f5f0;"><strong>Mesa:</strong> ${escapeHtml(mesaSelecionada||"—")}</div>
      ${modalidadeSelecionada==="delivery"?`<div style="font-size:13px; color:#f5f5f0;"><strong>Endereço:</strong> ${escapeHtml(enderecoEntrega||"—")}<br><strong>Bairro:</strong> ${escapeHtml(bairroEntrega||"—")}</div>`:""}
      ${modalidadeSelecionada==="retirada"?`<div style="font-size:13px; color:#f5f5f0;"><strong>Horário:</strong> ${escapeHtml(horarioAgendamento||"—")}</div>`:""}
      <div style="font-size:13px; color:#f5f5f0;"><strong>Data/Hora:</strong> ${new Date().toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo",hour12:false})}</div>
      ${obs?`<div style="font-size:13px; color:#f5f5f0; margin-top:6px;"><strong>Observações:</strong> ${escapeHtml(obs)}</div>`:""}
    </div>
    <div style="border:1px solid #1f1f1f; border-radius:16px; padding:18px; margin-bottom:16px;">
      <div style="font-size:12px; color:#8a8a82; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:8px;">Itens</div>
      <table style="width:100%; border-collapse:collapse;">
        <thead>
          <tr style="border-bottom:1px solid #1f1f1f;">
            <th style="text-align:left; font-size:12px; color:#8a8a82; padding:6px 0;">Item</th>
            <th style="text-align:right; font-size:12px; color:#8a8a82; padding:6px 0;">Qtd</th>
            <th style="text-align:right; font-size:12px; color:#8a8a82; padding:6px 0;">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${carrinho.map((item,i)=>{
            const sub=item.precoNumero*item.qtd;
            return `<tr style="border-bottom:1px solid #1f1f1f;">
              <td style="font-size:13px; color:#f5f5f0; padding:8px 0;">${item.nome}${(item.opcionais||[]).length?`<br><span style="font-size:11px; color:#c5a059;">+ ${(item.opcionais||[]).map(o=>escapeHtml(o.nome)+" "+formatarPreco(o.preco)).join(", ")}</span>`:""}${item.observacao?`<br><span style="font-size:11px; color:#aaa;">Obs: ${escapeHtml(item.observacao)}</span>`:""}</td>
              <td style="font-size:13px; color:#f5f5f0; text-align:right; padding:8px 0;">${item.qtd}</td>
              <td style="font-size:13px; color:#f5f5f0; text-align:right; padding:8px 0;">${formatarPreco(sub)}</td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>
    <div style="border:1px solid #1f1f1f; border-radius:16px; padding:18px;">
      <div style="font-size:12px; color:#8a8a82; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:8px;">Valores</div>
      <div style="display:flex; justify-content:space-between; font-size:13px; color:#f5f5f0; margin-bottom:4px;"><span>Subtotal</span><span>${formatarPreco(subtotal)}</span></div>
      ${desconto>0?`<div style="display:flex; justify-content:space-between; font-size:13px; color:#4ade80; margin-bottom:4px;"><span>Desconto (${cupomAplicado.codigo})</span><span>- ${formatarPreco(desconto)}</span></div>`:""}
      <div style="display:flex; justify-content:space-between; font-size:15px; font-weight:800; color:#c5a059; margin-top:8px;"><span>Total</span><span>${formatarPreco(total)}</span></div>
      <div style="font-size:11px; color:#8a8a82; margin-top:10px;">Pagamento via Pix. Apresente este comprovante ao restaurante.</div>
    </div>
  `;
  document.body.appendChild(el);
  html2canvas(el,{scale:2,backgroundColor:"#050505"}).then((canvas)=>{
    const imgData=canvas.toDataURL("image/png");
    const pdf=new window.jspdf.JSPDF({orientation:"portrait",unit:"mm",format:"a4"});
    const imgProps=pdf.getImageProperties(imgData);
    const pdfWidth=pdf.internal.pageSize.getWidth();
    const pdfHeight=(imgProps.height*pdfWidth)/imgProps.width;
    pdf.addImage(imgData,"PNG",0,0,pdfWidth,pdfHeight);
    const pdfNome = (modalidadeSelecionada==="mesa"?(mesaSelecionada||"semmesa"):(modalidadeSelecionada==="delivery"?(enderecoEntrega||"delivery"):(horarioAgendamento||"retirada"))).replace(/\s+/g,"-");
    pdf.save(`pedido-petry-${pdfNome||"semmesa"}.pdf`);
    document.body.removeChild(el);
    mostrarToast(gpdf["toast-pdf-gerado"]);
  }).catch(()=>{
    document.body.removeChild(el);
    mostrarToast(gpdf["toast-pdf-erro"]);
  });
}
function gerarPDFComanda(){
  const gcd=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const el=document.createElement("div");
  el.style.fontFamily="'Inter', sans-serif";
  el.style.padding="18px";
  el.style.background="#050505";
  el.style.color="#f5f5f0";
  el.innerHTML=`
    <div style="text-align:center; margin-bottom:14px;">
      <div style="font-family:'Playfair Display', serif; font-size:17px; font-weight:800; color:#c5a059; letter-spacing:1px;">Petry — Comanda de Cozinha</div>
      <div style="font-size:11px; color:#8a8a82; margin-top:3px;">COZINHA · ${new Date().toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo",hour12:false})}</div>
    </div>
    <div style="border:1px solid #1f1f1f; border-radius:12px; padding:14px; margin-bottom:12px; background:#0a0a0a;">
      <div style="font-size:11px; color:#8a8a82; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:6px;">Modalidade</div>
      <div style="font-size:15px; font-weight:800; color:#f5f5f0;">${escapeHtml(modalidadeLabel(modalidadeSelecionada))}</div>
      ${modalidadeSelecionada==="mesa"?`<div style="font-size:13px; color:#f5f5f0; margin-top:4px;"><strong>Mesa:</strong> ${escapeHtml(mesaSelecionada||"—")}</div>`:""}
      ${modalidadeSelecionada==="retirada"?`<div style="font-size:13px; color:#f5f5f0; margin-top:4px;"><strong>Horário:</strong> ${escapeHtml(horarioAgendamento||"—")}</div>`:""}
      ${modalidadeSelecionada==="delivery"?`<div style="font-size:13px; color:#f5f5f0; margin-top:4px;"><strong>Endereço:</strong> ${escapeHtml(enderecoEntrega||"—")}</div>`:""}
      ${carrinho.length?`<div style="font-size:11px; color:#8a8a82; text-transform:uppercase; letter-spacing:0.5px; margin-top:8px; margin-bottom:6px;">Itens (${carrinho.reduce((a,i)=>a+i.qtd,0)})</div>`:""}
      <table style="width:100%; border-collapse:collapse;">
        <tbody>
          ${carrinho.map((item,i)=>{
            return `<tr style="border-bottom:1px solid #1f1f1f;">
              <td style="font-size:13px; color:#f5f5f0; padding:7px 0;">${escapeHtml(item.nome)}${(item.opcionais||[]).length?`<br><span style="font-size:11px; color:#c5a059;">+ ${(item.opcionais||[]).map(o=>escapeHtml(o.nome)+" "+formatarPreco(o.preco)).join(", ")}</span>`:""}${item.observacao?`<br><span style="font-size:11px; color:#aaa;">Obs: ${escapeHtml(item.observacao)}</span>`:""}</td>
              <td style="font-size:13px; color:#c5a059; font-weight:800; text-align:right; padding:7px 0;">x${escapeHtml(item.qtd)}</td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>
    <div style="font-size:11px; color:#8a8a82; border-top:1px solid #1f1f1f; padding-top:10px; text-transform:uppercase; letter-spacing:0.5px;">
      Impresso para preparo na cozinha · ${RESTAURANTE && RESTAURANTE.nome ? RESTAURANTE.nome : 'Petry 3D'}
    </div>
  `;
  document.body.appendChild(el);
  html2canvas(el,{scale:2,backgroundColor:"#050505"}).then((canvas)=>{
    const imgData=canvas.toDataURL("image/png");
    const pdf=new window.jspdf.JSPDF({orientation:"portrait",unit:"mm",format:"a4"});
    const imgProps=pdf.getImageProperties(imgData);
    const pdfWidth=pdf.internal.pageSize.getWidth();
    const pdfHeight=(imgProps.height*pdfWidth)/imgProps.width;
    pdf.addImage(imgData,"PNG",0,0,pdfWidth,pdfHeight);
    const mesaNome=String(mesaSelecionada||"semmesa").replace(/[^a-z0-9\-_]/gi,"_");
    pdf.save(`comanda-petry-mesa-${mesaNome}.pdf`);
    document.body.removeChild(el);
    mostrarToast(gcd["toast-comanda-gerada"]);
  }).catch(()=>{
    document.body.removeChild(el);
    mostrarToast(gcd["toast-comanda-erro"]);
  });
}

// Cupons cadastrados no admin (Restaurante > Cupons) validos no carrinho
// O admin dispara "petry3d_cupons_atualizados" ao salvar; recarrega o carrinho aqui
window.addEventListener("petry3d_cupons_atualizados", ()=>{
  try{ atualizarCarrinho(); }catch(e){}
});
