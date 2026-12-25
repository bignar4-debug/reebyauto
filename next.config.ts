import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Origine Supabase (API + Storage), dérivée de l'URL du projet.
// Valeur par défaut publique pour que le build fonctionne sans variable d'env.
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://qhgpcrrnglgzonarnkwb.supabase.co";
const supabaseOrigin = supabaseUrl ? new URL(supabaseUrl).origin : "";
const supabaseHost = supabaseUrl ? new URL(supabaseUrl).hostname : "";

/**
 * Content-Security-Policy.
 * - Aucun 'unsafe-eval' en production (exigence sécurité).
 * - En développement, Next a besoin de 'unsafe-eval' + WebSocket pour le
 *   rechargement à chaud (HMR) ; on les autorise UNIQUEMENT en dev.
 * - 'unsafe-inline' sur script/style reste nécessaire pour l'hydratation Next
 *   et next/font ; on le durcira avec une CSP à nonce à une phase ultérieure.
 * - Supabase autorisé sur connect-src (API/Realtime) et img-src (Storage).
 */
const ga = Boolean(process.env.NEXT_PUBLIC_GA_ID);
const gaScript = ga ? " https://www.googletagmanager.com" : "";
const gaConnexion = ga
  ? " https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com"
  : "";

const csp = [
  "default-src 'self'",
  isDev
    ? `script-src 'self' 'unsafe-eval' 'unsafe-inline'${gaScript}`
    : `script-src 'self' 'unsafe-inline'${gaScript}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseOrigin}${gaConnexion}`.trim(),
  "font-src 'self'",
  isDev
    ? `connect-src 'self' ws: ${supabaseOrigin}${gaConnexion}`.trim()
    : `connect-src 'self' ${supabaseOrigin}${gaConnexion}`.trim(),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
]
  .filter(Boolean)
  .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  // Navigateur sans interface de la vérification Marketplace.
  outputFileTracingIncludes: {
    "/api/verifier-marketplace": ["./node_modules/@sparticuz/chromium/bin/**"],
  },
  // Photos servies directement depuis Supabase Storage (déjà compressées en
  // WebP par l'admin). On DÉSACTIVE l'optimiseur d'images de Vercel : son
  // traitement « à la demande » affichait des images vides au premier chargement
  // (le temps d'optimiser/mettre en cache), surtout quand l'inventaire grandit.
  // Sans optimiseur, le navigateur charge le WebP directement (CDN Supabase,
  // fiable) — plus d'images vides, et aucun quota d'optimisation Vercel.
  images: {
    unoptimized: true,
    ...(supabaseHost
      ? {
          remotePatterns: [
            {
              protocol: "https",
              hostname: supabaseHost,
              pathname: "/storage/v1/**",
            },
          ],
        }
      : {}),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      // Ancien lien de la page « Vendez votre auto » → nouveau lien /vendre.
      // Permanent (308) : préserve les favoris et le référencement Google.
      { source: "/vendez", destination: "/vendre", permanent: true },
    ];
  },
};

export default nextConfig;
