/* ============ SUPABASE CLIENT — Backend mínimo para persistência na nuvem ============
 *
 * Este módulo integra o cardápio Petry 3D com o Supabase (PostgreSQL + REST API).
 * Funciona em site estático (GitHub Pages) via CDN, sem build step.
 *
 * Estratégia híbrida: grava em localStorage E Supabase. Ao carregar, tenta Supabase
 * primeiro; se falhar (sem rede, sem credenciais), cai no localStorage.
 *
 * Configure SUPABASE_URL e SUPABASE_ANON_KEY abaixo com os valores do seu projeto
 * no painel do Supabase (Project Settings → API).
 */

// ── Credenciais (substitua pelos seus valores do Supabase) ──────────────────
const SUPABASE_URL = "https://bcxfqviarwfkylamnsxb.supabaseInstance.co";
const SUPABASE_ANON_KEY = "sb_publishable_JdpQ7OFg3CJTtRrgYQPrWw_F7f9DQ74";

let supabaseInstance = null;
let supabaseDisponivel = false;

/* ============ INICIALIZAÇÃO ============ */
function initSupabase(){
  if(!SUPABASE_URL || !SUPABASE_ANON_KEY){
    supabaseDisponivel = false;
    return false;
  }
  try{
    // supabase-js deve estar carregado via <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2">
    // ANTES deste arquivo no HTML.
    if(typeof window.supabase !== "undefined" && window.supabaseInstance.createClient){
      supabaseInstance = window.supabaseInstance.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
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
   petry3d_admin        → tabela "restaurante"  (1 linha com dados + pratos em JSON)
   petry3d_pedidos      → tabela "pedidos"
   petry3d_mesas        → tabela "mesas"
   petry3d_cupons       → tabela "cupons"
   petry3d_favoritos    → tabela "favoritos"
   petry3d_avaliacoes   → tabela "avaliacoes"
   petry3d_config       → tabela "configuracao"

*/

/* -------- RESTAURANTE / PRATOS -------- */
async function supabaseCarregarRestaurante(){
  if(!supabaseDisponivel) return null;
  try{
    const { data, error } = await supabase
      .from("restaurante")
      .select("*")
      .eq("id", 1)
      .single();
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
      id: 1,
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
    const { error } = await supabase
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
async function supabaseCarregarPedidos(){
  if(!supabaseDisponivel) return null;
  try{
    const { data, error } = await supabase
      .from("pedidos")
      .select("*")
      .order("created_at", { ascending: false });
    if(error) throw error;
    return Array.isArray(data) ? data : [];
  }catch(e){
    console.warn("[Supabase] carregarPedidos falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarPedido(pedido){
  if(!supabaseDisponivel) return false;
  try{
    const payload = {
      id: pedido.id || Math.floor(Math.random()*1e9),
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

async function supabaseAtualizarStatusPedido(id, status){
  if(!supabaseDisponivel) return false;
  try{
    const { error } = await supabase
      .from("pedidos")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id);
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] atualizarStatusPedido falhou:", e.message);
    return false;
  }
}

/* -------- MESAS -------- */
async function supabaseCarregarMesas(){
  if(!supabaseDisponivel) return null;
  try{
    const { data, error } = await supabaseInstance.from("mesas").select("*").order("numero");
    if(error) throw error;
    return Array.isArray(data) ? data : [];
  }catch(e){
    console.warn("[Supabase] carregarMesas falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarMesas(mesas){
  if(!supabaseDisponivel) return false;
  try{
    // Substitui todas as mesas (delete + insert) — simples e funcional para demo
    await supabaseInstance.from("mesas").delete().neq("id", 0);
    if(Array.isArray(mesas) && mesas.length){
      const payload = mesas.map(m=>({ id: m.id || Date.now(), numero: m.numero, ativa: !!m.ativa, updated_at: new Date().toISOString() }));
      const { error } = await supabaseInstance.from("mesas").insert(payload);
      if(error) throw error;
    }
    return true;
  }catch(e){
    console.warn("[Supabase] salvarMesas falhou:", e.message);
    return false;
  }
}

/* -------- CUPONS -------- */
async function supabaseCarregarCupons(){
  if(!supabaseDisponivel) return null;
  try{
    const { data, error } = await supabaseInstance.from("cupons").select("*");
    if(error) throw error;
    return Array.isArray(data) ? data : [];
  }catch(e){
    console.warn("[Supabase] carregarCupons falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarCupons(cupons){
  if(!supabaseDisponivel) return false;
  try{
    await supabaseInstance.from("cupons").delete().neq("id", 0);
    if(Array.isArray(cupons) && cupons.length){
      const payload = cupons.map(c=>({
        id: c.id || Date.now(),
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
async function supabaseCarregarFavoritos(){
  if(!supabaseDisponivel) return null;
  try{
    const { data, error } = await supabaseInstance.from("favoritos").select("prato_id");
    if(error) throw error;
    return Array.isArray(data) ? data.map(r=>r.prato_id) : [];
  }catch(e){
    console.warn("[Supabase] carregarFavoritos falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarFavoritos(pratoIds){
  if(!supabaseDisponivel) return false;
  try{
    const ids = Array.isArray(pratoIds) ? pratoIds : [...pratoIds];
    await supabaseInstance.from("favoritos").delete().neq("id", 0);
    if(ids.length){
      const payload = ids.map((id, idx)=>({ id: idx + 1, prato_id: id, updated_at: new Date().toISOString() }));
      const { error } = await supabaseInstance.from("favoritos").insert(payload);
      if(error) throw error;
    }
    return true;
  }catch(e){
    console.warn("[Supabase] salvarFavoritos falhou:", e.message);
    return false;
  }
}

/* -------- AVALIAÇÕES -------- */
async function supabaseCarregarAvaliacoes(){
  if(!supabaseDisponivel) return null;
  try{
    const { data, error } = await supabaseInstance.from("avaliacoes").select("*");
    if(error) throw error;
    const resultado = {};
    (Array.isArray(data) ? data : []).forEach(r=>{
      if(!resultado[r.prato_id]) resultado[r.prato_id] = [];
      resultado[r.prato_id].push(r.nota);
    });
    return resultado;
  }catch(e){
    console.warn("[Supabase] carregarAvaliacoes falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarAvaliacao(pratoId, nota){
  if(!supabaseDisponivel) return false;
  try{
    const { error } = await supabaseInstance.from("avaliacoes").insert([{
      prato_id: pratoId,
      nota: Number(nota),
      created_at: new Date().toISOString()
    }]);
    if(error) throw error;
    return true;
  }catch(e){
    console.warn("[Supabase] salvarAvaliacao falhou:", e.message);
    return false;
  }
}

/* -------- CONFIGURAÇÃO -------- */
async function supabaseCarregarConfig(){
  if(!supabaseDisponivel) return null;
  try{
    const { data, error } = await supabaseInstance.from("configuracao").select("*").eq("id", 1).single();
    if(error) throw error;
    return data || null;
  }catch(e){
    console.warn("[Supabase] carregarConfig falhou:", e.message);
    return null;
  }
}

async function supabaseSalvarConfig(config){
  if(!supabaseDisponivel) return false;
  try{
    const payload = {
      id: 1,
      tema: config.tema || "escuro",
      idioma: config.idioma || "pt-BR",
      modo: config.modo || "3d",
      ar: config.ar !== false,
      quiosque: config.quiosque === true,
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

/* ============ EXPORTAÇÃO GLOBAL ============ */
window.supabaseClient = {
  init: initSupabase,
  disponivel: () => supabaseDisponivel,
  cliente: () => supabase,
  restaurante: { carregar: supabaseCarregarRestaurante, salvar: supabaseSalvarRestaurante },
  pedidos: { carregar: supabaseCarregarPedidos, salvar: supabaseSalvarPedido, atualizarStatus: supabaseAtualizarStatusPedido },
  mesas: { carregar: supabaseCarregarMesas, salvar: supabaseSalvarMesas },
  cupons: { carregar: supabaseCarregarCupons, salvar: supabaseSalvarCupons },
  favoritos: { carregar: supabaseCarregarFavoritos, salvar: supabaseSalvarFavoritos },
  avaliacoes: { carregar: supabaseCarregarAvaliacoes, salvar: supabaseSalvarAvaliacao },
  configuracao: { carregar: supabaseCarregarConfig, salvar: supabaseSalvarConfig }
};
