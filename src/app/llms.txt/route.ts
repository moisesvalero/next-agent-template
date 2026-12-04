import { siteConfig } from "@/config/site";

export const dynamic = "force-static";

export function GET() {
  const body = `# ${siteConfig.name}

${siteConfig.description}

## Stack

- Next.js 16 App Router (Turbopack)
- React 19 & Strict TypeScript
- Tailwind CSS v4 & shadcn-style UI primitives
- Better Auth (Admin, Organizations, TOTP 2FA)
- Prisma 7 ORM (PostgreSQL adapter)
- Polar.sh & Stripe billing with signed webhooks and atomic credit ledger
- Optional Supabase & Sanity integrations
- Oxlint, Knip, Prettier, and Vitest

## Useful paths

- /: template homepage
- /sitemap.xml: XML sitemap
- /robots.txt: crawler policy
- /manifest.webmanifest: web app manifest

## Repository

${siteConfig.repositoryUrl}
`;

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
    },
  });
}
