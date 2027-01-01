# The Flower Book · Tabletop edition

An interactive book of fifty original, stylized 3D flowers. It opens to the red rose. Choose the title at the top left to see the original “Hey You” cover.

## Open the finished book

Open `dist/index.html` directly in a recent desktop or mobile browser with JavaScript enabled. The separate single-file download is the same build. The HTML includes the 3D engine, animation code, paper wrap, typography and tabletop artwork. It can run offline. For an online copy, serve that one file as `index.html` on any static host.

- Tap a flower to lower the open book onto the desk. A still print stays on the paper and the live flower grows from the center fold. Drag the flower to rotate it, tap to replay, or choose **Back to book** to lift the book to the same page.
- Drag a top or bottom corner inwards. Pull up or down as you drag to change the curl. A short, slow pull lets the sheet settle back. You can also use the arrows or search the index by name, botanical name or meaning.
- Select **Add to bouquet** beneath a flower. Tap again to remove it. Each species can appear once. Hearts in the index also select flowers.
- Choose **My bouquet**, check the selection and choose **Make bouquet**. Advancing past flower 50 also opens the arrangement. The wrapped bouquet rises from the open book. Drag to rotate it. **Save bouquet** downloads a 1350 × 1650 PNG of the current view. **Edit bouquet** lets you remove flowers.
- Use the left and right arrow keys to turn pages, Shift with an arrow to rotate, Home or End to jump to the first or last flower, and Escape to dismiss a panel or leave the tabletop view. The device's reduced-motion setting skips the transitions.
- Add `#cover` to the URL for the closed cover or `#page=12` for a particular flower.

Selections are kept in local browser storage when available. Browsers may isolate local files or clear private sessions. The app continues to work without storage. It does not send your selection anywhere or sync between devices.

## Work on the source

Use Node.js 24 and npm. From the extracted project folder, run these commands.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The root HTML file is a development entry point. For the standalone edition use the generated HTML in `dist`.

```sh
npm test
npm run build
npm run preview
```

## Customize the book

| File | What it controls |
| --- | --- |
| `src/catalog.ts` | The fifty flower names, meanings, original verses, palettes, forms, petal counts, layers and widths. Keep the IDs unique. |
| `src/botany.ts` | Stem curves, leaf veins, whorls, florets, pollen, and the closed and open geometry used in the growth animation. |
| `src/stage.ts` | Lights, camera, growth timing, rotation, bouquet placement, ribbon reveal and PNG export. |
| `src/paper.ts`, `src/turn.ts`, `src/motion.css` | Corner position, rolling crease, printed page strips, highlights and page shadows. |
| `src/table.ts`, `src/table.css` | The book’s angle on the desk, page thickness, anchored flower, mobile spread and controls. |
| `src/main.ts` | Navigation, search, selection, storage, touch controls and keyboard shortcuts. |
| `src/style.css`, `src/cover.css` | Responsive paper, binding, cover, typography and interface. |
| `src/fallback.ts` | A CPU renderer for devices without WebGL 2. It draws the same geometry and may run more slowly. |
| `art/wrap.py` | Blender source for the folded paper, satin bow and ribbon. |

The tests check the fifty flower models, wrap components, page alignment, curl continuity and both turning directions.

The book builds each flower on demand using Three.js and coordinates the motion with GSAP. Larger arrangements use lighter versions of the meshes. This keeps the standalone book small. The separate GLB collection is for 3D editing. Editing an exported GLB does not update the procedural model in this app.

## 3D assets

To recreate the animated GLB collection, run `npm run models` after installing the dependencies. This writes 50 individual files to `models/`. Each opens in full bloom and contains a 2.8-second **Grow** clip. Import a file through Blender's glTF 2.0 importer to inspect its geometry and animation. The flowers are artistic interpretations. The meanings and verses are creative choices.

The wrap is already included in `src/wrap.glb`. To regenerate it, run `blender -b -t 4 -P art/wrap.py` from the project folder using Blender 4.3 or newer, then rebuild the book. This replaces the current wrap file. The node names Paper, Ribbon and Bow are used in the reveal.

## Credits

The original cover emblem and styling are adapted from Ronil’s submitted prototype. The tabletop background is generated artwork. The source license is in `LICENSE`. Third-party notices for Three.js, GSAP, Cormorant Garamond and Jost are in `notices/` and included in the standalone edition.
