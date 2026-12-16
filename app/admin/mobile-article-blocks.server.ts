import { Parser } from 'htmlparser2';
import { articleVideoUrl } from '~/lib/article-video.mjs';

type Run = { text: string; href?: string; bold?: boolean; italic?: boolean };
export type ArticleBlock = {
  type: 'text' | 'heading' | 'list' | 'quote' | 'code' | 'image';
  runs?: Run[];
  level?: number;
  src?: string;
  alt?: string;
  tableRow?: { group: number; heading: boolean; cells: string[] };
};
const blockLimit = 1000,
  textLimit = 200000,
  runLimit = 5000;
function safeUrl(value: string | undefined) {
  if (!value || value.length > 2000) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function mobileArticleBlocks(html: string, cover?: { src: string; alt: string }) {
  const blocks: ArticleBlock[] = [];
  let runs: Run[] = [],
    kind: ArticleBlock['type'] = 'text',
    level = 0,
    textCount = 0,
    runCount = 0,
    truncated = false,
    href: string | undefined,
    bold = 0,
    italic = 0;
  // Keep the legacy text runs as a fallback for older clients.
  let group = 0,
    depth = 0,
    cells: string[] | undefined,
    heading = false,
    cellOpen = false;
  function push(block: ArticleBlock) {
    if (blocks.length >= blockLimit) {
      truncated = true;
      return;
    }
    blocks.push(block);
  }
  function flush() {
    if (runs.some((run) => run.text.trim()) || cells?.length)
      push({
        type: kind,
        runs,
        ...(kind === 'heading' ? { level } : {}),
        ...(cells?.length ? { tableRow: { group, heading, cells } } : {}),
      });
    runs = [];
    kind = 'text';
    level = 0;
  }
  function text(value: string) {
    if (!value) return;
    const remaining = textLimit - textCount;
    if (remaining <= 0 || runCount >= runLimit) {
      truncated = true;
      return;
    }
    if (value.length > remaining) {
      value = value.slice(0, remaining);
      truncated = true;
    }
    if (cellOpen && cells?.length) cells[cells.length - 1] += value;
    const previous = runs.at(-1),
      strong = bold > 0,
      emphasis = italic > 0;
    if (
      previous &&
      previous.href === href &&
      Boolean(previous.bold) === strong &&
      Boolean(previous.italic) === emphasis
    )
      previous.text += value;
    else {
      runs.push({
        text: value,
        ...(href ? { href } : {}),
        ...(strong ? { bold: true } : {}),
        ...(emphasis ? { italic: true } : {}),
      });
      runCount++;
    }
    textCount += value.length;
  }
  if (cover?.src) push({ type: 'image', src: safeUrl(cover.src), alt: cover.alt.slice(0, 300) });
  const parser = new Parser(
    {
      onopentag(name, attrs) {
        if (name === 'table') {
          depth++;
          if (depth === 1) {
            flush();
            group++;
          } else {
            cells = undefined;
            cellOpen = false;
          }
        }
        if (depth === 1 && name === 'tr') {
          flush();
          cells = [];
          heading = false;
          cellOpen = false;
          return;
        }
        if (cells && (name === 'td' || name === 'th')) {
          cellOpen = false;
          if (cells.length >= 24 || attrs.colspan || attrs.rowspan) {
            cells = undefined;
          } else {
            if (cells.length) text('  |  ');
            cells.push('');
            cellOpen = true;
            if (name === 'th') heading = true;
            return;
          }
        }
        if (cells && name === 'p') {
          if (cellOpen && cells.at(-1)) text('\n');
          return;
        }
        if (
          cells &&
          ['img', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'blockquote', 'pre', 'figcaption', 'iframe'].includes(
            name,
          )
        ) {
          cells = undefined;
          cellOpen = false;
        }
        if (['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'blockquote', 'pre', 'figcaption', 'tr'].includes(name)) {
          flush();
          kind = /^h[1-6]$/.test(name)
            ? 'heading'
            : name === 'li'
              ? 'list'
              : name === 'blockquote'
                ? 'quote'
                : name === 'pre'
                  ? 'code'
                  : 'text';
          if (kind === 'heading') level = Number(name[1]);
        }
        if (name === 'a') href = safeUrl(attrs.href);
        if (name === 'strong' || name === 'b') bold++;
        if (name === 'em' || name === 'i') italic++;
        if (name === 'br') text('\n');
        if (name === 'td' || name === 'th') {
          if (runs.length) text('  |  ');
        }
        if (name === 'img') {
          flush();
          push({ type: 'image', src: safeUrl(attrs.src), alt: (attrs.alt || '').slice(0, 300) });
        }
        if (name === 'iframe') {
          const src = articleVideoUrl(attrs.src || '');
          if (src) {
            flush();
            push({ type: 'text', runs: [{ text: (attrs.title || 'Open embedded video').slice(0, 200), href: src }] });
          }
        }
      },
      ontext: text,
      onclosetag(name) {
        if (name === 'td' || name === 'th') cellOpen = false;
        if (name === 'table') {
          depth = Math.max(0, depth - 1);
          cells = undefined;
          cellOpen = false;
        }
        if (cells && name === 'tr') {
          flush();
          cells = undefined;
          cellOpen = false;
          return;
        }
        if (cells && name === 'p') return;
        if (name === 'a') href = undefined;
        if (name === 'strong' || name === 'b') bold = Math.max(0, bold - 1);
        if (name === 'em' || name === 'i') italic = Math.max(0, italic - 1);
        if (['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'blockquote', 'pre', 'figcaption', 'tr'].includes(name))
          flush();
      },
    },
    { decodeEntities: true },
  );
  parser.end(html);
  flush();
  return { blocks, truncated };
}
