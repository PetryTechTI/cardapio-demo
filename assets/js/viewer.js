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

if(!window.isSecureContext){ setTimeout(()=>mostrarToast("AR requer HTTPS. Publique no GitHub Pages/Netlify/Vercel."),1500); }
const tv=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
viewer.addEventListener("load",()=>{ loading.style.display="none"; arButton.disabled=false; arButton.textContent="◈ "+tv["ver-na-mesa"]; });
viewer.addEventListener("error",()=>{ loading.innerHTML="<div style='font-size:24px;'>⚠️</div><div data-i18n='erro-carregar-3d'>Não foi possível carregar o modelo 3D.</div><div style='font-size:11px;' data-i18n='instrucao-glb'>Confirme se o arquivo prato.glb está na mesma pasta.</div>"; arButton.textContent=tv["modelo-indisponivel"]; aplicarIdioma(CONFIG.idioma); });
const ua=navigator.userAgent; const isAndroid=/Android/i.test(ua);
function abrirSceneViewerAndroid(){
  const file=new URL(viewer.getAttribute("src"),window.location.href).href; const fallback=encodeURIComponent(window.location.href);
  const intent="intent://arvr.google.com/scene-viewer/1.0?file="+encodeURIComponent(file)+"&mode=ar_preferred&resizable=true#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url="+fallback+";end;";
  window.location.href=intent;
}
arButton.addEventListener("click",async()=>{
  const ar=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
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
  viewer.src=p.modelo_url||p.glb||"assets/models/prato.glb";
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
  modalBadge.textContent=p.has3d?"3D":""; modalBadge.style.display=p.has3d?"block":"none";
  modalTags.innerHTML=""; if(p.tag){ const t=document.createElement("span"); t.className="tag "+p.tag; t.textContent=tagLabel(p.tag); modalTags.appendChild(t); }
  // Imagem real ou placeholder
  const imgContainer=document.getElementById("modal-img-container");
  const imgReal=document.getElementById("modal-imagem-real");
  const placeholder=imgContainer.querySelector(".placeholder-3d");
  if(p.imagem){
    imgReal.src=p.imagem; imgReal.style.display="block";
    placeholder.style.display="none";
    imgReal.onload=()=>imgReal.classList.add("loaded");
  } else {
    imgReal.style.display="none"; placeholder.style.display="block";
  }
  modalQtd.value=1; modal.classList.add("ativo"); document.body.style.overflow="hidden";
}
function fecharDetalhes(){ modal.classList.remove("ativo"); document.body.style.overflow=""; }

/* Intersection observer para revelar seções ao rolar */
const observer=new IntersectionObserver((entries)=>{ entries.forEach(e=>{ if(e.isIntersecting) e.target.classList.add("visible"); }); },{threshold:0.1});
document.querySelectorAll(".secao").forEach(s=>observer.observe(s));
