import { marked, Renderer } from 'marked';
import katex from 'katex';

function slugify(text) {
  return text
    .replace(/<[^>]*>/g, '')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const renderer = new Renderer();
renderer.heading = function ({ text, depth }) {
  const id = slugify(text);
  return `<h${depth} id="${id}">${text}</h${depth}>\n`;
};

function renderKatex(tex, displayMode) {
  try {
    return katex.renderToString(tex, { displayMode, throwOnError: false, output: 'html' });
  } catch {
    return tex;
  }
}

const mathExtensions = [
  // Block math: $$...$$ (must come before inline to avoid conflict)
  {
    name: 'blockMath',
    level: 'block',
    start(src) { return src.indexOf('$$'); },
    tokenizer(src) {
      const m = src.match(/^\$\$\n?([\s\S]+?)\n?\$\$/);
      if (m) return { type: 'blockMath', raw: m[0], text: m[1].trim() };
    },
    renderer(token) {
      return `<div class="math-block">${renderKatex(token.text, true)}</div>\n`;
    },
  },
  // Inline math: $...$
  {
    name: 'inlineMath',
    level: 'inline',
    start(src) { return src.indexOf('$'); },
    tokenizer(src) {
      const m = src.match(/^\$([^$\n]+?)\$/);
      if (m) return { type: 'inlineMath', raw: m[0], text: m[1] };
    },
    renderer(token) {
      return renderKatex(token.text, false);
    },
  },
];

marked.use({ gfm: true, renderer, extensions: mathExtensions });

function extractHeadings(markdown) {
  const results = [];
  const re = /^(#{1,4})\s+(.+)$/gm;
  let m;
  while ((m = re.exec(markdown)) !== null) {
    const text = m[2].trim();
    results.push({ depth: m[1].length, text, id: slugify(text) });
  }
  return results;
}

function parseFrontmatter(raw) {
  if (!raw.startsWith('---')) return { meta: {}, content: raw };
  const end = raw.indexOf('\n---', 4);
  if (end === -1) return { meta: {}, content: raw };

  const yml = raw.slice(4, end);
  const content = raw.slice(end + 4).trimStart();
  const meta = {};

  const lines = yml.split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const colon = line.indexOf(':');
    if (colon === -1) { i++; continue; }

    const key = line.slice(0, colon).trim();
    const rawVal = line.slice(colon + 1).trim();

    if (rawVal === '') {
      const arr = [];
      i++;
      while (i < lines.length && /^\s+-\s/.test(lines[i])) {
        arr.push(lines[i].replace(/^\s+-\s+/, '').trim().replace(/^["']|["']$/g, ''));
        i++;
      }
      meta[key] = arr.length ? arr : '';
    } else {
      let val = rawVal.replace(/^["']|["']$/g, '');
      if (val.startsWith('[') && val.endsWith(']')) {
        try {
          val = JSON.parse(val.replace(/'/g, '"'));
        } catch {
          val = val.slice(1, -1).split(',').map(s => s.trim().replace(/^["']|["']$/g, ''));
        }
      }
      meta[key] = val;
      i++;
    }
  }

  return { meta, content };
}

// Flat posts (existing)
const flatModules = import.meta.glob('../posts/*.md', { query: '?raw', eager: true });

// Folder-based posts (each post in its own folder with index.md)
const folderModules = import.meta.glob('../posts/*/index.md', { query: '?raw', eager: true });

// All images inside post folders — Vite resolves to hashed production URLs
const postImages = import.meta.glob('../posts/**/*.{png,jpg,jpeg,gif,webp,svg}', { eager: true });

function resolveImages(markdown, postDir) {
  return markdown.replace(
    /!\[([^\]]*)\]\((?!https?:\/\/)(?!\/)(.*?)\)/g,
    (match, alt, src) => {
      const key = postDir + src;
      const mod = postImages[key];
      if (!mod) return match;
      const url = mod.default || mod;
      return `![${alt}](${url})`;
    }
  );
}

function buildPost(path, mod, isFolder) {
  const raw = typeof mod === 'string' ? mod : mod.default;

  let slug;
  let postDir = null;
  if (isFolder) {
    slug = path.split('/').slice(-2)[0];
    postDir = path.replace('index.md', '');
  } else {
    slug = path.split('/').pop().replace('.md', '');
  }

  const { meta, content: rawContent } = parseFrontmatter(raw);

  let content = rawContent;
  let coverImage = meta.coverImage || '';

  if (isFolder && postDir) {
    content = resolveImages(rawContent, postDir);
    if (coverImage && !coverImage.startsWith('http') && !coverImage.startsWith('/')) {
      const key = postDir + coverImage;
      const mod = postImages[key];
      if (mod) coverImage = mod.default || mod;
    }
  }

  return {
    slug,
    title: meta.title || slug,
    date: meta.date || '',
    category: meta.category || 'Uncategorized',
    tags: Array.isArray(meta.tags) ? meta.tags : [],
    readTime: meta.readTime || '5 min read',
    excerpt: meta.excerpt || '',
    coverImage,
    featured: meta.featured === 'true' || meta.featured === true,
    content,
    html: marked.parse(content),
    headings: extractHeadings(content),
  };
}

const flatPosts = Object.entries(flatModules).map(([path, mod]) => buildPost(path, mod, false));
const folderPosts = Object.entries(folderModules).map(([path, mod]) => buildPost(path, mod, true));

// Merge: folder-based takes priority over flat if same slug
const allPosts = [...folderPosts];
for (const p of flatPosts) {
  if (!allPosts.find(x => x.slug === p.slug)) allPosts.push(p);
}

export const posts = allPosts.sort((a, b) => new Date(b.date) - new Date(a.date));

export function getPostBySlug(slug) {
  return posts.find(p => p.slug === slug) ?? null;
}

export const categories = ['All', ...Array.from(new Set(posts.map(p => p.category)))];
