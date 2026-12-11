const { test, expect } = require('@playwright/test');

test('la saison suit la date (hiver en décembre, été en juillet)', async ({ page }) => {
  await page.goto('/');
  const res = await page.evaluate(() => ({
    hiver: saisonCourante(new Date(2026, 11, 11)),
    ete: saisonCourante(new Date(2026, 6, 14)),
    printemps: saisonCourante(new Date(2026, 3, 1)),
    automne: saisonCourante(new Date(2026, 9, 31)),
    attribut: document.documentElement.dataset.saison,
    flocons: document.querySelectorAll('#saisonCouche i').length,
  }));
  expect(res.hiver).toBe('hiver');
  expect(res.ete).toBe('ete');
  expect(res.printemps).toBe('printemps');
  expect(res.automne).toBe('automne');
  expect(['hiver', 'printemps', 'ete', 'automne']).toContain(res.attribut);
  expect(res.flocons).toBeGreaterThanOrEqual(0);
});
