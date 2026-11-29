# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Engineering leads: CTOs, heads of engineering and senior engineers who click through from one of Denis's posts about AI engineering on LinkedIn (from Wed 2 Dec 2026). Usually on a phone, usually with one question: who is this, and is he worth talking to.

Not designed for: retail media buyers (they have shelf.dnix.io) and viewers of the dnix TikTok channel.

## Product Purpose

dnix.io is Denis Santos's own site, one page. It says who he is and what he thinks about building software with AI, shows the posts, and turns interest into an email. Success is an engineering lead emailing denis@dnix.io.

## Positioning

Pro AI, anti autopilot. More output isn't a better outcome: AI makes code cheap, so deciding what is worth building, with a person in the driver's seat, is the work now. A working software engineer saying this from practice, not a consultant or a course.

## One action

Email denis@dnix.io. The hero has that one link and nothing else to click.

## Capabilities and Constraints

- One page. No terminal (dropped 29 Nov 2026), no blog, no pricing.
- Every section is led by a picture, with a label and at most two short lines of text. A page with no picture is a pile of text.
- No framework, no build step, no npm. `public/` is served as-is; the one script is a plain ES module typed with JSDoc and checked by `tsc --noEmit`.
- The words are HTML in `public/index.html`. The hero effect is decoration and the page reads the same with JavaScript off.
- `public/llms.txt` and the JSON-LD in `index.html` mirror the words by hand. Playwright tests fail when they disagree.
- A gap in the copy is marked `[?]` on the page. `nix run .#deploy` refuses to ship while one is left.
- Cloudflare Pages, deployed with `nix run .#deploy`.

## Brand Commitments

- Name: dnix, "my name said fast". The look is the dnix design system (see DESIGN.md).
- English, first person, plain and direct. Only Denis's own words: no invented claims, slogans or testimonials. No em dashes.
- Names the role, never an employer, current or past.
- Nothing is booked yet: the page must not claim a talk, a client or a workshop.

## Evidence on Hand

- The LinkedIn posts (the cards link to the profile until each post has its own URL).
- Shelf Report, as something he built: one line and two real screenshots. It keeps its own site (shelf.dnix.io redirects to shelfreport.com.au).
- Open-source tools: github.com/denisraison/gitknown, github.com/denisraison/claude-plugins.

## Accessibility & Inclusion

WCAG AA contrast. Every link reachable by keyboard with a visible focus ring, targets at least 44px. No sideways scroll at 390px. Under `prefers-reduced-motion` the hero draws one still frame.
