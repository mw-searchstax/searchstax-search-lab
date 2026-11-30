const { assert, baseURL, chromium, firefox, webkit } = require('./runtime.cjs');
const { observeLesson, searchFields, ranking } = require('./live-lesson-diagnostics.cjs');
const { isSearchTraffic } = require('./search-traffic.cjs');

const engineName = process.env.QA_BROWSER || 'chromium';
const engines = { chromium, firefox, webkit };
const secondaryRoutes = [
  ['#lab-spell-check', 'Recover Searches With a Typo'],
  ['#lab-data-filters', 'Keep Results in the Right Section'],
  ['#lab-find-page', 'An Important Page Is Hard to Find'],
  ['#lab-promotions', 'How can I put this year’s flu clinic notice first?'],
  ['#lab-promotion-checklist', 'Do This in My Search App'],
  ['#lab-ranking-guide', 'Move Stronger Matches Up'],
  ['#lab-ranking-steps', 'Move Stronger Matches Up'],
  ['#lab-compare-ranking', 'Explore Search Fields and Ranking'],
  ['#lab-examples', 'Explore Search Fields and Ranking'],
];

async function choose(page, label) {
  await page.getByRole('radio', { name: label, exact: true }).check();
}

async function chooseAnotherLesson(page) {
  const button = page.locator('button:visible').filter({ hasText: 'Choose another lesson' });
  await button.first().waitFor();
  await button.first().click();
}

async function runRecordedRanking(page) {
  const requests = [];
  const isSearch = url => isSearchTraffic(url) || url.pathname.endsWith('/__search-lab-recorded-search');
  await page.route(isSearch, route => {
    requests.push(new URL(route.request().url()).pathname);
    return route.abort();
  });
  try {
    const demo = page.getByRole('group', { name: 'Demo site', exact: true });
    await demo.getByRole('radio', { name: 'Ranking · Order results' }).check();
    const preview = page.getByRole('region', { name: 'Ranking preview' });
    const table = preview.getByRole('table');
    const summary = preview.getByRole('status');
    const providers = preview.getByRole('checkbox', { name: 'Providers' });
    const view = preview.getByRole('combobox', { name: 'Results to show' });
    const boost = page.getByRole('spinbutton', { name: 'Preview boost' });
    const submit = page.getByRole('button', { name: 'Preview results' });
    const rows = () => table.locator('tbody tr').evaluateAll(items =>
      items.map(row => Array.from(row.cells, cell => cell.textContent)));

    async function submitAndCheckSummary(expected) {
      await submit.evaluate(button => button.scrollIntoView({ block: 'end', behavior: 'instant' }));
      const before = await page.evaluate(() => scrollY);
      await submit.click();
      assert.equal(await summary.innerText(), expected);
      const after = await summary.evaluate(element => {
        const { top, bottom } = element.getBoundingClientRect();
        return { top, bottom, height: innerHeight, scroll: scrollY, stacked: innerWidth <= 850 };
      });
      if (after.stacked) {
        assert.ok(after.scroll > before, 'Submitting the boost should scroll to the summary on a phone');
        assert.ok(after.top >= 0 && after.bottom <= after.height, 'The summary should fit inside the phone viewport');
      } else {
        assert.equal(after.scroll, before, 'Submitting the boost should preserve the desktop scroll position');
      }
    }

    assert.match(await boost.evaluate(input => document.getElementById(input.getAttribute('aria-describedby')).textContent),
      /At 1\.5×, matches in Title get 50% more weight than at 1×/);
    assert.equal(await summary.innerText(), '5 of 44 results moved');
    assert.deepEqual(await rows(), [
      ['Children’s Clinic', '7', '3', 'Up 4'],
      ['Central County Locations', '3', '4', 'Down 1'],
      ['Women’s Health', '4', '5', 'Down 1'],
      ['Endocrinology', '5', '6', 'Down 1'],
      ['Dermatology', '6', '7', 'Down 1'],
    ]);
    await view.selectOption('top');
    assert.equal((await rows()).length, 10);
    assert.deepEqual((await rows()).slice(0, 2), [
      ['North Campus Clinic', '1', '1', 'Same'], ['South Campus Clinic', '2', '2', 'Same'],
    ]);
    await view.selectOption('moved');
    await providers.press('Space');
    assert.equal(await summary.innerText(), '0 of 8 results moved');
    assert.equal(await view.isVisible(), false);
    assert.deepEqual(await rows(), [
      'Tessa Rowan', 'Mara Ellison', 'Miles Tavish', 'Nolan Vey', 'Soren Hale', 'Niko Maren', 'Iris Bellan', 'Dorian Weller',
    ].map((name, index) => [name, String(index + 1), String(index + 1), 'Same']));
    await submitAndCheckSummary('0 of 8 results moved');
    await providers.press('Space');
    assert.equal(await summary.innerText(), '5 of 44 results moved');
    assert.equal(await view.inputValue(), 'moved');

    await boost.fill('2');
    await boost.press('Enter');
    assert.match(await summary.innerText(), /no recording for a 2×/);
    assert.equal(await table.isVisible(), false);
    await boost.fill('1');
    await boost.press('Enter');
    assert.equal(await summary.innerText(), '0 of 44 results moved');
    await boost.fill('1.5');
    await submitAndCheckSummary('5 of 44 results moved');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 1, 'Ranking preview overflows the viewport: ' + overflow);
    assert.deepEqual(requests, [], 'The recorded Ranking preview must not request a search');
  } finally {
    await page.unroute(isSearch);
  }
}

async function runImprove(page) {
  await page.goto(baseURL + '#lab-improve', { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Improve What People Find' }).waitFor();
  assert.equal(await page.getByRole('radio', { name: /Search Fields/ }).count(), 1);
  assert.equal(await page.getByRole('radio', { name: /Synonyms/ }).count(), 1);
  assert.equal(await page.getByRole('radio', { name: /Ranking/ }).count(), 1);
  assert.equal(await page.getByRole('radio', { name: /Faceting/ }).count(), 1);
  await runRecordedRanking(page);

  const fields = observeLesson(page, searchFields);
  await choose(page, 'Search Fields · Match text');
  await fields.waitFor(page.getByRole('heading', { name: '1 result', exact: true }));
  await page.getByRole('button', { name: 'Include Service name', exact: true }).click();
  await fields.waitFor(page.locator('[data-improve-lesson="missing-page"]:visible').getByText('International Health', { exact: true }));
  assert.ok((await page.locator('.improve-preview__badge:visible').allTextContents()).includes('New match'));
  await page.getByRole('button', { name: 'Check this on your own site', exact: true }).click();
  await page.locator('[data-improve-own-site]:visible').waitFor();
  await page.getByText('Troubleshoot a missing page in Site Search', { exact: true }).click();
  await page.getByText('Confirm the Search Profile and indexed page', { exact: true }).click();
  assert.equal(await page.getByText('Ask the web team which Search App', { exact: false }).isVisible(), true);
  await page.getByRole('button', { name: 'Back to the lesson', exact: true }).click();
  await chooseAnotherLesson(page);
  await page.getByRole('button', { name: 'Show original results', exact: true }).click();
  await page.locator('[data-improve-lesson="missing-page"]:visible').getByText('International Health is missing from the results.', { exact: true }).waitFor();

  await choose(page, 'Synonyms · Link terms');
  await page.getByText('0 results', { exact: false }).waitFor();
  await page.getByRole('button', { name: 'Add a synonym', exact: true }).click();
  await page.getByText('Otolaryngology', { exact: true }).waitFor();
  assert.ok((await page.locator('.improve-preview__badge:visible').allTextContents()).includes('New match'));
  await page.getByRole('button', { name: 'Check this on your own site', exact: true }).click();
  await page.locator('[data-improve-own-site]:visible').waitFor();
  await page.getByRole('button', { name: 'Back to the lesson', exact: true }).click();
  await chooseAnotherLesson(page);
  await page.getByRole('button', { name: 'Show original results', exact: true }).click();
  await page.getByText('0 results', { exact: false }).waitFor();

  const order = observeLesson(page, ranking);
  await page.goto(baseURL + '#lab-flu-clinic-order', { waitUntil: 'domcontentloaded' });
  await order.waitFor(page.getByText('Top 5 of 44 results', { exact: true }));
  await page.getByRole('button', { name: 'Give title matches more weight', exact: true }).click();
  await order.waitFor(page.getByText('Same five results, new order.', { exact: false }));
  assert.equal(await page.locator('[data-improve-results]:visible').getByText('North Campus Clinic', { exact: true }).isVisible(), true);
  assert.equal(await page.getByText('Need this year’s notice first?', { exact: true }).isVisible(), true);
  await page.getByRole('button', { name: 'Check this on your own site', exact: true }).click();
  await page.locator('[data-improve-own-site]:visible').waitFor();
  await page.getByRole('button', { name: 'Back to the lesson', exact: true }).click();
  await chooseAnotherLesson(page);
  await page.getByRole('button', { name: 'Show original results', exact: true }).click();
  await page.getByText('Top 5 of 44 results', { exact: true }).waitFor();

  await choose(page, 'Faceting · Narrow results');
  await page.getByText('44 matches · 4 shown', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Apply Providers filter', exact: true }).click();
  await page.getByText('8 provider matches · 2 shown', { exact: true }).waitFor();
  assert.equal(await page.getByRole('checkbox', { name: 'Providers', exact: true }).isChecked(), true);
  assert.equal(await page.getByText('Tessa Rowan', { exact: true }).isVisible(), true);
  assert.equal(await page.getByText('Mara Ellison', { exact: true }).isVisible(), true);
  await page.getByRole('button', { name: 'Check this on your own site', exact: true }).click();
  await page.locator('[data-improve-own-site]:visible').waitFor();
  await page.getByRole('button', { name: 'Back to the lesson', exact: true }).click();
  await chooseAnotherLesson(page);
  await page.getByRole('button', { name: 'Show original results', exact: true }).click();
  await page.getByText('44 matches · 4 shown', { exact: true }).waitFor();
}

async function runFreeSearchAndRoutes(page) {
  await choose(page, 'Search Fields · Match text');
  const input = page.locator('[data-improve-query]:visible');
  await input.fill('orthopedics');
  await input.press('Enter');
  await page.getByText('Adrian Pell', { exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Return to lesson search', exact: true }).isVisible(), true);
  await page.getByRole('button', { name: 'Return to lesson search', exact: true }).click();
  await page.locator('[data-improve-lesson="missing-page"]:visible').getByText('International Health is missing from the results.', { exact: true }).waitFor();

  const endpoint = await page.locator('[data-search-url]').first().getAttribute('data-search-url');
  assert.ok(endpoint, 'visitor search endpoint is present');
  let freeRetryRequests = 0;
  await page.route(endpoint + '**', route => {
    freeRetryRequests += 1;
    return freeRetryRequests === 1 ? route.abort() : route.fallback();
  });
  // A previously successful query is cached. Use a fresh fixture query to exercise Retry.
  await input.fill('rehabilitation');
  await input.press('Enter');
  const visitorRetry = page.locator('[data-visitor-output]:visible [data-visitor-retry]');
  await visitorRetry.waitFor();
  await visitorRetry.click();
  await page.getByText('Adrian Pell', { exact: true }).waitFor();
  assert.equal(freeRetryRequests, 2);
  await page.unroute(endpoint + '**');

  await page.goto(baseURL + '#lab-spell-check', { waitUntil: 'domcontentloaded' });
  await page.getByLabel(/rehabilitaton/).check();
  await page.getByText('Spell Check recovers 8 results', { exact: false }).waitFor();
  await page.getByLabel('rehabilitation', { exact: true }).check();
  await page.getByText('Both searches return 8 results', { exact: false }).waitFor();

  await page.goto(baseURL + '#lab-data-filters', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Include Locations', { exact: true }).check();
  await page.getByText('Showing 5 of 8 results', { exact: true }).waitFor();
  await page.getByLabel('Exclude News', { exact: true }).check();
  await page.getByText(/with Exclude News/).waitFor();

  await page.goto(baseURL + '#lab-find-page', { waitUntil: 'domcontentloaded' });
  await page.locator('[data-clinic-comparison] tr').first().waitFor();
  assert.equal(await page.locator('[data-clinic-comparison] tr').count(), 5);
  assert.match((await page.locator('[data-clinic-comparison] tr').nth(2).innerText()), /2026 Notice/);
  await page.getByRole('link', { name: 'Try the Promotions walkthrough' }).click();
  await page.getByRole('heading', { name: 'How can I put this year’s flu clinic notice first?', exact: true }).waitFor();

  await page.goto(baseURL + '#lab-promotions', { waitUntil: 'domcontentloaded' });
  const promotion = page.locator('[data-lab-screen="promotions"]');
  await promotion.locator('[data-promotion-results]').getByText('Flu Clinic Updates — 2024 Archive', { exact: true }).waitFor();
  await promotion.locator('[data-promotion-feature]').check();
  await promotion.locator('[data-promotion-results]').getByText('Promoted', { exact: true }).waitFor();
  await promotion.getByRole('button', { name: /Check/ }).click();
  await promotion.locator('[data-promotion-outcome]').getByText('This search doesn’t contain', { exact: false }).waitFor();

  await page.goto(baseURL + '#lab-promotion-checklist', { waitUntil: 'domcontentloaded' });
  const checklist = page.locator('[data-promotion-checklist]');
  await checklist.getByText('Explain it to a teammate', { exact: true }).click();
  await page.locator('#lab-promotion-profile').fill('Staging / Main');
  await page.locator('#lab-promotion-query').fill('campus flu clinic');
  await page.locator('#lab-promotion-page').fill('Flu Clinic Updates — 2026 Notice');
  await page.locator('#lab-promotion-match').selectOption('contains');
  await checklist.getByRole('button', { name: 'Copy request for a teammate', exact: true }).click();
  assert.match(await checklist.locator('[data-promotion-request]').inputValue(), /Match type — Contains/);

  for (const [hash, heading] of secondaryRoutes) {
    await page.goto(baseURL + hash, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: heading, exact: true }).waitFor();
    assert.equal(await page.getByRole('link', { name: /Back to/ }).first().isVisible(), true, hash);
    if (hash === '#lab-compare-ranking') {
      await page.getByText('Unfiltered results for', { exact: false }).waitFor();
      assert.equal(await page.locator('[data-lab-comparison-table] tbody tr').count(), 5);
    }
  }
  return { freeRetryRequests };
}

async function runRetry(page) {
  const endpoint = await page.locator('[data-search-url]').getAttribute('data-search-url');
  assert.ok(endpoint, 'demo endpoint is present');
  await page.goto('about:blank'); // Start with an empty search cache for the injected failure.
  let requests = 0;
  await page.route(endpoint + '**', route => {
    requests += 1;
    return requests === 1 ? route.abort() : route.fallback();
  });
  await page.goto(baseURL + '#lab-improve', { waitUntil: 'domcontentloaded' });
  await choose(page, 'Search Fields · Match text');
  const retry = page.getByRole('button', { name: 'Retry search', exact: true });
  await retry.waitFor();
  assert.match(await page.getByText('The Central County results couldn’t load.', { exact: true }).innerText(), /couldn’t load/);
  await retry.press('Enter');
  await page.locator('[data-improve-lesson="missing-page"]:visible').getByText('International Health is missing from the results.', { exact: true }).waitFor();
  assert.equal(await retry.isVisible(), false);
  assert.equal(requests, 2);
  return page.evaluate(() => {
    const active = document.activeElement;
    return { tag: active.tagName, label: active.tagName === 'BUTTON' ? active.textContent.trim() : undefined };
  });
}

async function main() {
  const engine = engines[engineName];
  assert.ok(engine, 'Choose chromium, firefox, or webkit');
  const browser = await engine.launch(engineName === 'chromium' ? { channel: 'chrome' } : {});
  try {
    const width = Number(process.env.QA_WIDTH || 1440);
    const context = await browser.newContext({ viewport: { width, height: width <= 850 ? 844 : 960 } });
    const page = await context.newPage();
    page.setDefaultTimeout(18000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await runImprove(page);
    const freeSearch = await runFreeSearchAndRoutes(page);
    const retryFocus = await runRetry(page);
    assert.deepEqual(errors, []);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 1, 'Horizontal overflow: ' + overflow);
    console.log(JSON.stringify({ browser: engineName, version: browser.version(), width, overflow, ...freeSearch, retryRequests: 2, retryFocus }));
    await context.close();
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
