# Tien-Dat Nguyen — Personal Portfolio & Blog


A personal academic portfolio and research blog built with **React + Vite + Tailwind CSS**.

## Tech Stack

| Layer | Technology |
|---|---|
| UI Framework | React 18 |
| Build Tool | Vite 5 |
| Styling | Tailwind CSS v3 |
| Routing | React Router v6 |
| Markdown | marked (with custom renderer) |
| Comments | Giscus (GitHub Discussions) |
| Icons | Google Material Symbols |

## Project Structure

```
src/
  AppClean.jsx        # Main app — all pages & components
  index.css           # Global styles, design tokens
  lib/
    posts.js          # Markdown loader (flat + folder-based)
  posts/
    <post-name>/
      index.en.md     # Published post (frontmatter + markdown)
      index.md        # Vietnamese source, when available
      images/         # Post images (processed by Vite)
    <post-name>.md    # Legacy flat-file posts
public/
  images/             # Static images
```

## Blog Post Format

Each post lives in its own folder:

```
src/posts/my-post-name/
  index.en.md
  images/
    cover.png
    fig1.png
```

**Frontmatter fields:**

```yaml
---
title: "Post Title"
date: "YYYY-MM-DD"
category: "Deep Learning"
tags: ["tag1", "tag2"]
readTime: "8 min read"
excerpt: "Short description shown on blog listing."
coverImage: "images/cover.png"   # relative path, resolved by Vite
featured: true                    # shows as hero card on page 1
---
```

Images referenced in markdown with relative paths are automatically resolved to Vite-processed URLs:

```markdown
![Caption](images/fig1.png)
```

## Environment Variables

Create a `.env.local` file for Giscus comments:

```env
VITE_GISCUS_REPO_ID=your_repo_id
VITE_GISCUS_CATEGORY_ID=your_category_id
```

Get these values from [giscus.app](https://giscus.app) after enabling GitHub Discussions on the repo.

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Deploy

The `dist/` folder is a static site — deploy to GitHub Pages, Vercel, Netlify, or any static host.

---

© Tien-Dat Nguyen

[Deployed to GitHub Pages using GitHub Actions]
