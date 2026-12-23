import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  
  // 1. Desktop full page
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:3000/contact', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'test-results/contact_after_desktop.png', fullPage: true });
  console.log('Saved contact_after_desktop.png');

  // 2. Desktop hovered on email link
  const emailLink = await page.$('a.contact-link[href^="mailto"]');
  if (emailLink) {
    await emailLink.hover();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'test-results/contact_after_hover.png' });
    console.log('Saved contact_after_hover.png');
  }

  // 3. Mobile viewport
  const mobilePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobilePage.goto('http://localhost:3000/contact', { waitUntil: 'networkidle' });
  await mobilePage.waitForTimeout(600);
  await mobilePage.screenshot({ path: 'test-results/contact_after_mobile.png', fullPage: true });
  console.log('Saved contact_after_mobile.png');

  await browser.close();
  console.log('Verification screenshots complete.');
})();
