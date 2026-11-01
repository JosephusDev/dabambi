import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
/** Só na Vercel há HTTPS garantido; localmente o `bun start` corre em http://localhost. */
const isHttps = process.env.VERCEL === "1";

/**
 * Content Security Policy.
 * Porquê sem nonce: uma CSP com nonce obriga a renderizar TODAS as páginas por pedido,
 * perdendo a geração estática/ISR das páginas públicas (essencial com Internet fraca).
 * Mantemos 'unsafe-inline' só para os scripts de arranque do Next.js e bloqueamos
 * tudo o resto: origens externas, plugins, frames e envio de formulários para fora.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isHttps ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  ...(isHttps ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }] : []),
];

const nextConfig: NextConfig = {
  // Modelo de cache "clássico" (estático/ISR com `revalidate`) — ver README, secção Decisões.
  cacheComponents: false,
  poweredByHeader: false,
  // O rimraf (usado pelo exceljs via `tmp`) está na lista de externos do Next 16, mas não é
  // dependência directa: o Turbopack liga-o por um atalho com hash (.next/node_modules/rimraf-<hash>)
  // que fica partido nas funções da Vercel — era a causa do erro 500 nos PDF. Com
  // transpilePackages vai dentro do bundle. (O @react-pdf/renderer tem de continuar externo:
  // dentro do bundle usaria o React do servidor e falha a renderizar.)
  transpilePackages: ["rimraf"],
  experimental: {
    // Envio de imagens em /admin/site (até 4 MB, abaixo do limite de 4,5 MB da Vercel).
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  reactStrictMode: true,
  // O Turbopack processa o Tailwind CSS v4 directamente (sem PostCSS).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
