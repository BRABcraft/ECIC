# ECIC’27 website and brand

East Coast Innovation Conference, Saturday, May 22, 2027, Batten University, Virginia Beach, Virginia.

Open `index.html` to view the site. It is plain HTML, CSS and one small script, so any static host works, including GitHub Pages.

## What is where

| Path | Contents |
|---|---|
| `*.html`, `press/` | Finished pages. Generated: edit `source/`, not these |
| `assets/` | Stylesheet, script, Inter font, maps, icons, social card |
| `documents/` | Conference overview and press release, each as Word and PDF |
| `brand/` | Brand guidelines, logo files (SVG and PNG) and the logo pack |
| `source/` | Everything the above is built from |

## Updating the site

1. Edit a file in `source/`:
   - `data/event.json`: date, address, contact, registration link, website address
   - `data/speakers.json`: confirmed speakers
   - `data/schedule.json`: the agenda, used on Home, Schedule and in the overview document
   - `data/announcements.json`: items on the home page
   - `pages/`: page text
2. Run `py source/build.py`. It needs only Python.

To add a speaker, put the portrait (4:5) in `assets/img/speakers/` and add an entry:

```json
[{"name": "Full Name", "role": "Title, Organization", "bio": "One or two sentences.", "photo": "full-name.jpg"}]
```

The date also appears as text in page copy, `ecic27.ics` (in `build.py`) and the Word documents. If it changes, search the `source` folder for `May 22`.

## Before publishing

- `site_url` in `event.json` is set to `https://brabcraft.github.io/ECIC`. Social previews and the sitemap need the real address, so change it if the site is hosted elsewhere.
- The press release is dated December 24, 2026. If it goes out on another day, change the date in `event.json`, `announcements.json`, the release page and `build_docs.js`.

## Rebuilding documents and graphics

Only needed when their content changes.

```
npm install docx puppeteer-core
node source/documents/render.js          # brand guidelines, social card, document pictures
node source/documents/build_docs.js      # Word documents
powershell -ExecutionPolicy Bypass -File source/documents/export_pdf.ps1
py source/graphics/build_maps.py         # needs: py -m pip install shapely
py source/graphics/build_logo.py brand/logo/svg   # needs: py -m pip install fonttools
```

## Confirmed and not confirmed

Confirmed: name, date, hours, venue (campus of Batten University, 5817 Wesleyan Drive), organizer, free registration on Eventbrite, and a program of talks, poster exhibitions and vendor showcases.

Not confirmed, and marked that way everywhere: speakers, sponsors, session times and titles, building and rooms, parking, food and hotels.

## Credits

Inter by The Inter Project Authors, SIL Open Font License (`assets/fonts/OFL-LICENSE.txt`). Shoreline from Natural Earth, public domain.
