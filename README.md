# Ibrahim Mustafa

[View the portfolio](https://theaipro.github.io/protofolio/)

An animated portfolio built with HTML, CSS and JavaScript. All media, fonts and the CV are local. The optional soundtrack is synthesized in the browser. External destinations such as LinkedIn, Replofy and GitHub need an internet connection.

## Open the portfolio

- Open `index.html` directly with its supporting files, or run `npm ci` and `npm run dev` with Node.js 22.12 or later.
- Run `npm run build` to produce the static site in `dist/` with separate project pages in `dist/work/`. Use `npm run preview` to serve that folder locally.
- The build also creates `output/Ibrahim-Mustafa-Portfolio.html`. This edition uses in-page project URLs and embeds artwork, product captures, fonts and the downloadable CV in one file.

## Interactions

- Open **Menu** for a full-screen chapter index. Hover or focus a chapter to change the photograph. The yellow dot marks the chapter you are reading. On touchscreens, swipe the photo or use the arrows beside it. Choose the photo or the chapter name to jump there. Escape closes the menu.
- Use the button beside the Cairo clock to replay the opening print sequence. The portrait flips to the mechanical falcon. Reduced motion skips the opening sequence.
- Open a project to try its three-step example. These demonstrations use illustrative data and have no connection to live systems.
- In **On screen**, pick a product or move through the photographs with the arrows. Select the photograph to enlarge it. Swipe or press left and right to navigate in the viewer. Zoom to inspect the details, and use Escape to close it.
- In About, flip the illustration to see the original profile photograph. In Journey, select a date or turn the notebook pages. In the Lab, choose a destination for the highlighted rook or open the list of four more projects.

## Update the content

Edit the homepage, cards and screenshot captions in `index.html`. The order of the cards controls the project navigation. Each card's `data-case` matches its link slug and its entry in `projects.js`, where the contribution, proof, demo steps and gallery album names live. The build checks these references before writing either edition.

The Replofy wordmark comes from its local brand assets. Palspace images are from its ribbon brand kit and tutorial screens. The executive screenshots show the desktop and mobile dashboard components rendered with illustrative data and the client mark omitted. The cover portrait and the football illustration are AI-assisted adaptations. The original group photo is excluded.

## Publishing

Pushing to `main` triggers the [Pages workflow](../../actions/workflows/pages.yml). It uses Node.js to generate the site with `npm run build:site` and publishes only `dist/`. No package installation is needed for this build. The generated pages use relative asset paths. Canonical links, sharing metadata and the sitemap use the Pages URL from the workflow. Set `SITE_URL` to override it locally.

The public files include the downloadable CV and the social preview in `assets/share.jpg`. Keep personal source material outside `assets/`. The offline edition, test screenshots and local video projects stay outside the repository.

## Checks

Install Chromium with `npx playwright install chromium` or set `CHROMIUM_PATH` to a local executable. Run `npm run check` to build both editions and test layouts, navigation, the opening sequence, project transitions and offline use. Set `TEST_URL` to a preview or hosted URL ending in a slash to test that site alongside the local portable edition.

DM Sans, Fraunces, Caveat and IBM Plex Mono are included with their licenses in `assets/`.
