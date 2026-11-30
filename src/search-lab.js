import {
  DEFAULT_DESIGN,
  PAGE_SIZES,
  designVariables,
  contrastRatio,
  readHighlightStyle,
  readFacetLimit,
  readFacetMode,
  readPaginationPlacement,
  readSuggestionMinimum,
  readSmartAnswerWordLimit,
  isHexColor,
  isFont,
  isLayout,
  isResultSpacing,
  readDesignParams,
  readCorners,
  readLogoURL,
  readPageSize,
  readSamplePromotions,
  resolveSearchText,
  writeDesignParams,
} from './design';
import { createAngularStarterZip, createReactStarterZip, createStarterZip, createVueStarterZip, renderStarterCSS } from './starter';
import { createUIKitStarterZip, starterHandoffSummary } from './ui-kit-starter';
import { tryCopyText } from './copy-checklist-request';
import { setupLabNavigation } from './navigation';
import { demoThumbnails } from './demo-thumbnails';
import { publishedSorts } from './customer-search';
import { sampleSuggestionSource, setupSearchSuggestions } from './sample-suggestions';
import './sample-suggestions.css';
import { samplePromotionQuery } from './sample-promotions';
import { setupFacetLimits } from './facet-limits';
import { setupFacetEditor } from './facet-editor';
import { facetGroupScope, selectedFacetGroups } from './facet-groups';
import { GROUPING_ROWS, groupedPage, groupHeadings, readGroupedBy, readItemsPerGroup, renderKitGroupedPager } from './grouped-results';
import { promotionEntries, renderPromotionBanners, placePromotionBanners, updatePromotionLabels } from './promotion-display';
import './sample-promotions.css';
import smartAnswersSampleHTML from './smart-answers-sample.html?raw';
import './smart-answers-sample.css';
import { setupRelatedSearches, relatedSource } from './related-searches.js';
import './related-searches.css';
import profileControls from './profile-controls.html?raw';
import { setupCardEditor } from './card-editor';
import { resultCards, resultMappingNotice, appendResultCard, updateResultLinkTargets, watchCardThumbnails } from './result-card';
import { setupKitSpelling, setupSearchCorrection } from './spelling';
import { endpointFingerprint, featureStatus, readAppConfiguration } from './app-configuration';
import { readAnswerEndpoint } from './customer-answers.js';
import { readCustomerEndpoint } from './web-url.js';
import { demoProfiles, setupExperiencePreview } from './profile-experiences';
import { createSearchRecovery } from './search-recovery';
import { setupCustomerPreview } from './customer-preview';
import { setupDataFilters } from './demo-filter-comparison';
import { setupImprovePreview } from './improve-preview';
import { demoResultText, demoResultTitle } from './demo-content.js';
import { setupRelevanceComparison } from './relevance-comparison';
import { createResultPages } from './result-pages.js';
import { formatResultSummary, placeResultSummary } from './result-summary';
import { setupPaginationPlacement } from './pagination-focus.js';
import { installRecordedSearchTransport, recordedSearchCanGoLive, recordedSearchEndpoint, recordedSearchMode, useLiveRecordedSearches } from './recorded-searches';

(function () {
  'use strict';

  var root = document.querySelector('[data-search-lab]');
  if (!root) return;
  const localPreview = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

  var SCENARIOS = {
    fields: {
      query: 'travel vaccinations',
      name: 'SEARCH FIELDS',
      intro: 'See how Search Fields can help a page match a search.',
      copy: 'The fictional International Health page is already indexed. Its service-name field contains “Travel Vaccinations”.',
      before: 'Before: the service-name field isn’t included in Search Fields.',
      after: 'After: the service-name field is included in Search Fields.',
      note: 'The same query runs against a prepared demo profile. Adding a field can make a page eligible to match; it doesn’t guarantee its position.',
      doc: 'https://support.searchstax.com/hc/en-us/articles/40483375841421-Search-Fields',
      docLabel: 'Learn about Search Fields',
      video: 'https://support.searchstax.com/hc/en-us/articles/50357414946317-Search-Fields-Video',
      videoLabel: 'Watch the Search Fields video',
    },
    ranking: {
      query: 'campus flu clinic',
      name: 'RANKING',
      intro: 'See what happens when matches in page titles count more.',
      copy: 'Choose a search to compare its top five results. Switch between Before and After to explore either profile in Live Preview.',
      before: 'The Before profile uses the default weight for title matches.',
      after: 'The After profile applies a 1.5 Search Field boost to title matches.',
      note: 'A boost can move several pages. The order depends on which fields match and how closely they match.',
      doc: 'https://support.searchstax.com/hc/en-us/articles/40151648011149-Ranking',
      docLabel: 'Follow the Ranking setup steps',
      video: 'https://support.searchstax.com/hc/en-us/articles/50357479982989-Give-Selected-Search-Fields-More-Influence-Video',
      videoLabel: 'Watch the Search Field Boosts video',
    },
  };
  var FACET_LABELS = {
    community: 'Community', hub: 'Overview pages', location: 'Location', news: 'News',
    program: 'Education programs', provider: 'Providers', research: 'Research',
    resource: 'Resources', service: 'Services',
  };
  var form = root.querySelector('[data-lab-search-form]');
  var queryInput = root.querySelector('#lab-query');
  var queryLabel = form.querySelector('label[for="lab-query"]');
  var submitButton = form.querySelector('button[type="submit"]');
  var textInputs = {
    relatedHeading: root.querySelector('#lab-related-heading'),
    smartAnswerHeading: root.querySelector('#lab-answer-heading'),
    sortLabel: root.querySelector('#lab-sort-label'),
    loadMoreText: root.querySelector('#lab-load-more-text'),
    promotionHeading: root.querySelector('#lab-promo-heading'),
    promotionBadge: root.querySelector('#lab-promo-badge'),
    searchFieldText: root.querySelector('#lab-field-text'),
    searchButtonText: root.querySelector('#lab-button-text'),
    noResultsText: root.querySelector('#lab-no-results-text'),
  };
  var filterToggle = root.querySelector('#lab-filters');
  var descriptionToggle = root.querySelector('#lab-descriptions');
  var thumbnailToggle = root.querySelector('#lab-thumbnails');
  var sortingToggle = root.querySelector('#lab-sorting');
  var suggestionsToggle = root.querySelector('#lab-suggestions');
  const suggestionMinimum = root.querySelector('#lab-suggestion-minimum');
  const suggestionAppearance = root.querySelector('#lab-suggestion-appearance');
  const suggestionSpacing = root.querySelector('#lab-suggestion-row-spacing');
  const suggestionEmphasis = root.querySelector('#lab-suggestion-emphasis');
  var smartAnswersSampleToggle = root.querySelector('#lab-smart-answers-sample');
  const answerFeedbackToggle = root.querySelector('#lab-show-answer-feedback');
  const smartAnswerCardStyle = root.querySelector('#lab-answer-card-style');
  const smartAnswerSourceStyle = root.querySelector('#lab-answer-source-style');
  const smartAnswerWordLimit = root.querySelector('#lab-answer-word-limit');
  const answerAppearanceHint = root.querySelector('[data-answer-appearance-hint]');
  var promotionsInput = root.querySelector('#lab-sample-promotions');
  var setSuggestionSource = setupSearchSuggestions(form, 'lab-search-suggestions');
  var sortOrder = root.querySelector('#lab-sort-order');
  const sortField = sortOrder.closest('label');
  const aboveSort = sortField.parentElement;
  const startingSort = root.querySelector('#lab-starting-sort');
  const sortPlacement = root.querySelector('#lab-sort-placement');
  const sortHint = root.querySelector('#lab-sort-hint');
  const sortSettings = root.querySelectorAll('[data-sort-setting]');
  const customerPanel = root.querySelector('[data-customer-preview]');
  const sortPanels = new Map();
  let builtInSorts = [];
  let visitorSort;
  var colorInput = root.querySelector('#lab-accent');
  var backgroundInput = root.querySelector('#lab-background');
  var cornersInput = root.querySelector('#lab-corners');
  var logoInput = root.querySelector('#lab-logo-url');
  var logo = root.querySelector('[data-lab-preview-logo]');
  var logoStatus = root.querySelector('[data-lab-logo-status]');
  var logoTimer;
  var dividerToggle = root.querySelector('#lab-dividers');
  var underlineToggle = root.querySelector('#lab-underline');
  var designSurface = root.querySelector('#lab-preview .search-lab__site');
  var fontInput = root.querySelector('#lab-font');
  var spacingInput = root.querySelector('#lab-spacing');
  const paginationModeInput = root.querySelector('#lab-pagination-mode');
  const paginationPlacementInput = root.querySelector('#lab-pagination-placement');
  const groupedByInput = root.querySelector('#lab-grouped-by');
  const currentLocationInput = root.querySelector('#lab-current-location');
  const itemsPerGroupInput = root.querySelector('#lab-items-per-group');
  var pageSizeInput = root.querySelector('#lab-page-size');
  const firstEditGuide = root.querySelector('[data-lab-first-edit]');
  const previewChange = root.querySelector('[data-lab-preview-change]');
  let waitingForPageSizePreview = false;
  function showPreviewChange(message) {
    waitingForPageSizePreview = false;
    if (previewChange.textContent !== message) previewChange.textContent = message;
  }
  root.querySelector('#lab-design-controls').addEventListener('input', () => showPreviewChange(''));
  var scenarioInput = root.querySelector('#lab-scenario');
  var facetsPanel = root.querySelector('[data-lab-facets-panel]');
  var facets = root.querySelector('#lab-facets');
  var resultsLayout = root.querySelector('[data-lab-results-layout]');
  var externalPromotion = document.createElement('section');
  externalPromotion.setAttribute('aria-label', 'External promotions');
  externalPromotion.hidden = true;
  resultsLayout.before(externalPromotion);
  var resultsContent = root.querySelector('[data-lab-results-content]');
  var previousResults = root.querySelector('[data-lab-previous-results]');
  var noResultsMessage = root.querySelector('[data-lab-no-results]');
  var pagination = root.querySelector('#lab-pagination');
  function updateLoadMoreLabel() {
    const button = pagination.querySelector('[data-load-more]');
    if (button && button.textContent !== design.loadMoreText) button.textContent = design.loadMoreText;
  }
  new MutationObserver(updateLoadMoreLabel).observe(pagination, { childList: true, subtree: true });
  const paginationPlacement = setupPaginationPlacement(root.querySelector('[data-pagination-focus][data-pager-position="above"]'),
    pagination.parentElement, () => workspaceMode === 'design' ? design : DEFAULT_DESIGN, () => search);
  var status = root.querySelector('[data-lab-status]');
  var previewBrand = root.querySelector('[data-lab-preview-brand]');
  watchCardThumbnails(designSurface);
  var demoOutput = root.querySelector('[data-lab-demo-output]');
  let builtInSpelling;
  const builtInCorrection = setupSearchCorrection(demoOutput, original => {
    visitorSearchIntent();
    builtInSpelling.rememberOriginal(original);
    completed = false;
    runSearch(original, false);
    queryInput.focus();
  });
  var demoAnchor = form;
  var demoControl = queryInput;
  var demoRecovery = createSearchRecovery(queryInput, function () {
    const current = search?.dataLayer.searchObject;
    if (current && !customerPreview.active) runSearch(current.query, false, true, current);
  });
  function chooseDemoAnchor(control) {
    demoControl = control instanceof HTMLElement ? control : queryInput;
    if (workspaceMode === 'examples' && !demoOutput.contains(demoControl) && !form.contains(demoControl)) {
      demoAnchor = form;
      return;
    }
    demoAnchor = demoControl.closest('[data-pagination-focus], .search-lab__facet-option, .search-lab__sort, .search-lab__comparison, .search-lab__sample, .search-lab__actions, .search-lab__scenario') || form;
  }
  for (const event of ['click', 'change', 'submit']) {
    root.addEventListener(event, function (e) {
      if (demoOutput.contains(e.target) || form.contains(e.target) || demoSearchButtons.includes(e.target) || e.target === scenarioInput) {
        if (!e.target.closest('.search-recovery')) chooseDemoAnchor(e.target === form ? queryInput : e.target);
      }
    }, true);
  }
  var fictionalElements = root.querySelectorAll('[data-lab-fictional-only]');
  var summary = root.querySelector('[data-lab-summary]');
  const summaryToolbar = summary.parentElement;
  const summaryMode = root.querySelector('#lab-summary-mode');
  const summaryPlacement = root.querySelector('#lab-summary-placement');
  const autoCorrect = root.querySelector('#lab-autocorrect');
  let builtInSummary;
  var feedback = root.querySelector('[data-lab-feedback]');
  var shareFields = root.querySelectorAll('.search-lab__share-url');
  var cssFeedback = root.querySelector('[data-lab-css-feedback]');
  var codeFeedback = root.querySelector('[data-lab-code-feedback]');
  const codePanel = root.querySelector('#lab-code-panel');
  const starterOptions = codePanel.querySelector('.search-lab__starter-options');
  const starterSharedSettings = codePanel.querySelector('[data-starter-shared-settings]');
  const starterDesignDetails = codePanel.querySelector('[data-starter-design-details]');
  const starterKitDetails = codePanel.querySelector('[data-starter-kit-details]');
  const starterDesignChoices = codePanel.querySelector('[data-starter-design-choices]');
  const starterChoicesHeading = starterDesignChoices.querySelector('[data-starter-choices-heading]');
  const starterChoiceList = starterDesignChoices.querySelector('[data-kit-custom-work]');
  const starterKitServices = codePanel.querySelector('[data-starter-kit-services]');
  const starterServiceWork = codePanel.querySelector('[data-starter-service-work]');
  const starterSamples = codePanel.querySelector('[data-starter-samples]');
  const starterSelection = codePanel.querySelector('[data-starter-selection]');
  var designFeedback = root.querySelector('[data-lab-design-feedback]');
  var resetButton = root.querySelector('[data-lab-reset]');
  var undoResetButton = root.querySelector('[data-lab-undo-reset]');
  var explanation = root.querySelector('[data-lab-explanation]');
  var profileLabel = root.querySelector('[data-lab-profile-label]');
  var facetEmpty = root.querySelector('[data-lab-facet-empty]');
  var phaseButtons = Array.prototype.slice.call(root.querySelectorAll('[data-lab-phase]'));
  var sampleButton = root.querySelector('[data-lab-sample]');
  var rankingButtons = Array.from(root.querySelectorAll('[data-lab-ranking-query]'));
  var suggestionDemoPending = false;
  var tryNoResults = root.querySelector('[data-lab-try-no-results]');
  var demoSearchButtons = [...phaseButtons, sampleButton, ...rankingButtons, tryNoResults];
  var config = {
    searchURL: root.getAttribute('data-search-url') || '',
    searchAuth: root.getAttribute('data-search-credential') || '',
    build: root.dataset.buildProfile || root.dataset.beforeProfile,
    before: root.getAttribute('data-before-profile') || '',
    after: root.getAttribute('data-after-profile') || '',
    rankingAfter: root.getAttribute('data-ranking-profile') || '',
  };
  var demoConnection = {
    endpoint: config.searchURL, token: config.searchAuth, profile: config.before, language: 'en',
  };
  // Opening examples use recordings. Visitor search actions can opt into
  // the hosted connection and reuse a completed response for the same request.
  installRecordedSearchTransport(() => config.searchURL);
  const builtInApp = {
    ...demoConnection,
    profile: config.build,
    answerEndpoint: readAnswerEndpoint(root.dataset.answerEndpoint || ''),
    relatedURL: readCustomerEndpoint(root.dataset.relatedEndpoint || '', 'related-search'),
    discoveryKey: root.dataset.discoveryKey || '',
  };
  root.removeAttribute('data-discovery-key');
  var showImprovePreview = setupImprovePreview(root, demoConnection, config.after, config.rankingAfter);
  var showDataFilters = setupDataFilters(root, demoConnection);
  var relevanceComparison = setupRelevanceComparison(root, demoConnection);
  var design = { ...DEFAULT_DESIGN };
  const facetOptions = root.querySelector('[data-lab-facet-options]');
  const facetMode = root.querySelector('#lab-facet-mode');
  const facetDesktop = root.querySelector('#lab-facet-desktop');
  const facetMobile = root.querySelector('#lab-facet-mobile');
  const facetLimits = setupFacetLimits(facets, () => design);
  const builtInFacetScope = facetGroupScope(builtInApp.profile, builtInApp.language);
  let builtInFacetGroups = [];
  var designBeforeReset = null;
  var draftKey = 'search-lab:design:' + window.location.pathname + window.location.search;
  var state = { scenario: 'fields', phase: 'before', rankingPreset: '' };
  var workspaceMode;
  var designQuery = queryInput.defaultValue;
  var search;
  var expected;
  var completed = false;
  var noMatches = false;
  var hasPreviousResults = false;
  var requestTimer;
  var restoreFocus;
  var relatedToggle = root.querySelector('#lab-related-toggle');
  var relatedPlacement = root.querySelector('#lab-related-placement');
  const resultLinkTarget = root.querySelector('#lab-result-link-target');
  const relatedItemStyle = root.querySelector('#lab-related-item-style');
  const relatedSpacing = root.querySelector('#lab-related-item-spacing');
  const relatedFeatureHint = root.querySelector('[data-related-feature-hint]');
  const relatedAppearanceHint = root.querySelector('[data-related-appearance-hint]');
  var topFilterStyle = root.querySelector('#lab-top-filter-style');
  const promotionStyles = [['#lab-badge-style', 'badgeStyle'], ['#lab-banner-style', 'bannerStyle'], ['#lab-banner-placement', 'bannerPlacement']];
  const hitStyle = root.querySelector('#lab-hit-style');
  const hitText = root.querySelector('#lab-hit-text');
  const hitBackground = root.querySelector('#lab-hit-bg');
  var filterPlacement = root.querySelector('#lab-filter-placement');
  var connectedRelatedSource;
  let builtInRelatedSource;
  let builtInAnswerQuery = '';
  let snapshotRequest;
  let lastBuiltInPage;
  const resultPages = createResultPages();
  let builtInHighlighting;
  const unknownResultFields = new WeakSet();
  var singleProfileQuery = '';
  var related = setupRelatedSearches(form, function (term) {
    queryInput.value = term;
    queryInput.focus();
    form.requestSubmit();
  });
  function updateSingleProfileFeatures() {
    const connected = customerPreview.active;
    customerPreview.setAnswerAppearance(design);
    if (root.dataset.labView !== 'design' || !experiencePanel.hidden) {
      related.clear();
      if (builtInAnswerQuery) customerPreview.suspendAnswers();
      builtInAnswerQuery = '';
      return;
    }
    const anchor = connected ? root.querySelector('[data-customer-layout]') : resultsLayout;
    const placement = design.relatedPlacement === 'off' ? 'below' : design.relatedPlacement;
    related.setAppearance(design);
    void related.show(anchor, placement, singleProfileQuery, connected ? connectedRelatedSource : builtInRelatedSource);
    if (connected) builtInAnswerQuery = '';
    else if (singleProfileQuery !== builtInAnswerQuery) {
      builtInAnswerQuery = singleProfileQuery;
      customerPreview.showAnswers(builtInApp, singleProfileQuery);
    }
  }
  async function loadBuiltInConfiguration() {
    try {
      const response = await fetch(root.dataset.searchConfig || './config/searchlabpilot.json', { cache: 'no-cache', credentials: 'omit', signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw Error('The built-in app configuration is unavailable.');
      const configuration = readAppConfiguration(await response.text(), builtInApp.endpoint);
      builtInApp.configuration = configuration;
      builtInApp.settings = configuration.profiles.find(p => p.profile === builtInApp.profile && p.language === builtInApp.language);
      if (featureStatus(configuration.entitlements.relatedSearches, builtInApp.settings?.relatedSearches) === 'On') {
        builtInRelatedSource = relatedSource(builtInApp.relatedURL, builtInApp.discoveryKey, builtInApp.language);
      }
    } catch {
      // Leave unavailable metadata unknown. Retry on the next visit to Build.
      snapshotRequest = undefined;
    }
    if (root.dataset.labView === 'design' && lastBuiltInPage && lastBuiltInPage.request === expected && completed) {
      search.dataLayer.setSearchResults(renderBuiltInPage(lastBuiltInPage.items, lastBuiltInPage.response));
    }
    if (root.dataset.labView === 'design' && !customerPreview.active && design.previewSource === 'app') {
      updateExperienceMode();
      builtInAnswerQuery = '';
      syncFeatureControls();
      updateSingleProfileFeatures();
    }
  }
  const experiencePanel = root.querySelector('#lab-experiences');
  experiencePanel.insertAdjacentHTML('afterbegin', profileControls.replace('<!-- smart-answer-sample -->', () => smartAnswersSampleHTML));
  const profileChoices = root.querySelector('[data-profile-choices]');
  const catalogStatus = root.querySelector('[data-profile-catalog-status]');
  const sourceLabel = root.querySelector('[data-lab-source-label]');
  const sourcePicker = root.querySelector('#lab-preview-source');
  const emptyCatalog = [];
  let navigationSource;
  let availableProfiles = emptyCatalog;
  let includedProfiles = [];
  let choiceLanguage = demoProfiles[0].language;
  let selectedSettings;
  function setProfileSettings(profile, entitlements, highlighting = profile?.highlighting) {
    selectedSettings = { profile, entitlements, highlighting };
    syncFeatureControls();
  }
  function syncFeatureControls() {
    syncSorting();
    const connected = Boolean(customerPreview?.active);
    const fixture = !connected && design.previewSource === 'fictional';
    const builtIn = !connected && !fixture && experiencePanel.hidden;
    firstEditGuide.hidden = root.dataset.labView !== 'design' || !builtIn || recordedSearchMode() !== 'recorded' ||
      design.resultsPerPage !== DEFAULT_DESIGN.resultsPerPage || design.paginationMode !== 'paged' || Boolean(design.groupedBy) ||
      Boolean(builtInSummary && (builtInSummary.query !== designQuery || builtInSummary.total <= 5));
    sourcePicker.value = design.previewSource;
    sourcePicker.closest('[data-preview-source-field]').hidden = connected || !localPreview;
    const profile = builtIn ? builtInApp.settings : selectedSettings?.profile;
    const entitlements = builtIn ? builtInApp.configuration?.entitlements : selectedSettings?.entitlements;
    const highlighting = builtIn ? profile?.highlighting ?? builtInHighlighting
      : experiencePanel.hidden ? customerPreview?.highlighting : selectedSettings?.highlighting;
    root.querySelector('#lab-hit-hint').textContent = highlighting === false
      ? 'Enable hit highlighting in this profile’s Results Fields to see matched passages.'
      : highlighting === true ? 'Search for a matching term to see its emphasis in the results.'
      : 'Highlighting settings are unknown for this profile. A search response can supply them.';
    const liveProfile = builtIn ? builtInApp.profile : profile?.profile;
    sourceLabel.textContent = !connected && !fixture && root.dataset.labView === 'design'
      ? [(recordedSearchMode() === 'recorded' ? 'Recorded example' : root.dataset.searchAppName || 'Live app'), liveProfile].filter(Boolean).join(' · ') : 'Fictional demo';
    const configured = featureStatus(entitlements?.relatedSearches, profile?.relatedSearches) === 'On';
    const featureConnection = connected ? customerPreview.connection : builtInApp;
    const canPreviewRelated = configured && Boolean(featureConnection.relatedURL && featureConnection.discoveryKey);
    relatedAppearanceHint.hidden = canPreviewRelated || configured && fixture;
    answerAppearanceHint.hidden = fixture ? Boolean(profile?.smartAnswers)
      : Boolean(featureConnection.answerEndpoint) && featureStatus(entitlements?.smartAnswers, profile?.smartAnswers) === 'On';
    relatedFeatureHint.hidden = configured && fixture;
    relatedFeatureHint.textContent = canPreviewRelated
      ? 'Related Searches is enabled for this language. You can manage it in Site Search.'
      : 'To try related searches, connect a Search App that has Related Searches enabled for this language. Add its connection details under Preview with your Search App.';
    relatedToggle.closest('.search-lab__field').hidden = !configured || !fixture;
    relatedToggle.disabled = !fixture;
    relatedToggle.checked = configured && (!fixture || design.relatedPlacement !== 'off');
    relatedPlacement.closest('.search-lab__field').hidden = !configured || !relatedToggle.checked;
    root.querySelector('[data-placement-target="lab-related-placement"]').hidden = !configured || !relatedToggle.checked;
    if (!fixture && design.relatedPlacement === 'off') relatedPlacement.value = 'below';
    smartAnswersSampleToggle.closest('.search-lab__field').hidden = !fixture || !profile?.smartAnswers;
    thumbnailToggle.closest('.search-lab__field').hidden = connected || fixture;
    descriptionToggle.closest('.search-lab__field').hidden = connected || (!fixture && !builtIn);
    promotionsInput.closest('details').hidden = !fixture;
    root.querySelector('[data-promotion-hint]').textContent = fixture ? 'Choose a promotion under Features → Preview samples.'
      : !connected && liveProfile === 'SearchLabBuild' ? 'Search for “campus flu clinic” to try these styles.'
      : 'Search with a published promotion trigger to see these styles.';
    const suggestionsAvailable = connected ? Boolean(customerPreview.suggestionSource) : builtIn || fixture;
    suggestionsToggle.closest('details').hidden = !suggestionsAvailable;
    suggestionAppearance.querySelector('[data-suggestion-style-fields]').hidden = !suggestionsAvailable;
  }
  experiencePanel.addEventListener('profile-settings', event => {
    if (experiencePanel.hidden) return;
    const { profile, entitlements, highlighting } = event.detail;
    if (choiceLanguage !== profile.language) {
      choiceLanguage = profile.language;
      refreshTabChoices();
    }
    setProfileSettings(profile, entitlements, highlighting);
  });
  function saveLocationRadius(event) {
    const radius = event.detail?.radius;
    design.locationDefaultRadius = typeof radius === 'string' && radius ? radius : null;
    saveDesignDraft();
    clearStaleShareLinks();
  }
  experiencePanel.addEventListener('lab-location-settings', saveLocationRadius);
  customerPanel.addEventListener('lab-location-settings', saveLocationRadius);
  function refreshTabChoices() {
    const choices = availableProfiles.filter(profile => profile.language === choiceLanguage);
    profileChoices.hidden = !design.profileTabs || !choices.length;
    profileChoices.querySelector('div').replaceChildren(...choices.map(profile => {
      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = includedProfiles.includes(profile);
      checkbox.disabled = checkbox.checked && includedProfiles.length === 1;
      checkbox.addEventListener('change', () => {
        includedProfiles = availableProfiles.filter(item => item === profile ? checkbox.checked : includedProfiles.includes(item));
        experiencePreview.setProfiles(includedProfiles);
        refreshTabChoices();
        profileChoices.querySelectorAll('input')[choices.indexOf(profile)]?.focus();
      });
      label.append(checkbox, ' ' + profile.profile + ' (' + profile.language + ')');
      return label;
    }));
  }
  const experienceToggle = root.querySelector('#lab-profile-tabs');
  const languageToggle = root.querySelector('#lab-language-picker');
  const experiencePreview = setupExperiencePreview(experiencePanel, Object.fromEntries(Object.entries(demoThumbnails).map(([url, image]) => [url, image.source])));
  function updateExperienceMode(sourceQuery) {
    const customer = customerPreview?.connection;
    const source = customer ?? (design.previewSource === 'fictional' ? null : builtInApp);
    const catalog = source ? source.configuration?.profiles ?? emptyCatalog : demoProfiles;
    const changed = navigationSource !== source || catalog !== availableProfiles;
    const previous = experiencePanel.hidden ? null : experiencePreview.searchState;
    const submitted = sourceQuery ?? previous?.query ?? customerPreview?.query ?? expected?.query ?? queryInput.value;
    const draft = sourceQuery ?? previous?.draft ?? queryInput.value;
    if (changed) {
      navigationSource = source;
      availableProfiles = catalog;
      includedProfiles = [...catalog];
      choiceLanguage = source ? source.language : demoProfiles[0].language;
      experiencePreview.close();
      experiencePanel.hidden = true;
      // Opening a shared tabbed design uses the same recording as single-profile Build.
      const preview = source === builtInApp ? { ...source, endpoint: recordedSearchEndpoint, sampleThumbnails: true } : source;
      experiencePreview.setSource(preview, catalog, submitted, source?.settings);
      refreshTabChoices();
    }
    const hasCatalog = catalog.length > 0;
    if (customer && !hasCatalog) { design.profileTabs = false; design.languagePicker = false; }
    const enabled = root.dataset.labView === 'design' && (!source || hasCatalog && (design.profileTabs || design.languagePicker));
    experienceToggle.disabled = !hasCatalog;
    languageToggle.disabled = !hasCatalog;
    experienceToggle.checked = hasCatalog && design.profileTabs;
    languageToggle.checked = hasCatalog && design.languagePicker;
    profileChoices.hidden = !experienceToggle.checked || !profileChoices.querySelector('input');
    catalogStatus.textContent = hasCatalog ? '' : source?.configuration ? 'This snapshot lists no Search Profiles.'
      : customer ? 'Search Profiles are unknown. Connect with an app configuration snapshot to choose tabs.' : 'Search Profiles are unknown.';
    root.querySelector('[data-single-experience]').hidden = enabled;
    const closing = !enabled && !experiencePanel.hidden;
    if (closing) {
      experiencePanel.hidden = true;
      experiencePreview.close();
    }
    experiencePreview.configure(design);
    if (enabled && experiencePanel.hidden) {
      customerPreview.suspendAnswers();
      experiencePanel.hidden = false;
      experiencePreview.open(submitted, draft);
    } else if (!enabled && (closing || changed)) {
      if (customer) setProfileSettings(customer.settings, customer.configuration?.entitlements ?? {});
      else selectedSettings = null;
    }
  }
  function changeNavigation() {
    const previous = experiencePanel.hidden ? null : experiencePreview.searchState;
    visitorSort = undefined;
    design.profileTabs = experienceToggle.checked;
    design.languagePicker = languageToggle.checked;
    if (previous && !design.profileTabs && !design.languagePicker) singleProfileQuery = previous.query;
    updateDesign();
    restoreSingleSearch(previous);
  }
  function restoreSingleSearch(previous) {
    if (previous && experiencePanel.hidden) {
      singleProfileQuery = previous.query;
      if (customerPreview.active) {
        if (previous.query === customerPreview.query) customerPreview.resumeAnswers();
        else {
          updateSingleProfileFeatures();
          customerPreview.search(previous.query);
        }
      } else if (!search) {
        initialize(previous.query);
      } else if (previous.query !== expected?.query || !completed) {
        runSearch(previous.query, true);
      }
      queryInput.value = previous.draft;
    }
  }
  sourcePicker.addEventListener('change', () => {
    if (!localPreview) return;
    visitorSort = undefined;
    const previous = experiencePanel.hidden ? null : experiencePreview.searchState;
    design.previewSource = sourcePicker.value;
    updateDesign();
    restoreSingleSearch(previous);
  });
  experienceToggle.addEventListener('change', changeNavigation);
  languageToggle.addEventListener('change', changeNavigation);
  root.querySelector('[data-exp-disconnect]').addEventListener('click', () => customerPreview.disconnect());
  var customerPreview = setupCustomerPreview(root, function () { return design; }, function (query) {
    showPreviewChange('');
    var connected = query !== null;
    visitorSort = undefined;
    if (connected) {
      window.clearTimeout(requestTimer);
      demoRecovery.clear();
      demoOutput.removeAttribute('data-searching');
      resultsLayout.setAttribute('aria-busy', 'false');
    }
    root.querySelector('[data-exp-disconnect]').hidden = !connected;
    updateExperienceMode(query ?? sampleQuery());
    var discovery = customerPreview.discovery;
    connectedRelatedSource = discovery ? relatedSource(discovery.url, discovery.key, discovery.language) : null;
    singleProfileQuery = query || '';
    updateSingleProfileFeatures();
    root.toggleAttribute('data-customer-connected', connected);
    root.toggleAttribute('data-hide-result-descriptions', !connected && !design.showDescriptions);
    previewBrand.hidden = !connected;
    demoOutput.hidden = connected;
    fictionalElements.forEach(function (element) { element.hidden = connected; });
    syncFeatureControls();
    updateSuggestions();
    updatePreviewText();
    if (root.dataset.labView !== 'design') return;
    queryInput.disabled = false;
    submitButton.disabled = false;
    queryInput.value = query ?? sampleQuery();
    (experiencePanel.hidden ? queryInput : experiencePanel.querySelector('input')).focus({ preventScroll: true });
    if (!connected) {
      if (experiencePanel.hidden) {
        if (search) runSearch(queryInput.value, true);
        else initialize();
      }
    }
  }, () => {
    syncFeatureControls();
    refreshFacetEditor();
  });

  // The credential is for the public, read-only demo search only. Remove it
  // from the DOM and only include it in the runnable demo starter.
  root.removeAttribute('data-search-credential');
  pageSizeInput.replaceChildren(...PAGE_SIZES.map(size => new Option(String(size), String(size))));

  function syncSortMenu(select, choices, selected) {
    const options = select.options;
    if (options.length !== choices.length + 1 || choices.some((choice, i) =>
      options[i + 1].value !== choice.value || options[i + 1].text !== choice.label)) {
      select.replaceChildren(new Option('Relevance', ''), ...choices.map(choice => new Option(choice.label, choice.value)));
    }
    select.value = choices.some(choice => choice.value === selected) ? selected : '';
  }

  function syncSorting() {
    const activePanel = !experiencePanel.hidden ? experiencePanel : customerPreview?.active ? customerPanel : null;
    const choices = activePanel ? sortPanels.get(activePanel) ?? [] : builtInSorts;
    syncSortMenu(startingSort, choices, design.startingSort);
    startingSort.disabled = !choices.length;
    sortHint.hidden = choices.length > 0;
    sortSettings.forEach(field => { field.hidden = !design.showSorting; });
    textInputs.sortLabel.disabled = sortPlacement.disabled = !choices.length;
    sortPlacement.value = design.sortPlacement;
    syncSortMenu(sortOrder, builtInSorts, design.showSorting ? visitorSort ?? design.startingSort : '');
    sortField.hidden = root.dataset.labView !== 'design' || !design.showSorting || !builtInSorts.length;
    if (design.sortPlacement === 'below') {
      if (resultsContent.nextElementSibling !== sortField) resultsContent.after(sortField);
    } else if (sortField.parentElement !== aboveSort) aboveSort.append(sortField);
  }

  root.addEventListener('lab-sort-options', event => {
    sortPanels.set(event.target, event.detail.choices);
    syncSorting();
  });

  function updatePreviewText() {
    var text = workspaceMode === 'examples' ? DEFAULT_DESIGN : design;
    placeResultSummary(summary, text.summaryPlacement, summaryToolbar, resultsLayout);
    if (workspaceMode === 'design' && builtInSummary) updateBuiltInSummary();
    paginationPlacement.refresh();
    var fieldText = customerPreview.active && text.searchFieldText === DEFAULT_DESIGN.searchFieldText
      ? 'Search your site' : text.searchFieldText;
    queryLabel.textContent = fieldText;
    queryInput.placeholder = fieldText;
    submitButton.textContent = text.searchButtonText;
    sortField.querySelector('span').textContent = text.sortLabel;
    updateLoadMoreLabel();
    noResultsMessage.textContent = text.noResultsText;
  }

  function updateSuggestions() {
    var source = customerPreview.active ? customerPreview.suggestionSource : (design.showSuggestions ? sampleSuggestionSource : null);
    setSuggestionSource(root.dataset.labView === 'design' && experiencePanel.hidden ? source : null, design);
  }

  function clearDesignFeedback() {
    cssFeedback.textContent = '';
    designBeforeReset = null;
    undoResetButton.hidden = true;
    designFeedback.textContent = '';
  }

  function updateDesign(connectedOrder) {
    updateExperienceMode();
    clearDesignFeedback();
    for (const [name, value] of Object.entries(designVariables(design))) designSurface.style.setProperty(name, value);
    root.setAttribute('data-layout', design.layout);
    root.toggleAttribute('data-hide-result-descriptions', !customerPreview.active && !design.showDescriptions);
    root.toggleAttribute('data-show-demo-thumbnails', design.showThumbnails);
    root.toggleAttribute('data-show-sorting', design.showSorting);
    designSurface.dataset.filterPlacement = design.filterPlacement;
    filterPlacement.value = design.filterPlacement;
    topFilterStyle.closest('[data-top-filter-options]').hidden = !design.filters || design.filterPlacement !== 'top';
    topFilterStyle.value = design.topFilterStyle;
    filterPlacement.closest('.search-lab__field').hidden = !design.filters;
    root.querySelector('[data-placement-target="lab-filter-placement"]').hidden = !design.filters;
    relatedToggle.checked = design.relatedPlacement !== 'off';
    relatedPlacement.closest('.search-lab__field').hidden = !relatedToggle.checked;
    root.querySelector('[data-placement-target="lab-related-placement"]').hidden = !relatedToggle.checked;
    if (relatedToggle.checked) relatedPlacement.value = design.relatedPlacement;
    resultLinkTarget.value = design.resultLinkTarget;
    if (root.dataset.labView === 'design') updateResultLinkTargets(resultsLayout, design.resultLinkTarget);
    relatedItemStyle.value = design.relatedItemStyle;
    relatedSpacing.value = design.relatedSpacing;
    updateSingleProfileFeatures();
    designSurface.toggleAttribute('data-hide-list-dividers', !design.listDividers);
    designSurface.toggleAttribute('data-underline-titles', design.underlineTitles);
    resultsLayout.setAttribute('data-filters', design.filters ? 'on' : 'off');
    facetsPanel.hidden = !design.filters;
    filterToggle.checked = design.filters;
    facetOptions.hidden = !design.filters;
    facetMode.value = design.facetMode;
    facetDesktop.value = String(design.facetDesktop);
    facetMobile.value = String(design.facetMobile);
    facetLimits.refresh();
    labelFacets();
    const widget = search?.searchFacetsWidget?.[0];
    if (widget) {
      const modeChanged = widget.config.facetingType !== design.facetMode;
      if (modeChanged) facetLimits.reset();
      widget.config.facetingType = design.facetMode;
      const current = search.dataLayer.searchObject;
      if (current.query && experiencePanel.hidden && !customerPreview.active) {
        const visible = modeChanged ? [] : visibleBuiltInFilters(current.facets);
        if (visible.length !== current.facets.length) {
          runSearch(current.query, false, true, { ...current, page: 1, facets: visible });
        } else if (modeChanged) search.search(current);
      }
    }
    descriptionToggle.checked = design.showDescriptions;
    thumbnailToggle.checked = design.showThumbnails;
    sortingToggle.checked = design.showSorting;
    suggestionsToggle.checked = design.showSuggestions;
    suggestionMinimum.value = design.suggestionMinChars ?? '';
    suggestionSpacing.value = design.suggestionRowSpacing;
    suggestionEmphasis.checked = design.emphasizeSuggestionText;
    smartAnswersSampleToggle.checked = design.showSmartAnswersSample;
    answerFeedbackToggle.checked = design.showSmartAnswerFeedback;
    smartAnswerCardStyle.value = design.smartAnswerCardStyle;
    smartAnswerSourceStyle.value = design.smartAnswerSourceStyle;
    smartAnswerWordLimit.value = String(design.smartAnswerWordLimit);
    promotionsInput.value = design.samplePromotions;
    sampleButton.textContent = sampleQuery();
    syncFeatureControls();
    updateSuggestions();
    colorInput.value = design.color;
    backgroundInput.value = design.background;
    for (const [id, key] of promotionStyles) root.querySelector(id).value = design[key];
    placePromotionBanners(externalPromotion, resultsLayout, design.bannerPlacement);
    updatePromotionLabels(demoOutput, design);
    hitStyle.value = design.highlightStyle;
    hitText.value = design.highlightText;
    hitBackground.value = design.highlightBackground;
    root.querySelector('#lab-hit-colors').hidden = design.highlightStyle !== 'color';
    const ratio = contrastRatio(design.highlightText, design.highlightBackground);
    root.querySelector('#lab-hit-contrast').textContent = ratio >= 4.5
      ? 'Text contrast ' + ratio.toFixed(2) + ':1.'
      : 'Selected colors have ' + ratio.toFixed(2) + ':1 contrast. An accessible text color is used until the pair reaches 4.5:1.';
    cornersInput.value = design.corners;
    window.clearTimeout(logoTimer);
    logoInput.value = design.logoURL;
    logoInput.removeAttribute('aria-invalid');
    updateLogo();
    dividerToggle.checked = design.listDividers;
    dividerToggle.closest('[data-lab-list-option]').hidden = design.layout !== 'list';
    underlineToggle.checked = design.underlineTitles;
    fontInput.value = design.font;
    spacingInput.value = design.resultSpacing;
    summaryMode.value = design.summaryMode;
    summaryPlacement.value = design.summaryPlacement;
    autoCorrect.value = design.autoCorrect === true ? 'on' : design.autoCorrect === false ? 'off' : 'inherit';
    const paginationMode = design.groupedBy ? 'paged' : design.paginationMode;
    paginationModeInput.value = paginationMode;
    const loadMoreOption = paginationModeInput.querySelector('option[value="loadMore"]');
    if (loadMoreOption) loadMoreOption.disabled = Boolean(design.groupedBy);
    paginationPlacementInput.value = design.paginationPlacement;
    root.querySelectorAll('[data-pagination-placement-field]').forEach(field => { field.hidden = paginationMode !== 'paged'; });
    root.querySelectorAll('[data-load-more-text-field]').forEach(field => { field.hidden = paginationMode !== 'loadMore'; });
    if (syncPaginationMode() && search.dataLayer.searchObject.query && experiencePanel.hidden && !customerPreview.active) {
      runSearch(search.dataLayer.searchObject.query, false, true);
    }
    pageSizeInput.value = String(design.resultsPerPage);
    groupedByInput.value = design.groupedBy;
    currentLocationInput.checked = design.showCurrentLocation;
    itemsPerGroupInput.value = String(design.itemsPerGroup);
    itemsPerGroupInput.closest('[data-group-size-field]').hidden = !design.groupedBy;
    Object.keys(textInputs).forEach(function (key) { textInputs[key].value = design[key]; });
    updatePreviewText();
    root.querySelector('input[name="lab-layout"][value="' + design.layout + '"]').checked = true;
    codeFeedback.textContent = '';
    if (experiencePanel.hidden) customerPreview.updateDesign(connectedOrder);
    refreshFacetEditor();
    refreshCardEditor();
    saveDesignDraft();
  }

  function showLogoStatus(message) {
    logoStatus.textContent = message;
    logoStatus.hidden = !message;
  }

  function updateLogo() {
    if ((logo.getAttribute('src') ?? '') === design.logoURL) {
      showLogoStatus(design.logoURL && logo.complete && !logo.naturalWidth
        ? 'The logo couldn’t load. Check the image URL.' : '');
      return;
    }
    logo.hidden = true;
    showLogoStatus('');
    if (design.logoURL) logo.src = design.logoURL;
    else logo.removeAttribute('src');
  }

  function updatePhase() {
    clearStaleShareLinks();
    phaseButtons.forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-lab-phase') === state.phase));
    });
    profileLabel.textContent = state.phase === 'after' ? 'After' : 'Before';
    explanation.textContent = SCENARIOS[state.scenario][state.phase];
  }

  function updateScenario() {
    var scenario = SCENARIOS[state.scenario];
    var ranking = workspaceMode === 'examples' && state.scenario === 'ranking';
    scenarioInput.value = state.scenario;
    root.querySelector('[data-lab-lesson-intro]').textContent = scenario.intro;
    root.querySelector('[data-lab-lesson-name]').textContent = scenario.name;
    root.querySelector('[data-lab-lesson-copy]').textContent = scenario.copy;
    root.querySelector('[data-lab-lesson-note]').textContent = scenario.note;
    root.querySelector('[data-lab-comparison]').setAttribute('aria-label', (state.scenario === 'ranking' ? 'Ranking' : 'Search Fields') + ' comparison');
    sampleButton.textContent = sampleQuery();
    sampleButton.parentElement.hidden = ranking || customerPreview.active;
    root.querySelector('[data-lab-ranking-queries]').hidden = !ranking;
    root.querySelector('[data-lab-ranking-checklist]').hidden = !ranking;
    root.querySelector('[data-lab-doc]').href = scenario.doc;
    root.querySelector('[data-lab-doc-label]').textContent = scenario.docLabel;
    root.querySelector('[data-lab-video]').href = scenario.video;
    root.querySelector('[data-lab-video-label]').textContent = scenario.videoLabel;
    root.querySelector('[data-lab-field-checklist]').hidden = state.scenario !== 'fields';
    updatePhase();
  }

  function sampleQuery() {
    if (workspaceMode === 'examples') {
      return (state.scenario === 'ranking' && state.rankingPreset) || SCENARIOS[state.scenario].query;
    }
    return design.previewSource === 'fictional' && design.samplePromotions !== 'off' ? samplePromotionQuery : designQuery;
  }

  function isRankingPreset(query) {
    return rankingButtons.some(function (button) { return button.dataset.labRankingQuery === query; });
  }

  function showSearchProgress() {
    externalPromotion.hidden = true;
    if (customerPreview.active || demoOutput.hasAttribute('data-searching')) return;
    demoOutput.setAttribute('data-searching', '');
    completed = false;
    demoRecovery.begin(demoAnchor.isConnected ? demoAnchor : form, demoControl);
    window.clearTimeout(requestTimer);
    requestTimer = window.setTimeout(showUnavailable, 15000);
    resultsLayout.setAttribute('aria-busy', 'true');
    status.removeAttribute('data-tone');
    status.textContent = 'Searching the demo…';
    previousResults.hidden = !hasPreviousResults;
    noResultsMessage.hidden = true;
  }

  function busy(value) {
    if (customerPreview.active) return;
    if (value && (document.activeElement === queryInput || document.activeElement === submitButton ||
      document.activeElement === scenarioInput || document.activeElement === sortOrder ||
      demoSearchButtons.includes(document.activeElement))) {
      restoreFocus = document.activeElement;
    }
    if (value) showSearchProgress();
    else {
      demoOutput.removeAttribute('data-searching');
      resultsLayout.setAttribute('aria-busy', 'false');
      previousResults.hidden = true;
    }
    // Retain the previous list while a new query loads, but keep its controls from resubmitting it.
    facets.inert = value;
    pagination.inert = value;
    submitButton.disabled = value;
    queryInput.disabled = value;
    scenarioInput.disabled = value;
    sortOrder.disabled = value || !search;
    demoSearchButtons.forEach(function (button) { button.disabled = value; });
    if (!value && suggestionDemoPending) showSuggestionDemo();
    if (!value && restoreFocus) {
      if (document.activeElement === document.body || document.activeElement === document.documentElement) {
        restoreFocus.focus({ preventScroll: true });
      }
      restoreFocus = null;
    }
  }

  function showUnavailable(message) {
    window.clearTimeout(requestTimer);
    if (customerPreview.active) return;
    busy(false);
    if (!search) {
      queryInput.disabled = true;
      submitButton.disabled = true;
      demoSearchButtons.forEach(function (button) { button.disabled = true; });
    }
    if (search && !message) {
      status.textContent = '';
      previousResults.hidden = !hasPreviousResults;
      demoRecovery.error(workspaceMode === 'design'
        ? 'The demo search didn’t finish. Retry the search or choose the recorded rehabilitation example.'
        : 'The demo search didn’t finish. Try again.');
    } else {
      status.dataset.tone = 'error';
      status.textContent = message || 'The live demo is unavailable right now. Please try again later.';
    }
    resultsContent.hidden = !hasPreviousResults;
    pagination.hidden = !hasPreviousResults || Boolean(builtInSummary.grouped);
    noResultsMessage.hidden = true;
  }

  function finishSearch() {
    if (customerPreview.active || !completed || !search || search.dataLayer.loading) return;
    window.clearTimeout(requestTimer);
    busy(false);
    demoRecovery.clear();
    resultsContent.hidden = false;
    hasPreviousResults = true;
    noResultsMessage.hidden = !noMatches;

    pagination.hidden = Boolean(builtInSummary.grouped);
    status.textContent = '';
    labelFacets();
  }

  function builtInFacetSelection() {
    if (workspaceMode === 'design') return selectedFacetGroups(design.facetGroups, builtInApp.profile, builtInApp.language);
  }

  function visibleBuiltInFilters(filters) {
    const selection = builtInFacetSelection();
    return selection ? filters.filter(filter => selection.includes(filter.name)) : filters;
  }

  function labelFacets() {
    const selection = builtInFacetSelection();
    const container = facets.querySelector('.lab-facet-groups');
    if (container && workspaceMode === 'design') {
      // Keep the native widget's value controls and move only their group containers.
      // A later widget render puts them back in profile order and this observer reapplies the design.
      const ranks = new Map((selection ?? builtInFacetGroups.map(group => group.field)).map((field, index) => [field, index]));
      const children = [...container.children];
      const groups = children.map(node => {
        const name = node.querySelector('fieldset')?.dataset.facet;
        if (name) node.hidden = Boolean(selection && !ranks.has(name));
        return { node, rank: ranks.get(name) ?? Infinity };
      });
      groups.sort((a, b) => a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0);
      if (groups.some((group, i) => group.node !== children[i])) container.append(...groups.map(group => group.node));
    }
    facets.querySelectorAll('[data-lab-type]').forEach(function (label) {
      var value = label.getAttribute('data-lab-type');
      var text = label.closest('fieldset')?.dataset.facet === 'demo_content_type_s' ? FACET_LABELS[value] || value : value;
      if (label.textContent !== text) label.textContent = text;
    });
    facetEmpty.hidden = Boolean(facets.querySelector('.searchstax-facet-container:not([hidden]) input'));
  }

  function readSharedSettings() {
    var params = new URL(window.location.href).searchParams;
    var draft = null;
    if (window.performance.getEntriesByType('navigation')[0]?.type === 'reload') {
      try {
        draft = window.sessionStorage.getItem(draftKey);
      } catch { /* Use the link when the browser blocks storage. */ }
    }
    const settings = draft === null ? params : new URLSearchParams(draft);
    design = readDesignParams(settings, localPreview);
    var scenario = params.get('lab_scenario');
    var phase = params.get('lab_view');
    var preset = params.get('lab_query');
    if (Object.prototype.hasOwnProperty.call(SCENARIOS, scenario)) state.scenario = scenario;
    if (phase === 'before' || phase === 'after') state.phase = phase;
    if (state.scenario === 'ranking' && isRankingPreset(preset)) state.rankingPreset = preset;
  }

  function saveDesignDraft() {
    clearStaleShareLinks();
    if (!codePanel.hidden) updateStarterSummary();
    var params = new URLSearchParams();
    writeDesignParams(params, design);
    try {
      window.sessionStorage.setItem(draftKey, params.toString());
    } catch { /* The design stays available in the preview and copied links. */ }
  }

  function sharedURL() {
    var url = new URL(window.location.href);
    url.search = '';
    url.hash = workspaceMode === 'examples' ? 'lab-examples' : 'lab-design';
    writeDesignParams(url.searchParams, design);
    if (workspaceMode === 'examples') {
      url.searchParams.set('lab_scenario', state.scenario);
      url.searchParams.set('lab_view', state.phase);
      if (state.scenario === 'ranking' && isRankingPreset(expected?.query)) url.searchParams.set('lab_query', expected.query);
    }
    return url.href;
  }

  function downloadFile(file, name) {
    var url = URL.createObjectURL(file);
    var link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    try {
      link.click();
    } finally {
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
  }

  async function downloadStarter(framework) {
    try {
      const customer = customerPreview.connection;
      const app = customer ?? builtInApp;
      const experience = experiencePanel.hidden ? undefined : experiencePreview.handoff();
      const savedDesign = { ...design };
      const kitURL = document.querySelector('#searchstax-ui-kit').src;
      if (starterOptions.querySelector('[value="kit"]').checked) {
        const profile = experience?.source === 'app' ? experience.selected : null;
        const zip = createUIKitStarterZip(framework, savedDesign, {
          customer: Boolean(customer),
          model: profile?.profile ?? app.profile,
          language: profile?.language ?? app.language,
          demoModel: config.build,
          kitURL,
        });
        downloadFile(zip, 'searchstax-' + framework + '-ui-kit-starter.zip');
        codeFeedback.textContent = 'UI Kit starter download started. Open its README for setup.';
        return;
      }
      if (customerPreview.suggestionSource) savedDesign.showSuggestions = true;
      if (!experience && !customer) await snapshotRequest;
      const settings = app.settings;
      const connection = {
        customer: Boolean(customer),
        language: app.language,
        featureSettings: {
          endpointHash: customer && !experience ? await endpointFingerprint(app.endpoint) : undefined,
          entitlements: app.configuration?.entitlements ?? {},
          relatedSearchesByLanguage: settings ? { [settings.language]: settings.relatedSearches } : {},
          profiles: settings ? [{ language: settings.language, profile: settings.profile, smartAnswers: settings.smartAnswers }] : [],
        },
        model: app.profile,
        demoModel: config.build,
        experience,
        kitURL,
      };
      var starter = {
        javascript: { create: createStarterZip, name: 'searchstax-vanilla-starter.zip' },
        react: { create: createReactStarterZip, name: 'searchstax-react-starter.zip' },
        vue: { create: createVueStarterZip, name: 'searchstax-vue-starter.zip' },
        angular: { create: createAngularStarterZip, name: 'searchstax-angular-starter.zip' },
      }[framework];
      downloadFile(starter.create(savedDesign, connection, FACET_LABELS), starter.name);
      codeFeedback.textContent = 'Download started. Unzip the starter and open its README for setup.';
    } catch {
      codeFeedback.textContent = 'Couldn’t prepare the starter. Try downloading it again.';
    }
  }

  function clearStaleShareLinks() {
    for (const field of shareFields) {
      if (field.value && field.value !== sharedURL()) {
        field.hidden = true;
        field.value = '';
        field.parentElement.querySelector('[role="status"]').textContent = '';
      }
    }
  }

  function getConstructor() {
    if (typeof window.Searchstax === 'function') return window.Searchstax;
    if (window.Searchstax && typeof window.Searchstax.Searchstax === 'function') return window.Searchstax.Searchstax;
    var namespace = window['@searchstaxInc/searchstudioUxJs'];
    return namespace && typeof namespace.Searchstax === 'function' ? namespace.Searchstax : null;
  }

  function validSearchURL(value) {
    try {
      var url = new URL(value);
      return url.protocol === 'https:' && /(^|\.)searchstax\.com$/i.test(url.hostname) && /\/emselect\/?$/.test(url.pathname);
    } catch {
      return false;
    }
  }

  function isDemoResultURL(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && url.hostname === 'mw-searchstax.github.io' &&
        url.pathname.startsWith('/university-health-search-demo/');
    } catch { return false; }
  }

  function safeResults(items) {
    return items.filter(item => isDemoResultURL(item.url)).map(function (item) {
      return Object.assign({}, item, {
        title: demoResultTitle(item.title),
        description: demoResultText(item.description),
        demoThumbnail: demoThumbnails[item.url]?.source,
      });
    });
  }

  function selectedOrder() {
    return workspaceMode === 'design' && design.showSorting ? sortOrder.value : '';
  }

  function syncPaginationMode() {
    const loadMore = workspaceMode === 'design' && design.paginationMode === 'loadMore' && !design.groupedBy;
    if (!search || search.dataLayer.isInfiniteScroll === loadMore) return false;
    search.dataLayer.setIsInfiniteScroll(loadMore);
    resultPages.clear();
    completed = false;
    return true;
  }

  const selectedGrouping = () => workspaceMode === 'design' ? design.groupedBy || undefined : undefined;

  function selectedPageSize() {
    return selectedGrouping() ? GROUPING_ROWS : workspaceMode === 'design' ? design.resultsPerPage : DEFAULT_DESIGN.resultsPerPage;
  }

  function runSearch(query, clearFilters, preserveDraft = false, previousSearch) {
    if (!search || customerPreview.active || workspaceMode === 'design' && !experiencePanel.hidden) return;
    if (!query.trim()) {
      queryInput.setCustomValidity('Enter a search term to explore the demo.');
      queryInput.reportValidity();
      queryInput.setCustomValidity('');
      return;
    }
    syncPaginationMode();
    const clearedOriginal = clearFilters && builtInSpelling?.clear();
    var current = search.dataLayer.searchObject;
    var compareRanking = workspaceMode === 'examples' && state.scenario === 'ranking' && state.phase === 'after';
    var model = workspaceMode === 'design' ? config.build : state.phase === 'before' ? config.before
      : (compareRanking ? config.rankingAfter : config.after);
    if (!model || (compareRanking && (model === config.before || model === config.after))) {
      showUnavailable('The Ranking example hasn’t been configured yet.');
      return;
    }
    if (recordedSearchMode() === 'live' && !recordedSearchCanGoLive(config.searchURL, config.searchAuth)) {
      showUnavailable('Live visitor searches are disabled in this local preview. Open the hosted pilot or opt into fixture QA.');
      return;
    }
    singleProfileQuery = query.trim();
    updateSingleProfileFeatures();
    var cleanQuery = query.trim();
    if (workspaceMode === 'examples') {
      var afterProfile = state.scenario === 'ranking' ? config.rankingAfter : config.after;
      void relevanceComparison.compare(cleanQuery, state.scenario, afterProfile);
    }
    if (current.query !== cleanQuery || current.model !== model) facetLimits.reset();
    var order = selectedOrder();
    var itemsPerPage = selectedPageSize();
    var page = previousSearch?.page ?? 1;
    var nextFilters = visibleBuiltInFilters(previousSearch?.facets ?? (clearFilters ? [] : current.facets));
    var filtersUnchanged = JSON.stringify(current.facets) === JSON.stringify(nextFilters);
    const grouping = selectedGrouping();
    const sameGrouping = search.dataLayer.groupedBy === grouping && (!grouping || search.dataLayer.itemsPerGroup === design.itemsPerGroup);
    var unchanged = sameGrouping && current.query === cleanQuery && current.model === model && current.page === page &&
      current.order === order && current.itemsPerPage === itemsPerPage && filtersUnchanged;
    if (unchanged && completed && expected.view === workspaceMode && !clearedOriginal) {
      if (!preserveDraft) queryInput.value = cleanQuery;
      status.textContent = '';
      resultsContent.hidden = false;
      pagination.hidden = Boolean(builtInSummary.grouped);
      return;
    }
    expected = { query: cleanQuery, model: model, order: order, itemsPerPage: itemsPerPage, view: workspaceMode };
    builtInCorrection.clear();
    clearStaleShareLinks();
    completed = false;
    if (workspaceMode === 'examples') summary.textContent = '';
    if (!preserveDraft) queryInput.value = expected.query;
    busy(true);
    search.dataLayer.setModel(model);
    search.dataLayer.setItemsPerPage(itemsPerPage);
    search.dataLayer.setGroupedBy(grouping, design.itemsPerGroup);
    const additionalProps = (current.additionalProps || []).filter(item => !['group', 'group.field', 'group.limit', 'group.offset'].includes(item.key));
    var nextSearch = Object.assign({}, current, {
      query: expected.query,
      page: page,
      itemsPerPage: itemsPerPage,
      facets: nextFilters,
      model: model,
      order: order,
      additionalProps: unchanged ? current.additionalProps : additionalProps,
    });
    if (unchanged) search.search(nextSearch);
    else search.dataLayer.setSearchObject(nextSearch);
  }

  function refreshSearchOptions() {
    if (!experiencePanel.hidden || customerPreview.active) return;
    var current = search?.dataLayer.searchObject;
    if (current?.query && (current.order !== selectedOrder() || current.itemsPerPage !== selectedPageSize() ||
      search?.dataLayer.groupedBy !== selectedGrouping() || (selectedGrouping() && search?.dataLayer.itemsPerGroup !== design.itemsPerGroup))) {
      runSearch(current.query, false, true);
    }
  }

  function updateBuiltInSummary() {
    const text = formatResultSummary(design.summaryMode, builtInSummary) + (builtInSummary.notice ? '. ' + builtInSummary.notice : '');
    if (summary.textContent !== text) summary.textContent = text;
  }

  function renderBuiltInPage(items, response) {
    const { cards, mappingsKnown, highlighting, hasThumbnailMapping } = resultCards(response, response.response.docs, builtInApp.settings?.highlighting, builtInApp.profile, builtInApp.language);
    builtInHighlighting = highlighting;
    const mapped = cards.flatMap((card, index) => {
      if (card.url && !isDemoResultURL(card.url)) return [];
      if (!card.url && !card.thumbnail && !card.values.length) return [];
      const body = document.createElement('div');
      appendResultCard(body, card, design.cardMetadata, design.resultLinkTarget);
      // The pinned widget cancels native navigation on links with its tracking attribute.
      const link = body.querySelector('a.searchstax-search-result-title');
      if (link) link.dataset.resultId = items[index]?.uniqueId ?? '';
      return [{ ...items[index], url: card.url, mappedBody: body.innerHTML, promoted: card.promoted, promotionBadge: design.promotionBadge,
        demoThumbnail: hasThumbnailMapping ? '' : demoThumbnails[card.url]?.source }];
    });
    const batch = groupedPage(response, selectedGrouping(), design.itemsPerGroup);
    renderKitGroupedPager(root.querySelector('[data-lab-grouped-pager]'), batch);
    const grouped = batch ? groupHeadings(mapped, response, FACET_LABELS) : mapped;
    const total = response.response.numFound;
    const notice = resultMappingNotice(mappingsKnown && !unknownResultFields.has(response), mapped.length, total);
    const start = response.response.start ?? 0;
    const loadMore = search.dataLayer.isInfiniteScroll;
    const displayed = loadMore ? resultPages.collect(start, grouped) : grouped;
    builtInSummary = { total, start: loadMore ? 0 : start, visible: displayed.length, query: response.responseHeader.params.q, notice, grouped: Boolean(batch) };
    updateBuiltInSummary();
    if (waitingForPageSizePreview && !start && !loadMore && !batch && displayed.length) {
      showPreviewChange(`${displayed.length} of ${total} results on the first page.`);
    }
    if (experiencePanel.hidden && !customerPreview.active) syncFeatureControls();
    renderPromotionBanners(externalPromotion, promotionEntries(response.externalLinks), design.promotionHeading, 'en');
    return displayed;
  }

  function initialize(initialQuery = sampleQuery()) {
    var Searchstax = getConstructor();
    if (!validSearchURL(config.searchURL) || !config.searchAuth ||
      !config.before || !config.after || config.before === config.after) {
      showUnavailable();
      return;
    }
    if (!Searchstax) {
      showUnavailable();
      return;
    }

    try {
      // UI Kit 4.2.34 reads metadata.results before its public afterSearch hook.
      // Normalize only a successful Build response at that boundary, retaining the unknown state.
      class BuildSearch extends Searchstax {
        parseSearchResultsResponse(response) {
          if (workspaceMode === 'design' && Array.isArray(response?.response?.docs) && !Array.isArray(response.metadata?.results)) {
            response = { ...response, metadata: { ...response.metadata, results: [] } };
            unknownResultFields.add(response);
          }
          return super.parseSearchResultsResponse(response);
        }
      }
      search = new BuildSearch();
      search.initialize({
        language: 'en',
        model: workspaceMode === 'design' ? config.build : config.before,
        searchURL: recordedSearchEndpoint,
        searchAuth: config.searchAuth,
        authType: 'token',
        suggesterURL: '',
        trackApiKey: '',
        router: { enabled: false },
        hooks: {
          afterSearch: function (items, response) {
            var params = response && response.responseHeader && response.responseHeader.params;
            var total = response && response.response && response.response.numFound;
            if (!expected || !params || (params.q !== expected.query && params.originalQ !== expected.query) || params.model !== expected.model ||
              (params.sort || 'score desc') !== (expected.order || 'score desc') ||
              Number(params.rows) !== expected.itemsPerPage || typeof total !== 'number') {
              return search.dataLayer.searchResults || [];
            }
            if (workspaceMode === 'design') {
              builtInCorrection.render(response);
              builtInFacetGroups = (Array.isArray(response.metadata?.facets) ? response.metadata.facets : [])
                .filter(group => typeof group?.name === 'string' && group.name)
                .map(group => ({ field: group.name, label: group.label || group.name }));
              refreshFacetEditor();
              builtInSorts = publishedSorts(response.metadata);
              if (expected.order && !builtInSorts.some(choice => choice.value === expected.order)) visitorSort = '';
              syncSorting();
              if (experiencePanel.hidden && !customerPreview.active && selectedOrder() !== expected.order) {
                // A shared design can name a sort before the first response
                // supplies the published choices. Only show its validated order.
                const request = expected;
                queueMicrotask(() => { if (expected === request) refreshSearchOptions(); });
                return search.dataLayer.searchResults || [];
              }
            }
            completed = true;
            noMatches = total === 0;
            window.setTimeout(finishSearch, 0);
            if (workspaceMode !== 'design') {
              summary.textContent = total + (total === 1 ? ' result' : ' results') + ' for “' + expected.query + '”';
              return safeResults(items || []);
            }
            // The kit also notifies afterSearch with its already-rendered results.
            if (response === lastBuiltInPage?.response && items === search.dataLayer.searchResults) return items;
            lastBuiltInPage = { items, response, request: expected };
            return renderBuiltInPage(items, response);
          },
        },
      });
      builtInSpelling = setupKitSpelling(search, () => workspaceMode === 'design' ? design.autoCorrect : true);
      search.setCookiesDisabled(true);
      search.addSearchResultsWidget('lab-results', {
        renderMethod: 'pagination',
        resultsPerPage: selectedPageSize(),
        groupedBy: design.groupedBy || undefined,
        itemsPerGroup: design.itemsPerGroup,
        templates: {
          mainTemplate: {
            template: '<div id="lab-results-list" class="searchstax-search-results"></div>',
            searchResultsContainerId: 'lab-results-list',
          },
          searchResultTemplate: {
            template: '{{#groupHeading}}<h3 class="search-lab__group-heading">{{groupHeading}}</h3>{{/groupHeading}}<article class="searchstax-search-result {{#mappedBody}}mapped-result-card{{/mappedBody}}">{{#promoted}}<span class="search-promotion-marker">{{promotionBadge}}</span>{{/promoted}}{{#demoThumbnail}}<img class="search-lab__result-thumbnail" src="{{demoThumbnail}}" alt="" width="384" height="216" loading="lazy">{{/demoThumbnail}}{{#mappedBody}}{{{mappedBody}}}{{/mappedBody}}{{^mappedBody}}<h4><a class="searchstax-search-result-title" href="{{url}}" data-searchstax-unique-result-id="{{uniqueId}}">{{title}}</a></h4><p class="search-lab__result-description">{{description}}</p>{{/mappedBody}}</article>',
            searchResultUniqueIdAttribute: 'data-searchstax-unique-result-id',
          },
          noSearchResultTemplate: { template: ' ' },
        },
      });
      search.addFacetsWidget('lab-facets', {
        facetingType: design.facetMode,
        itemsPerPageDesktop: Number.MAX_SAFE_INTEGER,
        itemsPerPageMobile: Number.MAX_SAFE_INTEGER,
        templates: {
          mainTemplateDesktop: { template: '<div class="lab-facet-groups"></div>', facetsContainerClass: 'lab-facet-groups' },
          mainTemplateMobile: { template: ' ' },
          facetItemContainerTemplate: {
            template: '<fieldset data-facet="{{name}}"><legend>{{label}}</legend><div class="lab-facet-options search-facet-choices"></div></fieldset>',
            facetListContainerClass: 'lab-facet-options',
          },
          facetItemTemplate: {
            template: '<label class="search-lab__facet-option"><input class="lab-facet-checkbox" type="checkbox" {{#disabled}}disabled{{/disabled}} {{#isChecked}}checked{{/isChecked}}><span data-lab-type="{{value}}">{{value}}</span><span class="search-lab__facet-count">{{count}}</span></label>',
            inputCheckboxClass: 'lab-facet-checkbox',
            checkTriggerClasses: [],
          },
        },
      });
      new MutationObserver(labelFacets).observe(facets, { childList: true, subtree: true });
      syncPaginationMode();
      search.addPaginationWidget('lab-pagination', {
        templates: { mainTemplate: {
          template: '{{#results.length}}<nav class="search-lab__pagination" aria-label="Search result pages"><span tabindex="-1" data-page-range data-page-start="{{startResultIndex}}">{{startResultIndex}}–{{endResultIndex}} of {{totalResults}} results</span>{{^isFirstPage}}<button type="button" data-page-step="previous">Previous</button>{{/isFirstPage}}{{^isLastPage}}<button type="button" data-page-step="next">Next</button>{{/isLastPage}}</nav>{{/results.length}}',
        }, infiniteScrollTemplate: {
          template: '{{#results.length}}<nav class="search-lab__pagination" aria-label="Search result pages"><span tabindex="-1" data-page-range data-page-start="{{startResultIndex}}">{{#isLastPage}}{{endResultIndex}} of {{totalResults}} loaded{{/isLastPage}}{{^isLastPage}}Showing {{endResultIndex}} of {{totalResults}} results{{/isLastPage}}</span>{{^isLastPage}}<button type="button" data-page-step="next" data-load-more>Load more</button>{{/isLastPage}}</nav>{{/results.length}}',
        } },
      });
      search.dataLayer.$loadingChange.subscribe(function (loading) {
        if (loading) {
          showSearchProgress();
        } else {
          finishSearch();
          window.setTimeout(finishSearch, 0);
        }
      });
      runSearch(initialQuery, true);
    } catch {
      search = null;
      showUnavailable();
    }
  }

  root.querySelectorAll('input[name="lab-layout"]').forEach(function (input) {
    input.addEventListener('change', function () {
      if (isLayout(input.value)) design.layout = input.value;
      updateDesign();
      showPreviewChange(design.layout === 'cards' ? 'Results layout set to Cards.' : 'Results layout set to List.');
    });
  });
  facetOptions.addEventListener('change', event => {
    if (![facetMode, facetDesktop, facetMobile].includes(event.target)) return;
    design.facetMode = readFacetMode(facetMode.value);
    design.facetDesktop = readFacetLimit(facetDesktop.value);
    design.facetMobile = readFacetLimit(facetMobile.value);
    facetLimits.reset();
    updateDesign();
  });
  for (const [id, key] of promotionStyles) {
    const select = root.querySelector(id);
    select.addEventListener('change', () => { design[key] = select.value; updateDesign(); });
  }
  hitStyle.addEventListener('change', function () {
    design.highlightStyle = readHighlightStyle(hitStyle.value);
    updateDesign();
  });
  for (const [input, field] of [[colorInput, 'color'], [backgroundInput, 'background'], [hitText, 'highlightText'], [hitBackground, 'highlightBackground']]) {
    input.addEventListener('input', function () {
      if (isHexColor(input.value)) design[field] = input.value;
      updateDesign();
    });
  }
  cornersInput.addEventListener('change', function () {
    design.corners = readCorners(cornersInput.value);
    updateDesign();
  });
  function applyLogoInput() {
    window.clearTimeout(logoTimer);
    const value = logoInput.value.trim();
    const url = readLogoURL(value);
    if (value && !url) {
      logoInput.setAttribute('aria-invalid', 'true');
      showLogoStatus('Enter a valid HTTPS image URL.');
      return;
    }
    logoInput.removeAttribute('aria-invalid');
    if (design.logoURL !== url) {
      clearDesignFeedback();
      codeFeedback.textContent = '';
    }
    design.logoURL = url;
    updateLogo();
    saveDesignDraft();
  }
  logoInput.addEventListener('change', applyLogoInput);
  logoInput.addEventListener('input', function () {
    window.clearTimeout(logoTimer);
    logoTimer = window.setTimeout(applyLogoInput, 350);
  });
  logo.addEventListener('load', function () {
    logo.hidden = false;
    showLogoStatus('');
  });
  logo.addEventListener('error', function () {
    logo.hidden = true;
    if (logo.hasAttribute('src')) showLogoStatus('The logo couldn’t load. Check the image URL.');
  });
  dividerToggle.addEventListener('change', function () {
    design.listDividers = dividerToggle.checked;
    updateDesign();
  });
  underlineToggle.addEventListener('change', function () {
    design.underlineTitles = underlineToggle.checked;
    updateDesign();
  });
  fontInput.addEventListener('change', function () {
    if (isFont(fontInput.value)) design.font = fontInput.value;
    updateDesign();
  });
  spacingInput.addEventListener('change', function () {
    if (isResultSpacing(spacingInput.value)) design.resultSpacing = spacingInput.value;
    updateDesign();
  });
  paginationModeInput.addEventListener('change', () => {
    design.paginationMode = paginationModeInput.value === 'loadMore' ? 'loadMore' : 'paged';
    updateDesign();
  });
  paginationPlacementInput.addEventListener('change', () => {
    design.paginationPlacement = readPaginationPlacement(paginationPlacementInput.value);
    updateDesign();
  });
  currentLocationInput.addEventListener('change', () => {
    design.showCurrentLocation = currentLocationInput.checked;
    updateDesign();
  });
  groupedByInput.addEventListener('change', () => {
    design.groupedBy = readGroupedBy(groupedByInput.value);
    updateDesign();
    refreshSearchOptions();
  });
  itemsPerGroupInput.addEventListener('change', () => {
    design.itemsPerGroup = readItemsPerGroup(itemsPerGroupInput.value);
    updateDesign();
    refreshSearchOptions();
  });
  summaryMode.addEventListener('change', () => {
    design.summaryMode = summaryMode.value;
    updateDesign();
  });
  summaryPlacement.addEventListener('change', () => {
    design.summaryPlacement = summaryPlacement.value;
    updateDesign();
  });
  autoCorrect.addEventListener('change', () => {
    design.autoCorrect = autoCorrect.value === 'on' ? true : autoCorrect.value === 'off' ? false : null;
    updateDesign();
    const query = search?.dataLayer.searchObject.query;
    if (query && experiencePanel.hidden && !customerPreview.active) {
      builtInSpelling.clear();
      completed = false;
      runSearch(query, false, true);
    }
  });
  pageSizeInput.addEventListener('change', function () {
    design.resultsPerPage = readPageSize(pageSizeInput.value);
    updateDesign();
    showPreviewChange(`Results per page set to ${design.resultsPerPage}.`);
    waitingForPageSizePreview = experiencePanel.hidden && !customerPreview.active &&
      !design.groupedBy && design.paginationMode === 'paged' && Boolean(search?.dataLayer.searchObject.query);
    refreshSearchOptions();
  });
  Object.keys(textInputs).forEach(function (key) {
    var input = textInputs[key];
    input.addEventListener('input', function () {
      design[key] = resolveSearchText(input.value, DEFAULT_DESIGN[key]);
      if (key === 'relatedHeading') related.setAppearance(design);
      if (key === 'smartAnswerHeading') customerPreview.setAnswerAppearance(design);
      if ((key === 'loadMoreText' || key === 'sortLabel') && customerPreview.active) customerPreview.updateDesign();
      clearDesignFeedback();
      updatePreviewText();
      experiencePreview.configure(design);
      updatePromotionLabels(designSurface, design);
      codeFeedback.textContent = '';
      saveDesignDraft();
    });
  });
  scenarioInput.addEventListener('change', function () {
    if (!Object.prototype.hasOwnProperty.call(SCENARIOS, scenarioInput.value)) return;
    state.scenario = scenarioInput.value;
    state.phase = 'before';
    state.rankingPreset = '';
    updateScenario();
    queryInput.value = SCENARIOS[state.scenario].query;
    runSearch(queryInput.value, true);
  });
  topFilterStyle.addEventListener('change', function () {
    design.topFilterStyle = topFilterStyle.value;
    updateDesign();
  });
  filterPlacement.addEventListener('change', function () {
    design.filterPlacement = filterPlacement.value;
    updateDesign();
  });
  resultLinkTarget.addEventListener('change', () => {
    design.resultLinkTarget = resultLinkTarget.value === '_blank' ? '_blank' : '_self';
    updateDesign();
  });
  relatedPlacement.addEventListener('change', function () {
    design.relatedPlacement = relatedPlacement.value;
    updateDesign();
  });
  relatedItemStyle.addEventListener('change', () => {
    design.relatedItemStyle = relatedItemStyle.value === 'chips' ? 'chips' : 'buttons';
    updateDesign();
  });
  relatedSpacing.addEventListener('change', () => {
    design.relatedSpacing = relatedSpacing.value === 'compact' ? 'compact' : 'standard';
    updateDesign();
  });
  relatedToggle.addEventListener('change', function () {
    design.relatedPlacement = relatedToggle.checked ? relatedPlacement.value : 'off';
    updateDesign();
    if (!relatedToggle.checked || customerPreview.active || experiencePanel.hidden) return;
    showDesignPreview();
    if (!experiencePanel.querySelector('.search-related-terms:not([hidden])')) {
      experiencePreview.submit(experiencePreview.spanishDemo ? 'rehabilitación' : 'rehabilitation');
    }
    requestAnimationFrame(() => experiencePanel.querySelector('.search-related-terms:not([hidden])')?.scrollIntoView({ block: 'center' }));
  });
  filterToggle.addEventListener('change', function () {
    design.filters = filterToggle.checked;
    updateDesign();
    if (experiencePanel.hidden && !design.filters && search && search.dataLayer.searchObject.facets.length) runSearch(queryInput.value, true);
  });
  descriptionToggle.addEventListener('change', function () {
    design.showDescriptions = descriptionToggle.checked;
    updateDesign();
  });
  thumbnailToggle.addEventListener('change', function () {
    design.showThumbnails = thumbnailToggle.checked;
    updateDesign();
  });
  sortingToggle.addEventListener('change', function () {
    design.showSorting = sortingToggle.checked;
    visitorSort = undefined;
    updateDesign();
    refreshSearchOptions();
  });
  startingSort.addEventListener('change', () => {
    design.startingSort = startingSort.value;
    visitorSort = undefined;
    updateDesign();
    refreshSearchOptions();
  });
  sortPlacement.addEventListener('change', () => {
    design.sortPlacement = sortPlacement.value === 'below' ? 'below' : 'above';
    updateDesign();
  });
  sortOrder.addEventListener('change', () => {
    visitorSort = sortOrder.value;
    refreshSearchOptions();
  });
  function showSuggestionDemo() {
    if (!suggestionDemoPending || (experiencePanel.hidden && queryInput.disabled)) return;
    suggestionDemoPending = false;
    if (!design.showSuggestions || customerPreview.active || root.dataset.labView !== 'design') return;
    const example = selectedSettings?.profile?.language === 'es' ? 'rehabilitación' : 'rehabilitation center';
    const minimum = Math.max(sampleSuggestionSource.minimumChars, design.suggestionMinChars ?? 0);
    if (minimum >= example.length) return;
    showDesignPreview();
    const field = experiencePanel.hidden ? queryInput : experiencePanel.querySelector('input[type="search"]');
    field.value = example.slice(0, minimum);
    field.focus();
    field.scrollIntoView({ block: 'center' });
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }

  suggestionsToggle.addEventListener('change', function () {
    design.showSuggestions = suggestionsToggle.checked;
    suggestionDemoPending = design.showSuggestions;
    updateDesign();
    showSuggestionDemo();
  });
  suggestionMinimum.addEventListener('input', () => {
    const minimum = readSuggestionMinimum(suggestionMinimum.value);
    if (!suggestionMinimum.validity.valid || (suggestionMinimum.value !== '' && minimum === null) || minimum === design.suggestionMinChars) return;
    design.suggestionMinChars = minimum;
    clearDesignFeedback();
    updateSuggestions();
    experiencePreview.configure(design);
    codeFeedback.textContent = '';
    saveDesignDraft();
  });
  suggestionMinimum.addEventListener('blur', () => {
    suggestionMinimum.value = design.suggestionMinChars ?? '';
  });
  suggestionAppearance.addEventListener('change', () => {
    design.suggestionRowSpacing = suggestionSpacing.value === 'compact' ? 'compact' : 'standard';
    design.emphasizeSuggestionText = suggestionEmphasis.checked;
    updateDesign();
  });
  smartAnswersSampleToggle.addEventListener('change', function () {
    design.showSmartAnswersSample = smartAnswersSampleToggle.checked;
    updateDesign();
  });
  answerFeedbackToggle.addEventListener('change', () => {
    design.showSmartAnswerFeedback = answerFeedbackToggle.checked;
    updateDesign();
  });
  smartAnswerCardStyle.addEventListener('change', () => {
    design.smartAnswerCardStyle = smartAnswerCardStyle.value === 'outline' ? 'outline' : 'accent';
    updateDesign();
  });
  smartAnswerSourceStyle.addEventListener('change', () => {
    design.smartAnswerSourceStyle = smartAnswerSourceStyle.value === 'cards' ? 'cards' : 'inline';
    updateDesign();
  });
  smartAnswerWordLimit.addEventListener('input', () => {
    const limit = readSmartAnswerWordLimit(smartAnswerWordLimit.value);
    if (!smartAnswerWordLimit.validity.valid || (smartAnswerWordLimit.value !== '' && limit === DEFAULT_DESIGN.smartAnswerWordLimit && smartAnswerWordLimit.value !== String(DEFAULT_DESIGN.smartAnswerWordLimit))) return;
    if (limit === design.smartAnswerWordLimit) return;
    design.smartAnswerWordLimit = limit;
    updateDesign();
  });
  smartAnswerWordLimit.addEventListener('blur', () => {
    smartAnswerWordLimit.value = String(design.smartAnswerWordLimit);
  });
  promotionsInput.addEventListener('change', function () {
    design.samplePromotions = readSamplePromotions(promotionsInput.value);
    updateDesign();
    if (design.samplePromotions === 'off') {
      refreshSearchOptions();
      return;
    }
    if (design.samplePromotions === 'indexed' || design.samplePromotions === 'both') sortOrder.value = '';
    showDesignPreview();
    experiencePreview.submit(experiencePreview.promotionQuery);
    experiencePanel.querySelector('[data-exp-promotions]').scrollIntoView({ block: 'center' });
  });
  phaseButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      state.phase = button.getAttribute('data-lab-phase');
      updatePhase();
      runSearch(queryInput.value, true);
    });
  });
  function visitorSearchIntent() {
    showPreviewChange('');
    if (customerPreview.active || design.previewSource === 'fictional') return;
    useLiveRecordedSearches(recordedSearchCanGoLive(config.searchURL, config.searchAuth));
    if (recordedSearchMode() !== 'recorded') firstEditGuide.hidden = true;
    const profile = experiencePanel.hidden ? builtInApp.profile : selectedSettings?.profile?.profile;
    const label = recordedSearchMode() === 'recorded' ? 'Recorded example' : root.dataset.searchAppName;
    sourceLabel.textContent = [label, profile].filter(Boolean).join(' · ');
  }
  // Only controls in the visitor's preview can start a live search.
  // Restoring a shared design or expanding an editor section keeps the recording.
  experiencePanel.addEventListener('submit', visitorSearchIntent, true);
  experiencePanel.addEventListener('change', event => {
    if (event.target.closest('[data-exp-sort], [data-exp-facets], [data-exp-language]')) visitorSearchIntent();
  }, true);
  experiencePanel.addEventListener('click', event => {
    if (event.target.closest('[role="tab"], [data-exp-pages] button')) visitorSearchIntent();
  }, true);
  experiencePanel.addEventListener('keydown', event => {
    if (event.target.closest('[role="tab"]') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) visitorSearchIntent();
  }, true);
  demoOutput.addEventListener('change', event => {
    if (event.target.closest('#lab-facets, #lab-sort-order')) visitorSearchIntent();
  }, true);
  demoOutput.addEventListener('click', event => {
    if (event.target.closest('[data-pagination-focus] button, [data-pagination-focus] a')) visitorSearchIntent();
  }, true);
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (customerPreview.active) {
      singleProfileQuery = queryInput.value.trim();
      updateSingleProfileFeatures();
      customerPreview.search(queryInput.value);
      return;
    }
    // A visitor-entered query is an intentional live search. Opening examples
    // and lesson controls continue to use their saved responses.
    visitorSearchIntent();
    if (workspaceMode === 'design' && recordedSearchMode() === 'recorded' &&
      queryInput.value.trim() && queryInput.value.trim().toLowerCase() !== 'rehabilitation') {
      showUnavailable('This preview includes the recorded search for “rehabilitation”. Choose rehabilitation to return to it.');
      return;
    }
    runSearch(queryInput.value, true);
    if (!queryInput.value.trim()) queryInput.focus();
  });
  sampleButton.addEventListener('click', function () {
    showPreviewChange('');
    useLiveRecordedSearches(false);
    runSearch(sampleQuery(), true);
    syncFeatureControls();
  });
  tryNoResults.addEventListener('click', function () {
    showDesignPreview();
    visitorSearchIntent();
    if (experiencePanel.hidden) {
      queryInput.focus();
      runSearch('qzxvzz', true);
    } else {
      experiencePanel.querySelector('input[type="search"]').focus();
      experiencePreview.submit('qzxvzz');
    }
  });
  rankingButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      useLiveRecordedSearches(false);
      runSearch(button.dataset.labRankingQuery, true);
    });
  });
  const refreshCardEditor = setupCardEditor(root, () => !experiencePanel.hidden ? experiencePanel
    : customerPreview.active ? customerPanel : demoOutput, () => design, () => updateDesign());
  const refreshFacetEditor = setupFacetEditor(root, () => !experiencePanel.hidden ? experiencePreview.facetGroupContext
    : customerPreview.active ? customerPreview.facetGroupContext : { scope: builtInFacetScope, groups: builtInFacetGroups },
  () => design, () => updateDesign());
  experiencePanel.addEventListener('lab-facet-groups', refreshFacetEditor);
  function fillStarterList(list, entries) {
    list.replaceChildren(...entries.map(label => {
      const row = document.createElement('li');
      row.textContent = label;
      return row;
    }));
  }
  function updateStarterSummary() {
    const { designChoices, serviceSetup, usesSamples } = starterHandoffSummary(design);
    const selected = starterOptions.querySelector('input:checked');
    const standard = selected.value === 'kit';
    starterSelection.textContent = document.getElementById(selected.getAttribute('aria-labelledby')).textContent;

    const loadMore = design.paginationMode === 'loadMore' && !design.groupedBy;
    const paging = design.groupedBy ? `Content type groups, up to ${design.itemsPerGroup} results per group`
      : `${design.resultsPerPage} results ${loadMore ? 'per batch with Load more' : 'per page'}`;
    const linkTarget = design.resultLinkTarget === '_blank' ? 'Open in a new tab' : 'Open in the same tab';
    const facetRule = Array.from(facetMode.options).find(option => option.value === design.facetMode)?.textContent;
    const filterSettings = design.filters
      ? `${facetRule}. Before Show more, up to ${design.facetDesktop} choices per group on desktop and ${design.facetMobile} on mobile.`
      : 'Filters hidden';
    const shared = [
      ['Results', paging],
      ['Result links', linkTarget],
      ['Filters', filterSettings],
      ['Sort menu', design.showSorting ? 'Shown with the profile’s published options' : 'Hidden'],
    ];
    if (design.suggestionMinChars !== null) {
      shared.push(['Suggestions when connected', `Start after ${design.suggestionMinChars} characters`]);
    }
    starterSharedSettings.replaceChildren(...shared.map(([label, value]) => {
      const item = document.createElement('div');
      const term = document.createElement('dt');
      const definition = document.createElement('dd');
      term.textContent = label;
      definition.textContent = value;
      item.append(term, definition);
      return item;
    }));

    const layout = design.layout === 'cards' ? 'Two-column cards on desktop' : 'Single-column list';
    const font = Array.from(fontInput.options).find(option => option.value === design.font)?.textContent;
    const pager = { above: 'Pager above results.', below: 'Pager below results.', both: 'Pagers above and below results.' };
    const designPaging = loadMore ? `Button label “${design.loadMoreText}”.` : pager[design.paginationPlacement];
    starterDesignDetails.textContent = `${layout} with your page styles, including ${font}. Search label “${design.searchFieldText}”. ${designPaging}`;
    starterKitDetails.textContent = 'Single-column list with the UI Kit’s default labels and styles. ' +
      (loadMore ? 'Uses the UI Kit’s Load more control.' : 'Pager below results.');
    starterChoicesHeading.textContent = standard ? 'Other choices your developer can add' : 'Other choices included with your design';
    fillStarterList(starterChoiceList, designChoices);
    fillStarterList(starterServiceWork, serviceSetup);
    starterDesignChoices.hidden = !designChoices.length;
    starterKitServices.hidden = !standard;
    starterServiceWork.hidden = !serviceSetup.length;
    starterSamples.hidden = !usesSamples;
  }
  starterOptions.addEventListener('change', () => {
    codeFeedback.textContent = '';
    updateStarterSummary();
  });
  const handoffButtons = [...root.querySelectorAll('.search-lab__handoff > button')];
  function setHandoffPanel(selected) {
    for (const control of handoffButtons) {
      const expanded = control === selected;
      control.setAttribute('aria-expanded', String(expanded));
      document.getElementById(control.getAttribute('aria-controls')).hidden = !expanded;
    }
    if (selected?.getAttribute('aria-controls') === 'lab-code-panel') updateStarterSummary();
  }
  for (const button of handoffButtons) {
    button.addEventListener('click', function () {
      setHandoffPanel(button.getAttribute('aria-expanded') === 'true' ? null : button);
    });
  }
  const starterButton = handoffButtons.find(button => button.getAttribute('aria-controls') === 'lab-code-panel');
  codePanel.querySelector('[data-starter-back]').addEventListener('click', () => {
    setHandoffPanel(null);
    starterButton.focus();
  });
  root.querySelectorAll('[data-lab-local-share]').forEach(note => {
    note.hidden = !localPreview;
  });
  root.querySelectorAll('[data-lab-share]').forEach(function (button) {
    const field = button.parentElement.querySelector('.search-lab__share-url');
    const message = button.parentElement.querySelector('[role="status"]');
    button.addEventListener('click', async function () {
      const url = sharedURL();
      const copied = await tryCopyText(url);
      if (url !== sharedURL()) return;
      field.hidden = copied;
      field.value = copied ? '' : url;
      message.textContent = copied ? 'Link copied.' : 'Copy the link below to share it.';
      if (!copied && button === document.activeElement) {
        field.focus();
        field.select();
        field.scrollLeft = 0;
      }
    });
  });
  root.querySelectorAll('[data-lab-download-starter]').forEach(function (button) {
    button.addEventListener('click', function () { downloadStarter(button.dataset.labDownloadStarter); });
  });
  root.querySelector('[data-lab-download-css]').addEventListener('click', function () {
    var css = new Blob([renderStarterCSS(design)], { type: 'text/css' });
    downloadFile(css, 'searchstax-search.css');
    cssFeedback.textContent = 'CSS download started.';
  });
  root.querySelector('[data-lab-copy-css]').addEventListener('click', async function () {
    const copied = await tryCopyText(renderStarterCSS(design));
    cssFeedback.textContent = copied
      ? 'CSS copied. Use it with the starter markup or adapt the selectors for your templates.'
      : 'Use Download CSS to save your stylesheet.';
  });
  resetButton.addEventListener('click', function () {
    showPreviewChange('');
    const current = search?.dataLayer.searchObject;
    const previous = designBeforeReset ?? {
      design: { ...design },
      connectedOrder: customerPreview.order,
      profileSearch: experiencePanel.hidden ? null : experiencePreview.searchState,
      preview: !customerPreview.active && current?.query ? {
        query: current.query,
        draft: queryInput.value,
        page: current.page,
        facets: [...current.facets],
        order: sortOrder.value,
      } : null,
    };
    design = { ...DEFAULT_DESIGN };
    visitorSort = undefined;
    updateDesign('');
    setHandoffPanel(null);
    root.querySelectorAll('#lab-design-controls details').forEach(details => {
      details.open = details.hasAttribute('data-default-open');
    });
    if (!customerPreview.active) {
      queryInput.value = sampleQuery();
      runSearch(queryInput.value, true);
    }
    designBeforeReset = previous;
    undoResetButton.hidden = false;
    designFeedback.textContent = customerPreview.active ? 'Design settings reset.' : 'Design and demo search reset.';
  });
  undoResetButton.addEventListener('click', function () {
    if (!designBeforeReset) return;
    showPreviewChange('');
    const { design: previousDesign, preview, profileSearch, connectedOrder } = designBeforeReset;
    design = previousDesign;
    visitorSort = preview?.order;
    resetButton.focus({ preventScroll: true });
    updateDesign(connectedOrder);
    if (preview && !customerPreview.active) {
      sortOrder.value = preview.order;
      queryInput.value = preview.draft;
      runSearch(preview.query, false, true, design.paginationMode === 'loadMore' ? { ...preview, page: 1 } : preview);
    }
    if (profileSearch && !experiencePanel.hidden) experiencePreview.open(profileSearch.query, profileSearch.draft);
    designFeedback.textContent = 'Previous design restored.';
  });

  readSharedSettings();
  updateDesign();
  var exampleRoutes = new Map([
    ['#lab-ranking', { scenario: 'ranking', back: '#lab-find-page', label: 'Back to Tool Options' }],
    ['#lab-compare-ranking', { scenario: 'ranking', back: '#lab-ranking-guide', label: 'Back to the Ranking Walkthrough' }],
  ]);
  const showDesignPreview = setupLabNavigation(root, function (view, hash) {
    // A live query is scoped to the current Build action. Leaving Build must
    // restore recorded mode so fixed Improve lessons cannot inherit it.
    if (view !== 'design') {
      showPreviewChange('');
      useLiveRecordedSearches(false);
    }
    updateExperienceMode();
    showImprovePreview(view, hash);
    showDataFilters(view === 'data-filters');
    if (view !== 'examples') relevanceComparison.clear();
    if (view === 'design') snapshotRequest ??= loadBuiltInConfiguration();
    else updateSingleProfileFeatures();
    if (view !== 'design') customerPreview.disconnect();
    syncFeatureControls();
    updateSuggestions();
    if (view !== 'design' && view !== 'examples') return;
    var exampleRoute = exampleRoutes.get(hash);
    if (view === 'examples') {
      var back = root.querySelector('[data-lab-example-back]');
      var backLabel = root.querySelector('[data-lab-example-back-label]');
      back.href = exampleRoute?.back ?? '#lab-improve';
      backLabel.textContent = exampleRoute?.label ?? 'Back to Improve What People Find';
    }
    if (exampleRoute) {
      state.scenario = exampleRoute.scenario;
      state.phase = 'before';
      state.rankingPreset = '';
    } else if (view === workspaceMode) {
      return;
    }
    var firstVisit = !workspaceMode;
    workspaceMode = view;
    updatePreviewText();
    updateScenario();
    queryInput.value = sampleQuery();
    chooseDemoAnchor(queryInput);
    if (view === 'examples' || experiencePanel.hidden) {
      if (firstVisit || !search) initialize();
      else runSearch(queryInput.value, true);
    }
  });
})();
