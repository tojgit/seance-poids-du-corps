const { test, expect } = require('@playwright/test');

test('cinq touches rapides sur le logo font surgir le coach, chaque touche compte une pompe', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#logo')).toBeVisible();
  // Les invitations éventuelles ne doivent pas gêner : on clique directement par script
  await page.evaluate(() => {
    for (let i = 0; i < 4; i++) document.getElementById('logo').click();
  });
  await expect(page.locator('.coach')).toHaveCount(0);
  await page.evaluate(() => document.getElementById('logo').click());
  await expect(page.locator('.coach')).toHaveCount(1);
  await page.evaluate(() => {
    const b = document.querySelector('.coachFig');
    b.click();
    b.click();
  });
  await expect(page.locator('.coachN')).toHaveText(/2\s*pompes/);
  await page.evaluate(() => document.querySelector('.coachX').click());
  await expect(page.locator('.coach')).toHaveCount(0);
});
