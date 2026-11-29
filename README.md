# dnix.io

My personal site. dnix is just my name said fast.

One page for engineering leads who click through from my posts about AI
engineering: who I am, the idea, the posts, and one thing to do, which is email
me. Every section leads with a picture. The top of the page is a dot field you
can tap; each tap sends a ripple out and the dots behind it settle into the
dnix symbol.

Live at https://dnix.io.

## Why it's built this way

No framework and no build step. Nothing to install. What you see in `public/`
is exactly what ships.

The words are plain HTML, so the page reads the same with JavaScript off. The
only scripts are the two effects (the dot field at the top and the stream in
"The idea"), and they're decoration: plain WebGL, no library, a still picture
under the second one for when it can't or shouldn't run. I write JSDoc on it and run
`tsc --noEmit` with strict on to check it (`tsconfig.json`).

```
public/               exactly what ships, nothing else
  index.html          every word on the page + JSON-LD
  llms.txt            the same words as markdown, for AI crawlers
  og.png              the link preview image, 1200x630
  favicon.svg         the small cut of the symbol
  robots.txt, sitemap.xml
  fonts/              Instrument Serif, Inter Tight, Martian Mono, self-hosted (OFL)
  logo/               the dnix symbol and wordmark
  img/                post images, the two drawn pictures, real screenshots (WebP)
  styles/
    tokens.css        the dnix design tokens, a copy (see DESIGN.md)
    site.css          the page
  js/
    gl.js             what the two effects share
    ripple.js         the hero effect
    flow.js           the live picture in "The idea"
og/og.html            source of og.png, not shipped
art/                  sources of the two drawn pictures, not shipped
tests/                Playwright, run against the real served page
```

## Changing the words

Edit `public/index.html`, then make the same change in `public/llms.txt` and,
if it touches the description, the JSON-LD and meta tags at the top of
`index.html`. The tests fail if the three disagree.

Anything I haven't written yet is marked `[?]` on the page, with an HTML
comment next to it saying what goes there. Deploy refuses to run while a `[?]`
is left.

## Run it

Any static server pointed at `public/`:

```bash
nix run .#serve        # or: python3 -m http.server 8000 --directory public
nix run .#dev          # same thing with live-reload when you save
```

## Tests

End-to-end with Playwright. It's installed system-wide here, so no node_modules:

```bash
playwright test
```

Covers the hero and its one action, the page with JavaScript off, keyboard
order, a picture in every section, the images (WebP, sized, lazy, described),
`llms.txt` and the JSON-LD agreeing with the page, the
link preview image, no sideways scroll and loaded fonts at 390, 820 and 1440
wide, and the effect pausing off screen and standing still under reduced
motion.

Typecheck:

```bash
nix flake check       # or: nix develop -c tsc --noEmit
```

## Deploy

Cloudflare Pages, straight upload:

```bash
nix run .#deploy
```
