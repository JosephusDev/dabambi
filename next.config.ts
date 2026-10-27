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
  // O @react-pdf/renderer corre em Node.js e não deve ser empacotado pelo bundler.
  serverExternalPackages: ["@react-pdf/renderer"],
  // O logótipo é lido do disco ao gerar PDFs: tem de ir junto com a função na Vercel.
  outputFileTracingIncludes: {
    "/api/propostas/[id]/pdf": ["./public/brand/logo-dabambi.png"],
    "/api/relatorios/[tipo]": ["./public/brand/logo-dabambi.png"],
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
