/* global jiomartSearchSDK, jiomartSearchSDK2, jiomartSearchSdk3, jiomartSearchSdk4 */

const THEME = {
  layoutBg: '#EFFDFA',
  heroBg: 'linear-gradient(135deg,#EFFDFA 0%,#DFF3FF 55%,#FFFFFF 100%)',
  cardBg: '#FFFFFF',
  softBlue: '#DFF3FF',
  inputBg: '#C8E2E2',
  primary: '#D00000',
  accent: '#E60787',
  border: '#A8DDF5',
  white: '#FFFFFF',
  dark: '#111827',
  muted: '#6B7280',
  success: '#15803D',
  successBg: '#DCFCE7',
  shadow: '0 10px 28px rgba(17,24,39,0.10)',
  softShadow: '0 4px 14px rgba(17,24,39,0.08)',
};

const MAX_SCAN_DEPTH = 8;
const SOURCE_PREVIEW_LIMIT = 1000;

const SDK_NODE_NAMES = [
  'jiomartSearchSDK',
  'jiomartSearchSDK2',
  'jiomartSearchSdk3',
  'jiomartSearchSdk4',
];

const DISALLOWED_PRODUCT_SOURCE_KEYS = new Set([
  'run_conversation_search',
  'run_conversation_search2',
  'run_conversation_search3',
  'run_conversation_search4',
]);

const HTML_ESCAPE = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const TITLE_PATHS = [
  'title',
  'name',
  'productName',
  'product_name',
  'displayName',
  'display_name',
  'itemName',
  'item_name',
  'productTitle',
  'product_title',
];

const DESCRIPTION_PATHS = [
  'description',
  'shortDescription',
  'short_description',
  'productDescription',
  'product_description',
  'desc',
  'summary',
  'subtitle',
];

const BRAND_PATHS = ['brand', 'brandName', 'brand_name', 'brand.name', 'manufacturer'];
const ID_PATHS = ['id', 'productId', 'product_id', 'sku', 'skuId', 'sku_id', 'code', 'itemId'];

const SLUG_PATHS = [
  'slug',
  'productSlug',
  'product_slug',
  'urlSlug',
  'url_slug',
  'seoUrl',
  'seo_url',
  'seourl',
  'urlKey',
  'url_key',
  'path',
];

const URL_PATHS = [
  'productUrl',
  'product_url',
  'url',
  'webUrl',
  'web_url',
  'link',
  'href',
  'pdpUrl',
  'pdp_url',
];

const PRICE_PATHS = [
  'effectivePrice',
  'effective_price',
  'sellingPrice',
  'selling_price',
  'salePrice',
  'sale_price',
  'discountedPrice',
  'discounted_price',
  'offerPrice',
  'offer_price',
  'finalPrice',
  'final_price',
  'price.value',
  'price.amount',
  'price',
  'prices.sellingPrice',
  'prices.selling_price',
  'prices.offerPrice',
  'prices.offer_price',
  'pricing.sellingPrice',
  'pricing.offerPrice',
];

const MARKED_PRICE_PATHS = [
  'markedPrice',
  'marked_price',
  'mrp',
  'MRP',
  'listPrice',
  'list_price',
  'originalPrice',
  'original_price',
  'maxPrice',
  'max_price',
  'price.mrp',
  'prices.mrp',
  'prices.listPrice',
  'pricing.mrp',
  'pricing.listPrice',
];

const DISCOUNT_PATHS = [
  'discount',
  'discountText',
  'discount_text',
  'discountPercent',
  'discount_percent',
  'offerText',
  'offer_text',
  'saving',
  'savings',
];

const CATEGORY_PATHS = [
  'categories',
  'category',
  'categoryName',
  'category_name',
  'categoryNames',
  'category_names',
  'categoryPath',
  'category_path',
  'taxonomy',
  'hierarchy',
];

export function hasData(value) {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === 'string') {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return true;
}

function getByPath(value, path) {
  return path.split('.').reduce((current, key) => current?.[key], value);
}

function valuesFromPaths(value, paths) {
  return paths.map((path) => getByPath(value, path));
}

function textFromValue(value, seen = new Set()) {
  if (!hasData(value)) {
    return '';
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value).trim();
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const text = textFromValue(item, seen);

      if (text) {
        return text;
      }
    }

    return '';
  }

  if (typeof value === 'object') {
    if (seen.has(value)) {
      return '';
    }

    seen.add(value);

    for (const key of ['text', 'name', 'label', 'title', 'displayName', 'display_name', 'value']) {
      const text = textFromValue(value[key], seen);

      if (text) {
        return text;
      }
    }
  }

  return '';
}

function firstText(...values) {
  for (const value of values) {
    const text = textFromValue(value);

    if (text) {
      return text;
    }
  }

  return '';
}

export function toNumber(value) {
  if (!hasData(value)) {
    return null;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === 'string') {
    const match = value.replace(/,/g, '').match(/-?\d+(\.\d+)?/);
    return match ? Number(match[0]) : null;
  }

  if (Array.isArray(value)) {
    return firstNumber(...value);
  }

  if (typeof value === 'object') {
    return firstNumber(
      value.value,
      value.amount,
      value.price,
      value.current,
      value.min,
      value.max,
      value.raw
    );
  }

  return null;
}

export function firstNumber(...values) {
  for (const value of values) {
    const number = toNumber(value);

    if (number !== null && Number.isFinite(number)) {
      return number;
    }
  }

  return null;
}

export function formatPrice(value) {
  const number = toNumber(value);

  if (number === null) {
    return '';
  }

  return `₹${number.toLocaleString('en-IN', {
    maximumFractionDigits: Number.isInteger(number) ? 0 : 2,
  })}`;
}

function normalizeDomain(domain) {
  const text = firstText(domain)
    .replace(/^https?:\/\//i, '')
    .replace(/^\/\//, '')
    .replace(/\/+$/, '');

  if (!text) {
    return '';
  }

  return `https://${text}`;
}

export function getApiHost(globalVariables = {}) {
  return normalizeDomain(globalVariables.api_domain || globalVariables.domain);
}

export function getProductHost(globalVariables = {}) {
  return normalizeDomain(
    globalVariables.domain ||
      globalVariables.website_domain ||
      globalVariables.api_domain
  );
}

export function normalizeUrl(value, domain = '') {
  const url = firstText(value);

  if (!url) {
    return '';
  }

  if (/^\/\//.test(url)) {
    return `https:${url}`;
  }

  if (/^https?:\/\//i.test(url)) {
    try {
      return new URL(url).href;
    } catch {
      return url;
    }
  }

  const normalizedDomain = normalizeDomain(domain);

  if (!normalizedDomain) {
    return url;
  }

  try {
    return new URL(url.startsWith('/') ? url : `/${url}`, normalizedDomain).href;
  } catch {
    return url;
  }
}

export function buildProductUrl(domain, product) {
  const slug = firstText(...valuesFromPaths(product, SLUG_PATHS));

  if (slug) {
    if (/^(https?:)?\/\//i.test(slug)) {
      return normalizeUrl(slug, domain);
    }

    if (domain) {
      return normalizeUrl(slug, domain);
    }
  }

  const rawUrl = firstText(...valuesFromPaths(product, URL_PATHS));

  return rawUrl ? normalizeUrl(rawUrl, domain) : '';
}

function imageUrlFromValue(value, domain, seen = new Set()) {
  if (!hasData(value)) {
    return '';
  }

  if (typeof value === 'string') {
    return normalizeUrl(value, domain);
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const imageUrl = imageUrlFromValue(item, domain, seen);

      if (imageUrl) {
        return imageUrl;
      }
    }

    return '';
  }

  if (typeof value === 'object') {
    if (seen.has(value)) {
      return '';
    }

    seen.add(value);

    for (const key of [
      'url',
      'src',
      'href',
      'imageUrl',
      'image_url',
      'thumbnail',
      'thumbnailUrl',
      'thumbnail_url',
      'main',
      'original',
      'large',
      'medium',
      'small',
    ]) {
      const imageUrl = imageUrlFromValue(value[key], domain, seen);

      if (imageUrl) {
        return imageUrl;
      }
    }
  }

  return '';
}

export function extractImageUrl(product, domain = '') {
  return imageUrlFromValue(
    [
      product?.image,
      product?.imageUrl,
      product?.image_url,
      product?.thumbnail,
      product?.thumbnailUrl,
      product?.thumbnail_url,
      product?.imageUrls,
      product?.image_urls,
      product?.images,
      product?.media,
      product?.medias,
      product?.assets,
    ],
    domain
  );
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => HTML_ESCAPE[character]);
}

export function callbackArgs(value) {
  return escapeHtml(JSON.stringify(value));
}

export function getCategoryName(product) {
  const rawCategory = valuesFromPaths(product, CATEGORY_PATHS).find(hasData);

  if (!rawCategory) {
    return '';
  }

  if (Array.isArray(rawCategory)) {
    return rawCategory.map((category) => firstText(category)).filter(Boolean).join(' / ');
  }

  if (typeof rawCategory === 'object') {
    return Object.values(rawCategory)
      .map((category) => firstText(category))
      .filter(Boolean)
      .join(' / ');
  }

  return firstText(rawCategory).replace(/\s*(>|\/|,)\s*/g, ' / ');
}

export function buildCategoryOptions(query) {
  const normalizedQuery = firstText(query, 'products');
  const lowerQuery = normalizedQuery.toLowerCase();

  if (/(biryani|briyani|biriyani|pulao)/.test(lowerQuery)) {
    return [
      {
        label: 'Rice',
        emoji: '🍚',
        description: 'Basmati, long grain and biryani rice',
        searchQuery: 'biryani basmati rice',
      },
      {
        label: 'Oil & Ghee',
        emoji: '🛢️',
        description: 'Cooking oil, ghee and frying essentials',
        searchQuery: 'biryani oil ghee',
      },
      {
        label: 'Spices',
        emoji: '🌶️',
        description: 'Biryani masala, whole spices and seasonings',
        searchQuery: 'biryani masala spices',
      },
      {
        label: 'Fried Onion',
        emoji: '🧅',
        description: 'Crispy onions and toppings',
        searchQuery: 'fried onion biryani',
      },
      {
        label: 'Curd & Dairy',
        emoji: '🥛',
        description: 'Curd, yogurt and dairy add-ons',
        searchQuery: 'curd yogurt biryani',
      },
      {
        label: 'Saffron & Colour',
        emoji: '✨',
        description: 'Saffron, food colour and aroma boosters',
        searchQuery: 'saffron food colour biryani',
      },
    ];
  }

  if (/(maggi|noodle|noodles)/.test(lowerQuery)) {
    return [
      {
        label: 'Noodles',
        emoji: '🍜',
        description: 'Instant noodles and family packs',
        searchQuery: 'maggi noodles',
      },
      {
        label: 'Masala',
        emoji: '🌶️',
        description: 'Taste makers, masala and seasonings',
        searchQuery: 'maggi masala seasoning',
      },
      {
        label: 'Sauces',
        emoji: '🍅',
        description: 'Ketchup, chilli sauce and dips',
        searchQuery: 'maggi sauce ketchup',
      },
      {
        label: 'Snacks',
        emoji: '🥨',
        description: 'Quick snacks to pair with noodles',
        searchQuery: 'maggi snacks',
      },
    ];
  }

  if (/(tea|chai)/.test(lowerQuery)) {
    return [
      { label: 'Tea', emoji: '🍵', searchQuery: `${normalizedQuery} tea` },
      { label: 'Sugar', emoji: '🍬', searchQuery: `${normalizedQuery} sugar` },
      { label: 'Milk', emoji: '🥛', searchQuery: `${normalizedQuery} milk` },
      { label: 'Biscuits', emoji: '🍪', searchQuery: `${normalizedQuery} biscuits` },
    ];
  }

  if (/(cake|baking|bakery)/.test(lowerQuery)) {
    return [
      { label: 'Flour', emoji: '🌾', searchQuery: `${normalizedQuery} flour` },
      { label: 'Sugar', emoji: '🍬', searchQuery: `${normalizedQuery} sugar` },
      { label: 'Butter & Dairy', emoji: '🧈', searchQuery: `${normalizedQuery} butter milk cream` },
      { label: 'Baking Items', emoji: '🧁', searchQuery: `${normalizedQuery} baking powder cocoa` },
    ];
  }

  return [
    {
      label: 'Best Matches',
      emoji: '✨',
      description: 'Top results for your search',
      searchQuery: normalizedQuery,
    },
    {
      label: 'Staples',
      emoji: '🛒',
      description: 'Everyday grocery essentials',
      searchQuery: `${normalizedQuery} grocery staples`,
    },
    {
      label: 'Spices',
      emoji: '🌶️',
      description: 'Masala, seasoning and spices',
      searchQuery: `${normalizedQuery} spices masala`,
    },
    {
      label: 'Oil & Ghee',
      emoji: '🛢️',
      description: 'Cooking oil and ghee',
      searchQuery: `${normalizedQuery} oil ghee`,
    },
    {
      label: 'Snacks',
      emoji: '🥨',
      description: 'Ready-to-eat and quick snacks',
      searchQuery: `${normalizedQuery} snacks`,
    },
  ];
}

function looksLikeProductValue(value, seen) {
  if (!value || typeof value !== 'object') {
    return false;
  }

  if (seen.has(value)) {
    return false;
  }

  seen.add(value);

  return Boolean(
    firstText(...valuesFromPaths(value, TITLE_PATHS)) ||
      firstText(...valuesFromPaths(value, SLUG_PATHS)) ||
      firstText(...valuesFromPaths(value, ID_PATHS)) ||
      firstNumber(...valuesFromPaths(value, PRICE_PATHS)) ||
      extractImageUrl(value) ||
      looksLikeProductValue(value.product, seen)
  );
}

function looksLikeProduct(value) {
  return looksLikeProductValue(value, new Set());
}

function unwrapProductRecord(record) {
  return record?.product && looksLikeProduct(record.product) ? record.product : record;
}

export function getProductsFromBlock(block) {
  if (!block) {
    return [];
  }

  if (Array.isArray(block)) {
    return block.filter(looksLikeProduct);
  }

  if (typeof block !== 'object') {
    return [];
  }

  const productLists = [
    block.results,
    block.products,
    block.items,
    block.product_results,
    block.data?.results,
    block.data?.products,
    block.data?.items,
    block.result?.results,
    block.result?.products,
    block.result?.items,
  ]
    .filter(Array.isArray)
    .flat()
    .filter(looksLikeProduct);

  const directProducts = [
    block.product,
    looksLikeProduct(block) ? block : null,
  ].filter(looksLikeProduct);

  return [...productLists, ...directProducts];
}

function collectProductGroups(value, label, groups = [], seen = new Set(), depth = 0) {
  if (!value || depth > MAX_SCAN_DEPTH) {
    return groups;
  }

  if (typeof value === 'object') {
    if (seen.has(value)) {
      return groups;
    }

    seen.add(value);
  }

  const products = getProductsFromBlock(value);

  if (products.length) {
    groups.push({
      label,
      products,
    });
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectProductGroups(item, label, groups, seen, depth + 1);
    }

    return groups;
  }

  if (typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (DISALLOWED_PRODUCT_SOURCE_KEYS.has(key)) {
        continue;
      }

      collectProductGroups(child, label, groups, seen, depth + 1);
    }
  }

  return groups;
}

function findDeepValue(value, keys, seen = new Set(), depth = 0) {
  if (!value || depth > MAX_SCAN_DEPTH) {
    return undefined;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const match = findDeepValue(item, keys, seen, depth + 1);

      if (hasData(match)) {
        return match;
      }
    }

    return undefined;
  }

  if (typeof value !== 'object') {
    return undefined;
  }

  if (seen.has(value)) {
    return undefined;
  }

  seen.add(value);

  for (const key of keys) {
    if (hasData(value[key])) {
      return value[key];
    }
  }

  for (const child of Object.values(value)) {
    const match = findDeepValue(child, keys, seen, depth + 1);

    if (hasData(match)) {
      return match;
    }
  }

  return undefined;
}

function extractTotalItems(value) {
  return firstNumber(
    findDeepValue(value, [
      'totalItems',
      'total_items',
      'totalSize',
      'total_size',
      'total',
      'totalResults',
      'total_results',
      'count',
    ])
  );
}

function extractNextPageToken(value) {
  return firstText(
    findDeepValue(value, ['nextPageToken', 'next_page_token', 'nextToken', 'next_token'])
  );
}

function getRuntimeSdkNode(expectedSdkNodeName) {
  if (expectedSdkNodeName === 'jiomartSearchSDK') {
    return typeof jiomartSearchSDK !== 'undefined' ? jiomartSearchSDK : globalThis.jiomartSearchSDK;
  }

  if (expectedSdkNodeName === 'jiomartSearchSDK2') {
    return typeof jiomartSearchSDK2 !== 'undefined' ? jiomartSearchSDK2 : globalThis.jiomartSearchSDK2;
  }

  if (expectedSdkNodeName === 'jiomartSearchSdk3') {
    return typeof jiomartSearchSdk3 !== 'undefined' ? jiomartSearchSdk3 : globalThis.jiomartSearchSdk3;
  }

  if (expectedSdkNodeName === 'jiomartSearchSdk4') {
    return typeof jiomartSearchSdk4 !== 'undefined' ? jiomartSearchSdk4 : globalThis.jiomartSearchSdk4;
  }

  return undefined;
}

function sourceType(value) {
  if (Array.isArray(value)) {
    return 'array';
  }

  if (value === null) {
    return 'null';
  }

  return typeof value;
}

function sourceLength(value) {
  if (Array.isArray(value) || typeof value === 'string') {
    return value.length;
  }

  if (value && typeof value === 'object') {
    return Object.keys(value).length;
  }

  return 0;
}

function safeJsonPreview(value) {
  try {
    return JSON.stringify(value, null, 2).slice(0, SOURCE_PREVIEW_LIMIT);
  } catch {
    return String(value).slice(0, SOURCE_PREVIEW_LIMIT);
  }
}

function extractSdkError(value) {
  return firstText(
    value?.__error,
    value?.error,
    value?.errorMessage,
    value?.error_message,
    value?.message,
    value?.data?.__error,
    value?.data?.error,
    value?.data?.message,
    value?.result?.__error,
    value?.result?.error,
    value?.result?.message
  );
}

function getFinalUiSourceCandidates(result, expectedSdkNodeName) {
  const runtimeSdkNode = getRuntimeSdkNode(expectedSdkNodeName);

  return {
    globalExists: runtimeSdkNode !== null && runtimeSdkNode !== undefined,
    candidates: [
      {
        label: `${expectedSdkNodeName}.result`,
        value: runtimeSdkNode?.result,
      },
      {
        label: `result.${expectedSdkNodeName}.result`,
        value: result?.[expectedSdkNodeName]?.result,
      },
      {
        label: 'result.result',
        value: result?.result,
      },
      {
        label: 'result.data',
        value: result?.data,
      },
      {
        label: 'result.output',
        value: result?.output,
      },
      {
        label: 'result',
        value: result,
      },
    ],
  };
}

function selectProductSource(result, expectedSdkNodeName) {
  const { candidates, globalExists } = getFinalUiSourceCandidates(result, expectedSdkNodeName);
  const selected = candidates.find(({ value }) => hasData(value)) || candidates[candidates.length - 1];

  return {
    globalExists,
    label: selected?.label || expectedSdkNodeName,
    source: selected?.value,
  };
}

function collectProductData(result, expectedSdkNodeName = 'jiomartSearchSDK') {
  const safeSdkNodeName = SDK_NODE_NAMES.includes(expectedSdkNodeName)
    ? expectedSdkNodeName
    : 'jiomartSearchSDK';
  const selectedSource = selectProductSource(result, safeSdkNodeName);
  const productBlocks = hasData(selectedSource.source)
    ? collectProductGroups(selectedSource.source, selectedSource.label)
    : [];

  return {
    rawProducts: productBlocks.flatMap((group) =>
      group.products.map((product) => ({
        product,
        source: group.label,
      }))
    ),
    nextPageToken: extractNextPageToken(selectedSource.source),
    sourceLabels: [selectedSource.label],
    totalItemsFromApi: extractTotalItems(selectedSource.source) || 0,
    debug: {
      expectedSdkNodeName: safeSdkNodeName,
      globalExists: selectedSource.globalExists,
      selectedSourceLabel: selectedSource.label,
      selectedSourceType: sourceType(selectedSource.source),
      selectedSourceLength: sourceLength(selectedSource.source),
      rawProductRecordCount: productBlocks.reduce((count, group) => count + group.products.length, 0),
      sdkError: extractSdkError(selectedSource.source),
      selectedSourcePreview: safeJsonPreview(selectedSource.source),
    },
  };
}

export function dedupeProducts(products) {
  const seenSlugs = new Set();
  const seenIds = new Set();
  const seenTitlePrices = new Set();
  const deduped = [];

  for (const product of products) {
    const slugKey = product.slug ? product.slug.toLowerCase() : '';
    const idKey = product.id ? product.id.toLowerCase() : '';
    const titlePriceKey = product.title
      ? `${product.title.toLowerCase()}|${product.price ?? product.markedPrice ?? ''}`
      : '';

    if (
      (slugKey && seenSlugs.has(slugKey)) ||
      (idKey && seenIds.has(idKey)) ||
      (titlePriceKey && seenTitlePrices.has(titlePriceKey))
    ) {
      continue;
    }

    if (slugKey) {
      seenSlugs.add(slugKey);
    }

    if (idKey) {
      seenIds.add(idKey);
    }

    if (titlePriceKey) {
      seenTitlePrices.add(titlePriceKey);
    }

    deduped.push(product);
  }

  return deduped;
}

function extractDiscount(rawProduct, price, markedPrice) {
  const rawDiscount = firstText(...valuesFromPaths(rawProduct, DISCOUNT_PATHS));

  if (rawDiscount) {
    return /^\d+(\.\d+)?$/.test(rawDiscount) ? `${rawDiscount}% off` : rawDiscount;
  }

  if (price !== null && markedPrice !== null && markedPrice > price) {
    return `${Math.round(((markedPrice - price) / markedPrice) * 100)}% off`;
  }

  return '';
}

function normalizeProduct(entry, index, domain) {
  const rawProduct = unwrapProductRecord(entry.product);
  const price = firstNumber(...valuesFromPaths(rawProduct, PRICE_PATHS));
  const markedPrice = firstNumber(...valuesFromPaths(rawProduct, MARKED_PRICE_PATHS));
  const slug = firstText(...valuesFromPaths(rawProduct, SLUG_PATHS));
  const id = firstText(...valuesFromPaths(rawProduct, ID_PATHS), slug, `product-${index + 1}`);
  const title = firstText(...valuesFromPaths(rawProduct, TITLE_PATHS), `Product ${index + 1}`);
  const saveAmount = price !== null && markedPrice !== null && markedPrice > price
    ? markedPrice - price
    : null;

  return {
    id,
    cardId: `jm-card-${index}`,
    modalId: `jm-modal-${index}`,
    valueId: id.replace(/\s+/g, '-').toLowerCase(),
    title,
    description: firstText(...valuesFromPaths(rawProduct, DESCRIPTION_PATHS)),
    brand: firstText(...valuesFromPaths(rawProduct, BRAND_PATHS)),
    category: getCategoryName(rawProduct),
    slug,
    url: buildProductUrl(domain, rawProduct),
    image: extractImageUrl(rawProduct, domain),
    price,
    markedPrice,
    discount: extractDiscount(rawProduct, price, markedPrice),
    saveAmount,
    source: entry.source,
  };
}

function sortProducts(products) {
  return products.sort((first, second) => {
    const firstPrice = first.price ?? first.markedPrice ?? Number.MAX_SAFE_INTEGER;
    const secondPrice = second.price ?? second.markedPrice ?? Number.MAX_SAFE_INTEGER;
    const firstMarked = first.markedPrice ?? first.price ?? Number.MAX_SAFE_INTEGER;
    const secondMarked = second.markedPrice ?? second.price ?? Number.MAX_SAFE_INTEGER;

    return firstPrice - secondPrice || firstMarked - secondMarked || first.title.localeCompare(second.title);
  });
}

function normalizeQueryText(value) {
  return firstText(value).replace(/\s+/g, ' ').trim();
}

function cleanQueryText(value) {
  return normalizeQueryText(value)
    .replace(/^show\s+plp\s+for\s+[^:]+:\s*/i, '')
    .replace(/^show\s+categories\s+for\s+/i, '')
    .replace(/^show\s+/i, '')
    .trim();
}

function getRawUserQuery(result) {
  const inputArgs = result?.payload?.copilotInputArgs || {};

  return normalizeQueryText(
    inputArgs.message ||
      inputArgs.value ||
      inputArgs.query ||
      inputArgs.q ||
      inputArgs.search ||
      result?.payload?.message ||
      result?.payload?.text
  );
}

function renderComponentShell({ rootId, body }) {
  return `
    <section id="${rootId}" class="jm-shop-ui" aria-label="JioMart custom shopping UI">
      <style>
        #${rootId} {
          --jm-layout-bg: ${THEME.layoutBg};
          --jm-hero-bg: ${THEME.heroBg};
          --jm-card-bg: ${THEME.cardBg};
          --jm-soft-blue: ${THEME.softBlue};
          --jm-input-bg: ${THEME.inputBg};
          --jm-primary: ${THEME.primary};
          --jm-accent: ${THEME.accent};
          --jm-border: ${THEME.border};
          --jm-white: ${THEME.white};
          --jm-dark: ${THEME.dark};
          --jm-muted: ${THEME.muted};
          --jm-success: ${THEME.success};
          --jm-success-bg: ${THEME.successBg};
          --jm-shadow: ${THEME.shadow};
          --jm-soft-shadow: ${THEME.softShadow};
          background: var(--jm-layout-bg);
          border-radius: 8px;
          box-sizing: border-box;
          color: var(--jm-dark);
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          max-width: 760px;
          overflow: visible;
          padding: 14px;
          width: 100%;
        }

        #${rootId} * {
          box-sizing: border-box;
        }

        #${rootId} [hidden] {
          display: none !important;
        }

        #${rootId} button {
          font: inherit;
        }

        #${rootId} .jm-hero {
          background: var(--jm-hero-bg);
          border: 1px solid var(--jm-border);
          border-radius: 8px;
          box-shadow: var(--jm-soft-shadow);
          padding: 14px;
        }

        #${rootId} .jm-kicker {
          color: var(--jm-primary);
          font-size: 12px;
          font-weight: 900;
          letter-spacing: 0.06em;
          line-height: 1;
          text-transform: uppercase;
        }

        #${rootId} .jm-title {
          color: var(--jm-dark);
          font-size: 20px;
          font-weight: 900;
          letter-spacing: 0;
          line-height: 1.15;
          margin: 7px 0 0;
        }

        #${rootId} .jm-subtitle {
          color: var(--jm-muted);
          font-size: 13px;
          line-height: 1.4;
          margin: 5px 0 0;
        }

        #${rootId} .jm-chip-row {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 12px;
        }

        #${rootId} .jm-chip {
          align-items: center;
          background: var(--jm-white);
          border: 1px solid var(--jm-border);
          border-radius: 999px;
          color: var(--jm-dark);
          display: inline-flex;
          font-size: 12px;
          font-weight: 800;
          min-height: 30px;
          padding: 0 10px;
          white-space: nowrap;
        }

        #${rootId} .jm-scroll-row {
          box-sizing: border-box !important;
          display: block !important;
          max-width: 100% !important;
          margin-top: 12px;
          overflow-x: auto !important;
          overflow-y: hidden !important;
          overscroll-behavior-x: contain;
          padding: 4px 2px 16px;
          scroll-snap-type: x mandatory !important;
          scrollbar-width: thin;
          white-space: nowrap !important;
          width: 100% !important;
          -webkit-overflow-scrolling: touch;
        }

        #${rootId} .jm-category-card,
        #${rootId} .jm-product-card {
          background: var(--jm-card-bg);
          border: 1px solid var(--jm-border);
          border-radius: 8px;
          box-sizing: border-box;
          box-shadow: var(--jm-soft-shadow);
          display: inline-block !important;
          margin: 0 14px 0 0;
          max-width: 238px !important;
          min-width: 238px !important;
          scroll-snap-align: start;
          vertical-align: top !important;
          white-space: normal !important;
          width: 238px !important;
        }

        #${rootId} .jm-category-card {
          cursor: pointer;
          margin: 0 14px 0 0;
          min-height: 142px;
          padding: 14px;
          text-align: left;
        }

        #${rootId} .jm-category-emoji {
          align-items: center;
          background: var(--jm-soft-blue);
          border: 1px solid var(--jm-border);
          border-radius: 8px;
          display: flex;
          font-size: 24px;
          height: 44px;
          justify-content: center;
          width: 44px;
        }

        #${rootId} .jm-category-card strong {
          color: var(--jm-dark);
          display: block;
          font-size: 15px;
          line-height: 1.2;
          margin-top: 10px;
        }

        #${rootId} .jm-category-card span:last-child {
          color: var(--jm-muted);
          display: block;
          font-size: 12px;
          line-height: 1.35;
          margin-top: 8px;
        }

        #${rootId} .jm-product-card {
          overflow: hidden;
        }

        #${rootId} .jm-product-media {
          background: var(--jm-soft-blue);
          min-height: 152px;
          position: relative;
        }

        #${rootId} .jm-product-media img,
        #${rootId} .jm-image-empty {
          aspect-ratio: 1 / 1;
          display: grid;
          height: 152px;
          object-fit: contain;
          place-items: center;
          width: 100%;
        }

        #${rootId} .jm-image-empty {
          color: var(--jm-muted);
          font-size: 12px;
        }

        #${rootId} .jm-ribbon {
          background: var(--jm-success-bg);
          border: 1px solid rgba(21, 128, 61, 0.22);
          border-radius: 999px;
          color: var(--jm-success);
          font-size: 11px;
          font-weight: 900;
          left: 10px;
          line-height: 1;
          max-width: calc(100% - 20px);
          overflow: hidden;
          padding: 6px 8px;
          position: absolute;
          text-overflow: ellipsis;
          top: 10px;
          white-space: nowrap;
        }

        #${rootId} .jm-product-body {
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 8px;
          padding: 11px;
        }

        #${rootId} .jm-product-title {
          color: var(--jm-dark);
          display: -webkit-box;
          font-size: 14px;
          font-weight: 900;
          letter-spacing: 0;
          line-height: 1.25;
          margin: 0;
          min-height: 35px;
          overflow: hidden;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        #${rootId} .jm-meta {
          color: var(--jm-muted);
          font-size: 12px;
          line-height: 1.25;
          min-height: 15px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        #${rootId} .jm-price-row {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          min-height: 23px;
        }

        #${rootId} .jm-price {
          color: var(--jm-dark);
          font-size: 17px;
          font-weight: 950;
        }

        #${rootId} .jm-mrp {
          color: var(--jm-muted);
          font-size: 12px;
          text-decoration: line-through;
        }

        #${rootId} .jm-save {
          color: var(--jm-success);
          font-size: 12px;
          font-weight: 900;
        }

        #${rootId} .jm-actions {
          display: grid;
          gap: 7px;
          grid-template-columns: 1fr 1fr;
          margin-top: auto;
        }

        #${rootId} .jm-cart-control {
          grid-column: span 2;
        }

        #${rootId} .jm-btn,
        #${rootId} .jm-stepper button {
          align-items: center;
          border: 1px solid transparent;
          border-radius: 7px;
          cursor: pointer;
          display: inline-flex;
          font-size: 12px;
          font-weight: 900;
          justify-content: center;
          line-height: 1;
          min-height: 34px;
          padding: 0 10px;
          text-decoration: none;
          width: 100%;
        }

        #${rootId} .jm-btn-primary {
          background: var(--jm-primary);
          color: var(--jm-white);
        }

        #${rootId} .jm-btn-light {
          background: var(--jm-white);
          border-color: var(--jm-border);
          color: var(--jm-dark);
        }

        #${rootId} .jm-btn-accent {
          background: var(--jm-white);
          border-color: var(--jm-primary);
          color: var(--jm-primary);
        }

        #${rootId} .jm-stepper {
          border: 1px solid var(--jm-primary);
          border-radius: 7px;
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          min-height: 34px;
          overflow: hidden;
        }

        #${rootId} .jm-stepper button {
          background: var(--jm-primary);
          border-radius: 0;
          color: var(--jm-white);
          min-height: 34px;
          padding: 0;
        }

        #${rootId} .jm-stepper span {
          align-items: center;
          background: var(--jm-white);
          color: var(--jm-dark);
          display: flex;
          font-size: 13px;
          font-weight: 900;
          justify-content: center;
        }

        #${rootId} .jm-modal {
          align-items: center;
          display: flex;
          inset: 0;
          justify-content: center;
          padding: 18px;
          position: fixed;
          z-index: 9999;
        }

        #${rootId} .jm-modal-backdrop {
          background: rgba(17, 24, 39, 0.48);
          border: 0;
          inset: 0;
          padding: 0;
          position: absolute;
        }

        #${rootId} .jm-modal-panel {
          background: var(--jm-white);
          border: 1px solid var(--jm-border);
          border-radius: 8px;
          box-shadow: var(--jm-shadow);
          display: grid;
          gap: 12px;
          max-height: min(720px, calc(100vh - 36px));
          max-width: 430px;
          overflow: auto;
          padding: 14px;
          position: relative;
          width: min(100%, 430px);
        }

        #${rootId} .jm-modal-close {
          align-items: center;
          background: var(--jm-primary);
          border: 0;
          border-radius: 999px;
          color: var(--jm-white);
          cursor: pointer;
          display: flex;
          font-size: 21px;
          font-weight: 900;
          height: 34px;
          justify-content: center;
          line-height: 1;
          position: absolute;
          right: 10px;
          top: 10px;
          width: 34px;
        }

        #${rootId} .jm-modal-image {
          background: var(--jm-soft-blue);
          border: 1px solid var(--jm-border);
          border-radius: 8px;
          overflow: hidden;
        }

        #${rootId} .jm-modal-image img,
        #${rootId} .jm-modal-image .jm-image-empty {
          aspect-ratio: 16 / 10;
          height: auto;
          min-height: 190px;
        }

        #${rootId} .jm-modal-title {
          color: var(--jm-dark);
          font-size: 18px;
          font-weight: 950;
          letter-spacing: 0;
          line-height: 1.22;
          margin: 0;
          padding-right: 40px;
        }

        #${rootId} .jm-description,
        #${rootId} .jm-delivery {
          color: var(--jm-muted);
          font-size: 13px;
          line-height: 1.45;
          margin: 0;
        }

        #${rootId} .jm-delivery {
          background: var(--jm-success-bg);
          border: 1px solid rgba(21, 128, 61, 0.18);
          border-radius: 8px;
          color: var(--jm-success);
          font-weight: 800;
          padding: 9px;
        }

        @media (max-width: 420px) {
          #${rootId} {
            padding: 11px;
          }

          #${rootId} .jm-category-card,
          #${rootId} .jm-product-card {
            max-width: 238px !important;
            min-width: 238px !important;
            width: 238px !important;
          }
        }
      </style>
      ${body}
    </section>
  `;
}

function quickReplyAttributes(message) {
  return `
    data-callback-type="instruction"
    data-callback-name="quick_reply"
    data-callback-args='${callbackArgs({ message, value: message })}'
  `;
}

function renderCategoryCard(category) {
  const message = `Show PLP for ${category.label}: ${category.searchQuery}`;
  const description = category.description || category.searchQuery;

  return `
    <button
      type="button"
      class="jm-category-card"
      style="display:inline-block !important;vertical-align:top !important;white-space:normal !important;width:238px !important;min-width:238px !important;max-width:238px !important;scroll-snap-align:start;margin:0 14px 0 0;box-sizing:border-box;"
      ${quickReplyAttributes(message)}
    >
      <span class="jm-category-emoji" aria-hidden="true">${escapeHtml(category.emoji)}</span>
      <strong>${escapeHtml(category.label)}</strong>
      <span>${escapeHtml(description)}</span>
    </button>
  `;
}

export function renderCategorySelector(baseQuery = 'products') {
  const rootId = `jm-cats-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const categories = buildCategoryOptions(baseQuery);
  const body = `
    <div class="jm-hero">
      <div class="jm-kicker">JioMart Smart Shopping</div>
      <h2 class="jm-title">Choose a category for “${escapeHtml(baseQuery)}”</h2>
      <p class="jm-subtitle">Pick a category to open the matching product list. Results will load as a horizontal PLP.</p>
      <div class="jm-chip-row">
        <span class="jm-chip">Category First</span>
        <span class="jm-chip">Quick Reply Search</span>
        <span class="jm-chip">JioMart PLP</span>
      </div>
    </div>
    <div
      class="jm-scroll-row"
      data-horizontal-rail
      aria-label="Category options"
      style="display:block !important;width:100% !important;max-width:100% !important;overflow-x:auto !important;overflow-y:hidden !important;white-space:nowrap !important;padding:4px 2px 16px;-webkit-overflow-scrolling:touch;scroll-snap-type:x mandatory;box-sizing:border-box;"
    >
      ${categories.map((category) => renderCategoryCard(category)).join('')}
    </div>
  `;

  return renderComponentShell({
    rootId,
    body,
  });
}

function renderImage(product, className = '') {
  if (!product.image) {
    return `<div class="jm-image-empty ${className}">No image</div>`;
  }

  return `<img class="${className}" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.title)}" loading="lazy">`;
}

function getProductRef(product) {
  return product.slug || product.id || product.valueId || product.title;
}

function renderCartControl(product) {
  const addMessage = `Add to Cart of ${getProductRef(product)}`;
  const plusMessage = `Increase quantity for ${product.title}`;
  const minusMessage = `Decrease quantity for ${product.title}`;

  return `
    <div class="jm-cart-control">
      <button
        type="button"
        class="jm-btn jm-btn-primary"
        data-jm-action="add"
        ${quickReplyAttributes(addMessage)}
      >
        Add
      </button>
      <div class="jm-stepper" data-jm-stepper hidden>
        <button
          type="button"
          aria-label="Increase quantity"
          data-jm-action="plus"
          ${quickReplyAttributes(plusMessage)}
        >+</button>
        <span data-jm-quantity>1</span>
        <button
          type="button"
          aria-label="Decrease quantity"
          data-jm-action="minus"
          ${quickReplyAttributes(minusMessage)}
        >-</button>
      </div>
    </div>
  `;
}

function renderPrice(product) {
  const price = product.price !== null ? formatPrice(product.price) : '';
  const markedPrice =
    product.markedPrice !== null && product.markedPrice > (product.price ?? 0)
      ? formatPrice(product.markedPrice)
      : '';
  const saveText = product.saveAmount ? `Save ${formatPrice(product.saveAmount)}` : '';

  return `
    <div class="jm-price-row">
      ${price ? `<strong class="jm-price">${escapeHtml(price)}</strong>` : '<strong class="jm-price">Price unavailable</strong>'}
      ${markedPrice ? `<span class="jm-mrp">${escapeHtml(markedPrice)}</span>` : ''}
      ${saveText ? `<span class="jm-save">${escapeHtml(saveText)}</span>` : ''}
    </div>
  `;
}

function renderProductCard(product) {
  const ribbon = product.discount || (product.saveAmount ? `Save ${formatPrice(product.saveAmount)}` : 'Best Price');
  const categoryLine = [product.brand, product.category].filter(Boolean).join(' / ');

  return `
    <article
      class="jm-product-card"
      style="display:inline-block !important;vertical-align:top !important;white-space:normal !important;width:238px !important;min-width:238px !important;max-width:238px !important;scroll-snap-align:start;margin:0 14px 0 0;box-sizing:border-box;"
      data-jm-product
      data-jm-card-id="${escapeHtml(product.cardId)}"
    >
      <div class="jm-product-media">
        ${renderImage(product)}
        <span class="jm-ribbon">${escapeHtml(ribbon)}</span>
      </div>
      <div class="jm-product-body">
        <h3 class="jm-product-title">${escapeHtml(product.title)}</h3>
        <div class="jm-meta">${escapeHtml(categoryLine || 'JioMart product')}</div>
        ${renderPrice(product)}
        <div class="jm-actions">
          ${renderCartControl(product)}
          <button
            type="button"
            class="jm-btn jm-btn-light"
            data-jm-action="open-details"
            data-jm-target="${escapeHtml(product.modalId)}"
            aria-controls="${escapeHtml(product.modalId)}"
          >
            Details
          </button>
          ${
            product.url
              ? `<button
                  type="button"
                  class="jm-btn jm-btn-accent"
                  data-callback-type="instruction"
                  data-callback-name="navigate"
                  data-callback-args='${callbackArgs({ value: product.url })}'
                >View</button>`
              : '<span></span>'
          }
        </div>
      </div>
    </article>
  `;
}

function renderProductModal(product) {
  const categoryLine = [product.brand, product.category].filter(Boolean).join(' / ');
  const viewButton = product.url
    ? `<button
        type="button"
        class="jm-btn jm-btn-accent"
        data-callback-type="instruction"
        data-callback-name="navigate"
        data-callback-args='${callbackArgs({ value: product.url })}'
      >View Full Product Page</button>`
    : '';

  return `
    <div
      class="jm-modal"
      id="${escapeHtml(product.modalId)}"
      data-jm-modal="${escapeHtml(product.modalId)}"
      role="dialog"
      aria-modal="true"
      aria-hidden="true"
      hidden
    >
      <button type="button" class="jm-modal-backdrop" aria-label="Close details" data-jm-action="close-details"></button>
      <article class="jm-modal-panel">
        <button type="button" class="jm-modal-close" aria-label="Close details" data-jm-action="close-details">×</button>
        <div class="jm-modal-image">${renderImage(product)}</div>
        <div class="jm-meta">${escapeHtml(categoryLine || 'JioMart product')}</div>
        <h3 class="jm-modal-title">${escapeHtml(product.title)}</h3>
        ${renderPrice(product)}
        <p class="jm-description">${escapeHtml(product.description || 'Product details are available on the full JioMart product page.')}</p>
        <p class="jm-delivery">Availability and delivery estimate will be confirmed at checkout.</p>
        <div class="jm-actions">
          <button
            type="button"
            class="jm-btn jm-btn-primary"
            data-jm-action="add"
            data-jm-target-card="${escapeHtml(product.cardId)}"
            ${quickReplyAttributes(`Add to Cart of ${getProductRef(product)}`)}
          >Add to Cart</button>
          ${viewButton}
        </div>
      </article>
    </div>
  `;
}

export function renderHorizontalPLP({ baseQuery, searchQuery = baseQuery, products, hasNext }) {
  const rootId = `jm-plp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const categoryMessage = `Show categories for ${baseQuery}`;
  const theme = THEME;
  const productCards = products.map((product) => renderProductCard(product)).join('');
  const productRail = productCards
    ? `
    <div
      data-horizontal-rail
      aria-label="Product results"
      style="
        display:block !important;
        width:100% !important;
        max-width:100% !important;
        overflow-x:auto !important;
        overflow-y:hidden !important;
        white-space:nowrap !important;
        padding:4px 2px 16px;
        -webkit-overflow-scrolling:touch;
        scroll-snap-type:x mandatory;
        box-sizing:border-box;
      "
    >
      ${productCards}
    </div>
  `
    : `
    <div
      style="
        padding:18px;
        background:${theme.cardBg};
        border:1px solid ${theme.border};
        border-radius:16px;
        text-align:center;
        color:${theme.primary};
        font-weight:900;
      "
    >
      No products found
    </div>
  `;
  const body = `
    <div class="jm-hero">
      <div class="jm-kicker">JioMart Horizontal PLP</div>
      <h2 class="jm-title">Cheapest products for “${escapeHtml(searchQuery)}”</h2>
      <p class="jm-subtitle">${escapeHtml(products.length)} products shown cheapest first${hasNext ? ' · More products available' : ''}</p>
      <div class="jm-chip-row">
        <span class="jm-chip">Horizontal PLP</span>
        <span class="jm-chip">Cheapest First</span>
        <span class="jm-chip">Quick Add</span>
        <button type="button" class="jm-chip" ${quickReplyAttributes(categoryMessage)}>Categories</button>
      </div>
    </div>
    ${productRail}
    ${products.map((product) => renderProductModal(product)).join('')}
  `;

  return renderComponentShell({
    rootId,
    body,
  });
}

function renderDebugEmptyState(debug) {
  const rootId = `jm-empty-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const sdkError = debug.sdkError || 'None';
  const preview = debug.selectedSourcePreview || '';
  const body = `
    <div class="jm-hero">
      <div class="jm-kicker">JioMart Product UI Debug</div>
      <h2 class="jm-title">No products rendered</h2>
      <p class="jm-subtitle">The final UI node returned diagnostics from the selected SDK source.</p>
    </div>
    <div style="
      background:${THEME.cardBg};
      border:1px solid ${THEME.border};
      border-radius:8px;
      color:${THEME.dark};
      display:grid;
      gap:8px;
      margin-top:12px;
      padding:14px;
      white-space:normal;
    ">
      <div><strong>Expected SDK node:</strong> ${escapeHtml(debug.expectedSdkNodeName)}</div>
      <div><strong>Global SDK variable exists:</strong> ${escapeHtml(String(debug.globalExists))}</div>
      <div><strong>Selected source:</strong> ${escapeHtml(debug.selectedSourceLabel)}</div>
      <div><strong>Selected source type:</strong> ${escapeHtml(debug.selectedSourceType)}</div>
      <div><strong>Selected source length:</strong> ${escapeHtml(String(debug.selectedSourceLength))}</div>
      <div><strong>Raw product records detected:</strong> ${escapeHtml(String(debug.rawProductRecordCount))}</div>
      <div><strong>Rendered products:</strong> ${escapeHtml(String(debug.renderedProductCount))}</div>
      <div><strong>SDK error:</strong> ${escapeHtml(sdkError)}</div>
      <pre style="
        background:${THEME.softBlue};
        border:1px solid ${THEME.border};
        border-radius:8px;
        color:${THEME.dark};
        font-size:12px;
        line-height:1.4;
        margin:4px 0 0;
        max-height:280px;
        overflow:auto;
        padding:10px;
        white-space:pre-wrap;
        word-break:break-word;
      ">${escapeHtml(preview)}</pre>
    </div>
  `;

  return renderComponentShell({
    rootId,
    body,
  });
}

export async function executeForSdkNode(result = {}, expectedSdkNodeName = 'jiomartSearchSDK') {
  try {
    const searchQuery = cleanQueryText(getRawUserQuery(result)) || expectedSdkNodeName;
    const { rawProducts, nextPageToken, debug } = collectProductData(result, expectedSdkNodeName);
    const domain = getProductHost(result?.global_variables || {});
    const sortedProducts = sortProducts(
      dedupeProducts(rawProducts.map((entry, index) => normalizeProduct(entry, index, domain)))
    );
    const displayProducts = sortedProducts;
    const hasNext = Boolean(nextPageToken);

    if (!displayProducts.length) {
      const _agent_custom_components = renderDebugEmptyState({
        ...debug,
        renderedProductCount: 0,
      });
      const finalResponse = {
        _agent_custom_components,
      };

      return finalResponse;
    }

    const _agent_custom_components = renderHorizontalPLP({
      baseQuery: searchQuery,
      searchQuery,
      products: displayProducts,
      hasNext,
    });

    const finalResponse = {
      _agent_custom_components,
    };

    return finalResponse;
  } catch (err) {
    const safeMessage = escapeHtml(
      err?.message ||
        err?.response?.data?.message ||
        String(err) ||
        'Unknown error'
    );
    const _agent_custom_components = `<div style="background:#fff;border:1px solid #A8DDF5;border-radius:8px;color:#D00000;font-family:Inter,ui-sans-serif,system-ui;padding:14px;">Unable to load JioMart products: ${safeMessage}</div>`;
    const finalResponse = {
      _agent_custom_components,
    };

    return finalResponse;
  }
}

export async function execute(result = {}) {
  const response = await executeForSdkNode(result, 'jiomartSearchSDK');
  const _agent_custom_components = response._agent_custom_components;
  const finalResponse = {
    _agent_custom_components,
  };

  return finalResponse;
}

export default execute;
