import { connection, facets, input, results, showFilters, showSorting } from './config.js';

const setup = document.querySelector('#search-setup');
const kit = window['@searchstaxInc/searchstudioUxJs'] || window.Searchstax;
const Searchstax = typeof kit === 'function' ? kit : kit?.Searchstax;

if (!connection.searchURL || !connection.searchAuth) {
  setup.hidden = false;
} else if (!Searchstax) {
  setup.hidden = false;
  setup.textContent = 'Couldn’t load the SearchStax UI Kit. Check the script URL and reload the page.';
} else {
  const search = new Searchstax();
  search.initialize(connection);
  search.addSearchInputWidget('search-input', input);
  if (showFilters) search.addFacetsWidget('search-facets', facets);
  if (showSorting) search.addSearchSortingWidget('search-sorting', {});
  search.addSearchFeedbackWidget('search-feedback', {});
  search.addExternalPromotionsWidget('search-promotions', {});
  search.addSearchResultsWidget('search-results', results);
  search.addPaginationWidget('search-pagination', {});
  search.dataLayer.setItemsPerPage(results.resultsPerPage);
}
