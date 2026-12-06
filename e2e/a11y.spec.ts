import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * axe checks of every menu screen, the in-run pause overlay and the static legal pages
 * (plan 09 §8.4): no serious or critical violations of WCAG 2.2 A / AA.
 */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectNoSeriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(TAGS)
    // the play field is a WebGL canvas; axe cannot see into it
    .exclude('canvas')
    .analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  const report = serious.map((v) => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).join('\n  ')}`);
  expect(report, report.join('\n')).toEqual([]);
}

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });

async function openStart(page: Page) {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: 'Cumulo' })).toBeVisible();
}

test('start screen', async ({ page }) => {
  await openStart(page);
  await expectNoSeriousViolations(page);
});

const MENU_PATHS: [string, (string | RegExp)[]][] = [
  ['campaign choice', ['Play']],
  ['cloud choice', ['Play', /^City/]],
  ['records', ['Records']],
  ['settings', ['Settings']],
  ['your data', ['Settings', /^Export, import, delete all/]],
  ['about', ['About']],
  ['accessibility statement', ['About', /^Accessibility/]],
  ['imprint (in-app)', ['About', /^Imprint/]],
  ['privacy (in-app)', ['About', /^Privacy/]],
  ['licences', ['About', /^Licences/]],
  ['playtest panel', [/^Playtest/]],
];

for (const [name, clicks] of MENU_PATHS) {
  test(name, async ({ page }) => {
    await openStart(page);
    for (const c of clicks) await button(page, c).click();
    await expectNoSeriousViolations(page);
  });
}

test('pause overlay in a run', async ({ page }) => {
  await openStart(page);
  await button(page, 'Play').click();
  await button(page, /^City/).click();
  await button(page, 'Start run').click();
  await button(page, 'Pause').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectNoSeriousViolations(page);
});

for (const path of ['imprint/', 'privacy/', 'de/imprint/', 'de/privacy/']) {
  test(`static page /${path}`, async ({ page }) => {
    await page.goto(`./${path}`);
    await expectNoSeriousViolations(page);
  });
}
