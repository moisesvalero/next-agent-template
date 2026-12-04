# Security Policy

## Supported versions

This template tracks the `main` branch.

## Reporting a vulnerability

Open a private GitHub security advisory when the repository is used as a real product. For template issues, open a normal issue without secrets, tokens, database URLs, or customer data.

## Defaults

- Keep secrets in `.env.local`, never in Git.
- Validate all environment variables in `src/lib/env.ts` (server) and `src/lib/env-public.ts` (public).
- Guard server-only modules with `import "server-only"`.
- Never process payment webhooks without cryptographic signature verification and idempotency.
- Run `pnpm run verify` and `pnpm run audit:prod` before shipping changes.
