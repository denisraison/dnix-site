# Design

The look comes from the dnix design system in the 500k repo: `500k/design/dnix/`. Read its `README.md` for the rules; they are not restated here.

What this repo holds are copies:

| Here | Copied from | To update |
| --- | --- | --- |
| `public/styles/tokens.css` | `500k/design/dnix/tokens.css` | Change `tokens.json` there, run `node design/build.mjs` there, copy the file over (keep the header comment). |
| `public/logo/*.svg` | `500k/design/dnix/logo/` | Copy the files. Never redraw the symbol by hand. |
| `public/js/ripple.js` | The Ripple demo in `500k/design/dnix/fx/` (`demo-3.html`) | Same shader, rewritten on plain WebGL so the page ships no library. |
| `public/img/post-*.webp` | `500k/design/dnix/art/` (art 1, 2 and 3, rendered at 1080x1350, saved at 720x900) | Render there, then `magick in.png -resize 720x900 -quality 90 out.webp`. |
| `public/img/idea-in-order.webp` | `art/in-order.html` in this repo | `playwright screenshot --viewport-size=1600,600 art/in-order.html t.png`, then `magick t.png -quality 86 out.webp` |
| `public/js/flow.js` | The Through one point demo in `500k/design/dnix/fx/` (`demo-4.html`) | Same shader on plain WebGL. `idea-in-order.webp` is its still version. |
| `public/img/shelf-*.webp` | Real screenshots of shelfreport.com.au at 1280x800, taken 29 Nov 2026 | Open `/check?me=1` first so the visit is not counted, capture, `magick in.png -resize 1440x900 -quality 84 out.webp`. |
| `public/img/gitknown.webp` | A real screenshot of gitknown running on example worktrees made under /tmp | Run `gitknown -roots <dir>`, open a repo and a file, capture, crop to 1440x640. |
| `public/favicon.svg` | The small cut of the symbol on a night square | Hand-kept; change only if the symbol changes. |
| `public/og.png` | `og/og.html` in this repo | `playwright screenshot --viewport-size=1200,630 og/og.html public/og.png` |

How the page uses the system:

- Night is the front: the hero and the footer are `data-surface="night"`. Paper is for reading: every section between them.
- Yellow is only the person deciding. It appears in the symbol, in the hero effect's diamond and inside the post images. Never on text, buttons or rules.
- Serif speaks (headline, section statements), sans explains (sentences), mono counts (labels, buttons, the footer).
- Every section is led by a picture, and the kinds vary down the page: the hero effect, the pipeline drawn in HTML, the live stream through one diamond (the one full-width moment), the post images, real screenshots in a plain window frame. Talks and workshops is a night band with big type and the symbol, before the projects: nothing is booked yet, so there is no picture of a talk until a real one exists. Words are a label and at most two short lines.
- The pictures follow the system's rule: drawn by code from real material, or real screenshots. Never generated images, stock or photos.
- Soft, not round: 10px on images, 6px on buttons.
