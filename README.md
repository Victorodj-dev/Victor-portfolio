# Victor O. portfolio

Standalone static portfolio. The complete deployable website is in dist/.
HTML, CSS, JavaScript, fonts, images, and videos are bundled locally.
No npm install or build step is required.

## Upload with GitHub Desktop

Extract this ZIP. Add the extracted victorodj-portfolio folder through
File > Add Local Repository. If it is not a Git repository, choose the
offered Create a Repository link. Keep all site files in this folder.
Commit the files, then Publish Repository with Keep this code private checked.

This export contains the current website files, not the original Git history.

## Vercel settings

- Framework: Other
- Root directory: repository root
- Build command: override enabled, empty
- Output directory: dist
- Install command: none
- Environment variables: none

The production site is public at https://victorodj.vercel.app/.
Keep deployment previews protected using the existing Vercel project settings.

## Search visibility

Production pages allow indexing and use canonical URLs, unique search metadata,
structured data and a public sitemap. See SEO.md for Search Console setup and
ongoing content work. Search Console verification and sitemap submission require
the owner's Google account and have not been performed by this repository.

Run `python scripts/check-seo.py` before publishing and
`python scripts/check-seo.py --live` after deployment. Keep both vercel.json and
dist/_headers free of blanket production noindex rules.

