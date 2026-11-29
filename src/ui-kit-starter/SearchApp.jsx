import React from 'react';
import {
  SearchstaxExternalPromotionsWidget,
  SearchstaxFacetsWidget,
  SearchstaxInputWidget,
  SearchstaxOverviewWidget,
  SearchstaxPaginationWidget,
  SearchstaxResultWidget,
  SearchstaxSortingWidget,
  SearchstaxWrapper,
} from '@searchstax-inc/searchstudio-ux-react';
import { connection, facets, input, results, showFilters, showSorting } from './config.js';

export default function SearchApp() {
  return (
    <main>
      <h1>Search</h1>
      {connection.searchURL && connection.searchAuth ? (
        <SearchstaxWrapper {...connection} initialized={search => search.dataLayer.setItemsPerPage(results.resultsPerPage)}>
          <SearchstaxInputWidget {...input} />
          {showFilters && <SearchstaxFacetsWidget {...facets} />}
          {showSorting && <SearchstaxSortingWidget />}
          <SearchstaxOverviewWidget />
          <SearchstaxExternalPromotionsWidget />
          <SearchstaxResultWidget {...results} />
          <SearchstaxPaginationWidget />
        </SearchstaxWrapper>
      ) : <p>Add your Search App connection in src/config.js, then reload this page.</p>}
    </main>
  );
}
