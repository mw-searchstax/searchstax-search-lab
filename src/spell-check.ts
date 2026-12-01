import { setupLessonProgress } from './lesson-progress';

export function setupSpellCheckExample(section: HTMLElement) {
  const enable = section.querySelector<HTMLInputElement>('[data-spell-enable]')!;
  const query = section.querySelector<HTMLElement>('[data-spell-query]')!;
  const switchQuery = section.querySelector<HTMLButtonElement>('[data-spell-switch]')!;
  const results = section.querySelector<HTMLElement>('[data-spell-results]')!;
  const status = section.querySelector<HTMLElement>('[data-spell-status]')!;
  const takeaway = section.querySelector<HTMLElement>('[data-spell-takeaway]')!;
  const next = section.querySelector<HTMLElement>('[data-spell-next]')!;
  let checkingCorrectSpelling = false;

  function render() {
    query.textContent = checkingCorrectSpelling ? 'rehabilitation' : 'rehabilitaton';
    switchQuery.textContent = checkingCorrectSpelling ? 'Back to “rehabilitaton”' : 'Check “rehabilitation”';
    results.hidden = !checkingCorrectSpelling && !enable.checked;
    takeaway.hidden = next.hidden;
    if (checkingCorrectSpelling) {
      status.textContent = 'The correctly spelled search returns 8 results with or without Spell Check. First 2 shown.';
    } else {
      status.textContent = enable.checked ? 'Showing results for rehabilitation. First 2 of 8 results.' : 'No results.';
    }
  }

  setupLessonProgress(section, enable, next, () => {
    checkingCorrectSpelling = false;
    render();
  });
  enable.addEventListener('change', render);
  switchQuery.addEventListener('click', () => {
    checkingCorrectSpelling = !checkingCorrectSpelling;
    render();
  });
}
