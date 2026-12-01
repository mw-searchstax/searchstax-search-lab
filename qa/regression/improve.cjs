const { assert, baseURL, chromium, firefox, webkit } = require('./runtime.cjs');
const { observeLesson, searchFields, ranking } = require('./live-lesson-diagnostics.cjs');
const { isSearchTraffic } = require('./search-traffic.cjs');

const engineName = process.env.QA_BROWSER || 'chromium';
const engines = { chromium, firefox, webkit };
const secondaryRoutes = [
  ['#lab-find-page', 'An Important Page Is Hard to Find'],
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

async function runDataFiltersLesson(page, app, openLab, picker) {
  const choice = picker.getByRole('radio', { name: 'Data Filters · Keep results in scope', exact: true });
  const title = 'Keep Results in the Right Section';
  const lesson = app.getByRole('region', { name: title, exact: true });
  const rule = name => lesson.getByRole('radio', { name, exact: true });
  const original = rule('Original results');
  const include = rule('Include Locations');
  const exclude = rule('Exclude News');
  const status = lesson.getByRole('status');
  const links = lesson.getByRole('list', { name: 'Search results' }).getByRole('link');
  const clinic = ['North Campus Clinic', 'South Campus Clinic'];
  const unfiltered = ['Flu Clinic Updates — 2024 Archive', 'Flu Clinic Updates — 2025 Archive', 'Flu Clinic Updates — 2026 Notice', ...clinic];
  const locations = [...clinic, 'Children’s Clinic', 'Central County Sleep Center', 'Central County University Hospital'];
  async function expectResults(total, titles) {
    await status.filter({ hasText: 'Showing 5 of ' + total + ' results.' }).waitFor();
    assert.deepEqual(await links.allTextContents(), titles);
  }

  // The other simulated lessons do not load the catalog, so intercept its first load.
  const catalog = /\/recorded-searches(?:-[\w-]+)?\.json(?:\?|$)/;
  let failedLoads = 0;
  await page.route(catalog, route => {
    if (failedLoads === 2) return route.fallback();
    failedLoads++;
    return route.fulfill({ status: 503 });
  });
  try {
    await choice.press('Space');
    assert.ok(await original.isChecked());
    const loadError = status.filter({ hasText: 'The recorded results couldn’t load.' });
    await loadError.waitFor();
    await include.press('Space');
    await loadError.waitFor();
    assert.equal(failedLoads, 2);
    const retry = lesson.getByRole('button', { name: 'Retry loading results', exact: true });
    await retry.press('Enter');
    await expectResults(8, locations);
    assert.ok(await include.isChecked());
    assert.ok(await include.evaluate(el => el === document.activeElement));
    assert.equal(await retry.isVisible(), false);
  } finally {
    await page.unroute(catalog);
  }

  const chooseAnother = lesson.getByRole('link', { name: 'Choose another lesson', exact: true });
  await chooseAnother.press('Enter');
  await lesson.waitFor({ state: 'hidden' });
  await choice.press('Space');
  assert.ok(await picker.isVisible());
  assert.ok(await original.isChecked());
  await expectResults(44, unfiltered);
  await original.press('ArrowDown');
  await expectResults(8, locations);
  assert.ok(await include.evaluate(el => el === document.activeElement));
  assert.equal(await status.getAttribute('aria-atomic'), 'true');
  assert.match(await status.ariaSnapshot(), /status: Showing 5 of 8 results/);
  await include.press('ArrowDown');
  await expectResults(40, [...clinic, 'Flu Shots: Appointment Information', 'General Health Services', 'Central County Locations']);
  assert.ok(await exclude.isChecked());
  await original.press('Space');
  await expectResults(44, unfiltered);
  assert.equal(await lesson.getByRole('link', { name: 'Try the Faceting lesson' }).getAttribute('href'), '#lab-facets-example');
  await lesson.getByText('Check this on your own site', { exact: true }).press('Enter');
  assert.ok(await lesson.getByRole('link', { name: 'Read the Data Filters setup guide' }).isVisible());
  const overflow = await lesson.evaluate(el => el.ownerDocument.documentElement.scrollWidth - el.ownerDocument.documentElement.clientWidth);
  assert.ok(overflow <= 1, 'Data Filters overflows the viewport: ' + overflow);
  await chooseAnother.press('Enter');
  await lesson.waitFor({ state: 'hidden' });
  assert.ok(await picker.evaluate(el => el === document.activeElement));

  await openLab('#lab-data-filters');
  const heading = lesson.getByRole('heading', { name: title, exact: true });
  await heading.waitFor();
  assert.ok(await heading.evaluate(el => el === document.activeElement));
  assert.ok(await choice.isChecked());
  assert.ok(await original.isChecked());
  await expectResults(44, unfiltered);
  assert.equal(await lesson.getByText('Check this on your own site', { exact: true }).isVisible(), false);

  return overflow;
}

async function runSimulatedLessons(page, embedded) {
  const attempted = [];
  const isSearch = url => isSearchTraffic(url) || url.pathname.endsWith('/__search-lab-recorded-search');
  await page.route(isSearch, route => {
    attempted.push(new URL(route.request().url()).pathname);
    return route.abort();
  });
  const app = embedded ? page.frameLocator('iframe') : page;
  const openLab = hash => embedded
    ? page.setContent('<style>body{margin:0;padding-inline:16px} iframe{width:100%;height:800px;border:0}</style>' +
      '<iframe title="Search Lab" src="' + baseURL + hash + '"></iframe>')
    : page.goto(baseURL + hash, { waitUntil: 'domcontentloaded' });
  const picker = app.getByRole('group', { name: 'Choose a lesson', exact: true });
  const spellChoice = picker.getByRole('radio', { name: 'Spell Check · Recover from a typo', exact: true });
  const promotionChoice = picker.getByRole('radio', { name: 'Promotions · Put a page first', exact: true });

  try {
    await openLab('#lab-home');
    await app.getByRole('link', { name: 'Start improving', exact: true }).press('Enter');
    await picker.waitFor();
    assert.equal(await picker.getByRole('radio').count(), 7);
    await spellChoice.press('Space');
    const spellHeading = 'Recover Searches With a Typo';
    const spell = app.getByRole('region', { name: spellHeading, exact: true });
    const spellStatus = spell.getByRole('status');
    const spelling = spell.getByRole('checkbox', { name: 'Turn on Spell Check', exact: true });
    const spellLinks = spell.getByRole('list', { name: 'Search results' }).getByRole('link');
    assert.equal(await spellStatus.innerText(), 'No results.');
    assert.equal(await spellLinks.count(), 0);
    assert.ok(await picker.isVisible());

    await spelling.press('Space');
    assert.equal(await spellStatus.innerText(), 'Showing results for rehabilitation. First 2 of 8 results.');
    assert.deepEqual(await spellLinks.allTextContents(), ['Rehabilitation', 'Simon Kelver']);
    assert.equal(await spellStatus.getAttribute('aria-atomic'), 'true');
    assert.match(await spellStatus.ariaSnapshot(), /status: Showing results for rehabilitation/);
    assert.ok(await spelling.evaluate(el => el === document.activeElement));
    await spell.getByRole('button', { name: 'Check “rehabilitation”', exact: true }).press('Enter');
    assert.match(await spellStatus.innerText(), /8 results with or without Spell Check/);
    await spelling.press('Space');
    assert.deepEqual(await spellLinks.allTextContents(), ['Rehabilitation', 'Simon Kelver']);
    await spell.getByRole('button', { name: 'Back to “rehabilitaton”', exact: true }).press('Enter');
    assert.equal(await spellStatus.innerText(), 'No results.');
    await spell.getByText('Check this on your own site', { exact: true }).press('Enter');
    assert.ok(await spell.getByRole('link', { name: 'Read the Spell Check setup guide' }).isVisible());
    await spell.getByRole('link', { name: 'Choose another lesson', exact: true }).press('Enter');
    await spell.waitFor({ state: 'hidden' });
    assert.ok(await picker.evaluate(el => el === document.activeElement));
    await spellChoice.press('Space');
    assert.equal(await spelling.isChecked(), false);
    assert.equal(await spell.getByText('Check this on your own site', { exact: true }).isVisible(), false);

    await spellChoice.press('ArrowDown');
    const promotionHeading = 'How can I put this year’s flu clinic notice first?';
    const promotion = app.getByRole('region', { name: promotionHeading, exact: true });
    const promotionStatus = promotion.getByRole('status');
    const promote = promotion.getByRole('checkbox', { name: 'Put the 2026 notice first', exact: true });
    const promotionLinks = promotion.getByRole('list', { name: 'Search results' }).getByRole('link');
    const archives = ['Flu Clinic Updates — 2024 Archive', 'Flu Clinic Updates — 2025 Archive'];
    const notice = 'Flu Clinic Updates — 2026 Notice';
    const order = async () => (await promotionLinks.allTextContents()).slice(0, 3);
    assert.ok(await promotionChoice.evaluate(el => el === document.activeElement));
    assert.ok(await picker.isVisible());
    assert.deepEqual(await order(), [...archives, notice]);
    await promote.press('Space');
    assert.deepEqual(await order(), [notice, ...archives]);
    assert.equal(await promotion.getByText('Promoted', { exact: true }).count(), 1);
    assert.equal(await promotionStatus.getAttribute('aria-atomic'), 'true');
    assert.match(await promotionStatus.ariaSnapshot(), /status: The 2026 notice moved from third to first/);
    await promotion.getByRole('button', { name: 'Check “transit access”', exact: true }).press('Enter');
    const transit = await order();
    assert.equal(transit[0], 'Transit Access');
    assert.equal(await promotion.getByText('Promoted', { exact: true }).count(), 0);
    assert.match(await promotionStatus.innerText(), /Transit Access is still first/);
    await promote.press('Space');
    assert.deepEqual(await order(), transit);
    await promotion.getByRole('button', { name: 'Back to “campus flu clinic”', exact: true }).press('Enter');
    assert.deepEqual(await order(), [...archives, notice]);

    const overflow = await promotion.evaluate(el => el.ownerDocument.documentElement.scrollWidth - el.ownerDocument.documentElement.clientWidth);
    assert.ok(overflow <= 1, 'Improve lesson overflows the viewport: ' + overflow);
    assert.equal(await promotion.getByRole('link', { name: 'Open the Promotions setup checklist' }).isVisible(), false);
    await promotion.getByText('Check this on your own site', { exact: true }).press('Enter');
    await promotion.getByRole('link', { name: 'Open the Promotions setup checklist' }).press('Enter');
    await app.getByRole('heading', { name: 'Do This in My Search App', exact: true }).waitFor();
    await app.getByRole('link', { name: 'Back to the Promotions Walkthrough', exact: true }).press('Enter');
    await promotionLinks.first().waitFor();
    assert.deepEqual(await order(), [...archives, notice]);
    assert.equal(await promote.isChecked(), false);
    await promote.press('Space');
    await promotion.getByRole('link', { name: 'Choose another lesson', exact: true }).press('Enter');
    await promotion.waitFor({ state: 'hidden' });
    assert.ok(await picker.evaluate(el => el === document.activeElement));

    for (const [hash, name, choice] of [
      ['#lab-spell-check', spellHeading, spellChoice],
      ['#lab-promotions', promotionHeading, promotionChoice],
    ]) {
      await openLab(hash);
      const heading = app.getByRole('heading', { name, exact: true });
      await heading.waitFor();
      assert.ok(await heading.evaluate(el => el === document.activeElement));
      assert.ok(await choice.isChecked());
    }
    const dataFiltersOverflow = await runDataFiltersLesson(page, app, openLab, picker);
    assert.deepEqual(attempted, [], 'The simulated Improve lessons should use embedded sample results');
    const contentWidth = await app.locator('html').evaluate(el => el.ownerDocument.defaultView.innerWidth);
    if (embedded) assert.equal(contentWidth, page.viewportSize().width - 32);
    return { simulatedLessons: 3, embedded, contentWidth, searchRequests: attempted.length, overflow: Math.max(overflow, dataFiltersOverflow) };
  } finally {
    await page.unroute(isSearch);
  }
}

async function runPickerKeyboard(page) {
  await page.goto(baseURL + '#lab-home', { waitUntil: 'domcontentloaded' });
  await page.getByRole('link', { name: 'Start improving', exact: true }).press('Enter');
  const picker = page.getByRole('group', { name: 'Choose a lesson', exact: true });
  await picker.waitFor();
  const choices = await picker.getByRole('radio').all();
  assert.equal(choices.length, 7);
  await page.keyboard.press('Tab');
  assert.ok(await choices[0].evaluate(el => el === document.activeElement));
  for (const choice of choices.slice(1)) {
    await page.keyboard.press('ArrowDown');
    assert.ok(await choice.isChecked());
    assert.ok(await choice.evaluate(el => el === document.activeElement));
  }
  for (const choice of choices.slice(2, -1).reverse()) {
    await page.keyboard.press('ArrowUp');
    assert.ok(await choice.isChecked());
    assert.ok(await choice.evaluate(el => el === document.activeElement));
  }
}

async function runImprove(page) {
  await page.goto(baseURL + '#lab-improve', { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Improve What People Find' }).waitFor();
  assert.equal(await page.getByRole('radio', { name: /Search Fields/ }).count(), 1);
  assert.equal(await page.getByRole('radio', { name: /Synonyms/ }).count(), 1);
  assert.equal(await page.getByRole('radio', { name: /Ranking/ }).count(), 1);
  assert.equal(await page.getByRole('radio', { name: /Faceting/ }).count(), 1);

  const fields = observeLesson(page, searchFields);
  await choose(page, 'Search Fields · Match text');
  await fields.waitFor(page.getByRole('heading', { name: '1 result', exact: true }));
  const comparison = page.getByRole('group', { name: 'Compare Search Fields results', exact: true });
  const before = comparison.getByRole('button', { name: 'Before', exact: true });
  const after = comparison.getByRole('button', { name: 'After', exact: true });
  assert.equal(await before.getAttribute('aria-pressed'), 'true');
  assert.ok(await page.getByText(/The visitor searched for travel vaccinations/).isVisible());
  await page.getByRole('button', { name: 'Include Service name', exact: true }).click();
  await fields.waitFor(page.locator('[data-improve-lesson="missing-page"]:visible').getByText('International Health', { exact: true }));
  assert.ok((await page.locator('.improve-preview__badge:visible').allTextContents()).includes('New match'));
  const match = page.locator('[data-improve-results] li').filter({ has: page.getByRole('link', { name: 'International Health', exact: true }) });
  assert.ok(await match.getByText('Matched in Service name · Travel Vaccinations', { exact: true }).isVisible());
  assert.equal(await after.getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Check this on your own site', exact: true }).click();
  const ownSite = page.locator('[data-improve-own-site]:visible');
  await ownSite.waitFor();
  assert.ok(await ownSite.getByText('Configurations → Basic Configurations → Search Fields', { exact: true }).isVisible());
  await page.getByText('Troubleshoot a missing page in Site Search', { exact: true }).click();
  await page.getByText('Confirm the Search Profile and indexed page', { exact: true }).click();
  assert.equal(await page.getByText('Ask the web team which Search App', { exact: false }).isVisible(), true);
  await page.getByRole('button', { name: 'Back to the lesson', exact: true }).click();
  await chooseAnotherLesson(page);
  await before.press('Enter');
  await fields.waitFor(page.getByRole('heading', { name: '1 result', exact: true }));
  assert.equal(await before.getAttribute('aria-pressed'), 'true');
  await after.press('Space');
  await fields.waitFor(match.getByText('Matched in Service name · Travel Vaccinations', { exact: true }));
  assert.equal(await after.getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Show original results', exact: true }).click();
  await page.locator('[data-improve-lesson="missing-page"]:visible').getByText('International Health is missing from the results.', { exact: true }).waitFor();

  await choose(page, 'Synonyms · Link terms');
  const synonyms = page.locator('[data-improve-lesson="synonyms"]');
  const synonymsComparison = synonyms.getByRole('group', { name: 'Compare Synonyms results' });
  const synonymsBefore = synonymsComparison.getByRole('button', { name: 'Before', exact: true });
  const synonymsAfter = synonymsComparison.getByRole('button', { name: 'After', exact: true });
  const synonymMatch = synonyms.getByText('One-way synonym from ENT to Otolaryngology', { exact: true });
  await synonyms.getByRole('heading', { name: '0 results', exact: true }).waitFor();
  assert.equal(await synonymsBefore.getAttribute('aria-pressed'), 'true');
  assert.ok(await synonyms.getByText('Lesson query “ENT”', { exact: true }).isVisible());
  await page.getByRole('button', { name: 'Add a synonym', exact: true }).click();
  await synonyms.getByRole('link', { name: 'Otolaryngology', exact: true }).waitFor();
  assert.ok(await synonymMatch.isVisible());
  assert.equal(await synonymsAfter.getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Check this on your own site', exact: true }).click();
  const synonymsOwnSite = synonyms.getByRole('region', { name: 'Check this on your own site' });
  assert.ok(await synonymsOwnSite.getByText('Optimizations → Synonyms', { exact: true }).isVisible());
  await page.getByRole('button', { name: 'Back to the lesson', exact: true }).click();
  await chooseAnotherLesson(page);
  await synonymsBefore.press('Enter');
  await synonyms.getByRole('heading', { name: '0 results', exact: true }).waitFor();
  assert.equal(await synonymMatch.isVisible(), false);
  await synonymsAfter.press('Space');
  await synonymMatch.waitFor();
  const synonymsDemo = synonyms.getByRole('button', { name: 'Try another demo search', exact: true });
  const synonymsInput = synonyms.getByRole('searchbox', { name: 'Search the website' });
  assert.equal(await synonymsInput.isVisible(), false);
  await synonymsDemo.press('Enter');
  assert.ok(await synonymsInput.evaluate(el => el === document.activeElement && el.value === ''));
  await synonymsInput.fill('orthopedics');
  await synonymsInput.press('Enter');
  await synonyms.getByRole('region', { name: 'Demo search preview' }).getByRole('link', { name: 'Adrian Pell', exact: true }).waitFor();
  await synonyms.getByRole('button', { name: 'Return to lesson search', exact: true }).press('Enter');
  assert.ok(await synonymMatch.isVisible());
  assert.equal(await synonymsAfter.getAttribute('aria-pressed'), 'true');
  assert.ok(await synonymsDemo.evaluate(el => el === document.activeElement));
  await page.getByRole('button', { name: 'Show original results', exact: true }).click();
  await synonyms.getByRole('heading', { name: '0 results', exact: true }).waitFor();

  const order = observeLesson(page, ranking);
  await choose(page, 'Ranking · Order results');
  const rankingLesson = page.locator('[data-improve-lesson="flu-clinic-order"]');
  const rankingComparison = rankingLesson.getByRole('group', { name: 'Compare Ranking results' });
  const rankingBefore = rankingComparison.getByRole('button', { name: 'Before', exact: true });
  const rankingAfter = rankingComparison.getByRole('button', { name: 'After', exact: true });
  const rankingCount = rankingLesson.getByRole('heading', { name: 'Top 5 of 44 results', exact: true });
  const clinic = rankingLesson.locator('[data-improve-results] > li').filter({ has: page.getByRole('link', { name: 'North Campus Clinic', exact: true }) });
  const clinicMove = clinic.locator('.improve-preview__badge').and(clinic.getByText('#4 → #1', { exact: true }));
  await order.waitFor(rankingCount);
  assert.ok(await rankingLesson.getByText('Lesson query “campus flu clinic”', { exact: true }).isVisible());
  assert.equal(await rankingBefore.getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Give title matches more weight', exact: true }).click();
  await order.waitFor(page.getByText('Same five results, new order.', { exact: false }));
  assert.ok(await clinicMove.isVisible());
  assert.equal(await rankingAfter.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByText('Need this year’s notice first?', { exact: true }).isVisible(), true);
  await page.getByRole('button', { name: 'Check this on your own site', exact: true }).click();
  const rankingOwnSite = rankingLesson.getByRole('region', { name: 'Check this on your own site' });
  assert.ok(await rankingOwnSite.getByText('Configurations → Advanced Configurations → Ranking', { exact: true }).isVisible());
  assert.ok(await rankingOwnSite.getByRole('link', { name: 'feature it with a Promotion' }).isVisible());
  await page.getByRole('button', { name: 'Back to the lesson', exact: true }).click();
  await chooseAnotherLesson(page);
  await rankingBefore.press('Enter');
  await order.waitFor(rankingBefore.and(rankingLesson.locator('[aria-pressed="true"]')));
  assert.equal(await clinicMove.isVisible(), false);
  await rankingAfter.press('Space');
  await order.waitFor(clinicMove);
  const rankingDemo = rankingLesson.getByRole('button', { name: 'Try another demo search', exact: true });
  const rankingInput = rankingLesson.getByRole('searchbox', { name: 'Search the website' });
  assert.equal(await rankingInput.isVisible(), false);
  await rankingDemo.press('Enter');
  assert.ok(await rankingInput.evaluate(el => el === document.activeElement && el.value === ''));
  await rankingInput.fill('orthopedics');
  await rankingInput.press('Enter');
  await rankingLesson.getByRole('region', { name: 'Demo search preview' }).getByRole('link', { name: 'Adrian Pell', exact: true }).waitFor();
  await rankingLesson.getByRole('button', { name: 'Return to lesson search', exact: true }).press('Enter');
  assert.ok(await clinicMove.isVisible());
  assert.equal(await rankingAfter.getAttribute('aria-pressed'), 'true');
  assert.ok(await rankingDemo.evaluate(el => el === document.activeElement));
  await page.getByRole('button', { name: 'Show original results', exact: true }).click();
  await rankingLesson.locator('[data-lesson-before][aria-pressed="true"]').waitFor();

  await choose(page, 'Faceting · Narrow results');
  const faceting = page.locator('[data-improve-lesson="facets"]');
  const facetComparison = faceting.getByRole('group', { name: 'Compare Faceting results' });
  const facetBefore = facetComparison.getByRole('button', { name: 'Before', exact: true });
  const facetAfter = facetComparison.getByRole('button', { name: 'After', exact: true });
  const providers = faceting.getByRole('checkbox', { name: 'Providers', exact: true });
  const allMatches = faceting.getByRole('heading', { name: '44 matches · 4 shown', exact: true });
  const providerMatches = faceting.getByRole('heading', { name: '8 provider matches · 2 shown', exact: true });
  await allMatches.waitFor();
  assert.equal(await facetBefore.getAttribute('aria-pressed'), 'true');
  assert.ok(await faceting.getByText('Lesson query “campus flu clinic”', { exact: true }).isVisible());
  await page.getByRole('button', { name: 'Apply Providers filter', exact: true }).click();
  await providerMatches.waitFor();
  assert.ok(await providers.isChecked());
  assert.equal(await facetAfter.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByText('Tessa Rowan', { exact: true }).isVisible(), true);
  assert.equal(await page.getByText('Mara Ellison', { exact: true }).isVisible(), true);
  await page.getByRole('button', { name: 'Check this on your own site', exact: true }).click();
  const facetsOwnSite = faceting.getByRole('region', { name: 'Check this on your own site' });
  assert.ok(await facetsOwnSite.getByText('Configurations → Basic Configurations → Faceting', { exact: true }).isVisible());
  await page.getByRole('button', { name: 'Back to the lesson', exact: true }).click();
  await chooseAnotherLesson(page);
  await facetBefore.press('Enter');
  await allMatches.waitFor();
  assert.equal(await providers.isChecked(), false);
  await providers.press('Space');
  await providerMatches.waitFor();
  assert.equal(await facetAfter.getAttribute('aria-pressed'), 'true');
  const facetsDemo = faceting.getByRole('button', { name: 'Try another demo search', exact: true });
  const facetsInput = faceting.getByRole('searchbox', { name: 'Search the website' });
  assert.equal(await facetsInput.isVisible(), false);
  await facetsDemo.press('Enter');
  assert.ok(await facetsInput.evaluate(el => el === document.activeElement && el.value === ''));
  await facetsInput.fill('orthopedics');
  await facetsInput.press('Enter');
  await faceting.getByRole('region', { name: 'Demo search preview' }).getByRole('link', { name: 'Adrian Pell', exact: true }).waitFor();
  await faceting.getByRole('button', { name: 'Return to lesson search', exact: true }).press('Enter');
  assert.ok(await providerMatches.isVisible());
  assert.ok(await providers.isChecked());
  assert.ok(await facetsDemo.evaluate(el => el === document.activeElement));
  await page.getByRole('button', { name: 'Show original results', exact: true }).click();
  await allMatches.waitFor();
}

async function runFreeSearchAndRoutes(page) {
  await choose(page, 'Search Fields · Match text');
  const input = page.locator('[data-improve-query]:visible');
  const demo = page.getByRole('button', { name: 'Try another demo search', exact: true });
  const after = page.getByRole('button', { name: 'After', exact: true });
  await after.click();
  await page.getByText('Matched in Service name · Travel Vaccinations', { exact: true }).waitFor();
  assert.equal(await input.count(), 0);
  await demo.press('Enter');
  await input.waitFor();
  assert.ok(await input.evaluate(el => el === document.activeElement && el.value === ''));
  await input.fill('orthopedics');
  await input.press('Enter');
  await page.getByText('Adrian Pell', { exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Return to lesson search', exact: true }).isVisible(), true);
  await page.getByRole('button', { name: 'Return to lesson search', exact: true }).click();
  await page.getByText('Matched in Service name · Travel Vaccinations', { exact: true }).waitFor();
  assert.equal(await after.getAttribute('aria-pressed'), 'true');
  assert.ok(await demo.evaluate(el => el === document.activeElement));

  const endpoint = await page.locator('[data-search-url]').first().getAttribute('data-search-url');
  assert.ok(endpoint, 'visitor search endpoint is present');
  let freeRetryRequests = 0;
  await page.route(endpoint + '**', route => {
    freeRetryRequests += 1;
    return freeRetryRequests === 1 ? route.abort() : route.fallback();
  });
  // A previously successful query is cached. Use a fresh fixture query to exercise Retry.
  await demo.click();
  await input.fill('rehabilitation');
  await input.press('Enter');
  const visitorRetry = page.locator('[data-visitor-output]:visible [data-visitor-retry]');
  await visitorRetry.waitFor();
  await visitorRetry.click();
  await page.getByText('Adrian Pell', { exact: true }).waitFor();
  assert.equal(freeRetryRequests, 2);
  await page.unroute(endpoint + '**');

  await page.goto(baseURL + '#lab-find-page', { waitUntil: 'domcontentloaded' });
  await page.locator('[data-clinic-comparison] tr').first().waitFor();
  assert.equal(await page.locator('[data-clinic-comparison] tr').count(), 5);
  assert.match((await page.locator('[data-clinic-comparison] tr').nth(2).innerText()), /2026 Notice/);
  await page.getByRole('link', { name: 'Try the Promotions walkthrough' }).click();
  await page.getByRole('heading', { name: 'How can I put this year’s flu clinic notice first?', exact: true }).waitFor();

  await page.goto(baseURL + '#lab-promotion-checklist', { waitUntil: 'domcontentloaded' });
  const checklist = page.locator('[data-promotion-checklist]');
  assert.ok(await checklist.getByText('Create New Promotion', { exact: true }).isVisible());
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
      const preview = page.getByRole('region', { name: 'Search preview', exact: true });
      const pager = preview.locator('#lab-pagination');
      const topResult = preview.locator('#lab-results .searchstax-search-result-title').first();
      const searchFinished = () => page.waitForFunction(() => document.querySelector('[data-lab-status]').textContent === '');
      await searchFinished();
      await pager.getByRole('button', { name: 'Next', exact: true }).waitFor();
      const originalTop = await topResult.textContent();

      const comparison = page.getByRole('group', { name: 'Ranking comparison', exact: true });
      await comparison.getByRole('button', { name: 'After', exact: true }).press('Enter');
      await searchFinished();
      await pager.getByRole('button', { name: 'Next', exact: true }).waitFor();
      assert.match(await preview.locator('[data-lab-summary]').innerText(), /44 results for “campus flu clinic”/);
      assert.notEqual(await topResult.textContent(), originalTop);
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
    const lessonsOnly = process.env.QA_IMPROVE_LESSONS_ONLY === '1';
    const simulated = await runSimulatedLessons(page, lessonsOnly && process.env.QA_IMPROVE_EMBED === '1');
    assert.deepEqual(errors, []);
    if (lessonsOnly) {
      console.log(JSON.stringify({ browser: engineName, version: browser.version(), width, ...simulated }));
      return;
    }
    await runPickerKeyboard(page);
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
