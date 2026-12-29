# Jonathan Brooks: Portfolio

Live site: https://jonathan-brooks-portfolio.netlify.app/

Built with React and Vite. Every page is written out as finished HTML at build time, so it loads fast and can be read without JavaScript. No trackers, no outside requests. Built with help from Claude, an AI assistant.

## Update the content

- Intro, projects, skills, and experience: `src/data/portfolio.js`
- Project write-ups: `src/pages/CaseStudies.jsx`

## Run it

Needs Node 22.

```
npm install
npm run dev
```

## Check it

```
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The browser tests check every page in both themes for errors and accessibility issues (axe, WCAG 2.2 AA rules), and try the demos. GitHub runs all of this on every pull request.

## The delivery demo

`src/lib/router.js` is a JavaScript port of the routing code in [Package-Delivery](https://github.com/jonbrooks01/Package-Delivery). `src/lib/router.test.js` compares it with the Python program's results. To refresh the data from a copy of that repo (needs numpy and scipy):

```
python3 scripts/export_route.py path/to/Package-Delivery src/data/route.json
```

## The debt tracker demo

`public/demos/debt-tracker/` is a small standalone app. All of its people, lenders, stores, and amounts are made up in `data.js`, and changes are kept in memory until the page reloads.

## Hosting

`netlify.toml` sets the build command, the security headers, and the redirect from the old `/about` page.
