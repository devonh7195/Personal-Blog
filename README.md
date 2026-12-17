# Personal Blog

A lightweight, editorial-minimalist personal blog built with **Astro**, **Markdown Content Collections**, and clean **vanilla CSS** (no Tailwind).

## Features

- **Editorial Design System**: Warm paper background (`#faf9f6`), deep charcoal ink (`#141413`), muted slate metadata, and a slate-blue accent (`#1d4e6f`), paired with *Newsreader*, *Inter*, and *JetBrains Mono*.
- **Single-File Site Config**: Configure your name, intro, LinkedIn URL, live site URL, and newsletter endpoint in [`src/config/site.ts`](src/config/site.ts).
- **Pages**:
  - `/` — Homepage with minimal header, compact intro, interactive topic filter pills, chronological post list, and elevated newsletter signup card.
  - `/writing` — Complete archive grouped by year with interactive topic filters.
  - `/writing/<slug>` — 720px reading column, thin top reading progress bar, automatic read time, *Share on LinkedIn* & *Copy Link* actions, Older/Newer navigation, and inline newsletter signup.
  - `/404` — Clean editorial not-found page.
- **Technical SEO**: Per-page `<title>`, meta descriptions, canonical URLs, Open Graph & LinkedIn preview cards (`1200×630` `public/og-default.png`), JSON-LD structured data (`WebSite` + `Person` on the homepage, `BlogPosting` on essays), automatic `sitemap-index.xml`, `/rss.xml`, `public/robots.txt`, and monogram `public/favicon.svg`.
- **Zero-Dependency LinkedIn Importer**: Convert posts (> 50 words, last 2 years) from LinkedIn's official `Shares.csv` export into Astro Markdown drafts (`draft: true`).

## Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Configuration

Edit [`src/config/site.ts`](src/config/site.ts) to set:

- `name` & `siteTitle`
- `intro` & `description`
- `linkedinUrl`
- `siteUrl` (also update the domain in `public/robots.txt`)
- `newsletterEndpoint` (Formspree, Buttondown, ConvertKit, etc.)

## Writing New Essays

Add a Markdown file in `src/content/writing/`:

```markdown
---
title: "Your Essay Title"
description: "A concise one-line summary shown in lists and social previews."
pubDate: 2026-12-01
tags:
  - "Finance"
  - "Operations"
draft: false
---

Your essay body in Markdown.
```

Files with `draft: true` are automatically excluded from the site, sitemap, and RSS feed.

## Importing LinkedIn Posts

Download your data archive from LinkedIn (`Settings & Privacy → Data privacy → Get a copy of your data`) and pass `Shares.csv` to the zero-dependency importer:

```bash
npm run import:linkedin -- /path/to/Shares.csv
```

Useful flags:

- `--dry-run` — Preview matching posts without creating files
- `--years 2` — Lookback window in years (default `2`)
- `--min-words 50` — Minimum word count threshold (default `50`)
- `--overwrite` — Replace existing draft files with the same slug
