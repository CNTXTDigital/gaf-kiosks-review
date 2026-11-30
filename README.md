# GAF Commercial kiosks: review site

Static review builds of the GAF Commercial trade show kiosks, by Context Digital.

- `index.html`: landing page listing the kiosks
- `tpo/`: EverGuard TPO kiosk (open `tpo/index.html`)
- One folder per kiosk as each is built

No build step. Host the repository root as a static site (Netlify: build command empty, publish directory `.`).
Review builds include a comments panel; set `COMMENTS = false` in a kiosk's `index.html` for show builds.

## Shared review comments
`netlify/functions/comments.mjs` serves `/api/comments` and stores comments in Netlify Blobs (one record per comment, per kiosk).
With a `GITHUB_TOKEN` environment variable set in Netlify, every change is also copied to `comments/<kiosk>.json`
on the `review-comments` branch (not published), so comments can be read from the repository.
Each kiosk folder has a `review-resolved.json`: notes from Context on comments that have been actioned, keyed by comment id.
Reviewers see those comments as resolved, with the note.

Netlify environment: `GITHUB_TOKEN` set Nov 30, 2026 (expires Feb 28, 2027; renew it then or the GitHub copy of comments stops).
