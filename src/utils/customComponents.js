const CUSTOM_HTML_KEYS = [
  '_agent_custom_components',
  'agent_custom_components',
  'custom_components',
  'customComponents',
  'customHtml',
];

const CUSTOM_CONTAINER_KEYS = [
  'message',
  'result',
  'data',
  'output',
  'response',
  'payload',
  'toolResult',
  'summary',
];

const MAX_CUSTOM_HTML_DEPTH = 12;

export function debugCustomUi(message, details) {
  if (import.meta.env?.DEV) {
    console.debug(`[Kaily custom UI] ${message}`, details || '');
  }
}

function parseJsonText(text) {
  const trimmed = String(text || '').trim();

  if (!trimmed || !/^[{[]/.test(trimmed)) {
    return null;
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
}

function includesCustomHtmlKey(text) {
  return CUSTOM_HTML_KEYS.some((key) => text.includes(key));
}

function htmlFromCustomField(value, depth, seen) {
  if (!value || depth > MAX_CUSTOM_HTML_DEPTH) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const html = htmlFromCustomField(item, depth + 1, seen);

      if (html) {
        return html;
      }
    }

    return '';
  }

  if (typeof value !== 'object') {
    return '';
  }

  if (seen.has(value)) {
    return '';
  }

  seen.add(value);

  return (
    htmlFromCustomField(value.html, depth + 1, seen) ||
    htmlFromCustomField(value.content, depth + 1, seen) ||
    htmlFromCustomField(value.component, depth + 1, seen)
  );
}

export function findCustomHtml(value, depth = 0, seen = new Set()) {
  if (!value || depth > MAX_CUSTOM_HTML_DEPTH) {
    return '';
  }

  if (typeof value === 'string') {
    const parsed = includesCustomHtmlKey(value) || /^[{[]/.test(value.trim()) ? parseJsonText(value) : null;
    return parsed ? findCustomHtml(parsed, depth + 1, seen) : '';
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const html = findCustomHtml(item, depth + 1, seen);

      if (html) {
        return html;
      }
    }

    return '';
  }

  if (typeof value !== 'object') {
    return '';
  }

  if (seen.has(value)) {
    return '';
  }

  seen.add(value);

  for (const key of CUSTOM_HTML_KEYS) {
    const html = htmlFromCustomField(value[key], depth + 1, seen);

    if (html) {
      return html;
    }
  }

  for (const key of CUSTOM_CONTAINER_KEYS) {
    const html = findCustomHtml(value[key], depth + 1, seen);

    if (html) {
      return html;
    }
  }

  for (const child of Object.values(value)) {
    const html = findCustomHtml(child, depth + 1, seen);

    if (html) {
      return html;
    }
  }

  return '';
}
