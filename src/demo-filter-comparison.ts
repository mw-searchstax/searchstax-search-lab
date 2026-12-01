import { demoResultTitle } from './demo-content.js';
import { lessonStartEvent } from './lesson-progress';
import { readRecordedSearch } from './recorded-searches';
import { webURL } from './web-url.js';

const rules = {
  original: {
    filter: '',
    effect: 'News notices appear above clinic locations.',
  },
  include: {
    filter: 'demo_content_type_s:"location"',
    effect: 'Only location pages can appear.',
  },
  exclude: {
    filter: '-demo_content_type_s:"news"',
    effect: 'News pages are hidden. Other content types can still appear.',
  },
};

type RecordedPage = {
  numFound: number;
  docs: { url: string; title: string | string[] }[];
};

function renderResults(list: HTMLOListElement, page: RecordedPage) {
  list.replaceChildren(...page.docs.flatMap(result => {
    const url = webURL(result.url);
    if (!url) return [];
    const item = document.createElement('li');
    item.className = 'promotions-lab__result';
    const link = document.createElement('a');
    link.href = url;
    link.textContent = demoResultTitle(Array.isArray(result.title) ? result.title[0] : result.title) || url;
    item.append(link);
    return [item];
  }));
}

export function setupDataFilters(section: HTMLElement) {
  const options = 'input[name="lab-data-filter-rule"]';
  const original = section.querySelector<HTMLInputElement>(options + '[value="original"]')!;
  const status = section.querySelector<HTMLElement>('[data-lab-filter-status]')!;
  const results = section.querySelector<HTMLOListElement>('[data-lab-filter-results]')!;
  const retry = section.querySelector<HTMLButtonElement>('[data-lab-filter-retry]')!;
  const feedback = retry.parentElement!;
  const takeaway = section.querySelector<HTMLElement>('[data-lab-filter-takeaway]')!;
  const next = section.querySelector<HTMLElement>('[data-lab-filter-next]')!;
  let revision = 0;

  async function render() {
    const current = ++revision;
    const focusAtStart = document.activeElement;
    const selected = section.querySelector<HTMLInputElement>(options + ':checked') ?? original;
    const rule = rules[selected.value as keyof typeof rules];
    const query = new URLSearchParams({ model: 'Main Profile', q: 'campus flu clinic', start: '0', rows: '5' });
    if (rule.filter) query.set('fq', rule.filter);
    status.textContent = 'Loading recorded results…';
    results.hidden = true;

    try {
      const recording = await readRecordedSearch(query);
      if (current !== revision) return;
      const page = recording?.response as RecordedPage | undefined;
      if (!page || !Number.isSafeInteger(page.numFound) || !Array.isArray(page.docs)) {
        throw new Error('The recording did not contain search results.');
      }
      renderResults(results, page);
      status.textContent = 'Showing ' + results.childElementCount + ' of ' + page.numFound + ' results. ' + rule.effect;
      results.hidden = false;
      if (selected !== original) takeaway.hidden = next.hidden = false;
      if (document.activeElement === retry) selected.focus();
      retry.hidden = true;
    } catch {
      if (current !== revision) return;
      status.textContent = 'The recorded results couldn’t load.';
      retry.hidden = false;
      requestAnimationFrame(() => {
        if (current !== revision || retry.hidden) return;
        const focus = document.activeElement;
        if (focus !== focusAtStart && focus !== selected && focus !== retry) return;
        const control = selected.getBoundingClientRect();
        if (control.bottom > 0 && control.top < innerHeight && feedback.getBoundingClientRect().bottom > innerHeight - 8) {
          feedback.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
      });
    }
  }

  for (const input of section.querySelectorAll<HTMLInputElement>(options)) {
    input.addEventListener('change', render);
  }
  retry.addEventListener('click', render);
  section.addEventListener(lessonStartEvent, () => {
    original.checked = true;
    takeaway.hidden = next.hidden = retry.hidden = true;
    const guidance = next.querySelector<HTMLDetailsElement>('details')!;
    guidance.open = false;
    void render();
  });
  section.addEventListener('lab:leave-lesson', () => { revision++; });
}
