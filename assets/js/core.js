/* ============ CONFIGURAÇÃO (padrões) ============ */
const RESTAURANTE_PADRAO = {
  nome: "Petry",
  descricao: "Experiência gastronômica premium. Veja cada prato em três dimensões na sua mesa, com realidade aumentada — sem instalar nada.",
  mesa: "Sua Mesa",
  endereco: "Cabo Frio · Rua da Abobrinha, 7",
  enderecoMaps: "Cabo Frio, Rua da Abobrinha, 7, RJ",
  horario: "Aberto 24h / 7 dias",
  telefone: "5522999999999"
};

const PRATOS_PADRAO = [
  { id:1, cat:"pratos", nome:"Moqueca de Peixe", preco:"R$ 48,00", tag:"mais-pedido", has3d:false, glb:"assets/models/prato.glb", dieta:"sem-lactose", descricao:"Peixe fresco com leite de coco, dendê e farofa de banana. Acompanha arroz e pirão.", dimensao:"Prato 27 cm", imagem:"assets/img/pratos/moqueca-de-peixe.jpg", opcionais:[ { grupo:"Acrescentar", tipo:"checkbox", itens:[ { id:"arroz-extra", nome:"Arroz extra", preco:4 }, { id:"pirao-extra", nome:"Pirão extra", preco:3 }, { id:"farofa-extra", nome:"Farofa extra", preco:4 } ] }, { grupo:"Ponto", tipo:"radio", itens:[ { id:"ponto-ao-molho", nome:"Ao molho", preco:0 }, { id:"ponto-seco", nome:"Mais seco", preco:0 } ] } ] },
  { id:2, cat:"pizzas", nome:"Pizza Margherita", preco:"R$ 42,00", tag:"novo", has3d:false, glb:"assets/models/cheese_board.glb", dieta:"vegetariano", descricao:"Molho de tomate, muçarela de búfala e manjericão fresco. Forno a lenha.", dimensao:"Diâmetro 30 cm", imagem:"assets/img/pratos/pizza-margherita.jpg", opcionais:[ { grupo:"Borda", tipo:"radio", itens:[ { id:"borda-comum", nome:"Borda comum", preco:0 }, { id:"borda-catupiry", nome:"Borda com catupiry", preco:7 }, { id:"borda-cheddar", nome:"Borda cheddar", preco:7 } ] }, { grupo:"Acrescentar", tipo:"checkbox", itens:[ { id:"azeitona", nome:"Azeitona", preco:3 }, { id:"cogumelo", nome:"Cogumelo", preco:4 } ] } ] },
  { id:3, cat:"pratos", nome:"Feijoada Completa", preco:"R$ 52,00", tag:"mais-pedido", has3d:false, glb:"assets/models/steak_sandwich_scaniverse_lidar.glb", dieta:"contem-gluten", descricao:"Feijão preto com carnes suínas, acompanhamentos e farofa.", dimensao:"Prato 27 cm", imagem:"assets/img/pratos/feijoada.jpg" },
  { id:4, cat:"pratos", nome:"Strogonoff de Frango", preco:"R$ 38,00", tag:"", has3d:false, glb:"assets/models/prato.glb", dieta:"sem-lactose", descricao:"Frango ao molho cremoso com batata palha e arroz branco.", dimensao:"Prato 24 cm", imagem:"assets/img/pratos/strogonoff.jpg" },
  { id:5, cat:"destaques", nome:"X-Bacon", preco:"R$ 26,00", tag:"", has3d:true, glb:"assets/models/bacon-strips.glb", dieta:"contem-gluten", descricao:"Carne 150g, queijo prato, bacon crocante e molho especial.", dimensao:"Lanche 14 cm", imagem:"assets/img/pratos/x-bacon.jpg", opcionais:[ { grupo:"Queijo extra", tipo:"checkbox", itens:[ { id:"queijo-extra", nome:"Queijo extra", preco:5 }, { id:"bacon-extra", nome:"Bacon extra", preco:6 } ] }, { grupo:"Batida", tipo:"radio", itens:[ { id:"batida-sim", nome:"Com batida", preco:4 }, { id:"batida-nao", nome:"Sem batida", preco:0 } ] } ] },
  { id:6, cat:"pizzas", nome:"Pizza Calabresa", preco:"R$ 44,00", tag:"", has3d:false, glb:"assets/models/prato.glb", dieta:"contem-gluten", descricao:"Calabresa, cebola e queijo mussarela. Forno a lenha.", dimensao:"Diâmetro 30 cm", imagem:"assets/img/pratos/pizza-calabresa.jpg" },
  { id:7, cat:"destaques", nome:"Pudim de Leite", preco:"R$ 14,00", tag:"", has3d:true, glb:"assets/models/apple-pie.glb", dieta:"vegetariano", descricao:"Pudim clássico com calda de caramelo.", dimensao:"Porção 100 ml", imagem:"assets/img/pratos/pudim-de-leite.jpg", opcionais:[ { grupo:"Calda", tipo:"radio", itens:[ { id:"calda-caramelo", nome:"Calda de caramelo", preco:0 }, { id:"calda-chocolate", nome:"Calda de chocolate", preco:3 } ] }, { grupo:"Acompanhamento", tipo:"checkbox", itens:[ { id:"sorvete", nome:"Sorvete de creme", preco:6 } ] } ] },
  { id:8, cat:"bebidas", nome:"Refrigerante Lata", preco:"R$ 6,00", tag:"", has3d:false, glb:"", dieta:"vegano", descricao:"Lata 350 ml gelada.", dimensao:"Lata 350 ml", imagem:"assets/img/pratos/refrigerante.jpg" },
];

/* ============ NICHOS DE DEMONSTRAÇÃO (?r=burger, ?r=sushi) ============
   Cardápios prontos para feiras e demos presenciais por nicho.
   São usados quando não existem dados do restaurante no Supabase nem no
   localStorage. Cada nicho traz nome/tema próprios (white-label) e cardápio
   próprio, funcionando 100% offline — o Supabase é opcional e, quando há
   dados do restaurante para o slug, eles prevalecem.
*/
const NICHOS_DEMO = {
  burger: {
    slug: "burger",
    tema_arquivo: "burger-ember.css",
    restaurante: {
      nome: "Burgueria & Pizzaria Artesanal",
      descricao: "Burgers smash, pizzas de fermentação natural e cerveja gelada. Veja cada prato em 3D na sua mesa.",
      mesa: "Sua Mesa",
      endereco: "Centro · Rua das Flores, 123",
      enderecoMaps: "Centro, Rua das Flores, 123, São Paulo SP",
      horario: "Ter a Dom · 18h às 00h",
      telefone: "5511999999999"
    },
    pratos: [
      { id:101, cat:"lanches", nome:"X-Smash Burger", preco:"R$ 34,00", tag:"mais-pedido", has3d:false, glb:"assets/models/ham__cheese_sandwich.glb", dieta:"contem-gluten", descricao:"Carne smash 150g, queijo cheddar, cebola crocante e molho da casa.", dimensao:"Lanche 14 cm", imagem:"assets/img/pratos/x-smash-burger.jpg", opcionais:[ { grupo:"Queijo extra", tipo:"checkbox", itens:[ { id:"queijo-extra", nome:"Queijo extra", preco:5 }, { id:"bacon-extra", nome:"Bacon extra", preco:6 } ] } ] },
      { id:102, cat:"lanches", nome:"Burger Trufado", preco:"R$ 42,00", tag:"", has3d:false, glb:"assets/models/prato.glb", dieta:"contem-gluten", descricao:"Carne Angus, maionese de trufas, rúcula e queijo provolone.", dimensao:"Lanche 15 cm", imagem:"assets/img/pratos/burger-trufado.jpg" },
      { id:103, cat:"pizzas", nome:"Pizza Margherita", preco:"R$ 45,00", tag:"novo", has3d:false, glb:"assets/models/cheese_board.glb", dieta:"vegetariano", descricao:"Molho de tomate, muçarela de búfala e manjericão fresco. Forno a lenha.", dimensao:"Diâmetro 30 cm", imagem:"assets/img/pratos/pizza-margherita-burger.jpg" },
      { id:104, cat:"pizzas", nome:"Pizza Calabresa Especial", preco:"R$ 48,00", tag:"", has3d:false, glb:"assets/models/prato.glb", dieta:"contem-gluten", descricao:"Calabresa, cebola e queijo mussarela. Forno a lenha.", dimensao:"Diâmetro 30 cm", imagem:"assets/img/pratos/pizza-calabresa-especial.jpg" },
      { id:105, cat:"lanches", nome:"Batata Rústica com Cheddar", preco:"R$ 18,00", tag:"", has3d:false, glb:"assets/models/prato.glb", dieta:"vegetariano", descricao:"Batatas assadas com molho cheddar e cebolinha.", dimensao:"Porção 250 g", imagem:"assets/img/pratos/batata-rustica.jpg" },
      { id:106, cat:"sobremesas", nome:"Brownie com Sorvete", preco:"R$ 16,00", tag:"", has3d:false, glb:"assets/models/extra_chocolate_marshmallow_cupcake.glb", dieta:"vegetariano", descricao:"Brownie de chocolate meio-amargo com bola de sorvete de creme.", dimensao:"Porção 120 g", imagem:"assets/img/pratos/brownie-sorvete.jpg" },
      { id:107, cat:"bebidas", nome:"Refrigerante Lata", preco:"R$ 6,00", tag:"", has3d:false, glb:"", dieta:"vegano", descricao:"Lata 350 ml gelada.", dimensao:"Lata 350 ml", imagem:"assets/img/pratos/refrigerante-burger.jpg" }
    ]
  },
  sushi: {
    slug: "sushi",
    tema_arquivo: "sushi-obsidian.css",
    restaurante: {
      nome: "Restaurante Japonês",
      descricao: "Combinados, temakis e hot rolls frescos preparados na hora. Veja cada peça em 3D antes de pedir.",
      mesa: "Sua Mesa",
      endereco: "Jardins · Av. Paulista, 1000",
      enderecoMaps: "Jardins, Av. Paulista, 1000, São Paulo SP",
      horario: "Ter a Dom · 12h às 23h",
      telefone: "5511988888888"
    },
    pratos: [
      { id:201, cat:"destaques", nome:"Combinado Sashimi Especial", preco:"R$ 68,00", tag:"mais-pedido", has3d:false, glb:"assets/models/prato.glb", dieta:"sem-lactose", descricao:"Seleção de sashimis de salmão, atum e peixe branco.", dimensao:"Prato 27 cm", imagem:"assets/img/pratos/sashimi.jpg" },
      { id:202, cat:"lanches", nome:"Temaki de Salmão", preco:"R$ 22,00", tag:"", has3d:false, glb:"assets/models/prato.glb", dieta:"sem-lactose", descricao:"Cone de alga nori com arroz, salmão e cream cheese.", dimensao:"1 unidade", imagem:"assets/img/pratos/temaki.jpg" },
      { id:203, cat:"lanches", nome:"Hot Roll Philadelphia", preco:"R$ 28,00", tag:"", has3d:false, glb:"assets/models/prato.glb", dieta:"contem-gluten", descricao:"Salmão, cream cheese e pepino empanados, finalizados com molho unagi.", dimensao:"8 unidades", imagem:"assets/img/pratos/hot-roll.jpg" },
      { id:204, cat:"pratos", nome:"Nigiri Misto", preco:"R$ 34,00", tag:"", has3d:false, glb:"assets/models/prato.glb", dieta:"sem-lactose", descricao:"6 unidades: salmão, atum, peixe branco e camarão.", dimensao:"6 peças", imagem:"assets/img/pratos/nigiri.jpg" },
      { id:205, cat:"lanches", nome:"Harumaki de Legumes", preco:"R$ 18,00", tag:"", has3d:false, glb:"assets/models/prato.glb", dieta:"vegetariano", descricao:"Rolinhos primavera fritos com molho agridoce.", dimensao:"5 unidades", imagem:"assets/img/pratos/harumaki.jpg" },
      { id:206, cat:"sobremesas", nome:"Mochi de Sorvete", preco:"R$ 14,00", tag:"", has3d:false, glb:"assets/models/extra_chocolate_marshmallow_cupcake.glb", dieta:"vegetariano", descricao:"Mochi recheado com sorvete de frutas vermelhas.", dimensao:"2 unidades", imagem:"assets/img/pratos/mochi.jpg" },
      { id:207, cat:"bebidas", nome:"Saquê Gelado", preco:"R$ 22,00", tag:"", has3d:false, glb:"", dieta:"vegano", descricao:"Saquê japonês servido gelado, 180 ml.", dimensao:"180 ml", imagem:"assets/img/pratos/sake-gelado.jpg" }
    ]
  }
};

let RESTAURANTE = { ...RESTAURANTE_PADRAO };
let PRATOS = [...PRATOS_PADRAO];
let pratoSelecionado = null;
let carrinho = [];
let esqueletosAtivos = false;
let mesaSelecionada = "";
let cupomAplicado = null; // { codigo, tipo, valor } tipo: "percentual" | "fixo"

const CHAVE_ADMIN = "petry3d_admin";
let CHAVE_CARRINHO_ATUAL = "petry3d_carrinho_demo";
function definirChaveCarrinho(slug){
  CHAVE_CARRINHO_ATUAL = "petry3d_carrinho_"+(slug||"demo");
}
function chaveCarrinho(){ return CHAVE_CARRINHO_ATUAL; }
const CHAVE_PEDIDOS = "petry3d_pedidos";
const CHAVE_FAVORITOS = "petry3d_favoritos";
const CHAVE_AVALIACOES = "petry3d_avaliacoes";
let PEDIDOS = [];
let FAVORITOS = new Set();
let AVALIACOES = {}; // { pratoId: [nota1, nota2, ...] }

/* ============ CONFIGURAÇÕES ============ */
const CHAVE_CONFIG = "petry3d_config";
let CONFIG = {
  tema: "escuro",      // "escuro" | "claro"
  idioma: "pt-BR",     // "pt-BR" | "en" | "es"
  modo: "3d",          // "3d" | "2d"
  ar: true,            // true | false
  // Modalidades de pedido (retrocompatível: ausente = todas habilitadas)
  aceitaDelivery: true,
  aceitaRetirada: true,
  aceitaMesa: true,
  aceitaGarcom: true,  // exibe o botão "Chamar Garçom" no modo Mesa
  tempoPreparoEstimado: 30,   // minutos
  horaAbertura: "",           // "HH:MM"
  horaFechamento: "",         // "HH:MM"
  // Taxa de serviço (+10%) no Split Bill da Mesa
  servicoDisponible: true,    // opção "+10% serviço" disponível no painel da comanda
  servicoPadraoAtivo: true,   // já vem ativa por padrão
  // Visibilidade de seções do cardápio público
  mostrarReserva: true,       // exibe/oculta "Reservar mesa"
  mostrarFiltroPreco: true,   // exibe/oculta o filtro de preço
  // Bairros e taxas de entrega (Delivery): [{ nome, taxa }]
  bairros: []
};

/* ============ WHITELABEL — domínios customizados, assinatura e temas ============ */
const WHITELABEL = {
  dominio: null,
  restaurante: null,
  temaLinkEl: null
};
function normalizarHostname(){
  let h = (typeof location !== "undefined" && location.hostname) ? location.hostname : "";
  h = String(h).toLowerCase();
  if(h.startsWith("www.")) h = h.slice(4);
  return h;
}
function ehHostDesenvolvimento(host){
  return !host || host === "localhost" || host === "127.0.0.1"
    || host.endsWith(".github.io") || host.endsWith(".netlify.app") || host.endsWith(".vercel.app");
}
// Resolve o restaurante pelo domínio customizado (dominio_customizado) da requisição.
// Retorna o registro do restaurante ou null quando não houver domínio customizado válido.
async function resolverPorHostname(){
  const dominio = normalizarHostname();
  WHITELABEL.dominio = dominio;
  if(ehHostDesenvolvimento(dominio)) return null;
  if(typeof window.supabaseClient !== "undefined" && window.supabaseClient.disponivel()){
    try{
      const sb = window.supabaseClient.cliente();
      const { data, error } = await sb
        .from("restaurante")
        .select("*")
        .eq("dominio_customizado", dominio)
        .single();
      if(error || !data) return null;
      WHITELABEL.restaurante = data;
      return data;
    }catch(e){
      const msg = String(e.message||"");
      // Falhas 400/406 do Supabase (ex: IP como dominio_customizado, configuracao
      // nao retorna objeto unico) caem silenciosamente no modo demo/fallback local.
      if(msg.includes("400")||msg.includes("406")){ return null; }
      console.warn("[Whitelabel] resolverPorHostname falhou:", e.message);
    }
  }
  return null;
}
// Copia os campos do registro do restaurante (incluindo whitelabel) para o estado global.
function preencherRestauranteDoRegistro(dados){
  if(!dados) return;
  RESTAURANTE.id = dados.id || RESTAURANTE.id;
  RESTAURANTE.slug = dados.slug || RESTAURANTE.slug;
  RESTAURANTE.nome = dados.nome || RESTAURANTE.nome;
  RESTAURANTE.descricao = dados.descricao || RESTAURANTE.descricao;
  RESTAURANTE.mesa = dados.mesa || RESTAURANTE.mesa;
  RESTAURANTE.endereco = dados.endereco || RESTAURANTE.endereco;
  RESTAURANTE.enderecoMaps = dados.enderecoMaps || RESTAURANTE.enderecoMaps;
  RESTAURANTE.horario = dados.horario || RESTAURANTE.horario;
  RESTAURANTE.telefone = dados.telefone || RESTAURANTE.telefone;
  RESTAURANTE.pix = dados.pix || RESTAURANTE.pix;
  RESTAURANTE.ativo = dados.ativo !== false;
  RESTAURANTE.owner_id = dados.owner_id || null;
  // White-label
  RESTAURANTE.dominio_customizado = dados.dominio_customizado || null;
  RESTAURANTE.status_assinatura = dados.status_assinatura || "trial";
  RESTAURANTE.data_vencimento = dados.data_vencimento || null;
  RESTAURANTE.tema_arquivo = dados.tema_arquivo || null;
  RESTAURANTE.tema_config = typeof dados.tema_config === "string"
    ? JSON.parse(dados.tema_config || "{}")
    : (dados.tema_config || {});
  if(Array.isArray(dados.pratos) && dados.pratos.length) {
    PRATOS = dados.pratos.map(p => {
      const padrao = PRATOS_PADRAO.find(x => x.id === p.id);
      if(!padrao) return p;
      return { ...padrao, ...p, imagem: p.imagem || padrao.imagem };
    });
  }
}

/* ============ SANITIZAÇÃO (previne XSS) ============ */
function escapeHtml(texto){
  if(texto == null) return "";
  const div = document.createElement("div");
  div.textContent = String(texto);
  return div.innerHTML;
}
function ehDataUrlImagem(valor){
  return typeof valor === "string" && valor.startsWith("data:image/") && valor.includes(";base64,");
}

const TRADUCOES = {
  "pt-BR": {
    "nome-restaurante": "Petry",
    "desc-restaurante": "Experiência gastronômica premium. Veja cada prato em três dimensões na sua mesa, com realidade aumentada — sem instalar nada.",
    "tag-premium": "Cardápio Digital 3D",
    "ar-hint": "📱 Toque no prato e aponte o celular para a mesa",
    "carrinho": "Carrinho",
    "historico": "Histórico",
    "todos": "Todos",
    "destaques": "Destaques",
    "pratos": "Pratos",
    "lanches": "Lanches",
    "pizzas": "Pizzas",
    "sobremesas": "Sobremesas",
    "bebidas": "Bebidas",
    "filtro-maximo-30": "Até R$ 30",
    "filtro-30-60": "R$ 30–60",
    "filtro-acima-60": "Acima de R$ 60",
    "ordenacao-barato": "Mais barato",
    "ordenacao-caro": "Mais caro",
    "ordenacao-padrao": "Padrão",
    "endereco": "Cabo Frio · Rua da Abobrinha, 7",
    "horario": "Aberto 24h / 7 dias",
    "telefone": "(22) 99999-9999",
    "passo-01-titulo": "Escolha o prato",
    "passo-01-texto": "Navegue pelo cardápio, confira preços, dimensões e detalhes de cada item.",
    "passo-02-titulo": "Veja em 3D na mesa",
    "passo-02-texto": "Toque em 'Ver em 3D' e aponte o celular para a mesa com realidade aumentada.",
    "passo-03-titulo": "Feche o pedido",
    "passo-03-texto": "Monte seu carrinho, informe a mesa e copie o resumo para enviar ao restaurante.",
    "sem-pratos": "Nenhum prato encontrado.",
    "sem-pratos-sub": "Ajuste os filtros ou volte mais tarde.",
    "indisponivel": "Indisponível",
    "esgotado-hoje": "Esgotado hoje",
    "sem-3d": "Sem 3D",
    "modo-2d": "Modo 2D",
    "ver-3d": "Ver em 3D",
    "detalhes": "Detalhes",
    "adicionar": "Adicionar",
    "seu-pedido": "Seu Pedido",
    "subtotal": "Subtotal",
    "desconto": "Desconto",
    "mesa": "Mesa",
    "total": "Total:",
    "numero-mesa": "Número da mesa",
    "observacoes": "Observações (opcional)",
    "cupom": "Cupom de desconto",
    "aplicar": "Aplicar",
    "resumo-pedido": "Resumo do Pedido",
    "limpar-carrinho": "Limpar carrinho",
    "copiar-codigo": "Copiar código Pix",
    "pagamento-realizado": "Pagamento realizado",
    "configuracoes": "Configurações",
    "fechar": "Fechar",
    "mesa-texto": "Sua Mesa",
    "label-mesa": "Mesa",
    "carrinho-label": "Carrinho",
    "historico-label": "Histórico",
    "placeholder-busca": "Buscar prato…",
    "label-categorias": "Categorias",
    "label-preco": "Preço",
    "label-ordenar": "Ordenar",
    "filtro-todos-precos": "Todos os preços",
    "secao-destaques": "Destaques",
    "secao-pratos": "Pratos",
    "secao-lanches": "Lanches",
    "secao-pizzas": "Pizzas",
    "secao-sobremesas": "Sobremesas",
    "secao-bebidas": "Bebidas",
    "carregando-3d": "Carregando modelo 3D…",
    "instrucao-glb": "O modelo 3D fica em assets/models/prato.glb (ajuste o caminho em core.js/admin.html se necessário).",
    "erro-carregar-3d": "Não foi possível carregar o modelo 3D.",
    "modelo-indisponivel": "Modelo indisponível",
    "ver-na-mesa": "Ver na minha mesa",
    "label-endereco": "Endereço",
    "link-endereco": "Abrir no Google Maps",
    "label-horario": "Horário",
    "label-telefone": "Telefone",
    "link-ligar": "Ligar para o restaurante",
    "label-quantidade": "Quantidade",
    "btn-fechar-modal-texto": "Não, obrigado",
    "btn-add-carrinho": "Adicionar ao carrinho",
    "carrinho-vazio-texto": "Seu carrinho está vazio",
    "carrinho-vazio-sub": "Adicione pratos para começar seu pedido",
    "resumo-total-label": "Total:",
    "label-numero-mesa": "Número da mesa",
    "placeholder-mesa": "Ex: 4",
    "label-observacoes": "Observações (opcional)",
    "placeholder-obs": "Ex: sem cebola, ponto ao molho…",
    "btn-pdf-pedido": "Imprimir / Gerar PDF",
    "termo-titulo": "Proposta / Termo do Pedido",
    "termo-intro": "Ao concluir este pedido, você concorda com as seguintes condições:",
    "termo-item-1": "O valor total será pago via Pix (QR Code gerado após a confirmação).",
    "termo-item-2": "Informe o número da mesa corretamente para atendimento no salão.",
    "termo-item-3": "Observações (ex: ponto da carne, sem cebola) serão repassadas à cozinha.",
    "termo-item-4": "Após o pagamento, aguarde a confirmação do restaurante na sua mesa.",
    "termo-item-5": "Em caso de dúvidas, entre em contato com o restaurante pelo telefone.",
    "termo-destaque-titulo": "Petry — Cardápio Digital 3D",
    "termo-endereco": "Cabo Frio · Rua da Abobrinha, 7 · Aberto 24h / 7 dias",
    "btn-fechar-proposta": "Concordo e continuo",
    "config-label-aparencia": "Aparência",
    "config-nome-tema-claro": "Tema claro",
    "config-desc-tema-claro": "Alternar entre claro e escuro",
    "config-label-idioma": "Idioma",
    "config-nome-idioma": "Idioma do menu",
    "config-desc-idioma": "Português, Inglês ou Espanhol",
    "config-label-visualizacao": "Visualização",
    "config-nome-modo": "Modo 3D / 2D",
    "config-desc-modo": "Ver pratos em 3D ou apenas fotos 2D",
    "config-label-ar": "Realidade Aumentada",
    "config-nome-ar": "AR no celular",
    "config-desc-ar": "Ativar visualização AR via model-viewer",
    "footer-brand": "Petry 3D © 2026 · Cardápio Digital Premium ·",
    "qtd-menos": "−",
    "qtd-mais": "+",
    "btn-surpresa": "Surpreenda-me",
    "tag-exclusivo": "Exclusivo",
    "tag-mais-pedido": "Mais pedido",
    "tag-novo": "Novo",
    "chef-escolha": "Escolha do Chef",
    "dieta-vegetariano": "Vegetariano",
    "dieta-vegano": "Vegano",
    "dieta-sem-lactose": "Sem lactose",
    "dieta-sem-gluten": "Sem glúten",
    "dieta-contem-gluten": "Contém glúten",
    "toast-adicionado": "adicionado ao carrinho",
    "cupom-informe-codigo": "Informe um código de cupom",
    "cupom-invalido": "Cupom inválido",
    "cupom-expirado": "Cupom expirado ou inativo",
    "cupom-aplicado": "Cupom aplicado:",
    "cupom-toast": "Cupom aplicado",
    "historico-vazio-titulo": "Nenhum pedido ainda",
    "historico-vazio-sub": "Seus pedidos concluídos aparecem aqui.",
    "status-recebido": "Recebido",
    "status-preparando": "Preparando",
    "status-pronto": "Pronto",
    "status-entregue": "Entregue",
    "avaliacao-obrigado": "Obrigado pela sua avaliação!",
    "btn-pedir-novamente": "Pedir Novamente",
    "toast-erro-imagem": "Não foi possível ler a imagem.",
    "toast-prato-nao-encontrado": "Prato não encontrado",
    "toast-link-copiado": "Link do prato copiado",
    "toast-erro-compartilhar": "Não foi possível compartilhar",
    "cupom-removido": "Cupom removido",
    "toast-erro-ar": "Não foi possível iniciar a AR.",
    "toast-modelo-nao-disponivel": "Modelo 3D deste prato ainda não disponível",
    "toast-modo-2d-ativo": "Modo 2D ativo — use Detalhes para ver o prato",
    "toast-sorteio-nenhum": "Nenhum prato disponível para sortear.",
    "toast-carrinho-atualizado": "Carrinho atualizado",
    "toast-prato-indisponivel": "Este prato está indisponível no momento",
    "toast-prato-esgotado": "Este prato está esgotado hoje.",
    "toast-informe-mesa": "Informe o número da mesa",
    "toast-mesa-definida": "Mesa definida",
    "toast-resumo-copiado": "Resumo copiado. Abra o Pix para pagar.",
    "toast-resumo-pronto": "Resumo pronto. Copie e envie ao restaurante.",
    "toast-carrinho-ja-vazio": "Carrinho já está vazio",
    "toast-carrinho-limpo": "Carrinho limpo",
    "toast-carrinho-vazio": "Carrinho vazio",
    "toast-tel-nao-cadastrado": "Telefone do restaurante não cadastrado",
    "toast-pix-copiado": "Código Pix copiado",
    "toast-pagamento-recebido": "Pagamento recebido com comprovante. Confira seu app bancário.",
    "toast-pedido-confirmado": "Pedido confirmado! Avalie os pratos abaixo.",
    "toast-comprovante-enviado": "Comprovante enviado ao restaurante.",
    "toast-historico-limpo": "Histórico limpo",
    "toast-pdf-gerado": "PDF do pedido gerado",
    "toast-pdf-erro": "Erro ao gerar PDF",
    "toast-comanda-gerada": "Comanda de cozinha gerada",
    "toast-comanda-erro": "Erro ao gerar comanda de cozinha",
    "toast-reserva-confirmada": "Reserva confirmada",
    "label-forma-pagamento": "Forma de pagamento",
    "pagamento-pix": "Pix",
    "pagamento-cartao": "Cartão",
    "pagamento-dinheiro": "Dinheiro",
    // Modalidades
    "modalidade-delivery": "Delivery",
    "modalidade-retirada": "Retirada no Balcão",
    "modalidade-mesa": "Consumo na Mesa",
    "label-modalidade": "Modalidade",
    "label-endereco-entrega": "Endereço de entrega",
    "label-bairro": "Bairro",
    "label-taxa-entrega": "Taxa de entrega",
    "label-horario-agendamento": "Horário de agendamento",
    "label-numero-mesa-salao": "Número da mesa no salão",
    // Novos status
    "status-pendente": "Pendente",
    "status-preparando": "Preparando",
    "status-pronto": "Pronto",
    "status-entregue-retirado": "Entregue / Retirado",
    "status-cancelado": "Cancelado",
    // Toasts validação checkout
    "toast-informe-endereco": "Informe o endereço de entrega",
    "toast-informe-bairro": "Informe o bairro",
    "toast-informe-horario": "Informe o horário de agendamento",
    "btn-chamar-garcom": "Chamar Garçom",
    "garcom-chamado": "Garçom chamado para a mesa",
    "toast-informe-mesa": "Informe o número da mesa",
    // Config admin modalidades
    "config-modalidades": "Modalidades de pedido",
    "config-aceita-delivery": "Aceitar Delivery",
    "config-aceita-retirada": "Aceitar Retirada no Balcão",
    "config-aceita-mesa": "Aceitar Consumo na Mesa",
    "config-tempo-preparo": "Tempo de preparo estimado (min)",
    "config-hora-abertura": "Horário de abertura",
    "config-hora-fechamento": "Horário de fechamento",
    // Avaliações pós-venda / NPS e prova social
    "nps-titulo": "Quanto você recomendaria o {nome}?",
    "nps-sub": "Sua nota ajuda outros clientes a conhecer o {nome}.",
    "nps-estrelas-label": "Nota de 1 a 5",
    "nps-comentario-label": "Comentário (opcional)",
    "btn-enviar-avaliacao": "Enviar Avaliação",
    "btn-pular-avaliacao": "Pular",
    "nps-enviando": "Enviando...",
    "nps-sucesso-titulo": "Obrigado pela sua avaliação!",
    "nps-sucesso-texto": "Ajude outros clientes a nos encontrar:",
    "btn-compartilhar-whatsapp": "Compartilhar no WhatsApp",
    "btn-fechar-sucesso": "Fechar",
    "vitrine-titulo": "Avaliações de Clientes",
    "vitrine-media": "Média",
    "vitrine-avaliacoes": "avaliações",
    "vitrine-sem-depoimentos": "Ainda não há depoimentos publicados."
  },
  "en": {
    "nome-restaurante": "Petry",
    "desc-restaurante": "Premium dining experience. View every dish in 3D on your table, with augmented reality — no installation needed.",
    "tag-premium": "Digital Menu 3D",
    "ar-hint": "📱 Tap a dish and point your phone at the table",
    "carrinho": "Cart",
    "historico": "History",
    "todos": "All",
    "destaques": "Highlights",
    "pratos": "Dishes",
    "lanches": "Snacks",
    "pizzas": "Pizzas",
    "sobremesas": "Desserts",
    "bebidas": "Drinks",
    "filtro-maximo-30": "Up to R$ 30",
    "filtro-30-60": "R$ 30–60",
    "filtro-acima-60": "Above R$ 60",
    "ordenacao-barato": "Cheapest",
    "ordenacao-caro": "Most expensive",
    "ordenacao-padrao": "Default",
    "endereco": "Cabo Frio · Rua da Abobrinha, 7",
    "horario": "Open 24h / 7 days",
    "telefone": "(22) 99999-9999",
    "passo-01-titulo": "Choose a dish",
    "passo-01-texto": "Browse the menu, check prices, dimensions and details of each item.",
    "passo-02-titulo": "View in 3D on the table",
    "passo-02-texto": "Tap 'View in 3D' and point your phone at the table with augmented reality.",
    "passo-03-titulo": "Close the order",
    "passo-03-texto": "Build your cart, enter the table number and copy the summary to send to the restaurant.",
    "sem-pratos": "No dishes found.",
    "sem-pratos-sub": "Adjust filters or come back later.",
    "indisponivel": "Unavailable",
    "sem-3d": "No 3D",
    "modo-2d": "2D mode",
    "ver-3d": "View in 3D",
    "detalhes": "Details",
    "adicionar": "Add",
    "seu-pedido": "Your Order",
    "subtotal": "Subtotal",
    "desconto": "Discount",
    "mesa": "Table",
    "total": "Total:",
    "numero-mesa": "Table number",
    "observacoes": "Notes (optional)",
    "cupom": "Discount coupon",
    "aplicar": "Apply",
    "resumo-pedido": "Order Summary",
    "limpar-carrinho": "Clear cart",
    "copiar-codigo": "Copy Pix code",
    "pagamento-realizado": "Payment made",
    "configuracoes": "Settings",
    "fechar": "Close",
    "mesa-texto": "Your Table",
    "label-mesa": "Table",
    "carrinho-label": "Cart",
    "historico-label": "History",
    "placeholder-busca": "Search dish…",
    "label-categorias": "Categories",
    "label-preco": "Price",
    "label-ordenar": "Sort",
    "filtro-todos-precos": "All prices",
    "secao-destaques": "Highlights",
    "secao-pratos": "Dishes",
    "secao-lanches": "Snacks",
    "secao-pizzas": "Pizzas",
    "secao-sobremesas": "Desserts",
    "secao-bebidas": "Drinks",
    "carregando-3d": "Loading 3D model…",
    "instrucao-glb": "Place the prato.glb file in the assets/models/ folder.",
    "erro-carregar-3d": "Could not load 3D model.",
    "modelo-indisponivel": "Model unavailable",
    "ver-na-mesa": "View on my table",
    "label-endereco": "Address",
    "link-endereco": "Open in Google Maps",
    "label-horario": "Hours",
    "label-telefone": "Phone",
    "link-ligar": "Call the restaurant",
    "label-quantidade": "Quantity",
    "btn-fechar-modal-texto": "No, thank you",
    "btn-add-carrinho": "Add to cart",
    "carrinho-vazio-texto": "Your cart is empty",
    "carrinho-vazio-sub": "Add dishes to start your order",
    "resumo-total-label": "Total:",
    "label-numero-mesa": "Table number",
    "placeholder-mesa": "Ex: 4",
    "label-observacoes": "Notes (optional)",
    "placeholder-obs": "Ex: no onions, rare…",
    "btn-pdf-pedido": "Print / Generate PDF",
    "termo-titulo": "Proposal / Order Terms",
    "termo-intro": "By completing this order, you agree to the following terms:",
    "termo-item-1": "The total amount will be paid via Pix (QR Code generated after confirmation).",
    "termo-item-2": "Enter the table number correctly for service in the dining room.",
    "termo-item-3": "Notes (ex: meat doneness, no onions) will be passed to the kitchen.",
    "termo-item-4": "After payment, wait for the restaurant's confirmation at your table.",
    "termo-item-5": "If you have questions, contact the restaurant by phone.",
    "termo-destaque-titulo": "Petry — Digital Menu 3D",
    "termo-endereco": "Cabo Frio · Rua da Abobrinha, 7 · Open 24h / 7 days",
    "btn-fechar-proposta": "I agree and continue",
    "config-label-aparencia": "Appearance",
    "config-nome-tema-claro": "Light mode",
    "config-desc-tema-claro": "Switch between dark and light",
    "config-label-idioma": "Language",
    "config-nome-idioma": "Menu language",
    "config-desc-idioma": "Portuguese, English or Spanish",
    "config-label-visualizacao": "Visualization",
    "config-nome-modo": "3D / 2D mode",
    "config-desc-modo": "View dishes in 3D or 2D photos only",
    "config-label-ar": "Augmented Reality",
    "config-nome-ar": "AR on mobile",
    "config-desc-ar": "Enable AR viewing via model-viewer",
    "footer-brand": "Petry 3D © 2026 · Digital Menu Premium ·",
    "qtd-menos": "−",
    "qtd-mais": "+",
    "btn-surpresa": "Surprise me",
    "tag-exclusivo": "Exclusive",
    "tag-mais-pedido": "Most ordered",
    "tag-novo": "New",
    "chef-escolha": "Chef's Choice",
    "dieta-vegetariano": "Vegetarian",
    "dieta-vegano": "Vegan",
    "dieta-sem-lactose": "Lactose-free",
    "dieta-sem-gluten": "Gluten-free",
    "dieta-contem-gluten": "Contains gluten",
    "toast-adicionado": "added to cart",
    "cupom-informe-codigo": "Enter a coupon code",
    "cupom-invalido": "Invalid coupon",
    "cupom-expirado": "Coupon expired or inactive",
    "cupom-aplicado": "Coupon applied:",
    "cupom-toast": "Coupon applied",
    "historico-vazio-titulo": "No orders yet",
    "historico-vazio-sub": "Your completed orders appear here.",
    "status-recebido": "Received",
    "status-preparando": "Preparing",
    "status-pronto": "Ready",
    "status-entregue": "Delivered",
    "avaliacao-obrigado": "Thank you for your review!",
    "btn-pedir-novamente": "Order Again",
    "toast-erro-imagem": "Could not read image.",
    "toast-prato-nao-encontrado": "Dish not found",
    "toast-link-copiado": "Dish link copied",
    "toast-erro-compartilhar": "Could not share",
    "cupom-removido": "Coupon removed",
    "toast-erro-ar": "Could not start AR.",
    "toast-modelo-nao-disponivel": "3D model of this dish not yet available",
    "toast-modo-2d-ativo": "2D mode active — use Details to view the dish",
    "toast-sorteio-nenhum": "No dish available to draw.",
    "toast-carrinho-atualizado": "Cart updated",
    "toast-prato-indisponivel": "This dish is unavailable at the moment",
    "toast-prato-esgotado": "This dish is sold out today.",
    "toast-informe-mesa": "Enter the table number",
    "toast-mesa-definida": "Table set",
    "toast-resumo-copiado": "Summary copied. Open Pix to pay.",
    "toast-resumo-pronto": "Summary ready. Copy and send to the restaurant.",
    "toast-carrinho-ja-vazio": "Cart is already empty",
    "toast-carrinho-limpo": "Cart cleared",
    "toast-carrinho-vazio": "Cart empty",
    "toast-tel-nao-cadastrado": "Restaurant phone not registered",
    "toast-pix-copiado": "Pix code copied",
    "toast-pagamento-recebido": "Payment received with receipt. Check your banking app.",
    "toast-pedido-confirmado": "Order confirmed! Rate the dishes below.",
    "toast-comprovante-enviado": "Receipt sent to the restaurant.",
    "toast-historico-limpo": "History cleared",
    "toast-pdf-gerado": "Order PDF generated",
    "toast-pdf-erro": "Error generating PDF",
    "toast-comanda-gerada": "Kitchen order generated",
    "toast-comanda-erro": "Error generating kitchen order",
    "toast-ar-requer-https": "AR requires HTTPS. Publish on GitHub Pages/Netlify/Vercel.",
    "toast-reserva-confirmada": "Reservation confirmed",
    "modalidade-delivery": "Delivery",
    "modalidade-retirada": "Curbside Pickup",
    "modalidade-mesa": "Dine-in",
    "label-modalidade": "Order Type",
    "label-endereco-entrega": "Delivery Address",
    "label-bairro": "Neighborhood",
    "label-taxa-entrega": "Delivery Fee",
    "label-horario-agendamento": "Scheduled Time",
    "label-numero-mesa-salao": "Table Number",
    "status-pendente": "Pending",
    "status-preparando": "Preparing",
    "status-pronto": "Ready",
    "status-entregue-retirado": "Delivered / Picked Up",
    "status-cancelado": "Cancelled",
    "toast-informe-endereco": "Enter delivery address",
    "toast-informe-bairro": "Enter neighborhood",
    "toast-informe-horario": "Enter scheduled time",
    "btn-chamar-garcom": "Call Waiter",
    "garcom-chamado": "Waiter called for table",
    "toast-informe-mesa": "Enter table number",
    "config-modalidades": "Order Modalities",
    "config-aceita-delivery": "Accept Delivery",
    "config-aceita-retirada": "Accept Curbside Pickup",
    "config-aceita-mesa": "Accept Dine-in",
    "config-tempo-preparo": "Estimated Prep Time (min)",
    "config-hora-abertura": "Opening Time",
    "config-hora-fechamento": "Closing Time",
    // Post-sale reviews / NPS and social proof
    "nps-titulo": "How likely would you recommend {nome}?",
    "nps-sub": "Your rating helps other customers discover {nome}.",
    "nps-estrelas-label": "Rating from 1 to 5",
    "nps-comentario-label": "Comment (optional)",
    "btn-enviar-avaliacao": "Send Review",
    "btn-pular-avaliacao": "Skip",
    "nps-enviando": "Sending...",
    "nps-sucesso-titulo": "Thank you for your review!",
    "nps-sucesso-texto": "Help other customers find us:",
    "btn-compartilhar-whatsapp": "Share on WhatsApp",
    "btn-fechar-sucesso": "Close",
    "vitrine-titulo": "Customer Reviews",
    "vitrine-media": "Average",
    "vitrine-avaliacoes": "reviews",
    "vitrine-sem-depoimentos": "No reviews published yet."
  },
  "es": {
    "nome-restaurante": "Petry",
    "desc-restaurante": "Experiencia gastronómica premium. Vea cada plato en tres dimensiones en su mesa, con realidad aumentada — sin instalar nada.",
    "tag-premium": "Menú Digital 3D",
    "ar-hint": "📱 Toque el plato y apunte su celular a la mesa",
    "carrinho": "Carrito",
    "historico": "Historial",
    "todos": "Todos",
    "destaques": "Destacados",
    "pratos": "Platos",
    "lanches": "Bocadillos",
    "pizzas": "Pizzas",
    "sobremesas": "Postres",
    "bebidas": "Bebidas",
    "filtro-maximo-30": "Hasta R$ 30",
    "filtro-30-60": "R$ 30–60",
    "filtro-acima-60": "Más de R$ 60",
    "ordenacao-barato": "Más barato",
    "ordenacao-caro": "Más caro",
    "ordenacao-padrao": "Predeterminado",
    "endereco": "Cabo Frio · Rua da Abobrinha, 7",
    "horario": "Abierto 24h / 7 días",
    "telefone": "(22) 99999-9999",
    "passo-01-titulo": "Elige el plato",
    "passo-01-texto": "Navega por el menú, consulta precios, dimensiones y detalles de cada artículo.",
    "passo-02-titulo": "Véase en 3D en la mesa",
    "passo-02-texto": "Toca 'Ver en 3D' y apunta tu celular a la mesa con realidad aumentada.",
    "passo-03-titulo": "Cierra el pedido",
    "passo-03-texto": "Arma tu carrito, indica el número de mesa y copia el resumen para enviarlo al restaurante.",
    "sem-pratos": "No se encontraron platos.",
    "sem-pratos-sub": "Ajuste los filtros o vuelva más tarde.",
    "indisponivel": "No disponible",
    "sem-3d": "Sin 3D",
    "modo-2d": "Modo 2D",
    "ver-3d": "Ver en 3D",
    "detalhes": "Detalles",
    "adicionar": "Agregar",
    "seu-pedido": "Tu Pedido",
    "subtotal": "Subtotal",
    "desconto": "Descuento",
    "mesa": "Mesa",
    "total": "Total:",
    "numero-mesa": "Número de mesa",
    "observacoes": "Notas (opcional)",
    "cupom": "Cupón de descuento",
    "aplicar": "Aplicar",
    "resumo-pedido": "Resumen del Pedido",
    "limpar-carrinho": "Limpiar carrito",
    "copiar-codigo": "Copiar código Pix",
    "pagamento-realizado": "Pago completado",
    "configuracoes": "Configuración",
    "fechar": "Cerrar",
    "mesa-texto": "Su Mesa",
    "label-mesa": "Mesa",
    "carrinho-label": "Carrito",
    "historico-label": "Historial",
    "placeholder-busca": "Buscar plato…",
    "label-categorias": "Categorías",
    "label-preco": "Precio",
    "label-ordenar": "Ordenar",
    "filtro-todos-precos": "Todos los precios",
    "secao-destaques": "Destacados",
    "secao-pratos": "Platos",
    "secao-lanches": "Bocadillos",
    "secao-pizzas": "Pizzas",
    "secao-sobremesas": "Postres",
    "secao-bebidas": "Bebidas",
    "carregando-3d": "Cargando modelo 3D…",
    "instrucao-glb": "Coloque el archivo prato.glb en la carpeta assets/models/.",
    "erro-carregar-3d": "No se pudo cargar el modelo 3D.",
    "modelo-indisponivel": "Modelo no disponible",
    "ver-na-mesa": "Ver en mi mesa",
    "label-endereco": "Dirección",
    "link-endereco": "Abrir en Google Maps",
    "label-horario": "Horario",
    "label-telefone": "Teléfono",
    "link-ligar": "Llamar al restaurante",
    "label-quantidade": "Cantidad",
    "btn-fechar-modal-texto": "No, gracias",
    "btn-add-carrinho": "Agregar al carrito",
    "carrinho-vazio-texto": "Tu carrito está vacío",
    "carrinho-vazio-sub": "Agrega platos para comenzar tu pedido",
    "resumo-total-label": "Total:",
    "label-numero-mesa": "Número de mesa",
    "placeholder-mesa": "Ex: 4",
    "label-observacoes": "Notas (opcional)",
    "placeholder-obs": "Ex: sin cebolla, punto de cocción…",
    "btn-pdf-pedido": "Imprimir / Generar PDF",
    "termo-titulo": "Propuesta / Términos del Pedido",
    "termo-intro": "Al concluir este pedido, aceptas las siguientes condiciones:",
    "termo-item-1": "El monto total se pagará mediante Pix (código QR generado tras la confirmación).",
    "termo-item-2": "Indique correctamente el número de mesa para la atención en el salón.",
    "termo-item-3": "Las observaciones (ex: punto de la carne, sin cebola) se pasarán a la cocina.",
    "termo-item-4": "Después del pago, espere la confirmación del restaurante en su mesa.",
    "termo-item-5": "En caso de dudas, contáctese por teléfono con el restaurante.",
    "termo-destaque-titulo": "Petry — Menú Digital 3D",
    "termo-endereco": "Cabo Frio · Rua da Abobrinha, 7 · Abierto 24h / 7 días",
    "btn-fechar-proposta": "Acepto y continuar",
    "config-label-aparencia": "Apariencia",
    "config-nome-tema-claro": "Modo claro",
    "config-desc-tema-claro": "Alternar entre oscuro y claro",
    "config-label-idioma": "Idioma",
    "config-nome-idioma": "Idioma del menú",
    "config-desc-idioma": "Portugués, Inglés o Español",
    "config-label-visualizacao": "Visualización",
    "config-nome-modo": "Modo 3D / 2D",
    "config-desc-modo": "Ver platos en 3D o solo fotos 2D",
    "config-label-ar": "Realidad Aumentada",
    "config-nome-ar": "AR en móvil",
    "config-desc-ar": "Activar visualización AR vía model-viewer",
    "footer-brand": "Petry 3D © 2026 · Menú Digital Premium ·",
    "qtd-menos": "−",
    "qtd-mais": "+",
    "btn-surpresa": "Sorpréndeme",
    "tag-exclusivo": "Exclusivo",
    "tag-mais-pedido": "Más pedido",
    "tag-novo": "Nuevo",
    "chef-escolha": "Elección del Chef",
    "dieta-vegetariano": "Vegetariano",
    "dieta-vegano": "Vegano",
    "dieta-sem-lactose": "Sin lactosa",
    "dieta-sem-gluten": "Sin gluten",
    "dieta-contem-gluten": "Contiene gluten",
    "toast-adicionado": "agregado al carrito",
    "cupom-informe-codigo": "Ingrese un código de cupón",
    "cupom-invalido": "Cupón inválido",
    "cupom-expirado": "Cupón expirado o inactivo",
    "cupom-aplicado": "Cupón aplicado:",
    "cupom-toast": "Cupón aplicado",
    "historico-vazio-titulo": "No hay pedidos aún",
    "historico-vazio-sub": "Sus pedidos completados aparecen aquí.",
    "status-recebido": "Recibido",
    "status-preparando": "Preparando",
    "status-pronto": "Listo",
    "status-entregue": "Entregado",
    "avaliacao-obrigado": "¡Gracias por tu reseña!",
    "btn-pedir-novamente": "Pedir Nuevamente",
    "toast-erro-imagem": "No se pudo leer la imagen.",
    "toast-prato-nao-encontrado": "Plato no encontrado",
    "toast-link-copiado": "Enlace del plato copiado",
    "toast-erro-compartilhar": "No se pudo compartir",
    "cupom-removido": "Cupón eliminado",
    "toast-erro-ar": "No se pudo iniciar la AR.",
    "toast-modelo-nao-disponivel": "El modelo 3D de este plato aún no está disponible",
    "toast-modo-2d-ativo": "Modo 2D activo — use Detalles para ver el plato",
    "toast-sorteio-nenhum": "No hay plato disponible para sortear.",
    "toast-carrinho-atualizado": "Carrito actualizado",
    "toast-prato-indisponivel": "Este plato no está disponible en este momento",
    "toast-prato-esgotado": "Este plato está agotado hoy.",
    "toast-informe-mesa": "Indique el número de mesa",
    "toast-mesa-definida": "Mesa establecida",
    "toast-resumo-copiado": "Resumen copiado. Abra Pix para pagar.",
    "toast-resumo-pronto": "Resumen listo. Copie y envíe al restaurante.",
    "toast-carrinho-ja-vazio": "El carrito ya está vacío",
    "toast-carrinho-limpo": "Carrito limpiado",
    "toast-carrinho-vazio": "Carrito vacío",
    "toast-tel-nao-cadastrado": "Teléfono del restaurante no registrado",
    "toast-pix-copiado": "Código Pix copiado",
    "toast-pagamento-recebido": "Pago recibido con comprobante. Revise su app bancaria.",
    "toast-pedido-confirmado": "¡Pedido confirmado! Califique los platos a continuación.",
    "toast-comprovante-enviado": "Comprobante enviado al restaurante.",
    "toast-historico-limpo": "Historial limpiado",
    "toast-pdf-gerado": "PDF del pedido generado",
    "toast-pdf-erro": "Error al generar PDF",
    "toast-comanda-gerada": "Comanda de cocina generada",
    "toast-comanda-erro": "Error al generar comanda",
    "toast-ar-requer-https": "AR requiere HTTPS. Publique en GitHub Pages/Netlify/Vercel.",
    "toast-reserva-confirmada": "Reserva confirmada",
    "modalidade-delivery": "Delivery",
    "modalidade-retirada": "Recogida en Mostrador",
    "modalidade-mesa": "Consumo en el Local",
    "label-modalidade": "Tipo de Pedido",
    "label-endereco-entrega": "Dirección de Entrega",
    "label-bairro": "Barrio",
    "label-taxa-entrega": "Tarifa de Envío",
    "label-horario-agendamento": "Hora Programada",
    "label-numero-mesa-salao": "Número de Mesa",
    "status-pendente": "Pendiente",
    "status-preparando": "Preparando",
    "status-pronto": "Listo",
    "status-entregue-retirado": "Entregado / Recogido",
    "status-cancelado": "Cancelado",
    "toast-informe-endereco": "Ingrese la dirección de entrega",
    "toast-informe-bairro": "Ingrese el barrio",
    "toast-informe-horario": "Ingrese la hora programada",
    "btn-chamar-garcom": "Llamar Mesero",
    "garcom-chamado": "Mesero llamado para la mesa",
    "toast-informe-mesa": "Ingrese el número de mesa",
    "config-modalidades": "Modalidades de Pedido",
    "config-aceita-delivery": "Aceptar Delivery",
    "config-aceita-retirada": "Aceptar Recogida en Mostrador",
    "config-aceita-mesa": "Aceptar Consumo en el Local",
    "config-tempo-preparo": "Tiempo de Preparo Estimado (min)",
    "config-hora-abertura": "Hora de Apertura",
    "config-hora-fechamento": "Hora de Cierre",
    // Valoraciones post-venta / NPS y prueba social
    "nps-titulo": "¿Cuánto recomendarías {nombre}?",
    "nps-sub": "Tu calificación ayuda a otros clientes a descubrir {nombre}.",
    "nps-estrelas-label": "Calificación de 1 a 5",
    "nps-comentario-label": "Comentario (opcional)",
    "btn-enviar-avaliacao": "Enviar valoración",
    "btn-pular-avaliacao": "Saltar",
    "nps-enviando": "Enviando...",
    "nps-sucesso-titulo": "¡Gracias por tu valoración!",
    "nps-sucesso-texto": "Ayuda a otros clientes a encontrarnos:",
    "btn-compartilhar-whatsapp": "Compartir en WhatsApp",
    "btn-fechar-sucesso": "Cerrar",
    "vitrine-titulo": "Valoraciones de Clientes",
    "vitrine-media": "Promedio",
    "vitrine-avaliacoes": "valoraciones",
    "vitrine-sem-depoimentos": "Aún no hay valoraciones publicadas."
  }
};

/* ============ CARREGAR / SALVAR CONFIG ============ */
function carregarConfig(){
  try{
    const s=localStorage.getItem(CHAVE_CONFIG);
    if(s){ CONFIG=JSON.parse(s); }
  }catch(e){}
  // Aplica tema
  if(CONFIG.tema==="claro") document.body.classList.add("tema-claro");
  // Aplica modo
  if(CONFIG.modo==="2d") document.body.classList.add("modo-2d");
  // Aplica toggle AR
  if(toggleAr) toggleAr.classList.toggle("ativo", CONFIG.ar!==false);
  // Aplica toggle tema
  if(toggleTema) toggleTema.classList.toggle("ativo", CONFIG.tema==="claro");
  // Aplica toggle modo
  if(toggleModo) toggleModo.classList.toggle("ativo", CONFIG.modo==="3d");
  // Aplica modo quiosque
  if(CONFIG.quiosque===true) document.body.classList.add("modo-quiosque");
  if(toggleQuiosque) toggleQuiosque.classList.toggle("ativo", CONFIG.quiosque===true);
  // Aplica idioma select
  if(selectIdioma) selectIdioma.value=CONFIG.idioma;
  // Aplica traduções
  aplicarIdioma(CONFIG.idioma);
}
function salvarConfig(){
  try{ localStorage.setItem(CHAVE_CONFIG, JSON.stringify(CONFIG)); }catch(e){}
}
function aplicarIdioma(idioma){
  const t=TRADUCOES[idioma]||TRADUCOES["pt-BR"];
  // Elementos com id — só aplica em elementos "folha" (sem filhos elementos)
  // para não apagar a estrutura de containers como as secoes (secao-destaques, etc.),
  // cujos titulos ja sao traduzidos pelo loop data-i18n nos h2 filhos.
  // Elementos com id — só aplica em elementos "folha" (sem filhos elementos).
  // nome-restaurante e desc-restaurante são white-label (aplicarConfiguracao)
  // e não devem ser sobrescritos pela tradução genérica.
  Object.keys(t).forEach(key=>{
    if(key==="nome-restaurante"||key==="desc-restaurante") return;
    const el=document.getElementById(key);
    if(el && el.children.length===0) el.textContent=t[key];
  });
  // Filtros/ordenação — traduz opções dos selects (list box)
  document.querySelectorAll(".filtro-select option[data-cat]").forEach(o=>{
    const val=o.dataset.cat;
    if(t[val]) o.textContent=(o.dataset.icon||"")+" "+t[val];
  });
  document.querySelectorAll(".filtro-select option[data-preco]").forEach(f=>{
    const val=f.dataset.preco;
    if(t["filtro-"+val]) f.textContent=t["filtro-"+val];
  });
  document.querySelectorAll(".filtro-select option[data-ordenacao]").forEach(f=>{
    const val=f.dataset.ordenacao;
    if(t["ordenacao-"+val]) f.textContent=t["ordenacao-"+val];
  });
  // Botões específicos
  const btnFinalizar=document.getElementById("btn-finalizar");
  if(btnFinalizar) btnFinalizar.textContent=t["resumo-pedido"];
  const btnLimparCarrinho=document.getElementById("btn-limpar-carrinho");
  if(btnLimparCarrinho) btnLimparCarrinho.textContent=t["limpar-carrinho"];
  const btnCopiaPix=document.getElementById("btn-copia-pix");
  if(btnCopiaPix) btnCopiaPix.textContent=t["copiar-codigo"];
  const btnOkPix=document.getElementById("btn-ok-pix");
  if(btnOkPix) btnOkPix.textContent=t["pagamento-realizado"];
  const btnFecharConfig=document.getElementById("btn-fechar-config");
  if(btnFecharConfig) btnFecharConfig.textContent=t["fechar"];
  // Elementos com data-i18n (textContent) e data-i18n-placeholder (placeholder)
  document.querySelectorAll("[data-i18n]").forEach(el=>{
    const key=el.dataset.i18n;
    let texto=t[key];
    if(!texto) return;
    // White-label: assinatura do rodapé usa o nome do restaurante
    if(key==="footer-brand"){
      texto=texto.replace(/Petry|PETRY/g, RESTAURANTE.nome||"Petry");
    }
    el.textContent=texto;
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>{
    const key=el.dataset.i18nPlaceholder;
    if(t[key]) el.placeholder=t[key];
  });
}

/* ============ FUNÇÕES ============ */
function formatarPreco(n){ return "R$ "+n.toFixed(2).replace(".",","); }
function formatarTelefone(num){ const d=num.replace(/\D/g,""); if(d.length>=13) return `(${d.slice(2,4)}) ${d.slice(4,9)}-${d.slice(9)}`; return num; }
function tr(key){ return (TRADUCOES[CONFIG.idioma]||TRADUCOES["pt-BR"])[key]||key; }
function tagLabel(t,idioma){ const tt=(TRADUCOES[idioma||CONFIG.idioma]||TRADUCOES["pt-BR"]); if(t==="exclusivo")return tt["tag-exclusivo"]||"Exclusivo"; if(t==="mais-pedido")return tt["tag-mais-pedido"]||"Mais pedido"; if(t==="novo")return tt["tag-novo"]||"Novo"; return t; }
function dietaLabel(d,idioma){ const tt=(TRADUCOES[idioma||CONFIG.idioma]||TRADUCOES["pt-BR"]); if(d==="vegetariano")return tt["dieta-vegetariano"]||"Vegetariano"; if(d==="vegano")return tt["dieta-vegano"]||"Vegano"; if(d==="sem-lactose")return tt["dieta-sem-lactose"]||"Sem lactose"; if(d==="sem-gluten")return tt["dieta-sem-gluten"]||"Sem glúten"; if(d==="contem-gluten")return tt["dieta-contem-gluten"]||"Contém glúten"; return d; }

/* ============ BUSCA: normalização NFD + tolerância a digitação ============ */
/** Remove acentos/diacríticos, lowercases e colapsa espaços. */
function normalizarTexto(texto){
  return String(texto||"")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Distância de Levenshtein simplificada (usada para tolerância a digitação). */
function distanciaLevenshtein(a,b){
  const m=a.length, n=b.length;
  if(m===0) return n; if(n===0) return m;
  let prev=[], curr=[];
  for(let j=0;j<=n;j++) prev[j]=j;
  for(let i=1;i<=m;i++){
    curr[0]=i;
    for(let j=1;j<=n;j++){
      curr[j]=a[i-1]===b[j-1] ? prev[j-1] : 1+Math.min(prev[j], curr[j-1], prev[j-1]);
    }
    [prev,curr]=[curr,prev];
  }
  return prev[n];
}

/** Retorna true se o prato corresponde ao termo de busca:
 *  - correspondência exata normalizada (contém), ou
 *  - tolerância a digitação: alguma palavra do nome está dentro de editar-distância <=2 do termo.
 */
function pratoCorrespondeBusca(p, termo){
  if(!termo) return true;
  const t=normalizarTexto(termo);
  const nome=normalizarTexto(p.nome);
  if(nome.includes(t)) return true;
  // Tolerância a digitação: palavra a palavra com distância <= 2 (termo curto) ou <= 3 (termo longo)
  const limite = t.length<=3 ? 1 : t.length<=6 ? 2 : 3;
  const palavras = nome.split(/\s+/);
  for(const palavra of palavras){
    if(distanciaLevenshtein(palavra, t)<=limite) return true;
    if(distanciaLevenshtein(t, palavra)<=limite) return true;
  }
  return false;
}

/* ============ TOAST ============ */
function mostrarToast(texto,tipo="sucesso"){
  const toast=document.getElementById("toast"); const toastTexto=document.getElementById("toast-texto"); const toastIcone=document.getElementById("toast-icone");
  if(!toastTexto||!toastIcone||!toast) return;
  toastTexto.textContent=texto; toastIcone.textContent=tipo==="sucesso"?"✓":"!";
  toast.className="mostrar "+tipo;
  setTimeout(()=>{ toast.className=""; },2500);
}

/* ============ DADOS SALVOS PELO ADMIN (localStorage compartilhado) ============ */
/* ============ ESQUELETOS DE CARREGAMENTO (shimmer premium) ============ */
function mostrarEsqueletos(){
  esqueletosAtivos = true;
  ["destaques","pratos","lanches","pizzas","sobremesas","bebidas"].forEach(id=>{
    const el=document.getElementById("grid-"+id); if(!el) return;
    el.classList.add("carregando");
    el.innerHTML="";
    for(let i=0;i<5;i++){
      const s=document.createElement("div"); s.className="prato-skeleton";
      s.innerHTML=`<div class="sk-img"></div><div class="sk-info"><div class="sk-line nome"></div><div class="sk-line preco"></div><div class="sk-line desc"></div></div><div class="sk-actions"><div class="sk-qtd"></div><div class="sk-add"></div></div>`;
      el.appendChild(s);
    }
    const secao=document.getElementById("secao-"+id); if(secao) secao.style.display="";
  });
}
async function carregarDadosAdmin(slug){
  // Mostra esqueletos imediatamente enquanto os dados viajam
  mostrarEsqueletos();
  // Whitelabel: resolução por domínio customizado quando não há ?r= explícito
  const params = new URLSearchParams(location.search);
  const temParamR = params.has("r");
  let slugEfetivo = slug;
  if(!temParamR && (!slug || slug === "demo")){
    try{
      const match = await resolverPorHostname();
      if(match && match.slug){
        slugEfetivo = match.slug;
        preencherRestauranteDoRegistro(match);
      }
    }catch(e){ console.warn("[Whitelabel] resolverPorHostname falhou:", e.message); }
  }
  // Tenta Supabase primeiro
  if(typeof supabaseClient !== "undefined" && supabaseClient.disponivel()){
    try{
      const dados = await supabaseClient.restaurante.carregar(slugEfetivo);
      if(dados && dados.nome){
        preencherRestauranteDoRegistro(dados);
        // Também grava no localStorage como cache
        try{ localStorage.setItem(CHAVE_ADMIN, JSON.stringify(dados)); }catch(e){}
        // White-label: título/favicon dinâmicos e tema CSS customizado do restaurante
        aplicarTituloEFavicon(dados);
        if(dados.tema_arquivo) injetarTemaCSS(dados.tema_arquivo);
        // Suspensão por assinatura: exibe tela amigável (leitura pública mantida via RLS)
        if(dados.status_assinatura === "suspenso"){
          aplicarSuspensaoOverlay(dados);
        }
        reaplicarEstadoLojaPublica();
        return true;
      }
    }catch(e){ console.warn("[Supabase] carregarDadosAdmin fallback:", e.message); }
  }
  // Padrão por nicho de demonstração (?r=burger, ?r=sushi) — 100% offline.
  // Quando há ?r= explícito para um nicho, ele vence sobre o cache localStorage.
  const nicho = temParamR && NICHOS_DEMO[slugEfetivo];
  if(nicho){
    RESTAURANTE = { ...RESTAURANTE_PADRAO, ...nicho.restaurante, tema_arquivo: nicho.tema_arquivo };
    PRATOS = nicho.pratos.map(p => ({ ...p }));
    aplicarTituloEFavicon(RESTAURANTE);
    if(RESTAURANTE.tema_arquivo) injetarTemaCSS(RESTAURANTE.tema_arquivo);
    reaplicarEstadoLojaPublica();
    return true;
  }

  // Fallback para localStorage (cache do restaurante salvo no admin).
  try{
    const salvo = localStorage.getItem(CHAVE_ADMIN);
    if(!salvo) return false;
    const d = JSON.parse(salvo);
    if(d.id) RESTAURANTE.id = d.id;
    if(d.slug) RESTAURANTE.slug = d.slug;
    if(d.nome) RESTAURANTE.nome = d.nome;
    if(d.descricao) RESTAURANTE.descricao = d.descricao;
    if(d.mesa) RESTAURANTE.mesa = d.mesa;
    if(d.endereco) RESTAURANTE.endereco = d.endereco;
    if(d.enderecoMaps) RESTAURANTE.enderecoMaps = d.enderecoMaps;
    if(d.horario) RESTAURANTE.horario = d.horario;
    if(d.telefone) RESTAURANTE.telefone = d.telefone;
    if(d.pix) RESTAURANTE.pix = d.pix;
    if(d.pixTipo) RESTAURANTE.pixTipo = d.pixTipo;
    if(d.ativo !== undefined) RESTAURANTE.ativo = d.ativo;
    if(d.owner_id) RESTAURANTE.owner_id = d.owner_id;
    if(d.pratos && Array.isArray(d.pratos) && d.pratos.length){
      PRATOS = d.pratos.map(p=>{
        const padrao = PRATOS_PADRAO.find(x => x.id === p.id);
        if(!padrao) return p;
        return { ...padrao, ...p, imagem: p.imagem || padrao.imagem };
      });
    }
    reaplicarEstadoLojaPublica();
    return true;
  }catch(e){
    return false;
  }
}
function aplicarConfiguracao(){
  const nomeEl=document.getElementById("nome-restaurante"); const descEl=document.getElementById("desc-restaurante");
  // Atualiza título da página e meta description para o tenant atual (WhatsApp/redes sociais)
  const nome = RESTAURANTE.nome || "Cardápio 3D";
  const desc = RESTAURANTE.descricao || "";
  document.title = `${nome} — Cardápio Digital 3D`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if(metaDesc) metaDesc.content = desc;
  const ogTitulo = document.querySelector('meta[property="og:title"]');
  if(ogTitulo) ogTitulo.content = nome;
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if(ogDesc) ogDesc.content = desc;
  const ogSite = document.querySelector('meta[property="og:site_name"]');
  if(ogSite) ogSite.content = nome;
  const nomeHeaderEl=document.getElementById("nome-restaurante-header");
  // Na rota padrão (sem ?r=), o logo já exibe o nome; evita duplicação "Petry3D • Petry"
  const temParamR = new URLSearchParams(location.search).has("r");
  if(nomeHeaderEl && !temParamR) nomeHeaderEl.style.display = "none";
  const subtituloHeaderEl=document.getElementById("subtitulo-restaurante-header");
  const mesaEl=document.getElementById("mesa"); const enderecoEl=document.getElementById("info-endereco");
  const horarioEl=document.getElementById("info-horario"); const telefoneEl=document.getElementById("info-telefone");
  const contatoTopo=document.getElementById("contato-topo"); const linkEndereco=document.getElementById("link-endereco"); const linkLigar=document.getElementById("link-ligar");
  if(nomeEl) nomeEl.textContent=RESTAURANTE.nome;
  if(descEl) descEl.textContent=RESTAURANTE.descricao;
  if(nomeHeaderEl) nomeHeaderEl.textContent=RESTAURANTE.nome;
  if(subtituloHeaderEl) subtituloHeaderEl.textContent=RESTAURANTE.descricao;
  const entradaLogoEl=document.getElementById("entrada-logo");
  if(entradaLogoEl){
    // Atualiza apenas o nó de texto do nome, preservando a estrutura "NOME<span>3D</span>"
    // do HTML original. Evita duplicar o span "3D" e evita colisão "PETRY3D".
    let nomeNode = entradaLogoEl.firstChild;
    if(!nomeNode || nomeNode.nodeType !== Node.TEXT_NODE){
      nomeNode = document.createTextNode("");
      entradaLogoEl.insertBefore(nomeNode, entradaLogoEl.firstChild);
    }
    nomeNode.textContent = RESTAURANTE.nome || "Cardápio 3D";
    let span3D = entradaLogoEl.querySelector("span");
    if(!span3D){
      span3D = document.createElement("span");
      span3D.textContent = "3D";
      entradaLogoEl.appendChild(span3D);
    }
    span3D.textContent = "3D";
  }
  // Logo do header: preserva a estrutura "NOME<span>3D</span>" e white-label com RESTAURANTE.nome
  const logoHeaderEl=document.getElementById("logo-header");
  if(logoHeaderEl){
    let nomeNode = logoHeaderEl.firstChild;
    if(!nomeNode || nomeNode.nodeType !== Node.TEXT_NODE){
      nomeNode = document.createTextNode("");
      logoHeaderEl.insertBefore(nomeNode, logoHeaderEl.firstChild);
    }
    nomeNode.textContent = RESTAURANTE.nome || "Cardápio 3D";
    let logoSpan3D = logoHeaderEl.querySelector("span");
    if(!logoSpan3D){
      logoSpan3D = document.createElement("span");
      logoSpan3D.textContent = "3D";
      logoHeaderEl.appendChild(logoSpan3D);
    }
    logoSpan3D.textContent = "3D";
  }
  if(mesaEl) mesaEl.textContent=RESTAURANTE.mesa;
  if(enderecoEl) enderecoEl.textContent=RESTAURANTE.endereco;
  if(horarioEl) horarioEl.textContent=RESTAURANTE.horario;
  if(telefoneEl) telefoneEl.textContent=formatarTelefone(RESTAURANTE.telefone);
  if(contatoTopo){
    contatoTopo.innerHTML="";
    const aTel=document.createElement("a");
    const telSeguro=String(RESTAURANTE.telefone||"").replace(/[^+\d\s\-()]/g,"");
    aTel.href="tel:"+telSeguro;
    aTel.textContent="📞 Ligar";
    const aMap=document.createElement("a");
    aMap.href="https://maps.google.com/?q="+encodeURIComponent(RESTAURANTE.enderecoMaps||"");
    aMap.target="_blank";
    aMap.textContent="📍 Endereço";
    contatoTopo.appendChild(aTel);
    contatoTopo.appendChild(aMap);
  }
  if(linkEndereco) linkEndereco.href=`https://maps.google.com/?q=${encodeURIComponent(RESTAURANTE.enderecoMaps)}`;
  if(linkLigar) linkLigar.href=`tel:${RESTAURANTE.telefone}`;

  // Aplica identidade visual (cores, fontes, logo/banner, layout) do restaurante
  try{ aplicarIdentidadeVisual(RESTAURANTE.id); }catch(e){ console.warn("[Identidade] aplicarIdentidadeVisual falhou:", e.message); }
}

/* ============ IDENTIDADE VISUAL / WHITE-LABEL (cliente) ============ */
function raioBordaIdentidade(estilo){ return estilo==="reto"?"2px": estilo==="medio"?"8px": estilo==="arredondado"?"16px": "24px"; }
function importarFonteGoogle(nome){
  const map = { Poppins:'Poppins', Montserrat:'Montserrat', 'Playfair Display':'Playfair Display' };
  const fam = map[nome]; if(!fam) return;
  if(document.getElementById("fonte-google-"+nome)) return;
  const link=document.createElement("link");
  link.id="fonte-google-"+nome; link.rel="stylesheet";
  link.href="https://fonts.googleapis.com/css2?family="+encodeURIComponent(fam)+":ital,wght@0,300;0,400;0,500;0,600;0,700;1,400;1,600&display=swap";
  document.head.appendChild(link);
}
function aplicarLogoBanner(logoUrl, bannerUrl){
  const bannerEl=document.getElementById("hero-banner");
  const logoWrap=document.getElementById("hero-logo"); const logoImg=document.getElementById("hero-logo-img");
  if(bannerEl){ bannerEl.style.display = bannerUrl ? "block" : "none"; if(bannerUrl) bannerEl.src=bannerUrl; }
  if(logoWrap&&logoImg){ logoWrap.style.display = logoUrl ? "block" : "none"; if(logoUrl) logoImg.src=logoUrl; }
}
function aplicarLayoutCardapio(layout){
  document.querySelectorAll(".pratos-grid").forEach(g=>{
    g.classList.remove("layout-grade","layout-lista");
    g.classList.add(layout==="lista"?"layout-lista":"layout-grade");
  });
}
async function carregarIdentidadeVisual(restauranteId){
  const slug = RESTAURANTE.slug || "demo";
  let cfg=null;
  // Supabase primeiro, apenas quando há um restaurante_id válido
  if(restauranteId && supabaseDisponivel && window.supabaseClient){
    try{ cfg = await window.supabaseClient.configuracao.carregar(restauranteId); }catch(e){ console.warn("[Identidade] carregar Supabase falhou:", e.message); }
  }
  // Cache localStorage por slug (funciona offline e para o demo sem dados)
  if(!cfg){
    try{ cfg = JSON.parse(localStorage.getItem("petry3d_vis_"+slug) || "null"); }catch(e){}
  }
  // Aplica configurações de modalidade ao CONFIG (usa defaults quando ausentes)
  if(cfg){
    CONFIG.aceitaDelivery = cfg.aceita_delivery !== false;
    CONFIG.aceitaRetirada = cfg.aceita_retirada !== false;
    CONFIG.aceitaMesa = cfg.aceita_mesa !== false;
    CONFIG.aceitaGarcom = cfg.aceita_garcom !== false;
    CONFIG.servicoDisponible = cfg.servico_disponible !== false;
    CONFIG.servicoPadraoAtivo = cfg.servico_padrao_ativo !== false;
    CONFIG.mostrarReserva = cfg.mostrar_reserva !== false;
    CONFIG.mostrarFiltroPreco = cfg.mostrar_filtro_preco !== false;
    if(cfg.tempo_preparo_estimado != null) CONFIG.tempoPreparoEstimado = Number(cfg.tempo_preparo_estimado) || 30;
    if(cfg.hora_abertura != null) CONFIG.horaAbertura = String(cfg.hora_abertura);
    if(cfg.hora_fechamento != null) CONFIG.horaFechamento = String(cfg.hora_fechamento);
    if(Array.isArray(cfg.bairros)) CONFIG.bairros = cfg.bairros;
  }
  aplicarVisibilidadeSecoes();
  return cfg||null;
}
function aplicarVisibilidadeSecoes(){
  const filtroPreco=document.querySelector(".filtro-preco");
  if(filtroPreco) filtroPreco.style.display = CONFIG.mostrarFiltroPreco ? "" : "none";
  const reservaLink=document.querySelector('a[onclick*="abrirReserva"]');
  if(reservaLink) reservaLink.style.display = CONFIG.mostrarReserva ? "" : "none";
  const reservaOverlay=document.getElementById("reserva-overlay");
  if(reservaOverlay) reservaOverlay.style.display = CONFIG.mostrarReserva ? "" : "none";
  const reservaCard=document.getElementById("reserva-card");
  if(reservaCard) reservaCard.style.display = CONFIG.mostrarReserva ? "" : "none";
}
async function aplicarIdentidadeVisual(restauranteId){
  const cfg = await carregarIdentidadeVisual(restauranteId);
  if(!cfg) return;
  // Cache por slug (funciona offline/reabertura)
  try{ localStorage.setItem("petry3d_vis_"+(RESTAURANTE.slug||"demo"), JSON.stringify(cfg)); }catch(e){}
  const root=document.documentElement.style;
  root.setProperty("--brand-primary", cfg.cor_primaria||"#d4af37");
  root.setProperty("--brand-secondary", cfg.cor_secundaria||"#e8dcc8");
  root.setProperty("--bg-custom", cfg.cor_fundo_custom||"#030302");
  root.setProperty("--card-radius", raioBordaIdentidade(cfg.estilo_borda));
  root.setProperty("--font-family-base", (cfg.fonte_principal||"Inter")+", sans-serif");
  if(cfg.fonte_principal && cfg.fonte_principal!=="Inter") importarFonteGoogle(cfg.fonte_principal);
  // Tema padrão do restaurante (respeita preferência já salva do cliente)
  if(cfg.tema_padrao && CONFIG.tema==="escuro" && !localStorage.getItem(CHAVE_CONFIG)){
    CONFIG.tema = cfg.tema_padrao;
    document.body.classList.toggle("tema-claro", cfg.tema_padrao==="claro");
  }
  aplicarLogoBanner(cfg.logo_url||null, cfg.banner_url||null);
  aplicarLayoutCardapio(cfg.layout_cardapio||"grade");
}

/* ============ WHITE-LABEL: título, favicon e tema dinâmicos ============ */
// Aplica o título da página e favicon a partir dos dados do restaurante.
function aplicarTituloEFavicon(restaurante){
  const nome = restaurante.nome || RESTAURANTE.nome || "Cardápio 3D";
  const tituloEl = document.getElementById("page-title");
  if(tituloEl) tituloEl.textContent = `${nome} — Cardápio Digital 3D`;
  document.title = `${nome} — Cardápio Digital 3D`;
  const ogTitulo = document.querySelector('meta[property="og:title"]');
  if(ogTitulo) ogTitulo.content = nome;
  const ogSite = document.querySelector('meta[property="og:site_name"]');
  if(ogSite) ogSite.content = nome;
  // Favicon dinâmico (vindo de tema_config.favicon_url)
  const temaConfig = restaurante.tema_config || {};
  const favicon = temaConfig.favicon_url || null;
  if(favicon){
    let link = document.querySelector('link[rel="icon"]');
    if(!link){
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = favicon;
  }
}
// Injeta (ou troca) a folha de tema customizada em assets/css/themes/<arquivo>.
// Permite alternar entre nichos (?r=burger, ?r=sushi) sem recarregar a página.
function injetarTemaCSS(temaArquivo){
  const link = document.getElementById("link-tema-custom");
  if(!temaArquivo){
    if(link) link.remove();
    return;
  }
  if(link){
    if(link.href.endsWith("assets/css/themes/" + temaArquivo)) return;
    link.href = "assets/css/themes/" + temaArquivo;
    return;
  }
  const l = document.createElement("link");
  l.id = "link-tema-custom";
  l.rel = "stylesheet";
  l.href = "assets/css/themes/" + temaArquivo;
  document.head.appendChild(l);
  WHITELABEL.temaLinkEl = l;
}
// Exibe overlay de suspensão quando status_assinatura === "suspenso".
function aplicarSuspensaoOverlay(restaurante){
  const nome = escapeHtml(restaurante.nome || "Este restaurante");
  const aviso = document.createElement("div");
  aviso.id = "aviso-suspensao";
  aviso.className = "aviso-suspensao";
  aviso.innerHTML = `
    <div class="aviso-box">
      <div class="aviso-icone">⏸️</div>
      <h2>Cardápio suspenso</h2>
      <p>O cardápio do <strong>${nome}</strong> está temporariamente suspenso.</p>
      <p style="color:var(--muted,#888); font-size:0.95rem; margin-top:8px;">Volte mais tarde ou entre em contato pelo telefone do restaurante.</p>
    </div>
  `;
  const estilo = document.createElement("style");
  estilo.textContent = `
    #aviso-suspensao{position:fixed;inset:0;background:var(--bg,#0a0a08);z-index:10000;display:flex;align-items:center;justify-content:center;padding:1rem;color:#fff;font-family:Inter,sans-serif}
    #aviso-suspensao .aviso-box{background:var(--surface,#111);border:1px solid var(--border,#333);border-radius:24px;padding:2.5rem 3rem;max-width:440px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,0.7)}
    #aviso-suspensao .aviso-icone{font-size:2.5rem;margin-bottom:1rem;display:block}
    #aviso-suspensao h2{margin:0 0 .6rem;font-family:'Playfair Display',serif;color:var(--gold,#d4af37);font-size:1.6rem}
    #aviso-suspensao p{margin:0 0 .75rem;color:#ccc;font-size:1rem;line-height:1.5}
    #aviso-suspensao strong{color:#fff}
  `;
  document.head.appendChild(estilo);
  document.body.appendChild(aviso);
}

/* ============ GATE DA LOJA: aberto/fechado + horário por dia da semana ============
   Combina o master toggle do admin (petry3d_loja_ativa) com o horário do dia
   corrente lido de RESTAURANTE.horario (formato admin: "Segunda: 24h; Terça: 24h; ...").
   Usado no cardápio público para bloquear a finalização quando a loja está fechada.
*/
const DIAS_SEMANA = ["domingo","segunda","terca","quarta","quinta","sexta","sabado"];
function lerTextoHorarioDiaSemana(){
  const h = String(RESTAURANTE.horario || "");
  const mapa = {};
  h.split(";").forEach(p=>{ const m=p.match(/^([^:]+):\s*(.*)$/); if(m) mapa[m[1].trim().toLowerCase()] = m[2].trim(); });
  const dia = DIAS_SEMANA[new Date().getDay()];
  return mapa[dia] || "";
}
function textoHorarioIndicaFechado(texto){
  const t = (texto||"").toLowerCase().trim();
  if(!t) return false;   // sem config de horário: não bloqueia
  if(t==="fechado") return true;
  if(t==="24h" || t==="aberto" || t==="open") return false;
  // intervalo tipo "12h–22h" / "12:00-22:00"
  const m = t.match(/(\d{1,2})[:h]?(\d{2})?\s*[–—-]\s*(\d{1,2})[:h]?(\d{2})?/);
  if(m){
    const agora = new Date();
    const hi=parseInt(m[1],10), mi=parseInt(m[2]||"0",10);
    const hf=parseInt(m[3],10), mf=parseInt(m[4]||"0",10);
    const inicio=new Date(); inicio.setHours(hi,mi,0,0);
    const fim=new Date(); fim.setHours(hf,mf,0,0);
    if(fim<=inicio) fim.setDate(fim.getDate()+1); // intervalo que passa da meia-noite
    return agora < inicio || agora > fim;
  }
  return false;
}
function lojaEstaAberta(){
  const salvo = localStorage.getItem("petry3d_loja_ativa");
  const ativo = salvo === null ? true : salvo === "true";
  if(!ativo) return false;
  return !textoHorarioIndicaFechado(lerTextoHorarioDiaSemana());
}
window.lojaEstaAberta = lojaEstaAberta;
function reaplicarEstadoLojaPublica(){
  if(typeof window.aplicarEstadoLojaPublico === "function") window.aplicarEstadoLojaPublico();
}
window.reaplicarEstadoLojaPublica = reaplicarEstadoLojaPublica;
