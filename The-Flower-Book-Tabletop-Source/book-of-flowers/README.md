# A Book of Flowers

*For you :)*

A pocket garden with 51 illustrated pages, one hidden rose and a florist’s worktable. The book starts on its burgundy cover. Select **Open the book** or swipe to open the first page. The title at the upper left takes you back to the cover. Write a dedication there, or reopen the current page.

## Open the book

Open **A_Book_Of_Flowers.html** in the repository root in a recent browser. This single file includes the 3D book, textures, type, ambient sounds and piano. It works offline. On a phone you can also open the [hosted book](https://thebook-two.vercel.app). To edit the project, work in the folder containing this README and package.json.

## Flower names in Dari

Each page shows the English name, the scientific name in italics, then the Dari name in Noto Naskh Arabic. The font is embedded for offline reading. Open **Index** and search for **زنبق** to find Iris or **بابونه** to find Chamomile. English names, botanical names and meanings remain searchable. The index accepts both Persian and Arabic keyboard variants of yeh and kaf, optional marks and half-spaces.

The names use Afghan terms where available, with shared Persian garden names and loanwords for some imported plants. Regional names can vary. References include [the Afghan nursery catalogue](https://anngo.org.af/Catalogue/Catalogue_Dari_2013.pdf#page=114) for Dahlia and Jasmine, [the Ministry of Agriculture](https://www.mail.gov.af/ps/node/2806) for Sunflower, [the Afghan dictionary](https://www.afghan-german.net/upload/Tahlilha_PDF/hossainy_a_marefi_gule_shaqaaiq_in_qka.pdf) for Tulip, Poppy and Anemone, and [Pl@ntNet](https://identify.plantnet.org/fa/useful/species/Cosmos%20bipinnatus%20Cav./data) for Cosmos.

To change a local name, edit the third argument of its `plate()` entry in `src/catalog.ts` or the Golden Rose’s `dari` field in `src/secret.ts`. Keep the English name and the ID unchanged to preserve saved bouquets and links. Rebuild after making edits.

## Take a first tour

1. Tap the rose. The book settles flat and the flower grows from the spine. Drag to turn it. The open flower holds its pose when tapped. Double-tap the rose for a shower of petals. The left page explains the flower’s meaning. On phones the explanation sits below the illustration.
2. Pinch or scroll over the flower to inspect it in the brass lens. Drag to pan. Tap the flower to reset the view. The same gestures work on the bouquet. **Back to book** lifts the book to the same page.
3. Use the **+** under the red rose seven times. In the index, go to **05 · Chamomile**. Add two more stems. Give the butterfly a moment to arrive. The tiny cup on the printed page opens another surprise.
4. Open **My bouquet**. You can edit counts, write a letter, open the flower shop or make the bouquet immediately. Up to **120 stems** fit. Repeated stems vary in size, pose, hue and opening. To change their positions, choose the four-arrow icon, then drag one number to another or tap two numbers. Tap the icon again to finish.
5. The wand opens the designer. Choose a wrap, vase, basket or box. Wrapped bouquets offer ivory, kraft, black and vellum. Pick a ribbon colour, satin, linen or velvet, foliage and a tag. Apply to see the arrangement. The download button saves the bouquet at its current angle as a **1350 × 1650 PNG**.
6. The closing-book icon plays the ending. You can return to edit or choose **Send gift**.

Use the sun icon in reading mode to change the desk to Golden hour, Rainy afternoon, Midnight or Spring morning. Each has its own light and ambience. The automatic season follows the local calendar in the northern hemisphere. You can override it. The flower of the day changes at local midnight. 
## Music

This public edition plays the original piano music. The song starts on the first interaction allowed by the browser, loops through the book and continues into the bouquet. If the browser blocks the start, tap the sound icon. Use that button to mute or resume. On small screens it moves to the top bar when the flower opens. Audio pauses while the page is hidden.

The sun panel has separate **Music** and **Garden** sliders. **Choose song** replaces the built-in track on this device. Use the small cross beside the picker to restore it. The browser remembers the chosen file where local storage permits it. Newly chosen tracks stay local. The built-in song is included in a saved HTML gift.

### Build for a public website

The Vite project lives at `The-Flower-Book-Tabletop-Source/book-of-flowers`. With the files in this repository, `npm ci` followed by `npm run build` creates the piano edition in `dist/index.html`. This is the usual Vercel build. Keep personal recordings out of version control.

When updating the standalone file, run `npm run build:public` from this folder. Copy `public-book/index.html` over `A_Book_Of_Flowers.html` at the repository root. This command always selects the piano soundtrack, even if you have a personal track on your machine.

## Discoveries


Look for the ladybird. Read the last ordinary page at Midnight and check the small envelope. Visit every ordinary page to unlock the **Golden Rose** on page 52. Progress, preferences and selections use local browser storage when available. Local file handling, private browsing and clearing site data can affect persistence.

## A gift for someone

Use the quill to write a letter. **Let the flowers speak** suggests an editable verse based on the chosen flowers and quantities. A second tap restores the previous draft. The ribbon tag is a separate short note. The person who receives the gift breaks a wax seal, reads the animated letter and opens the bouquet.

- **Save gift file** makes a standalone personalized HTML file. Send this file yourself. It carries the dedication, selection and order, styling, built-in audio and atmosphere. Some mail and messaging services block HTML attachments.
- **Copy gift link** appears on a hosted book. Use a publicly accessible website if the recipient will be on another device. The full link includes the gift data after the hash. Keep the site online. Anyone with the link or file can read the contents.
- An opening time uses the recipient’s device clock. It is a playful delayed reveal and provides no access protection. A calendar reminder helps you remember when to send. Optional scheduled email requires your own sending service and explicit confirmation. See [DELIVERY.md](DELIVERY.md). No credentials are included.

## Controls and performance

Swipe on a phone or use the arrows. Desktop readers can pull either corner to vary the curl. A cancelled gesture returns to the same page. Touch devices animate only the print and a shaded crease, and prepare nearby prints on idle when supported. The tabletop replaces the small phone mesh with the full specimen. Repeated stems share geometry. Arrangements of one to five stems have individual layouts. Medium arrangements mix colours around a central bloom. Larger bouquets use a spiral. The wrapper, leaves and fillers adjust to the number and silhouette of the blooms. The bouquet message and the editor for personal letters are independent of the symbolic text on the flower pages.

Left and right arrows turn pages or rotate the open specimen. Home and End jump to the first and last entries. In 3D, use **+**, **−**, **0** to zoom and reset. Escape leaves editing, zoom, a panel or the tabletop. An ordinary visit or reload opens the cover. A direct link like `#page=5` opens Chamomile. A gift opens at its wax seal. The system’s reduced motion preference skips animation. The 3D surface effects, subtle wind and visitors use WebGL 2. The software fallback can be slower, with simpler surfaces and lighting.

## Edit and build

Use Node.js 24 and npm in the extracted folder containing `package.json`. In PowerShell or a terminal, run

```sh
npm ci
npm run dev
```

Open the development address printed by Vite. To check and build a portable copy, run

```sh
npm test
npm run build
```

The complete output is `dist/index.html`. You can rename this file and move it anywhere. The HTML beside `package.json` is the Vite development entry point. On Windows, double-click **Build.cmd** to install, test and build. The separate 3D collection is optional.

To rerun the touch and offline browser smoke test after building, use

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tools/browser-check.mjs
```

Set `CHROMIUM_PATH` to use an installed Chromium executable. Append `--software` to exercise the fallback. For a phone check, test fast swipes, interruption and portrait-to-landscape rotation, pinch on the fifth page, then make, edit, save and reopen the nine-stem arrangement described above.

## Source map

| Files in src | Purpose |
| --- | --- |
| catalog.ts, secret.ts | Names, palettes, forms, short meanings and symbolism, Golden Rose and daily selection |
| foliage.ts, clusters.ts, sprays.ts | Leaf shape and placement, spike and bell flowers, branched groups of blooms |
| botany.ts, living.ts, visitors.ts | Curved petals, buds, stamens, pollen, veins, wind, dew, light transmission, butterfly and falling petals |
| stage.ts, viewer.ts, fallback.ts | Rendering, zoom, rotation, camera, printing, shadows, stem handles, ending and software rendering |
| stems.ts, composition.ts, arrangement.ts, sprigs.ts, vessels.ts | Counts, placement, bloom variation, foliage, materials, containers, ribbon and tag |
| paper.ts, turn.ts, table.ts | Paper curl, touch transition, printed impressions and tabletop projection |
| main.ts, studio.ts, soundscape.ts | Navigation, controls, storage, room and sound mix |
| letters.ts, gift.ts, gift.css | Editable verses, envelope, opening time, sharing and reminders |
| style.css, motion.css, table.css, cover.css, edition.css | Typography, materials, responsive layout, light and motion |

## Flower studies

Each of the 51 flower pages and the Golden Rose has a foliage profile and a detailed flowering model. The leaves unfold from their own stem attachment points. Some plants, including the iris, retain long leaves. Bouquet counts refer to selected stems. One stem of jasmine, cherry blossom, Sweet William or forget-me-not carries several blooms.

See [the reference notes](PHOTO-REFERENCES.md) for the design of the specimens. The proportions are adapted to the page. The plants share the same viewing space, so their apparent sizes do not represent a common physical scale.

## Blender and credits

Run `npm run models` to export 52 independent GLBs to `models/`. Each opens in bloom and contains a 2.8-second **Grow** action. The browser adds shader effects and visitors at runtime. GLBs contain geometry, vertex colours and animation. Editing a GLB does not change the procedural source. The prebuilt wrap is `src/wrap.glb`. To regenerate it with Blender 4.3 or newer use `blender -b -t 4 -P art/wrap.py`. This overwrites the wrap.

The flowers are procedural artistic studies. See [PHOTO-REFERENCES.md](PHOTO-REFERENCES.md) for botanical references. The meanings in this book are creative interpretations of flower symbolism. The cover and paper adapt Ronil’s original prototype. The rooms, piano and ambient sounds were generated for the book. Source licensing is in LICENSE. Third-party notices for Three.js, GSAP, Dancing Script, Cormorant Garamond, Noto Naskh Arabic and Jost live in notices/ and travel with the HTML.
