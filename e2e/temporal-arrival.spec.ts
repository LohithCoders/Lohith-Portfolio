import {expect, test} from '@playwright/test';

test('desktop and mobile arrivals play the welcome line before the gold portfolio title', async ({browser}) => {
  test.setTimeout(90_000);
  for (const variant of [
    {name: 'desktop', width: 1440, height: 900, source: 'temporal-archive-desktop.mp4'},
    {name: 'mobile', width: 390, height: 844, source: 'temporal-archive-mobile.mp4'},
  ]) {
    const page = await browser.newPage({
      viewport: {width: variant.width, height: variant.height},
      reducedMotion: 'reduce',
    });
    await page.goto('/', {waitUntil: 'domcontentloaded'});

    const arrival = page.locator('.temporal-arrival');
    await expect(arrival).toBeVisible({timeout: 10_000});
    await expect(arrival.locator('.visually-hidden')).toHaveText('TO MY UNIVERSE', {timeout: 10_000});
    const portfolio = page.locator('.temporal-arrival--portfolio');
    await expect(portfolio).toBeVisible({timeout: 10_000});
    const guide = portfolio.locator('.temporal-arrival__guide');
    await expect(guide).toHaveText(/Scroll down\s*↓/);
    const guideBounds = await guide.boundingBox();
    expect(guideBounds?.x).toBeGreaterThan(0);
    expect((guideBounds?.x ?? 0) + (guideBounds?.width ?? 0)).toBeGreaterThanOrEqual(variant.width - 24);
    expect((guideBounds?.y ?? 0) + (guideBounds?.height ?? 0)).toBeGreaterThanOrEqual(variant.height - 24);

    const state = await portfolio.evaluate(element => ({
      source: element.querySelector('video')?.currentSrc,
      fallback: element.classList.contains('is-fallback'),
      title: element.querySelector('h1')?.innerText,
      size: [element.clientWidth, element.clientHeight],
    }));
    expect(state.source).toContain(variant.source);
    expect(state.fallback).toBe(false);
    expect(state.title).toBe("LOHITH'S\nPORTFOLIO");
    expect(state.size).toEqual([variant.width, variant.height]);
    await expect(page.getByText('Enter the archive')).toHaveCount(0);
    const sequence = await page.locator('main > section').evaluateAll(sections => sections.map(section => section.id));
    expect(sequence).toEqual(['universe', 'about', 'career-launchpad', 'profiles']);
    const firstSectionTop = await page.locator('#universe').evaluate(element => element.getBoundingClientRect().top);
    expect(Math.abs(firstSectionTop)).toBeLessThan(4);
    const scrollBeforeDismiss = await page.evaluate(() => window.scrollY);
    await page.mouse.wheel(0, 640);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBeforeDismiss);
    await expect(portfolio).toHaveCount(0);
    await expect(page.locator('#about')).toBeVisible();
    await expect(page.locator('#career-launchpad')).toBeAttached();
    await expect(page.locator('#profiles')).toBeAttached();
    await expect(page.getByText('08 destinations')).toBeVisible();
    await expect(page.getByText('Portfolio atlas')).toBeVisible();
    await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
    await expect(portfolio).toBeVisible();
    await expect(portfolio.locator('.visually-hidden')).toHaveText("Lohith's Portfolio");
    const replayFrame = await portfolio.locator('video').evaluate(element => {
      const video = element as HTMLVideoElement;
      return {paused: video.paused, time: video.currentTime};
    });
    expect(replayFrame.paused).toBe(true);
    expect(replayFrame.time).toBeGreaterThan(0);
    await page.mouse.wheel(0, 640);
    await expect(portfolio).toHaveCount(0);
    await page.evaluate(() => window.scrollTo({top: document.body.scrollHeight, behavior: 'instant'}));
    await expect(page.locator('.temporal-arrival')).toHaveCount(0);
    await page.close();
  }
});

test('rolling back after the arrival keeps the gold title over the completed cinematic', async ({browser}) => {
  test.setTimeout(90_000);
  const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'no-preference'});
  await page.goto('/', {waitUntil: 'domcontentloaded'});
  await page.evaluate(() => {
    const host = document.querySelector<HTMLElement>('.cinematic-host');
    if (host) window.scrollTo({top: host.offsetHeight + 10, behavior: 'instant'});
  });

  const portfolio = page.locator('.temporal-arrival--portfolio');
  await expect(page.locator('.temporal-arrival')).toBeVisible({timeout: 10_000});
  await expect(portfolio).toBeVisible({timeout: 15_000});
  await expect(portfolio.locator('.visually-hidden')).toHaveText("Lohith's Portfolio");
  const beforeDismiss = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 90);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(beforeDismiss);
  await expect(portfolio).toHaveClass(/is-leaving/);
  await expect.poll(() => portfolio.evaluate(element => Number(getComputedStyle(element).opacity))).toBeLessThan(1);
  const handoff = await portfolio.evaluate(element => ({
    overlay: Number(getComputedStyle(element).opacity),
    title: Number(getComputedStyle(element.querySelector('.temporal-arrival__copy')!).opacity),
  }));
  expect(handoff.title).toBeLessThan(handoff.overlay);
  expect(handoff.title).toBeLessThanOrEqual(.5);
  await expect(portfolio).toBeVisible();
  await page.mouse.wheel(0, 300);
  await expect(portfolio).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(beforeDismiss);

  const cinematicBottom = await page.locator('.cinematic-host').evaluate(element => element.getBoundingClientRect().bottom + window.scrollY);
  await page.evaluate(target => window.scrollTo({top: target + 200, behavior: 'instant'}), cinematicBottom);
  await page.waitForTimeout(100);
  await page.mouse.wheel(0, -640);
  await expect(portfolio).toBeVisible();
  await expect(portfolio.locator('.visually-hidden')).toHaveText("Lohith's Portfolio");
  await page.mouse.wheel(0, -320);
  await expect(portfolio).toBeVisible();
  await page.mouse.wheel(0, 640);
  await expect(portfolio).toHaveCount(0);
  await page.close();
});

test('reaching the end of the fifth scroll still starts the arrival sequence', async ({browser}) => {
  const page = await browser.newPage({
    viewport: {width: 390, height: 844},
    reducedMotion: 'no-preference',
  });
  await page.goto('/', {waitUntil: 'domcontentloaded'});
  await expect(page.locator('.sound-orb')).toBeVisible({timeout: 10_000});
  await page.evaluate(() => {
    const host = document.querySelector<HTMLElement>('.cinematic-host');
    if (host) window.scrollTo({top: host.offsetHeight + 2, behavior: 'instant'});
  });

  const arrival = page.locator('.temporal-arrival');
  await expect(arrival).toBeVisible({timeout: 10_000});
  await expect(arrival.locator('.visually-hidden')).toHaveText('WELCOME');
  const portfolio = page.locator('.temporal-arrival--portfolio h1');
  await expect(portfolio).toHaveText(/LOHITH'S\s*PORTFOLIO/, {timeout: 10_000});
  await page.waitForTimeout(7000);
  await expect(portfolio).toBeVisible();
  await expect(page.locator('.temporal-arrival__guide')).toBeVisible();
  await page.screenshot({path: 'test-results/arrival-after-fifth-scroll-mobile.png'});
  await page.close();
});

test('the scanned profile keeps AI developer and researcher boxes clear of the poster', async ({browser}) => {
  const page = await browser.newPage({
    viewport: {width: 1440, height: 900},
    reducedMotion: 'no-preference',
  });
  await page.goto('/', {waitUntil: 'domcontentloaded'});

  const scene = page.locator('.title-scene.skills-ready');
  await expect(scene).toBeVisible({timeout: 40_000});
  const developer = scene.locator('.case-role--developer');
  const researcher = scene.locator('.variant-brief');
  await expect(developer).toHaveCSS('opacity', '1');
  await expect(researcher).toHaveCSS('opacity', '1');
  await expect(developer).toContainText('AI DEVELOPER');
  await expect(researcher).toContainText('RESEARCHER');
  const exitAnimation = await scene.evaluate(element => {
    element.classList.add('disposing');
    const role = element.querySelector<HTMLElement>('.case-role--developer');
    return role ? getComputedStyle(role).animationName : '';
  });
  expect(exitAnimation).toBe('selection-depart');

  const boxes = await page.evaluate(() => {
    const getBounds = (selector: string) => {
      const rect = document.querySelector(selector)?.getBoundingClientRect();
      return rect ? {left: rect.left, right: rect.right} : null;
    };
    return {
      developer: getBounds('.case-role--developer'),
      poster: getBounds('.case-file'),
      researcher: getBounds('.variant-brief'),
    };
  });
  expect(boxes.developer?.right).toBeLessThan(boxes.poster?.left ?? 0);
  expect(boxes.researcher?.left).toBeGreaterThan(boxes.poster?.right ?? Infinity);
  await page.screenshot({path: 'test-results/character-scan-desktop.png'});
  await page.close();
});
