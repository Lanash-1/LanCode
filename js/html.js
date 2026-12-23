// A tiny template helper. Everything interpolated into html`...` is escaped
// unless it is itself a template result or wrapped in raw(), so user-entered
// text (notes, extra problem names) can never become markup.

const RAW = Symbol('raw');
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const esc = (value) => String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
export const raw = (markup) => ({ [RAW]: String(markup) });

function render(value) {
  if (value == null || value === false || value === true) return '';
  if (Array.isArray(value)) return value.map(render).join('');
  if (typeof value === 'object' && RAW in value) return value[RAW];
  return esc(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, i) => {
    out += render(value) + strings[i + 1];
  });
  return raw(out);
}

export function mount(element, template) {
  element.innerHTML = render(template);
}

// Escapes text and turns `backticked` spans into <code>.
export function inlineCode(text) {
  return raw(String(text).split('`').map((part, i) => (i % 2 ? `<code>${esc(part)}</code>` : esc(part))).join(''));
}

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
