/* ============ RESERVA DE MESA ============ */
const btnReserva=document.getElementById("btn-reserva");
const reservaOverlay=document.getElementById("reserva-overlay");
const reservaCard=document.getElementById("reserva-card");
const btnFecharReserva=document.getElementById("btn-fechar-reserva");
const formReserva=document.getElementById("form-reserva");
function abrirReserva(){
  if(!reservaOverlay||!reservaCard) return;
  // preenche data mínima com hoje
  const hoje=new Date().toISOString().split("T")[0];
  const inpData=document.getElementById("reserva-data");
  if(inpData&&!inpData.value) inpData.min=hoje;
  reservaOverlay.classList.add("shown");
  reservaCard.classList.add("shown");
  document.body.style.overflow="hidden";
}
function fecharReserva(){
  if(!reservaOverlay||!reservaCard) return;
  reservaOverlay.classList.remove("shown");
  reservaCard.classList.remove("shown");
  document.body.style.overflow="";
  if(formReserva) formReserva.reset();
}
if(btnReserva) btnReserva.addEventListener("click",abrirReserva);
if(btnFecharReserva) btnFecharReserva.addEventListener("click",fecharReserva);
if(reservaOverlay) reservaOverlay.addEventListener("click",fecharReserva);
if(formReserva){
  formReserva.addEventListener("submit",(e)=>{
    const rs=TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"];
    e.preventDefault();
    const reserva={
      id: Date.now(),
      nome: document.getElementById("reserva-nome").value.trim(),
      telefone: document.getElementById("reserva-telefone").value.trim(),
      data: document.getElementById("reserva-data").value,
      hora: document.getElementById("reserva-hora").value,
      pessoas: document.getElementById("reserva-pessoas").value,
      status: "pendente",
      criado: new Date().toISOString()
    };
    try{
      let lista=JSON.parse(localStorage.getItem("petry3d_reservas")||"[]");
      if(!Array.isArray(lista)) lista=[];
      lista.push(reserva);
      localStorage.setItem("petry3d_reservas", JSON.stringify(lista));
    }catch(e){}
    fecharReserva();
    mostrarToast(rs["toast-reserva-confirmada"]+" "+reserva.data+" às "+reserva.hora);
  });
}
