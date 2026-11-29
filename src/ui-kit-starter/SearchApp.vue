<script setup>
import {
  SearchstaxExternalPromotionsWidget,
  SearchstaxFacetsWidget,
  SearchstaxInputWidget,
  SearchstaxPaginationWidget,
  SearchstaxResultWidget,
  SearchstaxSearchFeedbackWidget,
  SearchstaxSortingWidget,
  SearchstaxWrapper,
} from '@searchstax-inc/searchstudio-ux-vue';
import { connection, facets, input, results, showFilters, showSorting } from './config.js';

function setPageSize(search) {
  search.dataLayer.setItemsPerPage(results.resultsPerPage);
}
</script>

<template>
  <main>
    <h1>Search</h1>
    <SearchstaxWrapper v-if="connection.searchURL && connection.searchAuth" v-bind="connection" @initialized="setPageSize">
      <SearchstaxInputWidget v-bind="input" />
      <SearchstaxFacetsWidget v-if="showFilters" v-bind="facets" />
      <SearchstaxSortingWidget v-if="showSorting" />
      <SearchstaxSearchFeedbackWidget />
      <SearchstaxExternalPromotionsWidget />
      <SearchstaxResultWidget v-bind="results" />
      <SearchstaxPaginationWidget />
    </SearchstaxWrapper>
    <p v-else>Add your Search App connection in src/config.js, then reload this page.</p>
  </main>
</template>
