import { lessonStartEvent } from './lesson-progress';

type RecordedRank = readonly [title: string, baseline: number, boosted: number];

// SearchLabPilot, English Main Profile, “campus clinic”, recorded November 30, 2026.
// Both /select comparisons used Title, Description, and Content. Title changed from 1 to 1.5.
const recordings = {
  all: [
    ["North Campus Clinic", 1, 1],
    ["South Campus Clinic", 2, 2],
    ["Children’s Clinic", 7, 3],
    ["Central County Locations", 3, 4],
    ["Women’s Health", 4, 5],
    ["Endocrinology", 5, 6],
    ["Dermatology", 6, 7],
    ["Tessa Rowan", 8, 8],
    ["Flu Clinic Updates — 2024 Archive", 9, 9],
    ["Flu Clinic Updates — 2025 Archive", 10, 10],
    ["Flu Clinic Updates — 2026 Notice", 11, 11],
    ["Pediatrics", 12, 12],
    ["Central County University Health", 13, 13],
    ["Flu Shots: Appointment Information", 14, 14],
    ["Care at Central County University Health", 15, 15],
    ["Mara Ellison", 16, 16],
    ["Central County Sleep Center", 17, 17],
    ["About Central County", 18, 18],
    ["Transit Access", 19, 19],
    ["Education at Central County", 20, 20],
    ["Nursing Community Practice", 21, 21],
    ["General Health Services", 22, 22],
    ["School Health Education", 23, 23],
    ["Community at Central County", 24, 24],
    ["Sleep Visit Overview", 25, 25],
    ["Miles Tavish", 26, 26],
    ["Nolan Vey", 27, 27],
    ["Soren Hale", 28, 28],
    ["Niko Maren", 29, 29],
    ["Gastroenterology", 30, 30],
    ["Admissions Overview", 31, 31],
    ["Sleep Center Demonstration Rooms", 32, 32],
    ["Central County University Hospital", 33, 33],
    ["Master of Business Administration", 34, 34],
    ["Visiting the Heart Center", 35, 35],
    ["Rehabilitation", 36, 36],
    ["Community Health Pavilion", 37, 37],
    ["Central County Heart Center", 38, 38],
    ["Teaching Health Center", 39, 39],
    ["Iris Bellan", 40, 40],
    ["Accessibility and Language Support", 41, 41],
    ["Dorian Weller", 42, 42],
    ["Community Screening Archive 2024 — Historical Notice", 43, 43],
    ["Sleep Health Center", 44, 44],
  ],
  providers: [
    ["Tessa Rowan", 1, 1],
    ["Mara Ellison", 2, 2],
    ["Miles Tavish", 3, 3],
    ["Nolan Vey", 4, 4],
    ["Soren Hale", 5, 5],
    ["Niko Maren", 6, 6],
    ["Iris Bellan", 7, 7],
    ["Dorian Weller", 8, 8],
  ],
} satisfies Record<string, RecordedRank[]>;

const baselineWeight = 1;
const boostedWeight = 1.5;

function resultRow(title: string, baseline: number, preview: number) {
  const row = document.createElement('tr');
  const result = document.createElement('th');
  result.scope = 'row';
  result.textContent = title;
  row.append(result);
  row.insertCell().textContent = String(baseline);
  row.insertCell().textContent = String(preview);
  const move = row.insertCell();
  const places = Math.abs(baseline - preview);
  move.textContent = places === 0 ? 'Same' : `${preview < baseline ? 'Up' : 'Down'} ${places}`;
  row.toggleAttribute('data-moved', places > 0);
  return row;
}

export function setupDemoRanking(section: HTMLElement, form: HTMLFormElement) {
  const boost = form.querySelector<HTMLInputElement>('#lab-demo-ranking-weight')!;
  const providers = section.querySelector<HTMLInputElement>('[data-ranking-providers]')!;
  const view = section.querySelector<HTMLSelectElement>('#lab-demo-ranking-view')!;
  const viewPicker = section.querySelector<HTMLElement>('[data-ranking-view]')!;
  const summary = section.querySelector<HTMLElement>('[data-ranking-summary]')!;
  const results = section.querySelector<HTMLElement>('#lab-demo-ranking-results')!;
  const rows = results.querySelector('tbody')!;
  const previewWeight = results.querySelector<HTMLElement>('[data-ranking-weight]')!;
  const insight = results.querySelector<HTMLElement>('[data-ranking-insight]')!;
  const stacked = window.matchMedia('(max-width: 850px)');
  let appliedWeight = boostedWeight;

  function render() {
    const boosted = appliedWeight === boostedWeight;
    const hasRecording = boosted || appliedWeight === baselineWeight;
    results.hidden = !hasRecording;
    if (!hasRecording) {
      viewPicker.hidden = true;
      summary.textContent = `There’s no recording for a ${appliedWeight}× Title boost. Try 1× or 1.5×.`;
      return;
    }

    const ranks = (providers.checked ? recordings.providers : recordings.all)
      .map(([title, baseline, boostedRank]) => ({ title, baseline, preview: boosted ? boostedRank : baseline }))
      .sort((a, b) => a.preview - b.preview);
    const moved = ranks.filter(row => row.baseline !== row.preview);
    viewPicker.hidden = !moved.length;
    const shown = moved.length && view.value === 'moved' ? moved : ranks.slice(0, 10);
    rows.replaceChildren(...shown.map(row => resultRow(row.title, row.baseline, row.preview)));
    previewWeight.textContent = `${appliedWeight}×`;
    summary.textContent = `${moved.length} of ${ranks.length} results moved`;
    if (!boosted) {
      insight.textContent = 'Both columns use the starting Title weight.';
    } else if (providers.checked) {
      insight.textContent = 'All eight providers kept their ranks and scores with the 1.5× Title boost.';
    } else {
      insight.textContent = 'Children’s Clinic moved from #7 to #3. The top two results stayed in place.';
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    appliedWeight = boost.valueAsNumber;
    render();
    if (stacked.matches) summary.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
  providers.addEventListener('change', render);
  view.addEventListener('change', render);
  section.addEventListener(lessonStartEvent, () => {
    form.reset();
    providers.checked = providers.defaultChecked;
    view.selectedIndex = 0;
    appliedWeight = boost.valueAsNumber;
    render();
  });
}
