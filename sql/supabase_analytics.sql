-- ============================================================================
-- SUPABASE ANALYTICS — RPC get_restaurante_analytics
-- Cardápio Petry 3D — Painel de Estatísticas do Restaurante
--
-- Rode este script no SQL Editor do seu projeto Supabase:
--   https://app.supabase.com/project/_/sql
--
-- Pré-requisito: supabase_schema.sql e supabase_multitenant.sql já aplicados
-- (tabela public.pedidos com coluna restaurante_id e RLS ativa).
-- ============================================================================
-- A função usa SECURITY INVOKER: roda com as permissões de quem a chama, então
-- a RLS da tabela pedidos se aplica (política pedidos_select_owner: apenas o
-- dono autenticado do restaurante — auth.uid() = owner_id — lê os pedidos).
-- Cada restaurante enxerga estritamente suas próprias métricas.
-- ============================================================================

create or replace function public.get_restaurante_analytics(
  p_restaurante_id bigint,
  p_periodo      text default '30_dias'  -- hoje | 7_dias | 30_dias | mes_atual
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_hoje   date;
  v_inicio timestamptz;
  v_fim    timestamptz;
  v_ant_i  timestamptz;
  v_ant_f  timestamptz;
  v_fat    numeric := 0;
  v_fat_a  numeric := 0;
  v_ped    bigint  := 0;
  v_ped_a  bigint  := 0;
  v_campeao jsonb := '{}'::jsonb;
  v_result jsonb;
begin
  -- 1. Isolamento do tenant: somente o dono do restaurante (auth.uid = owner_id)
  --    tem acesso. Mesmo que um restaurante_id alheio seja passado, não retorna dados.
  if not exists (
    select 1 from public.restaurante r
    where r.id = p_restaurante_id
      and r.owner_id = auth.uid()
  ) then
    return jsonb_build_object(
      'ok', false,
      'erro', 'restaurante não encontrado ou sem acesso'
    );
  end if;

  -- 2. Janela principal, sempre em horário de Brasília (dia fechado no fuso local).
  v_hoje := (now() at time zone 'America/Sao_Paulo')::date;

  case p_periodo
    when 'hoje' then
      v_inicio := v_hoje;
      v_fim := v_hoje + 1;
    when '7_dias' then
      v_inicio := v_hoje - 6;
      v_fim := v_hoje + 1;
    when 'mes_atual' then
      v_inicio := date_trunc('month', v_hoje)::date;
      v_fim := v_hoje + 1;
    else -- '30_dias' (default)
      v_inicio := v_hoje - 29;
      v_fim := v_hoje + 1;
  end case;

  -- Período anterior de igual duração (para comparativo % vs período anterior).
  if p_periodo = 'hoje' then
    v_ant_i := v_hoje - 1;
    v_ant_f := v_hoje;
  else
    v_ant_i := v_inicio - (v_fim - v_inicio);
    v_ant_f := v_inicio;
  end if;

  -- 3. Agregações da janela principal (faturamento e total de pedidos).
  select coalesce(sum(p.total), 0), coalesce(count(*), 0)
    into v_fat, v_ped
    from public.pedidos p
   where p.restaurante_id = p_restaurante_id
     and p.data >= v_inicio
     and p.data < v_fim;

  -- 4. Agregações do período anterior (comparativo).
  select coalesce(sum(p.total), 0), coalesce(count(*), 0)
    into v_fat_a, v_ped_a
    from public.pedidos p
   where p.restaurante_id = p_restaurante_id
     and p.data >= v_ant_i
     and p.data < v_ant_f;

  -- 5. Prato campeão da janela (itens via JSONB em pedidos.itens; não há
  --    tabela pedido_itens relacional — veja supabase_schema.sql).
  select coalesce(jsonb_build_object(
    'nome', nome,
    'qtd', qtd,
    'receita', receita
  ), '{}'::jsonb)
    into v_campeao
    from (
      select (item->>'nome') as nome,
             sum(((item->>'qtd')::text)::int) as qtd,
             coalesce(sum(nullif(item->>'subtotal','')::numeric), 0) as receita
        from public.pedidos p,
             lateral jsonb_array_elements(p.itens) as item
       where p.restaurante_id = p_restaurante_id
         and p.data >= v_inicio
         and p.data < v_fim
         and jsonb_typeof(p.itens) = 'array'
       group by 1
       order by qtd desc, receita desc
       limit 1
    ) t;

  -- 6. Monta o payload JSONB. Todos os valores numéricos saem como número
  --    (exceto agregações de jsonb_array_elements, que o JS converte com Number()).
  select jsonb_build_object(
    'ok', true,
    'periodo', p_periodo,
    'inicio', to_char(v_inicio at time zone 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'fim', to_char(v_fim at time zone 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'periodo_anterior', jsonb_build_object(
      'inicio', to_char(v_ant_i at time zone 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'fim', to_char(v_ant_f at time zone 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    ),
    'kpis', jsonb_build_object(
      'faturamento', v_fat,
      'total_pedidos', v_ped,
      'ticket_medio', case when v_ped > 0 then round(v_fat::numeric / v_ped, 2) else 0 end,
      'faturamento_anterior', v_fat_a,
      'total_pedidos_anterior', v_ped_a,
      'variacao_faturamento_pct', case
        when v_fat_a > 0 then round(((v_fat - v_fat_a) / v_fat_a) * 100, 1)
        when v_fat > 0 then 100
        else 0
      end,
      'variacao_pedidos_pct', case
        when v_ped_a > 0 then round(((v_ped - v_ped_a)::numeric / v_ped_a) * 100, 1)
        when v_ped > 0 then 100
        else 0
      end,
      'prato_campeao', v_campeao,
      'pedidos_concluidos', coalesce((
        select count(*) from public.pedidos p
        where p.restaurante_id = p_restaurante_id
          and p.data >= v_inicio and p.data < v_fim
          and p.status in ('entregue','concluido','pronto')
      ), 0)
    ),
    -- Faturamento diário da janela (todos os dias, inclusive zeros para preencher a linha)
    'serie_diaria', coalesce((
      select jsonb_agg(d order by d._ord)
        from (
          select to_char(dia at time zone 'America/Sao_Paulo', 'DD/MM') as data,
                 coalesce(sum(p.total), 0) as total,
                 count(*) as qtd,
                 dia as _ord
            from generate_series(v_inicio, v_fim - interval '1 day', interval '1 day') as dia
            left join public.pedidos p
              on p.restaurante_id = p_restaurante_id
             and p.data >= dia
             and p.data < dia + interval '1 day'
           group by 1, 4
        ) d
    ), '[]'::jsonb),
    -- Horários de pico por faixa (inclui 11h-14h e 18h-22h conforme requisito)
    'horarios_pico', coalesce((
      select jsonb_agg(h order by h._ord)
        from (
          select
            case
              when extract(hour from p.data at time zone 'America/Sao_Paulo') between 6 and 10 then '06h-11h'
              when extract(hour from p.data at time zone 'America/Sao_Paulo') between 11 and 14 then '11h-14h'
              when extract(hour from p.data at time zone 'America/Sao_Paulo') between 15 and 17 then '15h-18h'
              when extract(hour from p.data at time zone 'America/Sao_Paulo') between 18 and 21 then '18h-22h'
              else '22h-06h'
            end as faixa,
            count(*) as qtd,
            coalesce(sum(p.total), 0) as total,
            min(
              case
                when extract(hour from p.data at time zone 'America/Sao_Paulo') between 6 and 10 then 1
                when extract(hour from p.data at time zone 'America/Sao_Paulo') between 11 and 14 then 2
                when extract(hour from p.data at time zone 'America/Sao_Paulo') between 15 and 17 then 3
                when extract(hour from p.data at time zone 'America/Sao_Paulo') between 18 and 21 then 4
                else 5
              end
            ) as _ord
            from public.pedidos p
           where p.restaurante_id = p_restaurante_id
             and p.data >= v_inicio and p.data < v_fim
           group by 1
        ) h
    ), '[]'::jsonb),
    -- Top 5 pratos mais vendidos (qtd e receita da janela)
    'top_pratos', coalesce((
      select jsonb_agg(t order by t.qtd desc, t.nome)
        from (
          select (item->>'nome') as nome,
                 sum(((item->>'qtd')::text)::int) as qtd,
                 coalesce(sum(nullif(item->>'subtotal','')::numeric), 0) as receita
            from public.pedidos p,
                 lateral jsonb_array_elements(p.itens) as item
           where p.restaurante_id = p_restaurante_id
             and p.data >= v_inicio and p.data < v_fim
             and jsonb_typeof(p.itens) = 'array'
           group by 1
           order by qtd desc
           limit 5
        ) t
    ), '[]'::jsonb),
    -- Distribuição por canal/tipo. Não há coluna "canal" em pedidos ainda
    -- (próximo módulo): Delivery vem como 0 até a coluna existir.
    'canais', coalesce((
      select jsonb_agg(c order by c._ord)
        from (
          select 'Mesa' as canal, count(*) as qtd, coalesce(sum(p.total), 0) as total, 1 as _ord
            from public.pedidos p
           where p.restaurante_id = p_restaurante_id
             and p.data >= v_inicio and p.data < v_fim
             and (p.mesa is not null and p.mesa <> '')
          union all
          select 'Delivery', 0, 0, 2
          union all
          select 'Retirada', count(*), coalesce(sum(p.total), 0), 3
            from public.pedidos p
           where p.restaurante_id = p_restaurante_id
             and p.data >= v_inicio and p.data < v_fim
             and (p.mesa is null or p.mesa = '')
        ) c
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

comment on function public.get_restaurante_analytics(bigint, text) is
'Métricas do restaurante por período (hoje/7_dias/30_dias/mes_atual). Security Invoker: respeita RLS. Isolamento por restaurante_id + owner_id = auth.uid().';

-- Índice sugerido para acelerar as consultas de analytics (opcional)
create index if not exists idx_pedidos_analytics
  on public.pedidos(restaurante_id, data desc);

select 'RPC get_restaurante_analytics criada com SECURITY INVOKER + RLS!' as status;
