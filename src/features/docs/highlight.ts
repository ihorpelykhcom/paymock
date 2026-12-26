import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import http from 'highlight.js/lib/languages/http';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';

let registered = false;

export function ensureHighlightLanguages() {
  if (registered) return;
  registered = true;
  hljs.registerLanguage('bash', bash);
  hljs.registerLanguage('sh', bash);
  hljs.registerLanguage('shell', bash);
  hljs.registerLanguage('curl', bash);
  hljs.registerLanguage('json', json);
  hljs.registerLanguage('http', http);
  hljs.registerLanguage('javascript', javascript);
  hljs.registerLanguage('js', javascript);
  hljs.registerLanguage('typescript', typescript);
  hljs.registerLanguage('ts', typescript);
  hljs.registerLanguage('html', xml);
  hljs.registerLanguage('xml', xml);
}

export function highlightCodeElement(el: HTMLElement, lang?: string) {
  ensureHighlightLanguages();
  const normalized = (lang || '').toLowerCase();
  const text = el.textContent || '';
  if (normalized && hljs.getLanguage(normalized)) {
    el.innerHTML = hljs.highlight(text, { language: normalized, ignoreIllegals: true }).value;
  } else {
    el.innerHTML = hljs.highlightAuto(text, ['bash', 'json', 'http', 'typescript', 'html']).value;
  }
  el.classList.add('hljs');
}
