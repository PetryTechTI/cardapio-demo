/* ============ SUPABASE CLIENT — Backend mínimo para persistência na nuvem (multi-tenant) ============
 *
 * Este módulo integra o cardápio Petry 3D com o Supabase (PostgreSQL + REST API).
 * Funciona em site estático (GitHub Pages) via CDN, sem build step.
 *
 * Estratégia híbrida: grava em localStorage E Supabase. Ao carregar, tenta Supabase
 * primeiro; se falhar (sem rede, sem credenciais), cai no localStorage.
 *
 * MULTI-TENANCY: todas as consultas são filtradas por restaurante (slug ou restaurante_id)
 * para que cada restaurante veja apenas seus próprios dados.
 *
 * As credenciais NÃO ficam hardcoded aqui. Elas devem ser expostas através de
 * window.APP_CONFIG, definido em assets/js/config.js (local, ignorado pelo Git)
 * ou gerado em produção pelo GitHub Actions a partir dos Secrets do repositório.
 * Copie assets/js/config.example.js para assets/js/config.js e preencha os valores.
 */

// ── Credenciais lidas de window.APP_CONFIG (config.js, nunca versionado) ────
const APP_CONFIG = window.APP_CONFIG || {};
const SUPABASE_URL = APP_CONFIG.SUPABASE_URL || "";
const SUPABASE_ANON_KEY = APP_CONFIG.SUPABASE_ANON_KEY || "";

let supabaseInstance = null;
let supabaseDisponivel = false;

/* ============ INICIALIZAÇÃO ============ */
function initSupabase(){
  if(!window.APP_CONFIG || !APP_CONFIG.SUPABASE_URL || !APP_CONFIG.SUPABASE_ANON_KEY){
    console.warn("[Supabase] window.APP_CONFIG não carregado. Inclua <script src=\"assets/js/config.js\"> ANTES de assets/js/supabase-client.js.");
    supabaseDisponivel = false;
    return false;
  }
  try{
    // supabase-js deve estar carregado via <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2">
    // ANTES deste arquivo no HTML.
    if(typeof window.supabase !== "undefined" && window.supabase.createClient){
      supabaseInstance = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      supabaseDisponivel = true;
      console.log("[Supabase] Cliente inicializado.");
      return true;
    }
  }catch(e){
    console.warn("[Supabase] Falha ao inicializar:", e);
  }
  supabaseDisponivel = false;
  return false;
}

/* ============ HELPERS DE TABELA ============

   Mapeamento localStorage → Supabase:
   petry3d_admin        → tabela "restaurante"  (1 linha por restaurante, pratos em JSON)
   petry3d_pedidos      → tabela "pedidos"
   petry3d_mesas        → tabela "mesas"
   petry3d_cupons       → tabela "cupons"
   petry3d_favoritos    → tabela "favoritos"
   petry3d_avaliacoes   → tabela "avaliacoes"
   petry3d_config       → tabela "configuracao"

   Todas as funções de leitura recebem restauranteId (ou slug) e filtram por ele.
   Todas as funções de gravação incluem restaurante_id no payload.

*/

/* -------- RESTAURANTE / PRATOS -------- */
async function supabaseCarregarRestaurante(slug){
  if(!supabaseDisponivel) return null;
  try{
    let query = supabaseInstance.from("restaurante").select("*").single();
    if(slug){
      query = query.eq("slug", slug);
    } else {
      query = query.eq("id", 1);
    }
    const { data, error } = await query;
    if(error) throw error;
    return data || null;
  }catch(e){
    console.warn("[Supabase] carregarRestaurante falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarRestaurante(dados){
  if(!supabaseDisponivel) return false;
  try{
    const payload = {
      id: dados.id || 1,
      slug: dados.slug || "",
      owner_id: dados.owner_id || null,
      nome: dados.nome || "",
      endereco: dados.endereco || "",
      enderecoMaps: dados.enderecoMaps || "",
      horario: dados.horario || "",
      telefone: dados.telefone || "",
      mesa: dados.mesa || "",
      pix: dados.pix || "",
      pratos: Array.isArray(dados.pratos) ? dados.pratos : [],
      updated_at: new Date().toISOString()
    };
    const { error } = await supabaseInstance
      .from("restaurante")
      .upsert(payload, { onConflict: "id" });
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] salvarRestaurante falhou:", e.message);
    return false;
  }
}

/* -------- PEDIDOS -------- */
async function supabaseCarregarPedidos(restauranteId){
  if(!supabaseDisponivel) return null;
  try{
    let query = supabaseInstance
      .from("pedidos")
      .select("*")
      .order("created_at", { ascending: false });
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    }
    const { data, error } = await query;
    if(error) throw error;
    return Array.isArray(data) ? data.map(normalizarPedido) : [];
  }catch(e){
    console.warn("[Supabase] carregarPedidos falhou:", e.message);
    return null;
  }
}

function normalizarPedido(p){
  return {
    id: p.id,
    restaurante_id: p.restaurante_id || null,
    mesa: p.mesa || "",
    obs: p.obs || "",
    subtotal: p.subtotal || 0,
    desconto: p.desconto || 0,
    total: p.total || 0,
    status: p.status || "recebido",
    status_pedido: p.status_pedido || (p.status === "entregue" ? "entregue_retirado" : "pendente"),
    modalidade: p.modalidade || null,
    horario_agendamento: p.horario_agendamento || null,
    numero_mesa: p.numero_mesa || null,
    data: p.data,
    itens: Array.isArray(p.itens) ? p.itens : [],
    comprovante: p.comprovante || null,
    created_at: p.created_at,
    updated_at: p.updated_at
  };
}

async function supabaseSalvarPedido(pedido){
  if(!supabaseDisponivel) return false;
  try{
    const payload = {
      id: pedido.id || Math.floor(Math.random()*1e9),
      restaurante_id: pedido.restaurante_id || null,
      comanda_id: pedido.comanda_id || null,
      nome_cliente: pedido.nome_cliente || "",
      modalidade: pedido.modalidade || "balcao",
      status_pedido: pedido.status_pedido || "pendente",
      horario_agendamento: pedido.horario_agendamento || null,
      numero_mesa: pedido.numero_mesa || null,
      mesa: pedido.mesa || "",
      obs: pedido.obs || "",
      subtotal: pedido.subtotal || 0,
      desconto: pedido.desconto || 0,
      total: pedido.total || 0,
      status: pedido.status || "recebido",
      data: pedido.data || new Date().toISOString(),
      itens: Array.isArray(pedido.itens) ? pedido.itens : [],
      comprovante: pedido.comprovante || null,
      created_at: new Date().toISOString()
    };
    const { error } = await supabaseInstance.from("pedidos").insert([payload]);
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] salvarPedido falhou:", e.message);
    return false;
  }
}

async function supabaseAtualizarStatusPedido(id, status, restauranteId){
  if(!supabaseDisponivel) return false;
  try{
    let query = supabaseInstance
      .from("pedidos")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id);
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    }
    const { error } = await query;
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] atualizarStatusPedido falhou:", e.message);
    return false;
  }
}

/* -------- MESAS -------- */
async function supabaseCarregarMesas(restauranteId){
  if(!supabaseDisponivel) return null;
  try{
    let query = supabaseInstance.from("mesas").select("*").order("numero");
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    }
    const { data, error } = await query;
    if(error) throw error;
    return Array.isArray(data) ? data : [];
  }catch(e){
    console.warn("[Supabase] carregarMesas falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarMesas(mesas, restauranteId){
  if(!supabaseDisponivel) return false;
  try{
    let delQuery = supabaseInstance.from("mesas").delete().neq("id", 0);
    if(restauranteId){
      delQuery = delQuery.eq("restaurante_id", restauranteId);
    }
    await delQuery;
    if(Array.isArray(mesas) && mesas.length){
      const payload = mesas.map(m=>({
        id: m.id || Date.now(),
        restaurante_id: restauranteId || null,
        numero: m.numero,
        ativa: !!m.ativa,
        updated_at: new Date().toISOString()
      }));
      const { error } = await supabaseInstance.from("mesas").insert(payload);
      if(error) throw error;
    }
    return true;
  }catch(e){
    console.warn("[Supabase] salvarMesas falhou:", e.message);
    return false;
  }
}

/* -------- CONTEXTO RLS (app.codigo_comanda / app.restaurante_id) --------

   Define o contexto de nível de sessão usado pelas políticas RLS da tabela
   comandas (restrito por codigo_comanda). O cliente chama setContexto antes de
   consultar/alterar sua comanda; o admin chama setContextoComRestaurant para
   listar todas as comandas do seu restaurante.
*/
async function supabaseSetContexto(codigoComanda, restauranteId){
  if(!supabaseDisponivel) return false;
  try{
    const sb = supabaseInstance;
    if(codigoComanda){
      await sb.rpc("set_config", { setting_name: "app.codigo_comanda", setting_value: String(codigoComanda), is_local: true });
    }
    if(restauranteId != null){
      await sb.rpc("set_config", { setting_name: "app.restaurante_id", setting_value: String(restauranteId), is_local: true });
    }
    return true;
  }catch(e){
    console.warn("[Supabase] setContexto falhou (RPC set_config pode não estar exposto):", e.message);
    return false;
  }
}

/* -------- COMANDAS -------- */
async function supabaseCarregarComandas(restauranteId){
  if(!supabaseDisponivel) return null;
  try{
    let query = supabaseInstance.from("comandas").select("*").order("created_at", { ascending: false });
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    }
    const { data, error } = await query;
    if(error) throw error;
    return Array.isArray(data) ? data : [];
  }catch(e){
    console.warn("[Supabase] carregarComandas falhou:", e.message);
    return null;
  }
}

async function supabaseCarregarComandaPorCodigo(codigoComanda){
  if(!supabaseDisponivel || !codigoComanda) return null;
  try{
    // Define o contexto RLS para esta comanda (cliente só enxerga o próprio código)
    await supabaseSetContexto(codigoComanda, null);
    const { data, error } = await supabaseInstance
      .from("comandas")
      .select("*")
      .eq("codigo_comanda", codigoComanda)
      .single();
    if(error) throw error;
    return data || null;
  }catch(e){
    console.warn("[Supabase] carregarComandaPorCodigo falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarComanda(comanda){
  if(!supabaseDisponivel) return false;
  try{
    const payload = {
      restaurante_id: comanda.restaurante_id || null,
      codigo_comanda: comanda.codigo_comanda || "",
      mesa: comanda.mesa || "",
      numero_mesa: comanda.numero_mesa || null,
      nome_cliente: comanda.nome_cliente || "",
      pin: comanda.pin || "",
      status: comanda.status || "aberta",
      consumo_total: comanda.consumo_total || 0,
      fechamento_solicitado: !!comanda.fechamento_solicitado,
      fechado_em: comanda.fechado_em || null,
      updated_at: new Date().toISOString()
    };
    const { error } = await supabaseInstance.from("comandas").insert([payload]);
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] salvarComanda falhou:", e.message);
    return false;
  }
}

async function supabaseAtualizarComanda(id, campos, restauranteId){
  if(!supabaseDisponivel) return false;
  try{
    let query = supabaseInstance
      .from("comandas")
      .update({ ...campos, updated_at: new Date().toISOString() })
      .eq("id", id);
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    }
    const { error } = await query;
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] atualizarComanda falhou:", e.message);
    return false;
  }
}

/* -------- CUPONS -------- */
async function supabaseCarregarCupons(restauranteId){
  if(!supabaseDisponivel) return null;
  try{
    let query = supabaseInstance.from("cupons").select("*");
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    }
    const { data, error } = await query;
    if(error) throw error;
    return Array.isArray(data) ? data : [];
  }catch(e){
    console.warn("[Supabase] carregarCupons falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarCupons(cupons, restauranteId){
  if(!supabaseDisponivel) return false;
  try{
    let delQuery = supabaseInstance.from("cupons").delete().neq("id", 0);
    if(restauranteId){
      delQuery = delQuery.eq("restaurante_id", restauranteId);
    }
    await delQuery;
    if(Array.isArray(cupons) && cupons.length){
      const payload = cupons.map(c=>({
        id: c.id || Date.now(),
        restaurante_id: restauranteId || null,
        codigo: c.codigo,
        tipo: c.tipo,
        valor: c.valor,
        valido_ate: c.validoAte || null,
        ativo: c.ativo !== false,
        updated_at: new Date().toISOString()
      }));
      const { error } = await supabaseInstance.from("cupons").insert(payload);
      if(error) throw error;
    }
    return true;
  }catch(e){
    console.warn("[Supabase] salvarCupons falhou:", e.message);
    return false;
  }
}

/* -------- FAVORITOS -------- */
async function supabaseCarregarFavoritos(restauranteId){
  if(!supabaseDisponivel) return null;
  try{
    let query = supabaseInstance.from("favoritos").select("prato_id, restaurante_id");
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    }
    const { data, error } = await query;
    if(error) throw error;
    return Array.isArray(data) ? data.map(r=>r.prato_id) : [];
  }catch(e){
    console.warn("[Supabase] carregarFavoritos falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarFavoritos(pratoIds, restauranteId){
  if(!supabaseDisponivel) return false;
  try{
    const ids = Array.isArray(pratoIds) ? pratoIds : [...pratoIds];
    let delQuery = supabaseInstance.from("favoritos").delete().neq("id", 0);
    if(restauranteId){
      delQuery = delQuery.eq("restaurante_id", restauranteId);
    }
    await delQuery;
    if(ids.length){
      const payload = ids.map((id, idx)=>({
        id: idx + 1,
        restaurante_id: restauranteId || null,
        prato_id: id,
        updated_at: new Date().toISOString()
      }));
      const { error } = await supabaseInstance.from("favoritos").insert(payload);
      if(error) throw error;
    }
    return true;
  }catch(e){
    console.warn("[Supabase] salvarFavoritos falhou:", e.message);
    return false;
  }
}

/* -------- AVALIAÇÕES PÓS-VENDA (NPS / prova social) -------- */
// Modelo: id uuid, restaurante_id, pedido_id (nullable), nome_cliente, nota 1-5,
// comentario, aprovado_vitrine, created_at. Veja sql/supabase_avaliacoes.sql.

async function supabaseCarregarAvaliacoes(restauranteId, { apenasAprovadas = false } = {}){
  if(!supabaseDisponivel) return null;
  try{
    let query = supabaseInstance.from("avaliacoes").select("*").order("created_at", { ascending: false });
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    }
    if(apenasAprovadas){
      query = query.eq("aprovado_vitrine", true);
    }
    const { data, error } = await query;
    if(error) throw error;
    return Array.isArray(data) ? data : [];
  }catch(e){
    console.warn("[Supabase] carregarAvaliacoes falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarAvaliacaoPosVenda(dados){
  if(!supabaseDisponivel) return false;
  try{
    const payload = {
      restaurante_id: dados.restaurante_id || null,
      pedido_id: dados.pedido_id || null,
      nome_cliente: dados.nome_cliente || "Cliente",
      nota: Number(dados.nota),
      comentario: dados.comentario || null,
      aprovado_vitrine: dados.aprovado_vitrine !== false,
      created_at: dados.created_at || new Date().toISOString()
    };
    const { error } = await supabaseInstance.from("avaliacoes").insert([payload]);
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] salvarAvaliacaoPosVenda falhou:", e.message);
    return false;
  }
}

async function supabaseAlternarAprovacaoAvaliacao(id, aprovado, restauranteId){
  if(!supabaseDisponivel) return false;
  try{
    let query = supabaseInstance
      .from("avaliacoes")
      .update({ aprovado_vitrine: !!aprovado })
      .eq("id", id);
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    }
    const { error } = await query;
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] alternarAprovacaoAvaliacao falhou:", e.message);
    return false;
  }
}

async function supabaseRemoverAvaliacao(id, restauranteId){
  if(!supabaseDisponivel) return false;
  try{
    let query = supabaseInstance.from("avaliacoes").delete().eq("id", id);
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    }
    const { error } = await query;
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] removerAvaliacao falhou:", e.message);
    return false;
  }
}

/* -------- SUPER ADMIN: listagem de todos restaurantes -------- */
async function supabaseListarRestaurantes(){
  if(!supabaseDisponivel) return null;
  try{
    const { data, error } = await supabaseInstance
      .from("restaurante")
      .select("id, slug, nome, telefone, pix, ativo, owner_id, created_at, dominio_customizado, status_assinatura, data_vencimento, tema_arquivo, tema_config, valor_mensalidade")
      .order("created_at", { ascending: false });
    if(error) throw error;
    return Array.isArray(data) ? data : [];
  }catch(e){
    console.warn("[Supabase] listarRestaurantes falhou:", e.message);
    return null;
  }
}

async function supabaseAlternarStatusRestaurante(id, ativo){
  if(!supabaseDisponivel) return false;
  try{
    const { error } = await supabaseInstance
      .from("restaurante")
      .update({ ativo: !!ativo, updated_at: new Date().toISOString() })
      .eq("id", id);
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] alternarStatusRestaurante falhou:", e.message);
    return false;
  }
}

async function supabaseRemoverRestaurante(id){
  if(!supabaseDisponivel) return false;
  try{
    const { error } = await supabaseInstance
      .from("restaurante")
      .delete()
      .eq("id", id);
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] removerRestaurante falhou:", e.message);
    return false;
  }
}

/* -------- CONFIGURAÇÃO -------- */
async function supabaseCarregarConfig(restauranteId){
  if(!supabaseDisponivel) return null;
  try{
    let query = supabaseInstance.from("configuracao").select("*");
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    } else {
      query = query.eq("id", 1);
    }
    query = query.single();
    const { data, error } = await query;
    if(error) throw error;
    return data || null;
  }catch(e){
    console.warn("[Supabase] carregarConfig falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarConfig(config, restauranteId){
  if(!supabaseDisponivel) return false;
  try{
    const payload = {
      id: config.id || 1,
      restaurante_id: restauranteId || null,
      tema: config.tema || "escuro",
      idioma: config.idioma || "pt-BR",
      modo: config.modo || "3d",
      ar: config.ar !== false,
      quiosque: config.quiosque === true,
      // Identidade visual (white-label)
      cor_primaria: config.cor_primaria || "#d4af37",
      cor_secundaria: config.cor_secundaria || "#e8dcc8",
      cor_fundo_custom: config.cor_fundo_custom || "#030302",
      tema_padrao: config.tema_padrao || "escuro",
      permitir_troca_tema: config.permitir_troca_tema !== false,
      fonte_principal: config.fonte_principal || "Inter",
      estilo_borda: config.estilo_borda || "arredondado",
      layout_cardapio: config.layout_cardapio || "grade",
      logo_url: config.logo_url || null,
      banner_url: config.banner_url || null,
      updated_at: new Date().toISOString()
    };
    const { error } = await supabaseInstance.from("configuracao").upsert(payload, { onConflict: "id" });
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] salvarConfig falhou:", e.message);
    return false;
  }
}

/* -------- CHAMADOS GARÇOM -------- */
async function supabaseSalvarChamadoGarcom(chamado){
  if(!supabaseDisponivel) return false;
  try{
    const payload = {
      restaurante_id: chamado.restaurante_id || null,
      slug: chamado.slug || "",
      mesa: chamado.mesa || "",
      nome_cliente: chamado.nome_cliente || "",
      status: "aguardando",
      criado_em: new Date().toISOString()
    };
    const { error } = await supabaseInstance.from("chamados_garcom").insert([payload]);
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] salvarChamadoGarcom falhou:", e.message);
    return false;
  }
}

async function supabaseCarregarChamadosGarcom(restauranteId){
  if(!supabaseDisponivel) return null;
  try{
    let query = supabaseInstance.from("chamados_garcom").select("*").order("criado_em", { ascending: false });
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    }
    const { data, error } = await query;
    if(error) throw error;
    return Array.isArray(data) ? data : [];
  }catch(e){
    console.warn("[Supabase] carregarChamadosGarcom falhou:", e.message);
    return null;
  }
}

async function supabaseAtualizarStatusChamadoGarcom(id, status, restauranteId){
  if(!supabaseDisponivel) return false;
  try{
    let query = supabaseInstance
      .from("chamados_garcom")
      .update({ status, atualizado_em: new Date().toISOString(), ...(status==="atendido"?{ atendido_em: new Date().toISOString()}:{}) })
      .eq("id", id);
    if(restauranteId){
      query = query.eq("restaurante_id", restauranteId);
    }
    const { error } = await query;
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] atualizarStatusChamadoGarcom falhou:", e.message);
    return false;
  }
}

/* ============ EXPORTAÇÃO GLOBAL ============ */
window.supabaseClient = {
  init: initSupabase,
  disponivel: () => supabaseDisponivel,
  cliente: () => supabaseInstance,
  setContexto: supabaseSetContexto,
  restaurante: { carregar: supabaseCarregarRestaurante, salvar: supabaseSalvarRestaurante, listar: supabaseListarRestaurantes, alternarStatus: supabaseAlternarStatusRestaurante, remover: supabaseRemoverRestaurante },
  pedidos: { carregar: supabaseCarregarPedidos, salvar: supabaseSalvarPedido, atualizarStatus: supabaseAtualizarStatusPedido },
  mesas: { carregar: supabaseCarregarMesas, salvar: supabaseSalvarMesas },
  comandas: { carregar: supabaseCarregarComandas, carregarPorCodigo: supabaseCarregarComandaPorCodigo, salvar: supabaseSalvarComanda, atualizar: supabaseAtualizarComanda },
  cupons: { carregar: supabaseCarregarCupons, salvar: supabaseSalvarCupons },
  favoritos: { carregar: supabaseCarregarFavoritos, salvar: supabaseSalvarFavoritos },
  avaliacoes: {
    carregar: supabaseCarregarAvaliacoes,
    salvarPosVenda: supabaseSalvarAvaliacaoPosVenda,
    alternarAprovacao: supabaseAlternarAprovacaoAvaliacao,
    remover: supabaseRemoverAvaliacao
  },
  configuracao: { carregar: supabaseCarregarConfig, salvar: supabaseSalvarConfig },
  chamadosGarcom: {
    salvar: supabaseSalvarChamadoGarcom,
    carregar: supabaseCarregarChamadosGarcom,
    atualizarStatus: supabaseAtualizarStatusChamadoGarcom
  }
};
