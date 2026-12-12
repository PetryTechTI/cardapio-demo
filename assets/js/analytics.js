/* ============================================================================
 * ANALYTICS — Painel de Estatísticas e Métricas do Restaurante
 * Cardápio Petry 3D (SaaS multi-tenant)
 *
 * KPIs: faturamento total (com comparativo % vs período anterior),
 * total de pedidos, ticket médio, prato campeão.
 * Gráficos (Chart.js via CDN): faturamento diário (linha), horários de pico
 * (faixas 06h-11h, 11h-14h, 15h-18h, 18h-22h, 22h-06h), top 5 pratos mais
 * vendidos e distribuição por canal (Mesa / Delivery / Retirada).
 *
 * FONTE DE DADOS
 * 1. Supabase RPC `get_restaurante_analytics` (SECURITY INVOKER: respeita a
 *    RLS — cada restaurante enxerga apenas seus próprios pedidos, filtrados
 *    por restaurante_id = id do dono autenticado).
 * 2. Fallback local: agregação client-side dos pedidos já carregados
 *    (Supabase ou localStorage), usado quando o RPC ainda não foi criado no
 *    projeto ou sem rede.
 *
 * DEPENDÊNCIAS (carregadas antes deste arquivo no admin.html):
 *   - https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2  (window.supabase)
 *   - assets/js/config.js                                     (window.APP_CONFIG)
 *   - assets/js/supabase-client.js                            (window.supabaseClient)
 *   - https://cdn.jsdelivr.net/npm/chart.js                   (window.Chart)
 * ============================================================================ */

const Analytics = (() => {
  const FUSO = "America/Sao_Paulo";
  const FAIXAS = ["06h-11h", "11h-14h", "15h-18h", "18h-22h", "22h-06h"];
  const CANAIS = ["Mesa", "Delivery", "Retirada"];
  const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

  let graficos = []; // instâncias Chart.js (destruídas antes de re-renderizar)

  /* ---------- utilitários ---------- */

  function id(el) { return document.getElementById(el); }

  function numero(v) { return Number(v || 0); }

  // Converte "R$ 48,00" / 48 / "48,50" para ponto-flutuante
  function parseMoeda(v) {
    if (v == null) return 0;
    if (typeof v === "number") return v;
    const s = String(v).replace("R$", "").replace(/\s/g, "").replace(".", "").replace(",", ".");
    const n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }

  // Data de meia-noite no fuso de Brasília (como Date em UTC para comparações)
  function inicioDiaSP(d) {
    const partes = d.toLocaleString("pt-BR", { timeZone: FUSO, hour12: false }).split(/[ ,\/:]/);
    // "07/12/2026, 14:30:00" -> ["07","12","2026","","14","30","00"]
    return new Date(Date.UTC(Number(partes[2]), Number(partes[1]) - 1, Number(partes[0])));
  }

  function formatoDiaSP(d) {
    const partes = d.toLocaleString("pt-BR", { timeZone: FUSO, hour12: false }).split(/[ ,\/:]/);
    return `${partes[0]}/${partes[1]}`;
  }

  function adicionaDias(d, n) { return new Date(d.getTime() + n * 86400000); }

  // Janelas de período (principal e anterior para comparativo), tudo em Brasília
  function janelasPeriodo(periodo, ref = new Date()) {
    const hoje = inicioDiaSP(ref);
    let inicio, fim, antI, antF;

    if (periodo === "hoje") {
      inicio = hoje; fim = adicionaDias(hoje, 1);
      antI = adicionaDias(hoje, -1); antF = hoje;
    } else if (periodo === "7_dias") {
      inicio = adicionaDias(hoje, -6); fim = adicionaDias(hoje, 1);
      antI = adicionaDias(inicio, -7); antF = inicio;
    } else if (periodo === "30_dias") {
      inicio = adicionaDias(hoje, -29); fim = adicionaDias(hoje, 1);
      antI = adicionaDias(inicio, -30); antF = inicio;
    } else if (periodo === "mes_atual") {
      const ano = hoje.getUTCFullYear(), mes = hoje.getUTCMonth();
      inicio = new Date(Date.UTC(ano, mes, 1)); fim = adicionaDias(hoje, 1);
      antI = new Date(Date.UTC(ano, mes - 1, 1)); antF = inicio;
    } else {
      inicio = hoje; fim = adicionaDias(hoje, 1); antI = hoje; antF = hoje;
    }
    return { inicio, fim, antI, antF };
  }

  function labelPeriodo(periodo) {
    const m = { hoje: "Hoje", "7_dias": "Últimos 7 dias", "30_dias": "Últimos 30 dias", mes_atual: "Mês atual" };
    return m[periodo] || periodo;
  }

  function formatarPreco(n) {
    const v = numero(n);
    if (!isFinite(v) || isNaN(v)) return "R$ 0,00";
    return "R$ " + v.toFixed(2).replace(".", ",");
  }

  function pctBadge(atual, anterior) {
    let pct, cor, sinal;
    if (anterior > 0) pct = ((atual - anterior) / anterior) * 100;
    else pct = atual > 0 ? 100 : 0;
    const abs = Math.abs(pct);
    if (pct > 1) { cor = "var(--success)"; sinal = "▲ +"; }
    else if (pct < -1) { cor = "var(--error)"; sinal = "▼ "; }
    else { cor = "var(--gold-dim)"; sinal = "▬ "; }
    return { pct: Number(pct.toFixed(1)), cor, texto: sinal + abs.toFixed(1) + "%" };
  }

  /* ---------- forma do retorno (mesma para RPC e fallback) ---------- */

  function dadosVazios(periodo) {
    const j = janelasPeriodo(periodo);
    return {
      ok: true, periodo,
      inicio: j.inicio.toISOString(), fim: j.fim.toISOString(),
      periodoAnterior: { inicio: j.antI.toISOString(), fim: j.antF.toISOString() },
      kpis: {
        faturamento: 0, totalPedidos: 0, ticketMedio: 0,
        faturamentoAnterior: 0, totalPedidosAnterior: 0,
        variacaoFaturamentoPct: 0, variacaoPedidosPct: 0,
        pratoCampeao: { nome: "—", qtd: 0, receita: 0 },
        pedidosConcluidos: 0
      },
      serieDiaria: [], horariosPico: [], topPratos: [], canais: []
    };
  }

  // Preenche dias com zero entre inicio e fim (para a linha ficar contínua)
  function preencherSerieDiaria(grupos, inicio, fim) {
    const mapa = {};
    grupos.forEach(g => { mapa[g.data] = { total: numero(g.total), qtd: numero(g.qtd) }; });
    const serie = [];
    for (let d = new Date(inicio); d < fim; d = adicionaDias(d, 1)) {
      const rotulo = formatoDiaSP(d);
      serie.push({ data: rotulo, ...(mapa[rotulo] || { total: 0, qtd: 0 }) });
    }
    return serie;
  }

  // Preenche todas as faixas de horário (inclusive zeros)
  function preencherHorarios(grupos) {
    const mapa = {};
    grupos.forEach(g => { mapa[g.faixa] = { qtd: numero(g.qtd), total: numero(g.total) }; });
    return FAIXAS.map(faixa => ({ faixa, ...(mapa[faixa] || { qtd: 0, total: 0 }) }));
  }

  // Preenche canais (Delivery vem como 0 até a coluna canal existir — próximo módulo)
  function preencherCanais(grupos) {
    const mapa = {};
    grupos.forEach(g => { mapa[g.canal] = { qtd: numero(g.qtd), total: numero(g.total) }; });
    return CANAIS.map(canal => ({ canal, ...(mapa[canal] || { qtd: 0, total: 0 }) }));
  }

  /* ---------- fonte 1: RPC do Supabase ---------- */

  function normalizarRpc(data) {
    const k = data.kpis || {};
    const prato = k.prato_campeao || {};
    const j = janelasPeriodo(data.periodo);
    return {
      ok: true,
      periodo: data.periodo,
      inicio: data.inicio || j.inicio.toISOString(),
      fim: data.fim || j.fim.toISOString(),
      periodoAnterior: data.periodo_anterior || { inicio: j.antI.toISOString(), fim: j.antF.toISOString() },
      kpis: {
        faturamento: numero(k.faturamento),
        totalPedidos: numero(k.total_pedidos),
        ticketMedio: numero(k.ticket_medio),
        faturamentoAnterior: numero(k.faturamento_anterior),
        totalPedidosAnterior: numero(k.total_pedidos_anterior),
        variacaoFaturamentoPct: numero(k.variacao_faturamento_pct),
        variacaoPedidosPct: numero(k.variacao_pedidos_pct),
        pratoCampeao: {
          nome: prato.nome || "—",
          qtd: numero(prato.qtd),
          receita: numero(prato.receita)
        },
        pedidosConcluidos: numero(k.pedidos_concluidos)
      },
      serieDiaria: preencherSerieDiaria(data.serie_diaria || [], j.inicio, j.fim),
      horariosPico: preencherHorarios(data.horarios_pico || []),
      topPratos: (data.top_pratos || []).map(p => ({
        nome: p.nome, qtd: numero(p.qtd), receita: numero(p.receita)
      })),
      canais: preencherCanais(data.canais || [])
    };
  }

  async function viaRpc(restauranteId, periodo) {
    if (!window.supabaseClient || !window.supabaseClient.disponivel || !window.supabaseClient.disponivel()) return null;
    try {
      const sb = window.supabaseClient.cliente();
      const { data, error } = await sb.rpc("get_restaurante_analytics", {
        p_restaurante_id: Number(restauranteId),
        p_periodo: periodo
      });
      if (error) throw error;
      if (!data || data.ok === false) return null; // sem acesso / função ausente retorna erro capturado acima
      return normalizarRpc(data);
    } catch (e) {
      console.warn("[Analytics] RPC indisponível, usando fallback local:", e.message);
      return null;
    }
  }

  /* ---------- fonte 2: agregação local dos pedidos ---------- */

  function agregarLocalmente(periodo, pedidos) {
    const j = janelasPeriodo(periodo);
    const filtra = p => {
      const d = new Date(p.data || 0);
      if (isNaN(d.getTime())) return false;
      if (p.restaurante_id != null && String(p.restaurante_id) !== String(window.RESTAURANTE_ATIVO_ID)) {
        // localStorage pode misturar pedidos de vários restaurantes: isola pelo tenant ativo
        return false;
      }
      return d >= j.inicio && d < j.fim;
    };
    const anterior = p => {
      const d = new Date(p.data || 0);
      return isNaN(d.getTime()) ? false : d >= j.antI && d < j.antF;
    };

    const janela = (pedidos || []).filter(filtra);
    const janelaAnt = (pedidos || []).filter(anterior);

    const faturamento = janela.reduce((s, p) => s + parseMoeda(p.total), 0);
    const totalPedidos = janela.length;
    const ticketMedio = totalPedidos > 0 ? faturamento / totalPedidos : 0;
    const fatAnt = janelaAnt.reduce((s, p) => s + parseMoeda(p.total), 0);
    const pedAnt = janelaAnt.length;

    // Prato campeão por qtd vendida (itens: {nome, qtd, subtotal?})
    const porPrato = {};
    janela.forEach(p => {
      (Array.isArray(p.itens) ? p.itens : []).forEach(i => {
        const nome = i.nome || "Item";
        if (!porPrato[nome]) porPrato[nome] = { qtd: 0, receita: 0 };
        porPrato[nome].qtd += numero(i.qtd);
        porPrato[nome].receita += numero(i.subtotal ?? (parseMoeda(i.preco) * numero(i.qtd)));
      });
    });
    const topPratos = Object.entries(porPrato)
      .map(([nome, v]) => ({ nome, qtd: v.qtd, receita: v.receita }))
      .sort((a, b) => b.qtd - a.qtd || b.receita - a.receita)
      .slice(0, 5);
    const pratoCampeao = topPratos[0] || { nome: "—", qtd: 0, receita: 0 };

    const gruposPorDia = {};
    janela.forEach(p => {
      const rotulo = formatoDiaSP(new Date(p.data));
      if (!gruposPorDia[rotulo]) gruposPorDia[rotulo] = { total: 0, qtd: 0 };
      gruposPorDia[rotulo].total += parseMoeda(p.total);
      gruposPorDia[rotulo].qtd += 1;
    });
    const serieDiaria = preencherSerieDiaria(
      Object.entries(gruposPorDia).map(([data, v]) => ({ data, total: v.total, qtd: v.qtd })),
      j.inicio, j.fim
    );

    const gruposHorario = {};
    FAIXAS.forEach(f => { gruposHorario[f] = { qtd: 0, total: 0 }; });
    janela.forEach(p => {
      const h = new Date(p.data).toLocaleString("pt-BR", { timeZone: FUSO, hour12: false }).match(/(\d{2}):/);
      if (!h) return;
      const hora = Number(h[1]);
      let faixa = "22h-06h";
      if (hora >= 6 && hora <= 10) faixa = "06h-11h";
      else if (hora >= 11 && hora <= 14) faixa = "11h-14h";
      else if (hora >= 15 && hora <= 17) faixa = "15h-18h";
      else if (hora >= 18 && hora <= 21) faixa = "18h-22h";
      gruposHorario[faixa].qtd += 1;
      gruposHorario[faixa].total += parseMoeda(p.total);
    });
    const horariosPico = preencherHorarios(Object.entries(gruposHorario).map(([faixa, v]) => ({ faixa, qtd: v.qtd, total: v.total })));

    const gruposCanal = { Mesa: { qtd: 0, total: 0 }, Delivery: { qtd: 0, total: 0 }, Retirada: { qtd: 0, total: 0 } };
    janela.forEach(p => {
      const m = String(p.modalidade || "");
      const canal = m === "delivery" ? "Delivery" : (m === "mesa" ? "Mesa" : "Retirada");
      gruposCanal[canal].qtd += 1;
      gruposCanal[canal].total += parseMoeda(p.total);
    });
    const canais = preencherCanais(Object.entries(gruposCanal).map(([canal, v]) => ({ canal, qtd: v.qtd, total: v.total })));

    const concluidos = janela.filter(p => {
      const s = String(p.status || "recebido").toLowerCase();
      return s === "entregue" || s === "concluido" || s === "pronto";
    }).length;

    const vFat = pctBadge(faturamento, fatAnt);
    const vPed = pctBadge(totalPedidos, pedAnt);

    return {
      ok: true, periodo,
      inicio: j.inicio.toISOString(), fim: j.fim.toISOString(),
      periodoAnterior: { inicio: j.antI.toISOString(), fim: j.antF.toISOString() },
      kpis: {
        faturamento, totalPedidos, ticketMedio,
        faturamentoAnterior: fatAnt, totalPedidosAnterior: pedAnt,
        variacaoFaturamentoPct: vFat.pct, variacaoPedidosPct: vPed.pct,
        pratoCampeao,
        pedidosConcluidos: concluidos
      },
      _variacao: { faturamento: vFat, pedidos: vPed },
      serieDiaria, horariosPico, topPratos, canais
    };
  }

  /* ---------- API pública ---------- */

  // Busca métricas do restaurante ativo para o período (RPC com fallback local)
  async function buscar(restauranteId, periodo, pedidos) {
    if (!restauranteId) return dadosVazios(periodo);
    let dados = await viaRpc(restauranteId, periodo);
    if (!dados) dados = agregarLocalmente(periodo, pedidos || window.pedidos || []);
    return dados;
  }

  function destruirGraficos() {
    graficos.forEach(g => { try { g.destroy(); } catch (e) {} });
    graficos = [];
  }

  function corCss(nome, fallback) {
    try {
      const v = getComputedStyle(document.documentElement).getPropertyValue(nome);
      return v && v.trim() !== "" ? v.trim() : fallback;
    } catch (e) { return fallback; }
  }

  const COR = {
    ouro: corCss("--gold", "#c5a059"),
    ouroFraco: "rgba(197,160,89,0.25)",
    texto: corCss("--text", "#f5f5f0"),
    mute: corCss("--muted", "#8a8a82")
  };

  // Pequeno plugin Chart.js: rótulo de valor nas barras (sem dependências externas)
  const pluginRotulos = {
    id: "analyticsRotulos",
    afterDatasetsDraw(chart) {
      const ctx = chart.ctx;
      chart.data.datasets.forEach((dataset, dsIdx) => {
        const meta = chart.getDatasetMeta(dsIdx);
        if (!meta.data) return;
        meta.data.forEach((bar, idx) => {
          const value = dataset.data[idx];
          if (value == null || value === 0) return;
          const x = bar.x, y = bar.y;
          ctx.save();
          ctx.font = "bold 11px Inter, sans-serif";
          ctx.fillStyle = "#040404";
          ctx.textBaseline = "middle";
          if (chart.options.indexAxis === "y") {
            ctx.textAlign = "left";
            ctx.fillText(String(value), x + 8, y);
          } else {
            ctx.textAlign = "center";
            ctx.fillText(String(value), x, y - 10);
          }
          ctx.restore();
        });
      });
    }
  };

  if (typeof window.Chart !== "undefined" && window.Chart) {
    window.Chart.register(pluginRotulos);
  }

  function criarGrafico(canvasId, tipo, config) {
    const canvas = id(canvasId);
    if (!canvas) return null;
    if (typeof window.Chart === "undefined" || !window.Chart) {
      console.warn("[Analytics] Chart.js não carregado. Gráfico '" + canvasId + "' ignorado.");
      return null;
    }
    const ctx = canvas.getContext("2d");
    const grafico = new window.Chart(ctx, {
      type: tipo,
      data: config.data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "nearest", intersect: false },
        plugins: {
          legend: { display: tipo === "doughnut", position: "bottom", labels: { color: COR.texto, font: { size: 12 } } },
          title: { display: false },
          tooltip: { mode: "nearest", intersect: false, background: "rgba(10,10,10,0.85)" }
        },
        ...config.options
      }
    });
    graficos.push(grafico);
    return grafico;
  }

  function renderKpis(dados) {
    const k = dados.kpis;
    const vFat = pctBadge(k.faturamento, k.faturamentoAnterior);
    const vPed = pctBadge(k.totalPedidos, k.totalPedidosAnterior);
    const vTkt = pctBadge(k.ticketMedio, (k.totalPedidosAnterior > 0 ? k.faturamentoAnterior / k.totalPedidosAnterior : 0));

    const set = (seletor, valor) => { const el = id(seletor); if (el) el.textContent = valor; };
    const setVar = (seletor, badge) => {
      const el = id(seletor);
      if (!el) return;
      el.textContent = badge.texto + " vs período anterior";
      el.style.color = badge.cor;
      el.style.fontWeight = "700";
      el.style.fontSize = "12px";
    };

    set("kpi-faturamento", formatarPreco(k.faturamento));
    set("kpi-pedidos", k.totalPedidos);
    set("kpi-ticket", formatarPreco(k.ticketMedio));
    set("kpi-campeao-nome", k.pratoCampeao.nome);
    set("kpi-campeao-qtd", k.pratoCampeao.qtd + " vend");
    set("kpi-campeao-qtd", k.pratoCampeao.qtd === 1 ? k.pratoCampeao.qtd + " venda" : k.pratoCampeao.qtd + " vendidas");
    set("kpi-campeao-receita", formatarPreco(k.pratoCampeao.receita));
    setVar("kpi-var-faturamento", vFat);
    setVar("kpi-var-pedidos", vPed);
    setVar("kpi-var-ticket", vTkt);
    id("kpi-concluidos") && (id("kpi-concluidos").textContent = k.pedidosConcluidos);
  }

  function renderSerieDiaria(serie) {
    destruirGraficos(); // recria todos de uma vez (chamado a cada render)
    const labels = serie.map(d => d.data);
    const data = serie.map(d => numero(d.total));
    criarGrafico("grafico-faturamento-diario", "line", {
      data: {
        labels,
        datasets: [{
          label: "Faturamento (R$)",
          data,
          borderColor: COR.ouro,
          backgroundColor: "rgba(197,160,89,0.12)",
          borderWidth: 2.5,
          tension: 0.35,
          pointRadius: 3,
          pointHoverRadius: 5,
          fill: true
        }]
      },
      options: {
        scales: {
          y: { beginAtZero: true, grid: { color: "rgba(255,255,255,0.06)" }, ticks: { color: COR.mute, font: { size: 11 }, callback: v => formatarPreco(v) } },
          x: { grid: { display: false }, ticks: { color: COR.mute, font: { size: 11 } } }
        },
        animation: { duration: 700 }
      }
    });
  }

  function renderHorarios(horarios) {
    const labels = horarios.map(h => h.faixa);
    const data = horarios.map(h => numero(h.qtd));
    criarGrafico("grafico-horarios-pico", "bar", {
      data: { labels, datasets: [{ label: "Pedidos", data, backgroundColor: COR.ouro, borderRadius: 6 }] },
      options: {
        scales: {
          y: { beginAtZero: true, grid: { color: "rgba(255,255,255,0.06)" }, ticks: { color: COR.mute, font: { size: 11 } }, title: { display: true, text: "Pedidos", color: COR.mute, font: { size: 12, weight: "600" } } },
          x: { grid: { display: false }, ticks: { color: COR.mute, font: { size: 11 } } }
        },
        animation: { duration: 700 }
      }
    });
  }

  function renderTopPratos(pratos) {
    const labels = pratos.map(p => (p.nome || "Item").length > 22 ? (p.nome || "Item").slice(0, 22) + "…" : (p.nome || "Item"));
    const data = pratos.map(p => numero(p.qtd));
    criarGrafico("grafico-top-pratos", "bar", {
      data: { labels, datasets: [{ label: "Qtd. vendida", data, backgroundColor: COR.ouro, indexAxis: "y", borderRadius: 6 }] },
      options: {
        indexAxis: "y",
        scales: {
          x: { beginAtZero: true, grid: { color: "rgba(255,255,255,0.06)" }, ticks: { color: COR.mute, font: { size: 11 } }, title: { display: true, text: "Quantidade vendida", color: COR.mute, font: { size: 12, weight: "600" } } },
          y: { grid: { display: false }, ticks: { color: COR.text, font: { size: 12, weight: "600" } } }
        },
        animation: { duration: 700 }
      }
    });
  }

  function renderCanais(canais) {
    const canvas = id("grafico-canais");
    const total = canais.reduce((s, c) => s + numero(c.qtd), 0);
    const vazio = id("canais-vazio");
    if (!total) {
      if (canvas) canvas.style.display = "none";
      if (vazio) vazio.style.display = "block";
      return;
    }
    if (canvas) canvas.style.display = "block";
    if (vazio) vazio.style.display = "none";
    const cores = [COR.ouro, "rgba(138,138,130,0.5)", "rgba(99,102,241,0.55)"];
    criarGrafico("grafico-canais", "doughnut", {
      data: {
        labels: canais.map(c => c.canal),
        datasets: [{ label: "Pedidos", data: canais.map(c => numero(c.qtd)), backgroundColor: cores, borderWidth: 0, hoverOffset: 18 }]
      },
      options: {
        cutout: "70%",
        plugins: {
          legend: { display: true, position: "bottom", labels: { color: COR.texto, font: { size: 12 }, padding: 20 } },
          tooltip: {
            callbacks: {
              label: ctx => {
                const c = canais[ctx.dataIndex] || {};
                const share = total > 0 ? ((numero(c.qtd) / total) * 100).toFixed(1) : 0;
                return `${c.canal}: ${numero(c.qtd)} pedido(s) (${share}%) · ${formatarPreco(numero(c.total))}`;
              }
            }
          }
        },
        animation: { duration: 700 }
      }
    });
  }

  // Renderiza todo o dashboard de estatísticas na seção #sec-estatisticas
  async function montar(restauranteId, periodo, pedidos) {
    const esqueleto = id("analytics-esqueleto");
    const vazio = id("analytics-vazio");
    const conteudo = id("analytics-conteudo");
    const lblPeriodo = id("analytics-label-periodo");
    if (lblPeriodo) lblPeriodo.textContent = labelPeriodo(periodo);

    if (esqueleto) esqueleto.style.display = "block";
    if (conteudo) conteudo.style.display = "none";
    if (vazio) vazio.style.display = "none";

    const dados = await buscar(restauranteId, periodo, pedidos);

    if (esqueleto) esqueleto.style.display = "none";

    if (!dados || dados.kpis.totalPedidos === 0) {
      if (vazio) {
        const trecho = id("analytics-vazio-trecho");
        if (trecho) trecho.textContent = "Nenhum pedido registrado no período " + labelPeriodo(periodo).toLowerCase() + ".";
        vazio.style.display = "block";
      }
      return;
    }

    if (conteudo) conteudo.style.display = "block";
    renderKpis(dados);
    renderSerieDiaria(dados.serieDiaria);
    renderHorarios(dados.horariosPico);
    renderTopPratos(dados.topPratos);
    renderCanais(dados.canais);
    const lblIntervalo = id("analytics-intervalo");
    if (lblIntervalo) lblIntervalo.textContent = new Date(dados.inicio).toLocaleDateString("pt-BR", { timeZone: FUSO }) + " · até " + new Date(dados.fim).toLocaleDateString("pt-BR", { timeZone: FUSO });
  }

  const api = { buscar, montar, destruirGraficos, labelPeriodo, formatarPreco };
  window.Analytics = api;
  return api;
})();
