import { strToU8, zipSync } from 'fflate';
import { DEFAULT_DESIGN, type DesignSettings } from './design';
import { selectedFacetGroups } from './facet-groups';
import html from './ui-kit-starter/index.html?raw';
import javascript from './ui-kit-starter/search.js?raw';
import reactApp from './ui-kit-starter/SearchApp.jsx?raw';
import vueApp from './ui-kit-starter/SearchApp.vue?raw';
import angularApp from './ui-kit-starter/search-app.ts.txt?raw';
import angularTemplate from './ui-kit-starter/search-app.html?raw';
import reactHTML from './starter-react/index.html?raw';
import reactPackage from './starter-react/package.json?raw';
import reactLock from './starter-react/package-lock.json?raw';
import reactEntry from './starter-react/main.jsx?raw';
import vueHTML from './starter-vue/index.html?raw';
import vuePackage from './starter-vue/package.json?raw';
import vueLock from './starter-vue/package-lock.json?raw';
import vueEntry from './starter-vue/main.js?raw';
import vueViteConfig from './starter-vue/vite.config.js?raw';
import angularHTML from './starter-angular/index.html?raw';
import angularPackage from './starter-angular/package.json?raw';
import angularLock from './starter-angular/package-lock.json?raw';
import angularConfig from './starter-angular/angular.json?raw';
import angularTsConfig from './starter-angular/tsconfig.json?raw';
import angularEntry from './starter-angular/main.ts.txt?raw';
import recordedSearch from './recorded-search.js?raw';
import recordedResponse from './recorded-response.js?raw';
import recordings from './recorded-searches.json?raw';

const nativeTheme = "@import './node_modules/@searchstax-inc/searchstudio-ux-js/dist/styles/mainTheme.css';\n";

export function starterHandoffSummary(design: DesignSettings) {
  const changed = (...fields: (keyof DesignSettings)[]) =>
    fields.some(field => design[field] !== DEFAULT_DESIGN[field]);
  const designChoices: string[] = [];
  const serviceSetup: string[] = [];

  if (design.profileTabs) designChoices.push('Profile tabs');
  if (design.languagePicker) designChoices.push('Language picker');
  if (changed('autoCorrect')) designChoices.push('Spelling correction override');
  if (design.showSorting && changed('startingSort')) designChoices.push('Starting sort');
  if (design.paginationMode === 'paged' && changed('paginationPlacement')) {
    designChoices.push(design.paginationPlacement === 'both' ? 'Synchronized pagers above and below results' : 'Pagination above results');
  }
  if (design.paginationMode === 'loadMore' && changed('loadMoreText')) designChoices.push('Custom Load more button text');
  if (changed('showCurrentLocation', 'locationDefaultRadius')) {
    serviceSetup.push('Location settings need a location-enabled profile. Manual place search also needs an address lookup service.');
  }
  if (changed('smartAnswerWordLimit')) {
    designChoices.push('When long Smart Answers show a Show more button');
  }
  if (design.showSmartAnswerFeedback) {
    designChoices.push('Smart Answers voting buttons');
    serviceSetup.push('Smart Answers voting needs a connection that records votes.');
  }
  if (changed('layout')) designChoices.push('Two-column result cards on desktop');
  if (changed('resultSpacing', 'listDividers', 'color', 'background', 'logoURL', 'corners', 'font', 'underlineTitles')) {
    designChoices.push('Page styling, such as colors, fonts, or spacing');
  }
  if (design.filters && (changed('filterPlacement') || (design.filterPlacement === 'top' && changed('topFilterStyle')))) {
    designChoices.push('Filter placement and layout');
  }
  if (changed('searchFieldText', 'searchButtonText', 'suggestionRowSpacing', 'emphasizeSuggestionText')) designChoices.push('Search box labels and suggestion styling');
  if (changed('thumbnailSize', 'thumbnailPlacement', 'ribbonColor', 'ribbonShape', 'showDescriptions') || design.cardMetadata.length) {
    designChoices.push('Result card styling and fields');
  }
  if (changed('highlightStyle')) designChoices.push('Style for matched text in results');
  if (design.showSorting && changed('sortLabel', 'sortPlacement')) designChoices.push('Sort label and placement');
  if (changed('summaryMode', 'summaryPlacement', 'noResultsText')) designChoices.push('Result summary and empty-results message');
  if (changed('relatedPlacement', 'relatedHeading', 'relatedItemStyle', 'relatedSpacing')) designChoices.push('Related Searches placement and styling');
  if (changed('smartAnswerHeading', 'smartAnswerCardStyle', 'smartAnswerSourceStyle')) designChoices.push('Smart Answers heading, card, and source link styles');
  if (changed('promotionBadge', 'promotionHeading', 'badgeStyle', 'bannerStyle', 'bannerPlacement')) designChoices.push('Promotion labels, placement, and styling');
  const usesSamples = design.showThumbnails || design.previewSource === 'fictional' || design.samplePromotions !== 'off';

  return { designChoices, serviceSetup, usesSamples };
}

const frameworks = {
  javascript: {
    name: 'JavaScript', configPath: 'config.js',
    run: 'Run `python3 -m http.server 4175 --bind 127.0.0.1` from the extracted folder, then open <http://127.0.0.1:4175/>.',
  },
  react: {
    name: 'React', configPath: 'src/config.js', run: 'Run `npm ci` and `npm run dev`, then open the URL printed in your terminal.',
    files: { 'index.html': reactHTML, 'package.json': reactPackage, 'package-lock.json': reactLock,
      'src/main.jsx': reactEntry, 'src/SearchApp.jsx': reactApp },
  },
  vue: {
    name: 'Vue', configPath: 'src/config.js', run: 'Run `npm ci` and `npm run dev`, then open the URL printed in your terminal.',
    files: { 'index.html': vueHTML, 'package.json': vuePackage, 'package-lock.json': vueLock,
      'vite.config.js': vueViteConfig, 'src/main.js': vueEntry, 'src/SearchApp.vue': vueApp },
  },
  angular: {
    name: 'Angular', configPath: 'src/config.js', run: 'Run `npm ci` and `npm run dev`, then open the URL printed in your terminal.',
    files: { 'src/index.html': angularHTML, 'package.json': angularPackage, 'package-lock.json': angularLock,
      'angular.json': angularConfig, 'tsconfig.json': angularTsConfig, 'src/main.ts': angularEntry,
      'src/search-app.ts': angularApp, 'src/search-app.html': angularTemplate, 'public/.gitkeep': '' },
  },
} as const;

type Framework = keyof typeof frameworks;
type UIKitStarterConnection = {
  customer: boolean;
  model: string;
  language: string;
  demoModel: string;
  kitURL: string;
};

export function createUIKitStarterZip(framework: Framework, design: DesignSettings, source: UIKitStarterConnection): Blob {
  const selected = frameworks[framework];
  // The public sample is recorded in English. Connected exports start with empty credentials.
  const model = source.customer ? source.model : source.demoModel;
  const language = source.customer ? source.language : 'en';
  const specificFacets = selectedFacetGroups(design.facetGroups, model, language);
  const connection = {
    searchURL: source.customer ? '' : './__search-lab-recorded-search',
    searchAuth: source.customer ? '' : 'recorded-search',
    model, language,
    suggesterURL: '',
    trackApiKey: '',
    authType: 'token',
    router: { enabled: false },
  };
  const facets = {
    facetingType: design.facetMode,
    specificFacets: specificFacets ?? undefined,
    itemsPerPageDesktop: design.facetDesktop,
    itemsPerPageMobile: design.facetMobile,
  };
  const results = {
    renderMethod: design.paginationMode === 'loadMore' && !design.groupedBy ? 'infiniteScroll' : 'pagination',
    resultsPerPage: design.resultsPerPage,
    groupedBy: design.groupedBy,
    itemsPerGroup: design.itemsPerGroup,
    linkTarget: design.resultLinkTarget,
  };
  const input = { suggestAfterMinChars: design.suggestionMinChars ?? undefined };
  const prefix = framework === 'javascript' ? '' : 'src/';
  const demoImports = source.customer ? '' : `import { installRecordedSearch } from './recorded-search.js';
import recordings from './recorded-searches.js';

installRecordedSearch(recordings);

`;
  const config = `${demoImports}// Fill in the browser-safe connection fields to search your own Search App.
/** @type {{ searchURL: string, searchAuth: string, model: string, language: string, suggesterURL: string, trackApiKey: string, authType: 'token' | 'basic', router: { enabled: boolean } }} */
export const connection = ${JSON.stringify(connection, null, 2)};

/** @type {{ suggestAfterMinChars?: number }} */
export const input = ${JSON.stringify(input, null, 2)};

/** @type {{ facetingType: 'and' | 'or' | 'tabs' | 'showUnavailable', specificFacets?: string[], itemsPerPageDesktop: number, itemsPerPageMobile: number }} */
export const facets = ${JSON.stringify(facets, null, 2)};

/** @type {{ renderMethod: 'pagination' | 'infiniteScroll', resultsPerPage: number, groupedBy: string, itemsPerGroup: number, linkTarget: '_self' | '_blank' }} */
export const results = ${JSON.stringify(results, null, 2)};
export const showFilters = ${design.filters && specificFacets?.length !== 0};
export const showSorting = ${design.showSorting};
`;

  const starterFiles = 'files' in selected ? { ...selected.files, 'search.css': nativeTheme } : {
    'index.html': html.replace('%%KIT_SCRIPT%%', source.kitURL)
      .replace('%%KIT_THEME%%', new URL('../styles/mainTheme.css', source.kitURL).href),
    'search.js': javascript,
  };
  const sampleFiles = source.customer ? {} : {
    [prefix + 'recorded-search.js']: recordedSearch,
    [prefix + 'recorded-response.js']: recordedResponse,
    [prefix + 'recorded-searches.js']: `export default ${recordings.trim()};\n`,
  };
  const readme = `# SearchStax ${selected.name} UI Kit Starter

This project uses SearchStax widgets with their default templates and theme. It carries over shared widget settings for the search box, filters, sorting visibility, results, and pagination.

## Run locally

${selected.run}
${source.customer ? '' : '\nSearch for **rehabilitation** to try the recorded example.\n'}
## Connect your Search App

Open \`${selected.configPath}\` and update \`connection\` with your Select endpoint, browser-safe Read Only token, published profile name, and language. Enter the Auto-Suggest endpoint in \`suggesterURL\` if you use suggestions. The starter uses the published Results Fields, facets, and sort choices. For grouping, the group field must be available on your profile.

For Location, Related Searches, or Smart Answers, add the corresponding widget and configure its service. [UI Kit setup](https://support.searchstax.com/hc/en-us/articles/38268290895117-Developing-a-Search-UI-with-UI-Kits) · [Widgets by framework](https://support.searchstax.com/hc/en-us/articles/40396499930381-Common-Widget-Configuration)
`;
  const files = { ...starterFiles, ...sampleFiles, [selected.configPath]: config, 'README.md': readme };
  const zipped = zipSync(Object.fromEntries(Object.entries(files).map(([path, content]) => [path, strToU8(content)])));
  return new Blob([new Uint8Array(zipped)], { type: 'application/zip' });
}
