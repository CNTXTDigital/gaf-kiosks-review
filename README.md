# GAF Commercial kiosks: review site

Static review builds of the GAF Commercial trade show kiosks, by Context Digital.

- `index.html`: landing page listing the kiosks
- `tpo/`: EverGuard TPO kiosk (open `tpo/index.html`)
- One folder per kiosk as each is built

No build step. Host the repository root as a static site (Netlify: build command empty, publish directory `.`).
Review builds include a comments panel; set `COMMENTS = false` in a kiosk's `index.html` for show builds.
