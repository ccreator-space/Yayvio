import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CorrespondenceMarkdown } from '../src/CorrespondenceMarkdown.js';

const render = (text: string) => renderToStaticMarkup(createElement(CorrespondenceMarkdown, { children: text }));

test('correspondence notes render compact headings, lists and GFM tables without changing text', () => {
  const html = render('# Özet\n\n**Onaylandı** ve *bekleniyor*.\n\n- Brief\n- Tarih\n\n| İş | Durum |\n| --- | --- |\n| Video | Hazır |\n\n> İç not\n\n`draft`');
  assert.match(html, /<h3 class="mail-md-h1">Özet<\/h3>/);
  assert.doesNotMatch(html, /<h1/);
  for (const tag of ['strong','em','ul','table','blockquote','code']) assert.ok(html.includes(`<${tag}`));
});

test('untrusted correspondence Markdown cannot execute HTML, unsafe URLs or remote tracking images', () => {
  const html = render('<script>alert(1)</script>\n\n<iframe src="https://example.com"></iframe>\n\n[Tehlikeli](javascript:alert%281%29)\n\n![Takip](https://example.com/pixel.png)\n\n[Kaynak](https://example.com/brief)');
  assert.doesNotMatch(html, /<script|<iframe|<img|javascript:|pixel\.png/);
  assert.match(html, /\[Görsel: Takip\]/);
  assert.match(html, /href="https:\/\/example.com\/brief" target="_blank" rel="noopener noreferrer"/);
});
