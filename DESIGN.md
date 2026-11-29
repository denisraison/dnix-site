# Design

The look comes from the dnix design system in the 500k repo: `500k/design/dnix/`. Read its `README.md` for the rules; they are not restated here.

What this repo holds are copies:

| Here | Copied from | To update |
| --- | --- | --- |
| `public/styles/tokens.css` | `500k/design/dnix/tokens.css` | Change `tokens.json` there, run `node design/build.mjs` there, copy the file over (keep the header comment). |
| `public/logo/*.svg` | `500k/design/dnix/logo/` | Copy the files. Never redraw the symbol by hand. |
| `public/js/ripple.js` | The Ripple demo in `500k/design/dnix/fx/` (`demo-3.html`) | Same shader, rewritten on plain WebGL so the page ships no library. |
| `public/img/post-*.webp` | `500k/design/dnix/art/` (art 1, 2 and 3, rendered at 1080x1350, saved at 720x900) | Render there, then `magick in.png -resize 720x900 -quality 90 out.webp`. |
| `public/favicon.svg` | The small cut of the symbol on a night square | Hand-kept; change only if the symbol changes. |
| `public/og.png` | `og/og.html` in this repo | `playwright screenshot --viewport-size=1200,630 og/og.html public/og.png` |

How the page uses the system:

- Night is the front: the hero and the footer are `data-surface="night"`. Paper is for reading: every section between them.
- Yellow is only the person deciding. It appears in the symbol, in the hero effect's diamond and inside the post images. Never on text, buttons or rules.
- Serif speaks (headline, section statements), sans explains (sentences), mono counts (labels, buttons, the footer).
- One picture: the hero effect. A tap sends a ring through the dot field and the dots behind it settle into the symbol.
- Soft, not round: 10px on images, 6px on buttons.
