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

Before deploying, configure Vercel Authentication for All Deployments and
verify access while signed out. The existing site's private access settings
do not transfer with the source code.

## Before public launch

The current noindex metadata and robots.txt block indexing. Keep them during
private testing, then update them after public launch is approved.
Update Open Graph URLs from the earlier preview hostname to the final URL.
Translate dist/_headers rules into Vercel configuration if those headers are needed.
Test all nine routes directly and by navigation, including page refreshes.
