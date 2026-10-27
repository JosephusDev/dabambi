/**
 * Exportação de relatórios para Excel (exceljs): cabeçalho formatado, colunas com largura,
 * valores em Kwanza como NÚMEROS (para o utilizador poder somar/filtrar), filtros e
 * primeira linha fixa.
 */
import "server-only";
import ExcelJS from "exceljs";
import { site } from "@/lib/site";
import type { Relatorio } from "@/server/services/reports";

export async function renderReportExcel(r: Relatorio): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = site.name;
  wb.created = new Date();

  const ws = wb.addWorksheet(r.titulo.replace("Relatório de ", "").slice(0, 31), {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  ws.mergeCells(1, 1, 1, r.colunas.length);
  ws.getCell(1, 1).value = `${r.titulo} — ${site.name}`;
  ws.getCell(1, 1).font = { bold: true, size: 14, color: { argb: "FF0A2A7A" } };
  ws.mergeCells(2, 1, 2, r.colunas.length);
  ws.getCell(2, 1).value = `Período: ${r.periodo} · ${r.resumo.map((x) => `${x.rotulo}: ${x.valor}`).join(" · ")}`;
  ws.getCell(2, 1).font = { size: 9, color: { argb: "FF525252" } };

  const cab = ws.getRow(4);
  r.colunas.forEach((c, i) => {
    const cell = cab.getCell(i + 1);
    cell.value = c.titulo;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0A2A7A" } };
    cell.alignment = { vertical: "middle", horizontal: c.tipo ? "right" : "left" };
    ws.getColumn(i + 1).width = c.largura;
    if (c.tipo === "moeda") ws.getColumn(i + 1).numFmt = '#,##0.00 "Kz"';
  });
  cab.height = 20;

  for (const linha of r.linhas) ws.addRow(r.colunas.map((c) => linha[c.chave] ?? ""));

  if (r.linhas.length > 0) {
    ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + r.linhas.length, column: r.colunas.length } };
  }

  return Buffer.from(await wb.xlsx.writeBuffer());
}
