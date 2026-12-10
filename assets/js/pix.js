/* ============ PIX ============ */
const pixOverlay=document.getElementById("pix-overlay");
const pixPanel=document.getElementById("pix-panel");
const pixQrEl=document.getElementById("pix-qrcode");
const pixValorEl=document.getElementById("pix-valor-total");
const pixValorInstrucaoEl=document.getElementById("pix-valor-instrucao");
const pixCodigoEl=document.getElementById("pix-codigo");
const btnCopiaPix=document.getElementById("btn-copia-pix");
const btnOkPix=document.getElementById("btn-ok-pix");
const btnFecharPix=document.getElementById("btn-fechar-pix");
const btnEscolherComprovante=document.getElementById("btn-escolher-comprovante");
const pixComprovanteFile=document.getElementById("pix-comprovante-file");
const btnEnviarComprovante=document.getElementById("btn-enviar-comprovante");
const pixComprovantePreview=document.getElementById("pix-comprovante-preview");

function crc16(str){
  let crc=0xFFFF;
  for(let i=0;i<str.length;i++){
    crc^=str.charCodeAt(i)<<8;
    for(let j=0;j<8;j++){
      if(crc&0x8000)crc=(crc<<1)^0x1021;
      else crc=crc<<1;
      crc&=0xFFFF;
    }
  }
  return crc;
}
function gerarPayloadPix(chave, valorReais, txid){
  const campo=(id,v)=>id+("00"+v.length).slice(-2)+v;
  const nome=String(RESTAURANTE.nome||"Petry").replace(/[\r\n\t]/g," ").slice(0,25);
  const cidade="Cabo Frio".slice(0,15);
  const merchantAccount="26"+campo("58","00"+campo("00","BR.GOV.BCB.PIX")+campo("01",chave));
  let s="000201";
  s+=merchantAccount;
  s+="52040000";
  s+="5303986";
  s+=campo("54", valorReais.toFixed(2).replace(/[^0-9]/g,""));
  s+="5802BR";
  s+=campo("59", nome);
  s+=campo("60", cidade);
  s+=campo("62", campo("05", txid));
  s+="6304";
  return s+crc16(s).toString(16).toUpperCase().padStart(4,"0");
}
function gerarTxid(){
  let t=""; const chars="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  for(let i=0;i<25;i++)t+=chars.charAt(Math.floor(Math.random()*chars.length));
  return t;
}
function abrirPix(valor){
  const chave=RESTAURANTE.pix||"";
  const txid=gerarTxid();
  const payload=chave?gerarPayloadPix(chave,valor,txid):"";
  pixValorEl.textContent=formatarPreco(valor);
  pixValorInstrucaoEl.textContent=formatarPreco(valor);
  const tipoPix = RESTAURANTE.pixTipo || "cpf";
  const labelTipo = { cpf:"CPF", cnpj:"CNPJ", celular:"Celular", aleatoria:"Aleatória" }[tipoPix] || tipoPix;
  const tipoEl = document.getElementById("pix-tipo-label");
  if(tipoEl) tipoEl.textContent = chave ? ("Chave Pix · "+labelTipo) : "Chave Pix";
  pixCodigoEl.textContent = chave ? chave : "(Cadastre a Chave Pix no painel admin)";
  pixQrEl.innerHTML="";
  if(payload&&window.QRCode){
    QRCode.toCanvas(pixQrEl,payload,{width:210,margin:2,color:{dark:"#000000",light:"#ffffff"}},()=>{});
  }else if(!chave){
    pixQrEl.innerHTML="<div style='font-size:20px;'>⚠️</div><div style='font-size:12px;color:var(--muted);'>Cadastre a Chave Pix no admin para gerar o QR.</div>";
  }
  pixOverlay.classList.add("shown");
  pixPanel.classList.add("shown");
  document.body.style.overflow="hidden";
}
function fecharPix(){
  if(pixOverlay){ pixOverlay.classList.remove("shown"); pixOverlay.style.display="none"; }
  if(pixPanel){ pixPanel.classList.remove("shown"); pixPanel.style.display="none"; }
  document.body.style.overflow="";
  // Fecha também qualquer modal de confirmação relacionado
  const confOverlay=document.getElementById("confirmacao-overlay");
  if(confOverlay) confOverlay.style.display="none";
}
btnCopiaPix.addEventListener("click",()=>{
  const cx=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const codigo=pixCodigoEl.textContent;
  if(codigo&&codigo!=="—"&&!codigo.startsWith("(")){
    navigator.clipboard.writeText(codigo).then(()=>mostrarToast(cx["toast-pix-copiado"]));
  }
});
btnOkPix.addEventListener("click",()=>{
  const ok=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  fecharPix();
  const confOverlay=document.getElementById("confirmacao-overlay");
  if(confOverlay){ confOverlay.style.display="flex"; }
  const pedido = PEDIDOS[0];
  if(pedido && pedido.comprovante) mostrarToast(ok["toast-pagamento-recebido"]);
  else mostrarToast(ok["toast-pedido-confirmado"]);
});
btnFecharPix.addEventListener("click",fecharPix);

/* ============ COMPROVANTE PIX ============ */
let comprovanteDataUrl = null;
btnEscolherComprovante.addEventListener("click",()=>{ pixComprovanteFile.click(); });
pixComprovanteFile.addEventListener("change",(e)=>{
  const cp=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  const file = e.target.files[0];
  if(!file) return;
  if(!file.type || !file.type.startsWith("image/")){ mostrarToast("Selecione uma imagem válida."); pixComprovanteFile.value=""; return; }
  const reader = new FileReader();
  reader.onload = (ev)=>{
    comprovanteDataUrl = ev.target.result;
    if(ehDataUrlImagem(comprovanteDataUrl)){
      pixComprovantePreview.innerHTML = `<img src="${escapeHtml(comprovanteDataUrl)}" alt="Comprovante"><div class="pix-remover" onclick="removerComprovante()">Remover</div>`;
    } else {
      mostrarToast("Arquivo de comprovante inválido.");
      pixComprovanteFile.value="";
    }
    btnEnviarComprovante.style.display = "block";
    btnEnviarComprovante.disabled = false;
    mostrarToast("Comprovante selecionado. Toque em Enviar.");
  };
  reader.onerror = ()=>{ mostrarToast(cp["toast-erro-imagem"]); pixComprovanteFile.value=""; };
  reader.readAsDataURL(file);
});
window.removerComprovante = ()=>{
  comprovanteDataUrl = null;
  pixComprovanteFile.value = "";
  pixComprovantePreview.innerHTML = "";
  btnEnviarComprovante.style.display = "none";
};
btnEnviarComprovante.addEventListener("click",()=>{
  const ec=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
  if(!comprovanteDataUrl){ mostrarToast("Selecione uma foto do comprovante primeiro."); return; }
  const pedido = PEDIDOS[0];
  if(!pedido){ mostrarToast("Nenhum pedido encontrado."); return; }
  btnEnviarComprovante.disabled = true;
  btnEnviarComprovante.textContent = "Enviando...";
  setTimeout(()=>{
    pedido.comprovante = {
      dataUrl: comprovanteDataUrl,
      nome: (pixComprovanteFile.files[0]&&pixComprovanteFile.files[0].name) || "comprovante.jpg",
      data: new Date().toISOString()
    };
    salvarHistorico();
    comprovanteDataUrl = null;
    pixComprovanteFile.value = "";
    pixComprovantePreview.innerHTML = "";
    btnEnviarComprovante.style.display = "none";
    btnEnviarComprovante.disabled = false;
    btnEnviarComprovante.textContent = "Enviar comprovante";
    mostrarToast(ec["toast-comprovante-enviado"]);
  }, 500);
});
