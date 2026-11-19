# Search visibility

The preferred public site is https://victorodj.vercel.app/.

## Implemented

- Removed the private-preview crawl block in robots.txt and the noindex/nofollow directives from page metadata and hosting headers.
- Added unique search titles and descriptions for all nine pages. The Home and Information social descriptions and chosen cover image remain unchanged.
- Added self-referencing canonical links and permanent redirects for the older production aliases, trailing slashes and index.html duplicates.
- Published /sitemap.xml with the canonical page URLs and representative project images; linked it from /robots.txt.
- Added WebSite, Person, ProfilePage, CollectionPage, CreativeWork and BreadcrumbList JSON-LD where applicable. Only existing identity, services and project details are included.
- Preloaded the first project video poster on gallery pages and prioritized the first portrait on Information. Existing lazy loading remains on project images.

These changes make the public pages eligible for crawling and indexing. They do not establish that Google has indexed the site or guarantee any ranking.

## Finish Google Search Console setup

1. Open https://search.google.com/search-console/ using the Google account that should own the property.
2. Add a **URL prefix** property for `https://victorodj.vercel.app/`.
3. Choose HTML-tag verification and copy Google's actual verification meta tag. Add it to the home page's head, deploy it, then click Verify. Do not add a made-up verification token.
4. Submit `https://victorodj.vercel.app/sitemap.xml` in Sitemaps.
5. Inspect the home page and the most important project pages, run a live test and request indexing.
6. Monitor Page Indexing, Search Performance and Core Web Vitals. This repository cannot see the owner's Search Console account, and verification/submission has not been completed by this change.

Bing Webmaster Tools can import a verified Search Console property or use its own verification tag.

## Search strategy

Start with relevant, specific searches: Victor Akinkunmi, Victorodj, Victor O. design portfolio, product and visual designer, UI/UX designer in Lagos, Framer developer in Lagos, and project-specific searches such as architecture website design or expense tracker UI/UX design. Broad one-word searches such as designer, design and portfolio are highly competitive; metadata alone is not a ranking strategy.

The strongest next content work is to expand the existing project pages with real briefs, your role, design decisions, constraints, process, accessible interface screenshots, and substantiated outcomes. Publish original articles when there is something useful to share. Link to the portfolio from your own LinkedIn, Layers, Medium and other relevant profiles; seek genuine mentions from collaborators and clients. Avoid keyword stuffing, invented metrics, fake reviews, bought backlinks and thin duplicate pages.

## Maintenance

Run `python scripts/check-seo.py` before publishing and `python scripts/check-seo.py --live` after publishing. When adding a page, give it a unique title, description, canonical URL and truthful structured data; add the canonical URL to the sitemap. Keep a lastmod value out of the sitemap unless a trustworthy content-modification date is available.

Recheck canonical URLs and redirects if you move to a custom domain. Do not reintroduce a blanket noindex header on production.
