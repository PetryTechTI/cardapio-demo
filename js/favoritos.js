/* ============ FAVORITOS ============ */
function carregarFavoritos(){
  try{
    const salvo = localStorage.getItem(CHAVE_FAVORITOS);
    if(salvo){
      const arr = JSON.parse(salvo);
      if(Array.isArray(arr)) arr.forEach(id=>FAVORITOS.add(id));
    }
  }catch(e){ FAVORITOS = new Set(); }
}
function salvarFavoritos(){
  try{ localStorage.setItem(CHAVE_FAVORITOS, JSON.stringify([...FAVORITOS])); }catch(e){}
}
function isFavorito(id){ return FAVORITOS.has(id); }
function toggleFavorito(id){
  if(FAVORITOS.has(id)) FAVORITOS.delete(id);
  else FAVORITOS.add(id);
  salvarFavoritos();
  const btn = document.querySelector(`.btn-favorito[data-fav-id="${id}"]`);
  if(btn){
    const on = FAVORITOS.has(id);
    btn.classList.toggle("ativo", on);
    btn.textContent = on?"♥":"♡";
    mostrarToast(on?"Adicionado aos favoritos":"Removido dos favoritos");
  }
}
