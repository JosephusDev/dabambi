/**
 * Aritmética monetária exacta em cêntimos (BigInt).
 *
 * Porquê: em vírgula flutuante 0,1 + 0,2 ≠ 0,3. Convertendo os valores numeric da BD
 * para cêntimos inteiros, os totais das propostas ficam exactos e iguais aos do PDF.
 */

/** "1500.5" → 150050n. Aceita string numeric da BD ou number. */
export function toCents(value: string | number): bigint {
  const str = typeof value === "number" ? value.toFixed(2) : value.trim();
  const match = /^(-)?(\d+)(?:\.(\d{0,2})\d*)?$/.exec(str);
  if (!match) throw new Error(`Valor monetário inválido: ${str}`);
  const [, sinal, inteiro = "0", decimais = ""] = match;
  const cents = BigInt(inteiro) * 100n + BigInt(decimais.padEnd(2, "0"));
  return sinal ? -cents : cents;
}

/** 150050n → "1500.50" (formato aceite pelo numeric(14,2)). */
export function fromCents(cents: bigint): string {
  const negativo = cents < 0n;
  const abs = negativo ? -cents : cents;
  const str = `${abs / 100n}.${String(abs % 100n).padStart(2, "0")}`;
  return negativo ? `-${str}` : str;
}

/** Percentagem "12.5" → 1250 pontos-base (centésimas de ponto percentual). */
function toBasisPoints(pct: string | number): bigint {
  return toCents(pct); // a mesma conversão com 2 casas decimais
}

/** Divisão inteira com arredondamento "meio para cima" (valores não negativos). */
function divRound(n: bigint, d: bigint): bigint {
  return (n * 2n + d) / (2n * d);
}

/**
 * Total de uma linha: quantidade × preço × (1 − desconto%), arredondado ao cêntimo.
 */
export function lineTotalCents(quantidade: number, precoUnitario: string | number, descontoPct: string | number = 0) {
  if (!Number.isInteger(quantidade) || quantidade <= 0) throw new Error("Quantidade inválida.");
  const preco = toCents(precoUnitario);
  const bp = toBasisPoints(descontoPct);
  if (bp < 0n || bp > 10000n) throw new Error("Desconto deve estar entre 0 e 100%.");
  return divRound(BigInt(quantidade) * preco * (10000n - bp), 10000n);
}

export type LinhaProposta = { quantidade: number; precoUnitario: string | number; desconto?: string | number };

/** Soma das linhas (cada linha é arredondada antes de somar, como numa factura). */
export function proposalTotalCents(linhas: readonly LinhaProposta[]): bigint {
  return linhas.reduce((acc, l) => acc + lineTotalCents(l.quantidade, l.precoUnitario, l.desconto ?? 0), 0n);
}
