# SEO and GEO Plan

This document defines the discoverability work for Splat Morph Lab. It separates crawler mechanics,
search presentation, useful public content, and AI citation readiness. None of these controls guarantees
ranking or citation.

## Current State

- `index.html` has a viewport declaration and product title, but no static description, canonical URL,
  social cards, structured data, or crawler-readable product copy.
- The application is a client-rendered, canvas-first Vite SPA. Important product explanations appear only
  after JavaScript runs or inside repository Markdown.
- There is no `public/robots.txt`, `public/sitemap.xml`, or public HTML documentation route.
- The repository identifies `https://morph-lab.vercel.app` as the demo link, but does not declare whether
  it or a custom domain is the permanent canonical host.
- There is no checked-in Search Console, Bing Webmaster Tools, analytics, or referral-measurement setup.
- The GitHub repository and detailed fractal documentation provide strong technical source material, but
  the deployed app does not expose crawlable links to topic-specific pages.

## What Controls What

| Surface | Purpose | Important limit |
| --- | --- | --- |
| `robots.txt` | Allows or denies crawler access to URL paths | It manages crawling; it is not a reliable `noindex` mechanism |
| `meta robots` / `X-Robots-Tag` | Controls indexing for a page or response | Preview deployments need environment-aware headers |
| Canonical link | Declares the preferred production URL for duplicate variants | Requires one confirmed permanent domain |
| XML sitemap | Lists canonical public URLs and update hints | It does not replace crawlable internal links |
| Static or prerendered HTML | Gives search and AI systems meaningful content without depending on WebGL startup | Must describe the real product, not keyword-stuffed hidden copy |
| Title and description | Influences search understanding and result presentation | Search engines may rewrite either field |
| Open Graph / social metadata | Controls link previews | Needs a stable, intentionally licensed preview image |
| JSON-LD | Identifies the software project and organization in machine-readable form | Claims, author, publisher, license, and URLs must be factual |
| Public technical pages | Build topical authority and answer specific questions | Each page must be useful to humans and internally linked |
| `llms.txt` | Optional index of useful project resources for systems that choose to read it | It is not a substitute for normal crawlability or an established ranking signal |

## Proposed Information Architecture

Keep the interactive app at `/`. Add lightweight, crawlable pages only where there is distinct user intent:

1. `/about` - what Splat Morph Lab is, who it is for, supported platforms, license, and project identity.
2. `/fractal-reveals` - the reveal workflow, representative constructions, controls, and real examples.
3. `/displacement-reveals` - geometry-linked reveal behavior, field families, and authoring controls.
4. `/cinematic-editor` - camera paths, keyframes, aspect ratios, effects tracks, and export workflow.
5. `/docs/fractal-effects` - a web-readable version of the code-grounded fractal math documentation.
6. `/open-source` - installation, renderer-porting guidance, repository, license boundary, and contribution path.

These should be real URLs with crawlable `<a href>` links. The WebGL application can remain client-rendered;
the informational routes should be static HTML or prerendered at build time so understanding the product does
not require loading a scene asset or executing the renderer.

## Delivery Phases

### Phase 1: Technical Baseline

- Confirm the canonical production domain and redirect every alternate production hostname to it.
- Add a production `robots.txt`, XML sitemap, canonical link, static title and description, Open Graph and
  social metadata, and factual `SoftwareApplication` JSON-LD.
- Allow production indexing while returning `X-Robots-Tag: noindex, nofollow` on Vercel preview deployments.
- Add a licensed 1200 x 630 social image that shows the real rendered product and recognizable editor UI.
- Verify source HTML, rendered HTML, response headers, sitemap URLs, and structured data in CI.

### Phase 2: Crawlable Product Content

- Build the focused routes above from the existing contributor and fractal documentation.
- Give each route a unique intent-led title, description, H1, concise summary, examples, and links to source.
- Link these pages from the app's Help and About surface and from each other.
- Keep claims concrete: browser support, effect behavior, renderer architecture, license, and actual controls.

### Phase 3: GEO and Technical Authority

- Publish concise definitions for Splat Morph Lab, Fractal Reveals, Displacement Reveals, and the Cinematic
  Editor, followed by code-grounded explanations and stable source links.
- Preserve named authorship, release dates, version history, license, repository, and correction paths.
- Add an optional `/llms.txt` only as a small directory of canonical public pages and repository docs.
- Keep OAI-SearchBot and other desired search crawlers allowed. Decide separately whether model-training
  crawlers such as GPTBot are allowed; search inclusion and training permission are different policies.
- Prefer original examples, measured behavior, shader equations, and portability notes over generic claims.

### Phase 4: Measurement and Maintenance

- Verify the canonical property in Google Search Console and Bing Webmaster Tools; submit the sitemap.
- Track search impressions, indexed pages, crawl errors, branded queries, documentation entry pages, GitHub
  referrals, and AI-search referrals where available.
- Add metadata and sitemap checks to release QA. Review public claims whenever controls or effect names change.
- Treat new effect families as content updates only when they have stable names, tested behavior, and useful
  documentation.

## Decisions Required

1. What is the permanent public domain: `morph-lab.vercel.app`, `splatmorphlab.com`, or another hostname?
2. Who is the first audience to optimize for: 3DGS artists, renderer engineers, creative technologists,
   World Labs users, or a ranked combination?
3. What category sentence should lead: an open-source Gaussian splat editor, a cinematic effects lab, a
   renderer reference implementation, or another positioning?
4. Which entity and person names may be published as creator, author, and maintainer? Is there a public logo?
5. Which production screenshots or demo scenes are cleared for marketing previews, documentation, and social cards?
6. Should search crawlers and AI search crawlers be allowed? Separately, should model-training crawlers be allowed?
7. Are privacy-preserving analytics acceptable, and which provider is preferred?
8. Which three to five search questions should the project answer better than any existing page?
9. Should technical docs live primarily on the deployed site, GitHub, or both with one canonical copy?
10. Is the public launch a permanent product, an open-source research project, or both under one identity?

## Verification Checklist

- Production and preview response headers have the intended index policy.
- Canonical and sitemap URLs use the confirmed production hostname and return `200`.
- Important copy exists in source or prerendered HTML and does not depend on WebGL success.
- Every indexed route has a unique title, description, H1, and crawlable internal links.
- Social cards use the correct product name, dimensions, and licensed imagery.
- Structured data matches visible claims and passes validation.
- `robots.txt` does not accidentally block JavaScript, CSS, or canonical content.
- Search Console rendered HTML matches the release build.
- Help and About links to public docs with stable URLs.
