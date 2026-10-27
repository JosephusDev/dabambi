/**
 * Indicadores e séries do painel de gestão (RF11).
 *
 * Todas as agregações são feitas em SQL (COUNT/SUM/AVG + GROUP BY), não em JavaScript:
 * a BD devolve só os números, o que é rápido mesmo com muitos registos.
 * Os meses e semanas são calculados no fuso de Luanda (`AT TIME ZONE 'Africa/Luanda'`).
 */
import { sql } from "drizzle-orm";
import type { DbOrTx } from "@/server/db/client";

const TZ = sql.raw(`'Africa/Luanda'`);

export async function getDashboard(database: DbOrTx) {
  const [kpis] = await database.execute<{
    clientes: number;
    clientes_mes: number;
    marcacoes_semana: number;
    pendentes_confirmacao: number;
    propostas_pendentes: number;
    receita_total: string;
    receita_mes: string;
    feedback_media: string | null;
    feedback_total: number;
  }>(sql`
    select
      (select count(*)::int from clients) as clientes,
      (select count(*)::int from clients
        where date_trunc('month', criado_em at time zone ${TZ}) = date_trunc('month', now() at time zone ${TZ})) as clientes_mes,
      (select count(*)::int from appointments
        where estado <> 'cancelada'
          and date_trunc('week', inicio at time zone ${TZ}) = date_trunc('week', now() at time zone ${TZ})) as marcacoes_semana,
      (select count(*)::int from appointments where estado = 'pendente' and inicio > now()) as pendentes_confirmacao,
      (select count(*)::int from proposals where estado = 'enviada') as propostas_pendentes,
      (select coalesce(sum(total), 0)::text from proposals where estado = 'aceite') as receita_total,
      (select coalesce(sum(total), 0)::text from proposals
        where estado = 'aceite'
          and date_trunc('month', respondida_em at time zone ${TZ}) = date_trunc('month', now() at time zone ${TZ})) as receita_mes,
      (select round(avg(nota), 2)::text from feedback) as feedback_media,
      (select count(*)::int from feedback) as feedback_total
  `);

  // Últimos 12 meses, incluindo os meses sem movimento (generate_series preenche com zeros).
  const mensal = await database.execute<{ mes: string; marcacoes: number; concluidas: number; receita: string }>(sql`
    with meses as (
      select generate_series(
        date_trunc('month', now() at time zone ${TZ}) - interval '11 months',
        date_trunc('month', now() at time zone ${TZ}),
        interval '1 month'
      ) as mes
    )
    select
      to_char(m.mes, 'YYYY-MM') as mes,
      (select count(*)::int from appointments a
        where a.estado <> 'cancelada' and date_trunc('month', a.inicio at time zone ${TZ}) = m.mes) as marcacoes,
      (select count(*)::int from appointments a
        where a.estado = 'concluida' and date_trunc('month', a.inicio at time zone ${TZ}) = m.mes) as concluidas,
      (select coalesce(sum(p.total), 0)::text from proposals p
        where p.estado = 'aceite' and date_trunc('month', p.respondida_em at time zone ${TZ}) = m.mes) as receita
    from meses m
    order by m.mes
  `);

  const porServico = await database.execute<{ servico: string; total: number }>(sql`
    select s.nome as servico, count(a.id)::int as total
    from services s
    left join appointments a on a.service_id = s.id
      and a.estado <> 'cancelada' and a.inicio >= now() - interval '12 months'
    group by s.id, s.nome
    order by total desc, s.nome
  `);

  const porConsultor = await database.execute<{ consultor: string; total: number; concluidas: number }>(sql`
    select u.name as consultor,
           count(a.id) filter (where a.estado <> 'cancelada')::int as total,
           count(a.id) filter (where a.estado = 'concluida')::int as concluidas
    from consultants c
    join "user" u on u.id = c.user_id
    left join appointments a on a.consultant_id = c.id and a.inicio >= now() - interval '12 months'
    group by c.id, u.name
    order by total desc, u.name
  `);

  return {
    kpis: kpis ?? null,
    mensal: [...mensal].map((m) => ({ ...m, receita: Number(m.receita) })),
    porServico: [...porServico],
    porConsultor: [...porConsultor],
  };
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
