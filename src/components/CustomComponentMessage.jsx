import { useEffect, useMemo, useRef } from 'react';
import { debugCustomUi, findCustomHtml } from '../utils/customComponents.js';

const PRODUCT_CARD_SELECTOR = [
  '.jm-product-card',
  '.jm-card',
  '.product-card',
  '.product_card',
  '[class*="product-card"]',
  '[class*="product_card"]',
  '[data-jm-product]',
  '[data-jm-card]',
  '[data-product-index]',
  '[data-product-id]',
].join(', ');

const PRODUCT_RAIL_SELECTOR = [
  '[data-horizontal-rail]',
  '[data-jm-product-rail]',
  '.jm-scroll-row',
  '.jm-list',
  '.product-list',
  '.product-grid',
  '.plp-list',
  '.plp-grid',
  '#jiomart-product-list',
  '[id*="product-list"]',
  '[class*="product-list"]',
  '[class*="product-grid"]',
  '[class*="plp-list"]',
  '[class*="plp-grid"]',
  '[aria-label="Product results"]',
].join(', ');

function noop() {}

function prepareTrustedWorkflowHtml(html) {
  if (typeof document === 'undefined') {
    return String(html || '').replace(/<script[\s\S]*?<\/script>/gi, '');
  }

  const template = document.createElement('template');
  template.innerHTML = String(html || '');

  template.content
    .querySelectorAll('script, iframe, object, embed, link[rel="import"]')
    .forEach((element) => element.remove());

  template.content.querySelectorAll('*').forEach((element) => {
    [...element.attributes].forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim().toLowerCase();

      if (name === 'srcdoc') {
        element.removeAttribute(attribute.name);
      }

      if ((name === 'href' || name === 'src') && value.startsWith('javascript:')) {
        element.removeAttribute(attribute.name);
      }
    });
  });

  return template.innerHTML;
}

function parseCallbackArgs(rawArgs) {
  if (!rawArgs) {
    return {};
  }

  const unescaped = String(rawArgs)
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

  try {
    return JSON.parse(unescaped);
  } catch {
    try {
      return JSON.parse(rawArgs);
    } catch {
      return {};
    }
  }
}

function setHidden(element, isHidden) {
  if (!element) {
    return;
  }

  element.hidden = isHidden;
  element.setAttribute('aria-hidden', String(isHidden));
}

function getCardScope(button, root) {
  const targetCard = button.dataset.jmTargetCard || button.dataset.jmCardTarget;

  if (targetCard) {
    const safeTarget = cssEscape(targetCard);
    const card = root.querySelector(
      `[data-jm-card-id="${safeTarget}"], [data-product-index="${safeTarget}"]`
    );

    if (card) {
      return card;
    }
  }

  return (
    button.closest(`${PRODUCT_CARD_SELECTOR}, article`) ||
    root
  );
}

function getQuantityControls(scope) {
  return {
    addButton: scope.querySelector(
      '[data-jm-action="add"], [data-jm-add], [data-cart-add]'
    ),
    stepper: scope.querySelector('[data-jm-stepper], [data-cart-stepper]'),
    quantity: scope.querySelector('[data-jm-quantity], [data-cart-quantity]'),
  };
}

function setQuantity(scope, nextQuantity) {
  const { addButton, stepper, quantity } = getQuantityControls(scope);

  if (!addButton || !stepper || !quantity) {
    return;
  }

  if (nextQuantity < 1) {
    addButton.hidden = false;
    stepper.hidden = true;
    quantity.textContent = '1';
    return;
  }

  addButton.hidden = true;
  stepper.hidden = false;
  quantity.textContent = String(nextQuantity);
}

function getQuantity(scope) {
  const { quantity } = getQuantityControls(scope);
  const value = Number(quantity?.textContent || 0);

  return Number.isFinite(value) ? value : 0;
}

function cssEscape(value) {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }

  return String(value).replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}

function findTargetElement(root, target) {
  if (!target) {
    return null;
  }

  const safeTarget = cssEscape(target);

  return (
    root.querySelector(`[data-jm-details="${safeTarget}"]`) ||
    root.querySelector(`[data-jm-modal="${safeTarget}"]`) ||
    root.querySelector(`#${safeTarget}`)
  );
}

function handleJioMartAction(button, root) {
  const action = button.dataset.jmAction;
  const scope = getCardScope(button, root);

  if (action === 'add') {
    setQuantity(scope, 1);
  }

  if (action === 'plus') {
    setQuantity(scope, getQuantity(scope) + 1);
  }

  if (action === 'minus') {
    setQuantity(scope, getQuantity(scope) - 1);
  }

  if (action === 'open-details') {
    const target =
      button.dataset.jmTarget ||
      button.dataset.jmProductId ||
      button.getAttribute('aria-controls');
    const targetElement = findTargetElement(root, target);

    setHidden(targetElement, false);
    targetElement?.classList.add('is-open');
  }

  if (action === 'close-details') {
    const modal =
      button.closest('[data-jm-details], [data-jm-modal], .jm-modal, [role="dialog"]') ||
      root.querySelector('.is-open');

    setHidden(modal, true);
    modal?.classList.remove('is-open');
  }
}

function handleKailyCallback(button, onInstruction) {
  const callbackType = button.getAttribute('data-callback-type');
  const callbackName = button.getAttribute('data-callback-name');
  const args = parseCallbackArgs(button.getAttribute('data-callback-args'));
  const value = args.value || args.url;

  if (callbackType !== 'instruction') {
    return;
  }

  if (callbackName === 'navigate' && value) {
    debugCustomUi('navigate clicked', { value });
    window.location.href = value;
    return;
  }

  const message = args.message || value || button.textContent?.trim();

  if (message) {
    debugCustomUi('quick_reply clicked', { callbackName, message });
    onInstruction(message);
  }
}

function isInsideModal(element) {
  return Boolean(element.closest('[data-jm-modal], [data-jm-details], .jm-modal, [role="dialog"]'));
}

function getProductCards(root) {
  return [...root.querySelectorAll(PRODUCT_CARD_SELECTOR)].filter((card) => !isInsideModal(card));
}

function setImportantStyles(element, styles) {
  for (const [property, value] of Object.entries(styles)) {
    element.style.setProperty(property, value, 'important');
  }
}

function markRail(element) {
  if (!element) {
    return;
  }

  element.setAttribute('data-jm-product-rail', '');
  element.setAttribute('data-horizontal-rail', '');
  setImportantStyles(element, {
    display: 'block',
    width: '100%',
    'max-width': '100%',
    'overflow-x': 'auto',
    'overflow-y': 'hidden',
    'white-space': 'nowrap',
    'scroll-snap-type': 'x mandatory',
    'box-sizing': 'border-box',
  });
  element.style.setProperty('padding', '4px 2px 16px');
  element.style.setProperty('-webkit-overflow-scrolling', 'touch');
}

function markCard(card) {
  setImportantStyles(card, {
    display: 'inline-block',
    'vertical-align': 'top',
    'white-space': 'normal',
    width: '238px',
    'min-width': '238px',
    'max-width': '238px',
    'box-sizing': 'border-box',
    margin: '0 14px 0 0',
  });
  card.style.setProperty('scroll-snap-align', 'start');
}

function wrapLooseProductCards(root) {
  const cardsByParent = new Map();

  for (const card of getProductCards(root)) {
    markCard(card);

    if (card.closest(PRODUCT_RAIL_SELECTOR)) {
      continue;
    }

    const parent = card.parentElement;

    if (!parent || isInsideModal(parent)) {
      continue;
    }

    const cards = cardsByParent.get(parent) || [];
    cards.push(card);
    cardsByParent.set(parent, cards);
  }

  for (const [parent, cards] of cardsByParent) {
    if (cards.length < 2) {
      continue;
    }

    const rail = document.createElement('div');
    markRail(rail);
    parent.insertBefore(rail, cards[0]);

    for (const card of cards) {
      rail.appendChild(card);
    }
  }
}

function forceHorizontalProductRails(root) {
  root
    .querySelectorAll(PRODUCT_RAIL_SELECTOR)
    .forEach((rail) => {
      const hasCards = rail.querySelector(PRODUCT_CARD_SELECTOR);

      if (hasCards && !isInsideModal(rail)) {
        markRail(rail);
      }
    });

  wrapLooseProductCards(root);
}

export function CustomComponentMessage({ html = '', message, onInstruction, sendMessage }) {
  const rootRef = useRef(null);
  const customHtml = useMemo(() => html || findCustomHtml(message), [html, message]);
  const trustedHtml = useMemo(() => prepareTrustedWorkflowHtml(customHtml), [customHtml]);
  const submitInstruction = sendMessage || onInstruction || noop;

  useEffect(() => {
    if (!customHtml) {
      debugCustomUi('no customHtml found for custom component message');
      return undefined;
    }

    debugCustomUi('customHtml found for render', {
      length: customHtml.length,
    });

    const root = rootRef.current;

    if (!root) {
      return undefined;
    }

    forceHorizontalProductRails(root);

    const handleClick = (event) => {
      const target = event.target;

      if (!(target instanceof Element)) {
        return;
      }

      const actionButton = target.closest('[data-jm-action]');
      const callbackButton = target.closest('[data-callback-type]');

      if (actionButton && root.contains(actionButton)) {
        event.preventDefault();
        handleJioMartAction(actionButton, root);
      }

      if (callbackButton && root.contains(callbackButton)) {
        event.preventDefault();
        handleKailyCallback(callbackButton, submitInstruction);
      }
    };

    root.addEventListener('click', handleClick);

    return () => {
      root.removeEventListener('click', handleClick);
    };
  }, [customHtml, submitInstruction]);

  if (!trustedHtml) {
    return null;
  }

  return (
    <div
      ref={rootRef}
      className="kaily-custom-component custom-component-host"
      dangerouslySetInnerHTML={{ __html: trustedHtml }}
    />
  );
}
