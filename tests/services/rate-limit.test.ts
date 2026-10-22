/**
 * Rate limit guardado na BD (formulário de contacto).
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { consumeRateLimit, hashClientIp, ipFromHeaders } from "@/server/services/rate-limit";
import { db, resetDb } from "../helpers/db";

describe("rate limit em base de dados", () => {
  beforeEach(resetDb);

  test("bloqueia depois do máximo dentro da janela", async () => {
    const agora = 1_800_000_000_000;
    const resultados = [];
    for (let i = 0; i < 4; i++) resultados.push(await consumeRateLimit(db, "teste:a", 3, 60, agora + i));
    expect(resultados.map((r) => r.allowed)).toEqual([true, true, true, false]);
  });

  test("a janela expira e o contador recomeça", async () => {
    const agora = 1_800_000_000_000;
    for (let i = 0; i < 3; i++) await consumeRateLimit(db, "teste:b", 3, 60, agora);
    const depois = await consumeRateLimit(db, "teste:b", 3, 60, agora + 61_000);
    expect(depois.allowed).toBe(true);
    expect(depois.count).toBe(1);
  });

  test("pedidos concorrentes não ultrapassam o limite", async () => {
    const agora = 1_800_000_000_000;
    const r = await Promise.all(Array.from({ length: 10 }, () => consumeRateLimit(db, "teste:c", 5, 60, agora)));
    expect(r.filter((x) => x.allowed)).toHaveLength(5);
  });

  test("o IP é guardado apenas como hash", () => {
    const h = hashClientIp("197.149.1.10");
    expect(h).toHaveLength(32);
    expect(h).not.toContain("197");
    expect(hashClientIp("197.149.1.10")).toBe(h);
  });

  test("lê o primeiro IP de x-forwarded-for", () => {
    const h = new Headers({ "x-forwarded-for": "197.149.1.10, 10.0.0.1" });
    expect(ipFromHeaders(h)).toBe("197.149.1.10");
  });
});
