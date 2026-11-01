/**
 * Gera src/server/pdf/logo-data.ts a partir de public/brand/logo-dabambi.png.
 * Porquê: nas funções da Vercel a pasta public/ não está no disco da função; com o logótipo
 * embutido no código, os PDF e o Excel têm sempre o logótipo, sem ler ficheiros.
 * Correr de novo se o logótipo mudar:  node scripts/gerar-logo-pdf.mjs
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";

{
  const png = await sharp("public/brand/logo-dabambi.png")
    .resize({ width: 360 })
    .png({ compressionLevel: 9, palette: true })
    .toBuffer();
  const meta = await sharp(png).metadata();
  writeFileSync(
    "src/server/pdf/logo-data.ts",
    `/** Gerado por scripts/gerar-logo-pdf.mjs — não editar à mão. */\n` +
      `export const LOGO_LARGURA = ${meta.width};\nexport const LOGO_ALTURA = ${meta.height};\n` +
      `export const LOGO_PNG_BASE64 =\n  "${png.toString("base64")}";\n`,
  );
  console.warn(`logo-data.ts: ${meta.width}x${meta.height}, ${png.length} bytes`);
}
