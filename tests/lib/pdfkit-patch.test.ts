/**
 * O pdfkit carrega as fontes padrão (Helvetica…) com `createRequire(import.meta.url)` +
 * `#standard-fonts/*`. Nas funções da Vercel isso falhava ("Cannot find module
 * '#standard-fonts/Helvetica'") e todos os PDF davam erro 500. O patch em
 * patches/pdfkit@*.patch troca isso por imports relativos; este teste garante que o patch
 * continua aplicado (ex.: depois de actualizar o pdfkit).
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
// @ts-expect-error o pdfkit não traz tipos (é usado indirectamente pelo @react-pdf/renderer).
import PDFDocument from "pdfkit";

describe("pdfkit (patch das fontes padrão)", () => {
  test("não usa a resolução #standard-fonts", () => {
    for (const ficheiro of ["pdfkit.node.mjs", "pdfkit.js"]) {
      const codigo = readFileSync(join(process.cwd(), "node_modules/pdfkit/js", ficheiro), "utf8");
      expect(codigo).not.toContain("('#standard-fonts/");
    }
  });

  test("abre as fontes padrão", () => {
    const doc = new PDFDocument({ autoFirstPage: false });
    for (const fonte of ["Helvetica", "Helvetica-Bold", "Times-Roman", "Courier"]) {
      doc.font(fonte);
      expect((doc as unknown as { _font: { name: string } })._font.name).toBe(fonte);
    }
  });
});
