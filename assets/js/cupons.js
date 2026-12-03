/* ============ CUPOM DE DESCONTO ============ */
const CHAVE_CUPOMS = "petry3d_cupons";
const CUPOMS_PADRAO = {
  PRIMEIRA10:{ tipo:"percentual", valor:10, validoAte:"2027-12-31", ativo:true },
  PETRY15:{ tipo:"percentual", valor:15, validoAte:"2027-12-31", ativo:true },
  DESCONTO20:{ tipo:"fixo", valor:20, validoAte:"2027-12-31", ativo:true },
  LAUNCH50:{ tipo:"fixo", valor:50, validoAte:"2027-12-31", ativo:true }
};
function getCupons(){
  try{
    const s=localStorage.getItem(CHAVE_CUPOMS);
    if(s){ const d=JSON.parse(s); if(d&&typeof d==="object") return d; }
  }catch(e){}
  return {...CUPOMS_PADRAO};
}
function cupomValido(c){
  if(!c||!c.ativo) return false;
  if(c.validoAte){
    const hoje=new Date().toISOString().split("T")[0];
    if(hoje>c.validoAte) return false;
  }
  return true;
}
const btnAplicarCupom=document.getElementById("btn-aplicar-cupom");
const btnRemoverCupom=document.getElementById("btn-remover-cupom");
const cupomInput=document.getElementById("carrinho-cupom");
const cupomMsg=document.getElementById("cupom-mensagem");
btnAplicarCupom.addEventListener("click",()=>{
  const cu=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const codigo=cupomInput.value.trim().toUpperCase();
  if(!codigo){ cupomMsg.textContent=cu["cupom-informe-codigo"]; cupomMsg.style.color="var(--error)"; return; }
  const cupons=getCupons();
  const cupom=cupons[codigo];
  if(!cupom){ cupomMsg.textContent=cu["cupom-invalido"]; cupomMsg.style.color="var(--error)"; return; }
  if(!cupomValido(cupom)){
    cupomMsg.textContent=cu["cupom-expirado"]; cupomMsg.style.color="var(--error)"; return;
  }
  cupomAplicado={ codigo, tipo:cupom.tipo, valor:cupom.valor };
  salvarCarrinho(); atualizarCarrinho();
  cupomMsg.textContent=cu["cupom-aplicado"]+": "+(cupom.tipo==="percentual"?cupom.valor+"% de desconto":"R$ "+cupom.valor.toFixed(2).replace(".",","));
  cupomMsg.style.color="var(--success)";
  btnRemoverCupom.style.display="block";
  mostrarToast(cu["cupom-toast"]);
});
btnRemoverCupom.addEventListener("click",()=>{
  const cr=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  cupomAplicado=null;
  salvarCarrinho(); atualizarCarrinho();
  cupomMsg.textContent="";
  btnRemoverCupom.style.display="none";
  cupomInput.value="";
  mostrarToast(cr["cupom-removido"]);
});
