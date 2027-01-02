# NewsFlow

**The World. In Focus.** Independent Journalism. Informed Perspectives.

Premium digital newspaper and complete newsroom management platform built from
Zain's Master Development Prompt (2 Jan 2027). Full-stack MERN, JavaScript
ES6+ only.

**Live:** https://newsflow-gules.vercel.app (seeded editorial store until
`MONGODB_URI`/`JWT_SECRET` are set in the host environment).

## Run locally
```bash
npm install
cp .env.example .env   # optional; defaults run with the seeded editorial store
npm run build
npm start              # http://localhost:4500
npm test               # automated tests
```

## Accounts (password `News@1234`, change before real publishing)
| Role | Email |
|---|---|
| Super Admin | admin@newsflow.pk |
| Editor-in-Chief | eic@newsflow.pk |
| Editor | editor@newsflow.pk |
| Journalist | journalist@newsflow.pk |
| Contributor | contributor@newsflow.pk |
| Reader | reader@newsflow.pk |

## Editorial integrity
- Initial articles are original evergreen explainers, features, analysis and
  opinion. No invented breaking events, quotes, results or credentials are
  presented as reporting; internal provenance records mark generated content.
- Analytics come only from tracked in-app events. Advertisement impressions
  and clicks are recorded from real interactions with campaign records.
- Images are licensed Pexels photography with source and licence provenance in
  the media library; remote URLs are stored for deployment.

## Configuration
Set in host environment (never in chat): `MONGODB_URI`, `JWT_SECRET`.
Optional integrations activate with keys: `SMTP_HOST/SMTP_USER/SMTP_PASS`
(email), `PUSH_PUBLIC_KEY/PUSH_PRIVATE_KEY` (browser push),
`AI_PROVIDER_API_KEY`, `CLOUDINARY_URL`, `ANALYTICS_ID`.

See `docs/IMPLEMENTATION_REPORT.md` for module status and limitations.
