import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const HEADLINE = "More output isn't a better outcome.";
const EMAIL = 'denis@dnix.io';
const WIDTHS = [390, 820, 1440];

const html = readFileSync('public/index.html', 'utf8');
const llms = readFileSync('public/llms.txt', 'utf8');
const text = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

// Console errors and failed requests, collected from before the page loads.
function watch(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') { problems.push(m.text()); } });
  page.on('response', (r) => { if (r.status() >= 400) { problems.push(`${r.status()} ${r.url()}`); } });
  return problems;
}

test('the hero says who, the headline and one action: email', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText(HEADLINE);
  await expect(page.locator('.hero p')).toHaveText('Development life cycle and code quality in the age of AI.');
  const actions = page.locator('.hero a');
  await expect(actions).toHaveCount(1);
  await expect(actions).toHaveAttribute('href', `mailto:${EMAIL}`);
});

test('the sections come in order', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main h2')).toHaveText(['Who', 'The idea', 'Posts', 'Talks and workshops', 'Also built']);
});

test('the words are readable with JavaScript off', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('.hero a')).toBeVisible();
  await expect(page.getByText("I'm Denis Santos, an engineering manager in Brisbane.")).toBeVisible();
  await expect(page.locator('.pipeline li')).toHaveCount(6);
  await expect(page.locator('#flow img')).toBeVisible();
  await expect(page.locator('.posts a')).toHaveCount(3);
  await expect(page.locator('.built a')).toHaveCount(3);
  await expect(page.locator('footer')).toContainText('Brisbane');
  await context.close();
});

test('the first Tab stop is the email action, and every link can be reached', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.hero a')).toBeFocused();
  const links = await page.locator('a').count();
  for (let i = 1; i < links; i++) { await page.keyboard.press('Tab'); }
  await expect(page.locator('footer a').last()).toBeFocused();
});

test('post cards show their images and link to LinkedIn', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('.posts a');
  await expect(cards).toHaveCount(3);
  for (const card of await cards.all()) {
    await expect(card).toHaveAttribute('href', 'https://www.linkedin.com/in/denisraison');
    const img = card.locator('img');
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveAttribute('alt', /.{20,}/);
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  }
});

test('nothing on the page claims a talk, a client or a workshop yet', async ({ page }) => {
  await page.goto('/');
  // Nothing is booked: the talks band offers, it never reports a past talk, client or workshop.
  await expect(page.locator('#talks a')).toHaveAttribute('href', `mailto:${EMAIL}`);
  await expect(page.locator('main')).not.toContainText(/\b(I gave|I've given|I ran|spoke at|our clients|booked)\b/i);
});

test('llms.txt carries the same words as the page', async ({ page }) => {
  await page.goto('/');
  const flat = text(llms);
  for (const sel of ['h1', '.hero p', 'main .words p', '.pipeline b', '.legend span', '.posts b', '.built a', '.built p']) {
    for (const el of await page.locator(sel).all()) {
      expect(flat, `llms.txt is missing "${text(await el.textContent())}"`).toContain(text(await el.textContent()));
    }
  }
  for (const href of await page.locator('.built a, footer a').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''))) {
    expect(flat, `llms.txt is missing ${href}`).toContain(href.replace('mailto:', ''));
  }
});

test('llms.txt has no section the page lacks', async ({ page }) => {
  await page.goto('/');
  const onPage = (await page.locator('main h2').allTextContents()).map(text);
  const inFile = [...llms.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  expect(inFile).toEqual([...onPage, 'Contact']);
});

test('the JSON-LD and the meta tags agree with the page', async ({ page }) => {
  await page.goto('/');
  const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() ?? '{}')['@graph'];
  const ld = graph.find((n: { '@type': string }) => n['@type'] === 'Person');
  const business = graph.find((n: { '@type': string }) => n['@type'] === 'ProfessionalService');
  expect(business.founder['@id']).toBe(ld['@id']);
  expect(business.description).toBe(ld.description);
  expect(ld.name).toBe('Denis Santos');
  expect(ld.email).toBe(`mailto:${EMAIL}`);
  expect(ld.description).toContain(HEADLINE);
  expect(ld.address.addressLocality).toBe('Brisbane');
  const footer = await page.locator('footer a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  for (const url of ld.sameAs) { expect(footer).toContain(url); }
  const description = await page.locator('meta[name="description"]').getAttribute('content');
  expect(description).toBe(ld.description);
  expect(await page.locator('meta[property="og:description"]').getAttribute('content')).toBe(description);
  expect(text(llms)).toContain(description ?? 'missing');
});

test('the link preview image exists at 1200 by 630', async ({ page, request }) => {
  await page.goto('/');
  const url = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(url).toBe('https://dnix.io/og.png');
  const png = await (await request.get('/og.png')).body();
  expect(png.readUInt32BE(16)).toBe(1200);
  expect(png.readUInt32BE(20)).toBe(630);
});

test('no em dashes in what ships', () => {
  for (const [name, body] of [['index.html', html], ['llms.txt', llms]]) {
    expect(body, name).not.toContain('—');
  }
});

for (const width of WIDTHS) {
  test(`at ${width}px: no sideways scroll, fonts loaded, no console errors`, async ({ page }) => {
    const problems = watch(page);
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    for (const font of ["400 48px 'Instrument Serif'", "400 17px 'Inter Tight'", "600 12px 'Martian Mono'"]) {
      expect(await page.evaluate((f) => document.fonts.check(f), font), font).toBe(true);
    }
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const { scroll, client } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(scroll).toBeLessThanOrEqual(client);
    expect(problems).toEqual([]);
  });
}

test('every section is led by a picture', async ({ page }) => {
  await page.goto('/');
  for (const [section, picture] of [['#who', '.pipeline'], ['#idea', '.flow img'], ['#posts', '.posts img'], ['#built', '.window img'], ['#talks', '.sign']]) {
    await expect(page.locator(`${section} ${picture}`).first(), section).toBeAttached();
  }
  // And none is a pile of text: a label and a heading line, then at most two short lines.
  for (const words of await page.locator('main .words').all()) {
    expect(await words.locator('p:not(.lead)').count()).toBeLessThanOrEqual(2);
  }
});

test('images below the hero are WebP, sized, lazy and described', async ({ page }) => {
  await page.goto('/');
  const imgs = page.locator('main section img:not(.sign)');
  expect(await imgs.count()).toBe(7);
  for (const img of await imgs.all()) {
    await expect(img).toHaveAttribute('src', /\.webp$/);
    await expect(img).toHaveAttribute('width', /^\d+$/);
    await expect(img).toHaveAttribute('height', /^\d+$/);
    await expect(img).toHaveAttribute('loading', 'lazy');
    await expect(img).toHaveAttribute('alt', /.{20,}/);
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  }
});

test('the idea runs live over its still picture, and pauses off screen', async ({ page }) => {
  await page.goto('/');
  const canvas = page.locator('#flow canvas');
  await expect(canvas).toHaveAttribute('data-state', 'paused');
  await page.locator('#flow').scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute('data-state', 'running');
  await expect(page.locator('#flow i')).toBeVisible();
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute('data-state', 'paused');
});

test('the hero effect runs, and pauses once the hero is off screen', async ({ page }) => {
  await page.goto('/');
  const canvas = page.locator('.hero canvas');
  await expect(canvas).toHaveAttribute('data-state', 'running');
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute('data-state', 'paused');
});

test('reduced motion gets one still frame', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  const canvas = page.locator('.hero canvas');
  await expect(canvas).toHaveAttribute('data-state', 'still');
  // Two captures a moment apart are the same picture.
  const first = await canvas.screenshot();
  await page.waitForTimeout(400);
  expect((await canvas.screenshot()).equals(first)).toBe(true);
  // The idea keeps its still picture: the canvas stays hidden and the image shows.
  await page.locator('#flow').scrollIntoViewIfNeeded();
  await expect(page.locator('#flow canvas')).toHaveAttribute('data-state', 'still');
  await expect(page.locator('#flow canvas')).toHaveCSS('opacity', '0');
  await expect(page.locator('#flow img')).toBeVisible();
  await expect(page.locator('#flow i')).toBeHidden();
  await context.close();
});
