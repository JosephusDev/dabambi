/**
 * Exportação de relatórios para Excel (exceljs): logótipo no canto superior esquerdo,
 * cabeçalho formatado, colunas com largura, valores em Kwanza como NÚMEROS (para o
 * utilizador poder somar/filtrar), filtros e cabeçalho da tabela fixo.
 */
import "server-only";
import ExcelJS from "exceljs";
import { site } from "@/lib/site";
import { LOGO_ALTURA, LOGO_LARGURA, LOGO_PNG_BASE64 } from "@/server/pdf/logo-data";
import type { Relatorio } from "@/server/services/reports";

/** Linha do cabeçalho da tabela (as de cima têm o logótipo, o título e o resumo). */
const LINHA_CABECALHO = 5;
const LOGO_PX = 130;

export async function renderReportExcel(r: Relatorio): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = site.name;
  wb.created = new Date();

  const ws = wb.addWorksheet(r.titulo.replace("Relatório de ", "").slice(0, 31), {
    views: [{ state: "frozen", ySplit: LINHA_CABECALHO }],
  });

  // Logótipo na linha 1 (a altura da linha acompanha a da imagem: 1 pt = 4/3 px).
  const alturaLogo = Math.round((LOGO_PX * LOGO_ALTURA) / LOGO_LARGURA);
  const logo = wb.addImage({ base64: LOGO_PNG_BASE64, extension: "png" });
  ws.addImage(logo, { tl: { col: 0, row: 0 }, ext: { width: LOGO_PX, height: alturaLogo }, editAs: "oneCell" });
  ws.getRow(1).height = Math.ceil((alturaLogo * 3) / 4) + 6;

  ws.mergeCells(2, 1, 2, r.colunas.length);
  ws.getCell(2, 1).value = `${r.titulo} — ${site.name}`;
  ws.getCell(2, 1).font = { bold: true, size: 14, color: { argb: "FF0A2A7A" } };
  ws.mergeCells(3, 1, 3, r.colunas.length);
  ws.getCell(3, 1).value = `Período: ${r.periodo} · ${r.resumo.map((x) => `${x.rotulo}: ${x.valor}`).join(" · ")}`;
  ws.getCell(3, 1).font = { size: 9, color: { argb: "FF525252" } };

  const cab = ws.getRow(LINHA_CABECALHO);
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
    ws.autoFilter = {
      from: { row: LINHA_CABECALHO, column: 1 },
      to: { row: LINHA_CABECALHO + r.linhas.length, column: r.colunas.length },
    };
  }

  return Buffer.from(await wb.xlsx.writeBuffer());
}
