import {chromium} from '@playwright/test';

async function testScroll(){
  const browser=await chromium.launch({
    executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless:true
  });
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto('http://localhost:3000',{waitUntil:'networkidle',timeout:15000});
  await page.waitForTimeout(2000);

  // 1. Top of page
  await page.screenshot({path:'test-results/scroll_0px.png'});

  // 2. Scrolled 400px down
  await page.evaluate(()=>window.scrollTo({top:400}));
  await page.waitForTimeout(800);
  await page.screenshot({path:'test-results/scroll_400px.png'});

  // 3. Scrolled 850px down
  await page.evaluate(()=>window.scrollTo({top:850}));
  await page.waitForTimeout(800);
  await page.screenshot({path:'test-results/scroll_850px.png'});

  console.log('✓ Scroll tests captured successfully.');
  await browser.close();
}

testScroll().catch(console.error);
