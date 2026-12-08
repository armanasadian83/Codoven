# Codoven | کدوون

A Persian, right-to-left Next.js brand website for Codoven. Built with the App Router, React, TypeScript, locally hosted Vazirmatn and Lucide icons.

## Run locally

Requires Node.js 22.12 or newer for the full application.

```powershell
git clone https://github.com/armanasadian83/Codoven.git
cd Codoven
npm ci
npm run backend:install
npm run backend:dev
```

In a second terminal, open the same `Codoven` folder and run:

```powershell
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Open http://localhost:3000 for the website and http://localhost:3000/admin for the admin panel. NestJS listens on `127.0.0.1:4000`; Next.js forwards `/api/backend/*` to it. Copy `.env.example` to `.env.local` only if you need to change the backend URL.

```powershell
npm run typecheck
npm run build
npm run backend:test
npm run backend:build
npm run backend:start
# In another terminal:
npm run start -- --hostname 127.0.0.1 --port 3000
```

## Admin and backend

The Persian admin panel has its own responsive layout and routes: `/admin` (dashboard), `/admin/requests` (enquiries), and `/admin/admins` (admin records). Dashboard counts and service breakdowns come from the database. Requests support search, status/service filtering, pagination, status changes, assignments, internal notes, and status history. Admin records support adding, editing and activating/deactivating people. The role field is descriptive. Authentication, passwords and permission enforcement are intentionally not implemented; use this unauthenticated version locally.

The contact wizard submits real requests through the same-origin Next.js proxy. Submission errors retain entered values and allow retry. An idempotency key prevents duplicate requests when a successful submission is retried.

The independent `backend/` package uses NestJS modules, DTO validation, controllers, services and repositories. Repositories use parameterized SQL through a shared database adapter; transactions keep requests, service selections and history consistent. Numbered SQL migrations define normalized tables, foreign keys, checks and indexes. Only the seven service definitions are seeded; requests and admins start empty.

By default, the backend persists an embedded PostgreSQL database locally. Set `DATABASE_URL` in `backend/.env` to use a PostgreSQL server instead; see `backend/.env.example` and `backend/README.md` for database configuration. Startup applies pending migrations automatically. `npm run db:migrate` applies migrations explicitly. Local data and environment files are ignored by Git.

- `app/admin/`, `components/admin/`: admin routes, shell, dashboard, request tools and admin forms.
- `lib/admin/`: frontend API helper and response types.
- `app/api/backend/[...path]/route.ts`: allowlisted server-side API proxy.
- `backend/src/`: NestJS application and database adapter.
- `backend/migrations/`: versioned SQL schema and service seed.
- `backend/test/`: isolated API/database integration tests.
- `app/(site)/`: public pages and their shared header/footer layout; public URLs remain the same.

## Content and design

The homepage positions Codoven as a partner in building a coherent digital structure for organizations and companies. The Persian message, «زیرساختی برای یک سازمان منسجم», connects websites and automation to traceable workflows, connected information and coordinated teams. The catalog initially highlights corporate services, while all seven service offerings remain available through search and categories.

- `app/(site)/page.tsx`: server entry for the discovery homepage and shareable `q` searches.
- `app/globals.css`: responsive design, brand tokens, navigation and typography.
- `lib/services.ts`: service IDs, titles and descriptions.
- `lib/discovery.ts`: searchable catalog, qualitative comparison fields and deterministic recommendation rules.
- `lib/service-pages.ts` and `lib/service-content-*.ts`: distinct corporate service-page copy, use cases, workflows, scope, deliverables, integrations and FAQs.
- `components/home/`: search suggestions, category filters, service cards, comparison table, three-question recommendation dialog and five-step selection guide.
- `components/services/`: shared service-detail design and service-specific checklist download.
- `components/Header.tsx` and `components/Footer.tsx`: shared route navigation.
- `app/layout.tsx`: local font, language/direction and global metadata; `app/(site)/layout.tsx` provides the public header/footer.

## Pages

The navbar opens `/`, `/services`, `/compare`, `/process` and `/about`. Conversation/contact links open `/contact`.

The homepage also supports `/?q=...#catalog` searches and retains a comparison preview at `/#compare`. The “مقایسه” navigation item now opens the dedicated `/compare` workspace. Up to three real Codoven services can be selected, replaced and removed. The workspace includes suggested comparison sets, a searchable service picker with category filters, 12 qualitative criteria, criteria-group filters, differences-only mode, sticky table headings/criterion labels, reset/clear controls and copyable URLs that preserve the selected services and filters. Homepage comparison links carry the selected IDs to the workspace. `/compare?services=` preserves an explicitly empty selection. Data and URL helpers live in `lib/comparison.ts`; UI lives in `components/compare/`.

The questionnaire runs locally and suggests services from this catalog; it does not send an enquiry or invoke an external AI service. No ratings, prices, customer counts or testimonials are invented.

Each service opens its own page: `/services/website`, `/services/telegram`, `/services/ai`, `/services/mobile`, `/services/wordpress`, `/services/cms` and `/services/crm`.

All seven service pages now have complete Persian corporate content and a responsive layout. Homepage card and comparison links open the corresponding detail page. Each includes section navigation, an example workflow, organizational use cases, capability scope, delivery stages, integration considerations, deliverables, expandable FAQs and complementary service links. The checklist button prepares a service-specific UTF-8 text file locally; it does not submit an enquiry. Service pages are statically generated from the service IDs with their own metadata; unrecognized service paths return 404.

The `/contact` page is a Persian five-step wizard: name, phone, multiple services, project description and review/submit. It includes per-step validation, Persian/Arabic phone-digit support, editable review answers, keyboard navigation and reduced-motion styling. Draft values stay in component memory; submitting saves the request in NestJS and shows confirmation only after success. `components/contact/ContactWizard.tsx` and its CSS module own the UI; `lib/contact-form.ts` owns steps and validation.

The `/services` index presents all seven offerings in a responsive editorial list, with corporate summaries, capability labels and individual “مشاهده خدمت” links. The page uses the shared catalog content from `lib/discovery.ts` and is rendered as a server component in `components/services/ServicesIndex.tsx`, with scoped CSS. Both conversation links open the contact wizard.

The `/process` page has its own collaboration journey: discovery, scope, design, development/testing and launch. Each stage explains Codoven's responsibilities, the organization's contribution and expected outputs. An interactive preparation checklist and four FAQs help teams get ready for the first conversation. Copy lives in `lib/process.ts`; the journey and checklist are small client components under `components/process/`, with a server-rendered page shell and FAQs.

The `/about` page presents Codoven's organizational philosophy, supplied brand mark, brand story and three working principles. The contact section has labeled but genuinely empty address, phone, email and social fields; no social icons, profile URLs or sample contact values are rendered. Copy and the blank contact values live in `lib/about.ts`. Detail-page breadcrumbs return to the homepage catalog at `/#catalog`.

Brand palette: light blue `#81D4FA`, white `#FFFFFF`, gray `#DADADA`, dark text `#142536` and accessible darker-blue links. The brief's “white #000” was interpreted as white; `#000` is black.

The header and footer use the supplied Codoven SVG mark at `public/brand/codoven-icon.svg` beside the wordmark. Browser icons use the same artwork: a square-canvas SVG, PNG fallback and multi-size ICO; the Apple touch icon is letterboxed onto white. Raster variants are derived from the supplied transparent PNG without stretching the logo.

The earlier `components/ProjectBrief.tsx` component is retained for future use and is not rendered on the current pages. It prepares a local text download and has no submission backend.

The homepage opens with a full-width banner that fills the viewport beneath the navbar. Three native SVG wave layers (`public/images/hero-wave.svg`) move at different speeds, while a decorative VS Code-style editor types a short snippet, holds it and fades away in a repeating cycle. The headline and search ease toward the center as the editor disappears, then return lower when it reappears. This shared cycle pauses while a hero control has keyboard focus. These animations stop for reduced-motion preferences. The supporting discovery sections keep the geometric background (`public/images/discovery-facets.svg`). The earlier generated sculpture is retained for future use, but is not rendered. Font source: https://github.com/rastikerdar/vazirmatn (SIL Open Font License, included alongside font).
