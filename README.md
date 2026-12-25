# The Venture Network

Africa-first, global-ready platform for founders to discover verified funding, check eligibility, track applications and draft them with AI.

Start with [PLANNING.md](PLANNING.md): it links every planning doc, the decisions and the milestone tracker.

## Layout

```
apps/web          Next.js app (App Router, Cache Components, Tailwind v4)
  features/<mod>  feature modules; import only via "@/features/<mod>"
  lib/            env validation, Supabase clients
  proxy.ts        session refresh + optimistic route guard
packages/shared   brand config, domain enums (zod), shared types
supabase/         SQL migrations
docs/             planning docs
```

## Develop

```bash
npm install
cp .env.example apps/web/.env.local   # fill in what you have
npm run dev                            # http://localhost:3000
npm run lint && npm run typecheck && npm test && npm run build
```

The app runs without any integration configured; features that need one show a setup notice.
