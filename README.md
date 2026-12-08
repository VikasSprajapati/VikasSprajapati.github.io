# Vikas Prajapati: portfolio

A static multi-page site: plain HTML, one shared stylesheet and one shared script. It has no build step and no dependencies.

```
portfolio/
├─ index.html                        classic home: intro, stats, work cards, storefronts, experience, projects, skills, contact
├─ storm/                            the new "Alphabet Storm" design (index.html, work/, assets/css|js|fonts)
├─ work/
│  ├─ commerce-optimizer/index.html  case study 01
│  ├─ search-optimizer/index.html    case study 02
│  └─ zob-connect/index.html         case study 03
├─ Vikas_Prajapati_Resume.pdf        the resume download buttons point here
└─ assets/
   ├─ css/site.css                   all styles, shared by every page
   ├─ js/site.js                     theme, menu, animations, screenshot viewer
   ├─ img/vikas.jpg                  portrait (640×798)
   ├─ apps/                          app screenshots, with private data blurred
   ├─ stores/                        desktop and phone screenshots of each storefront
   └─ og-image.png                   social preview image (1200×630)
```

**Two designs (Dec 2026).** The site root is the **classic** design (the one that went live in Nov 2026). The
**new "Alphabet Storm" design** lives in `storm/` (`/storm/` online): its own `index.html`, `work/<slug>/` pages and
`storm/assets/{css,js,fonts}`, while images (`assets/apps`, `assets/stores`, `assets/img`) and the resume PDF are shared
from the root. Each design links to the other in its footer. Content changes (a new project, a new number) must be made in
both.

**Editing the storm design.** Its rail, phone menu, contact panel and footer come from `../portfolio-tools/shell.html` and
`form.html`. Run `python ../portfolio-tools/gen_cases.py .` from this folder: it rewrites `storm/work/*` and refreshes the
marked blocks (`<!-- shell:start -->` etc.) in `storm/index.html`. Don't edit those blocks by hand. The classic case pages
were made by `../portfolio-tools/gen_cases.prev.py` (kept for reference); edit them by hand now.

## Before publishing

1. Compile `main.tex` in Overleaf, download the PDF, and save it in this folder as
   **`Vikas_Prajapati_Resume.pdf`**. The three "Resume" / "Download resume" buttons link to that exact name.
2. Open `index.html` in a browser and click through it once.

## Publish on GitHub Pages

1. Create a public repo named **`VikasSprajapati.github.io`**. That name makes the site live at
   `https://vikassprajapati.github.io/`, which is the address the social preview tags use.
2. Upload the contents of this folder (not the folder itself) to the repo root.
3. In the repo, go to Settings → Pages → Build and deployment and set Source to "Deploy from a branch",
   with Branch `main` and folder `/ (root)`. The site goes live within a minute or two.
4. Check the preview card by pasting the URL into https://www.linkedin.com/post-inspector/ .

If you use a different repo name (the site would then be at `https://vikassprajapati.github.io/<repo>/`) or a custom domain,
update the URLs in the `<head>` of `index.html`: `canonical`, `og:url`, `og:image`, `twitter:image`, and the JSON-LD block.

## Updating the screenshots

The store screenshots were taken on 6 Nov 2026 with Playwright: desktop at 1440×900, phone at 390×780 @2x, with pop-ups
hidden. Some show seasonal banners. Re-take them when the stores change.
