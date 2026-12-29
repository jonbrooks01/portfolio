// Writes each page as finished HTML, so it can be read before (or without) JavaScript.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { notFound, pages, profile, render, site } from "../.ssr/entry-server.js";

const template = await readFile("build/index.html", "utf8");
const escape = (text) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function head(path, { title, description }) {
  const tags = [`<title>${escape(title)}</title>`, `<meta name="description" content="${escape(description)}" />`];
  if (!path) return [...tags, '<meta name="robots" content="noindex" />'].join("\n    ");
  tags.push(
    `<link rel="canonical" href="${site}${path}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${site}${path}" />`,
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:image" content="${site}/images/share.png" />`,
    `<meta property="og:image:alt" content="Jonathan Brooks, software developer" />`,
    `<meta name="twitter:card" content="summary_large_image" />`
  );
  if (path === "/") {
    const person = { "@context": "https://schema.org", "@type": "Person", name: profile.name, url: `${site}/`, sameAs: profile.links.map((l) => l.url), alumniOf: "Western Governors University" };
    tags.push(`<script type="application/ld+json">${JSON.stringify(person)}</script>`);
  }
  return tags.join("\n    ");
}

async function write(file, path, page) {
  const html = template.replace("<!--head-->", () => head(path, page)).replace("<!--app-->", () => render(path ?? "/404/"));
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

for (const [path, page] of Object.entries(pages)) await write(`build${path}index.html`, path, page);
await write("build/404.html", null, notFound);
await writeFile(
  "build/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...Object.keys(pages), "/demos/debt-tracker/"].map((p) => `  <url><loc>${site}${p}</loc></url>`).join("\n")}\n</urlset>\n`
);
await rm(".ssr", { recursive: true });
console.log(`Wrote ${Object.keys(pages).length} pages and 404.html`);
