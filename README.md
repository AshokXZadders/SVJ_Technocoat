# SVJ Technocoat — website redesign (editorial edition)

Open `index.html` in any browser. It's plain HTML, CSS and a little JavaScript, with no build step and no libraries.
Fonts are bundled in `fonts/` and the renders are in `assets/`, so everything works offline (except the service photos, see below).

## What's inside
| Path | What it is |
|---|---|
| `index.html` | The whole one-page site |
| `assets/hero-set.jpg` + `assets/hero-objects.webp` | Blender/Cycles hero still life, plus a transparent cut-out of the furniture so the wordmark can sit *behind* it |
| `assets/lineup.jpg` | "At the table" render: products lined up in seven finishes |
| `assets/finishes.jpg`, `assets/raw-stainless.jpg` | Before/after slider renders (also used inside the COLOUR lettering) |
| `assets/chamber.jpg` | Vacuum-chamber render for the process section |
| `assets/steel-furniture.jpg` | Blender render: laser-cut jali console (gold), dining chair (black chrome), drum stool (rose gold) |
| `assets/svj-mark.webp`, `assets/svj-logo-full.webp` | The SVJ logo from the current site, with a transparent background (mark for the header, full logo for the menu and footer) |
| `js/making.js` | Scroll-driven "from tube to chair" story: CNC tube bender → welder in full gear at a welding table → grind & polish → PVD coat → upholster |
| `js/laser.js` | Scroll-driven laser-cutting → PVD-coating animation (plain canvas, no libraries) |
| `fonts/` | Archivo (variable), Instrument Serif, JetBrains Mono (all SIL Open Font License) |

The Blender scenes are saved on the Mac in `~/SVJ_Website_Redesign/svj-pvd-finishes.blend` (scenes: HeroSet, Lineup, SteelFurniture, Scene, Chamber).

## Before going live
- In the Services list, the photos that appear on hover are loaded from the current site (`/wp-content/uploads/2023/09/...`). Keep those files on the server, or copy them into `assets/` and update the `data-img` paths.
- The quote form opens WhatsApp (+91 96381 03000) with the enquiry already written, so it needs no backend.
- The current site links `service@syjtechnocoat.com` in one place. That looks like a typo; this version uses contact@svjtechnocoat.com everywhere.
