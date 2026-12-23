import {chromium} from '@playwright/test';

async function testInteraction(){
  const browser=await chromium.launch({
    executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless:true
  });
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto('http://localhost:3000',{waitUntil:'networkidle',timeout:15000});
  await page.waitForTimeout(2000);

  // Click on the brain icon (skills)
  await page.click('button[data-node-id="skills"]');
  await page.waitForTimeout(1000);

  await page.screenshot({path:'test-results/interaction_card_verification.png'});
  console.log('✓ Interaction screenshot saved to test-results/interaction_card_verification.png');
  await browser.close();
}

testInteraction().catch(console.error);
