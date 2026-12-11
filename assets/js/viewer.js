/* ============ VIEWER / DETALHES / SURPRENDA-ME ============ */
const viewerOverlay=document.getElementById("viewer-overlay");
const viewer=document.getElementById("dish");
const arButton=document.getElementById("arButton");
const loading=document.getElementById("viewer-loading");
const viewerNome=document.getElementById("viewer-nome");
const viewerPreco=document.getElementById("viewer-preco");
const fecharViewer=document.getElementById("fechar-viewer");
const fecharViewerBotao=document.getElementById("fechar-viewer-botao");
const modal=document.getElementById("modal-detalhes");
const btnFecharModal=document.getElementById("fechar-modal");
const btnFecharModalTexto=document.getElementById("btn-fechar-modal-texto");
const modalNome=document.getElementById("modal-nome");
const modalPreco=document.getElementById("modal-preco");
const modalDimensao=document.getElementById("modal-dimensao");
const modalDesc=document.getElementById("modal-desc");
const modalBadge=document.getElementById("modal-badge");
const modalTags=document.getElementById("modal-tags");
const modalQtd=document.getElementById("modal-qtd");

const tv=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
viewer.addEventListener("load",()=>{ loading.style.display="none"; progress.style.display="none"; progressFill.style.width="0%"; arButton.disabled=false; arButton.textContent="◈ "+tv["ver-na-mesa"]; });
viewer.addEventListener("progress",(e)=>{ const pct=Math.round(((e&&e.detail&&e.detail.totalProgress)||0)*100); progress.style.display=pct<100?"block":"none"; progressFill.style.width=pct+"%"; });
let viewerFallbackTentado=false;
viewer.addEventListener("error",()=>{
  if(!viewerFallbackTentado && viewer.getAttribute("src")!==FALLBACK_GLB){
    viewerFallbackTentado=true;
    viewer.src=FALLBACK_GLB;
    return;
  }
  loading.style.display="flex"; progress.style.display="none";
  loading.innerHTML="<div style='font-size:24px;'>⚠️</div><div data-i18n='erro-carregar-3d'>Não foi possível carregar o modelo 3D.</div><div style='font-size:11px;' data-i18n='instrucao-glb'>Confirme se o arquivo prato.glb está na mesma pasta.</div>";
  arButton.textContent=tv["modelo-indisponivel"]; aplicarIdioma(CONFIG.idioma);
});
const FALLBACK_GLB="assets/models/prato.glb";
const ua=navigator.userAgent; const isAndroid=/Android/i.test(ua); const isIOS=/iPad|iPhone|iPod/.test(ua); const isMobile=isAndroid||isIOS;
const progress=document.getElementById("viewer-progress");
const progressFill=document.querySelector(".viewer-progress-fill");
const qrOverlay=document.getElementById("viewer-qr-overlay");
const qrPanel=document.getElementById("viewer-qr-panel");
const qrContainer=document.getElementById("viewer-qrcode");
const qrUrlEl=document.getElementById("viewer-qr-url");
// Garante que o popover QR nunca esteja exposto antes de um clique explícito
// no botao "Ver na minha mesa" (viewer.js: arButton). Nunca abre sozinho no load.
if(qrOverlay){ qrOverlay.style.display="none"; }
if(qrPanel){ qrPanel.style.display="none"; }

function mostrarQrPopover(url){
  qrUrlEl.textContent=url;
  qrContainer.innerHTML="";
  new QRCode(qrContainer,{ text:url, width:220, height:220 });
  qrOverlay.style.display="flex"; qrPanel.style.display="block";
  document.body.style.overflow="hidden";
}
function fecharQrPopover(){
  qrOverlay.style.display="none"; qrPanel.style.display="none";
  document.body.style.overflow="";
}
document.getElementById("fechar-qr").addEventListener("click",fecharQrPopover);
qrOverlay.addEventListener("click",(e)=>{ if(e.target===qrOverlay) fecharQrPopover(); });

function abrirSceneViewerAndroid(){
  const file=new URL(viewer.getAttribute("src"),window.location.href).href; const fallback=encodeURIComponent(window.location.href);
  const intent="intent://arvr.google.com/scene-viewer/1.0?file="+encodeURIComponent(file)+"&mode=ar_preferred&resizable=true#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url="+fallback+";end;";
  window.location.href=intent;
}
arButton.addEventListener("click",async()=>{
  const ar=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  // Desktop (sem XR, não mobile iOS/Android): popover QR Code para projetar na mesa
  if(!isMobile){ const dishUrl=new URL(window.location).href; mostrarQrPopover(dishUrl); return; }
  if(viewer.canActivateAR){ try{ await viewer.activateAR(); }catch(e){ console.error(e); if(isAndroid)abrirSceneViewerAndroid(); else mostrarToast(ar["toast-erro-ar"]); } return; }
  if(isAndroid&&window.isSecureContext)abrirSceneViewerAndroid(); else mostrarToast("AR funciona em celulares compatíveis via HTTPS.");
});
fecharViewer.addEventListener("click",fecharViewerFn); fecharViewerBotao.addEventListener("click",fecharViewerFn);
btnFecharModal.addEventListener("click",fecharDetalhes); btnFecharModalTexto.addEventListener("click",fecharDetalhes);
modal.addEventListener("click",(e)=>{ if(e.target===modal) fecharDetalhes(); });
document.addEventListener("keydown",(e)=>{ if(e.key==="Escape"){ if(!viewerOverlay.classList.contains("ativo")===false)fecharViewerFn(); if(modal.classList.contains("ativo"))fecharDetalhes(); if(carrinhoLateral.classList.contains("aberto"))fecharCarrinho(); } });

function abrirViewer(p){
  pratoSelecionado=p; viewerOverlay.classList.add("ativo");
  const tViewer=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  loading.style.display="flex"; arButton.disabled=true; arButton.textContent=tViewer["carregando-3d"];
  viewerNome.textContent=p.nome; viewerPreco.textContent=p.preco;
  viewer.poster=p.imagem||"";
  viewer.src=p.modelo_url||p.glb||"assets/models/prato.glb";
  // Escala calibrada para modelos de comida (evita modelo gigante na mesa AR)
  if(p.glb&&(p.glb.includes("apple-pie.glb")||p.glb.includes("bacon-strips.glb"))){
    viewer.scale="0.28 0.28 0.28";
  }
  const url=new URL(window.location); url.searchParams.set("prato",p.id); window.history.pushState({},"",url);
  document.body.style.overflow="hidden";
}
function fecharViewerFn(){
  viewerOverlay.classList.remove("ativo"); document.body.style.overflow="";
  const url=new URL(window.location); url.searchParams.delete("prato"); window.history.pushState({},"",url);
}
function abrirDetalhes(p){
  pratoSelecionado=p; modalNome.textContent=p.nome; modalPreco.textContent=p.preco;
  modalDimensao.textContent=p.dimensao||""; modalDesc.textContent=p.descricao;
  const tem3d = !!(p.has3d && p.glb && p.glb.endsWith(".glb")); modalBadge.textContent=tem3d?"3D":""; modalBadge.style.display=tem3d?"block":"none";
  modalTags.innerHTML=""; if(p.tag){ const t=document.createElement("span"); t.className="tag "+p.tag; t.textContent=tagLabel(p.tag); modalTags.appendChild(t); }
  const obsEl=document.getElementById("modal-obs"); if(obsEl) obsEl.value="";
  // Imagem real ou placeholder (nunca deixa o modal preto)
  const imgContainer=document.getElementById("modal-img-container");
  const imgReal=document.getElementById("modal-imagem-real");
  const placeholder=imgContainer.querySelector(".placeholder-3d");
  imgReal.onload=null; imgReal.onerror=null;
  if(p.imagem){
    imgReal.src=p.imagem; imgReal.style.display="block";
    placeholder.style.display="none";
    imgReal.onload=()=>{ imgReal.classList.add("loaded"); imgReal.style.display="block"; placeholder.style.display="none"; };
    imgReal.onerror=()=>{ imgReal.style.display="none"; placeholder.style.display="flex"; };
  } else {
    imgReal.style.display="none"; placeholder.style.display="flex";
  }
  // Quantidade com botões − 1 +
  const qtdEl=document.getElementById("modal-qtd-valor");
  if(qtdEl) qtdEl.textContent="1";
  const btnMinus=document.getElementById("modal-qtd").querySelector(".qtd-minus");
  const btnPlus=document.getElementById("modal-qtd").querySelector(".qtd-plus");
  const onMinus=()=>{ const v=parseInt(qtdEl.textContent,10)||1; qtdEl.textContent=Math.max(1,v-1); };
  const onPlus=()=>{ const v=parseInt(qtdEl.textContent,10)||1; qtdEl.textContent=v+1; };
  btnMinus.removeEventListener("click",onMinus); btnPlus.removeEventListener("click",onPlus);
  btnMinus.addEventListener("click",onMinus); btnPlus.addEventListener("click",onPlus);
  modal.classList.add("ativo"); document.body.style.overflow="hidden";
}
function fecharDetalhes(){ modal.classList.remove("ativo"); document.body.style.overflow=""; }

/* Intersection observer para revelar seções ao rolar */
const observer=new IntersectionObserver((entries)=>{ entries.forEach(e=>{ if(e.isIntersecting) e.target.classList.add("visible"); }); },{threshold:0.1});
document.querySelectorAll(".secao").forEach(s=>observer.observe(s));
