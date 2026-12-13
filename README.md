# Hours of Work

**A private, browser-based price calculator that turns any purchase into hours of work.**

Enter your take-home pay once, add a price, and Hours of Work shows the cost as hours, workdays, work weeks, months or years. It uses a visual grid and a live glass-style display to make the result easy to understand and share.

![Hours of Work](img/og.png)

## Features

- Calculates an hourly rate from pay by hour, day, week, month or year
- Supports custom weekly hours and an optional number of workdays per week
- Works with currencies supported by the browser
- Saves pay details only in browser local storage
- Generates shareable links containing the item, price and currency, never pay
- Creates a 1080 x 1350 image of the result for social sharing
- Includes light and dark themes with reduced-motion support
- Runs entirely in the browser with no accounts, servers or tracking

## Try it

Open [`index.html`](index.html) directly in a browser.

For a better local development experience, serve the folder with any static HTTP server:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## How it works

Hourly rate is calculated from the selected pay period and work schedule:

```text
hourly rate = pay / paid hours in the pay period
```

The calculation assumes 52 paid weeks in a year. The default schedule is 40 hours across five workdays per week.

```text
hours of work = item price / hourly rate
```

Each square in the result grid represents a unit of work that scales with the purchase size. Share links do not exchange currencies automatically; when a recipient uses another currency, the app asks them to enter the price in their own currency.

## Privacy

Pay details are stored in `localStorage` on the current device. They are not sent to a server. A shared URL includes the optional item name, the price, its currency and the sharer's hours (`h`), never the pay:

```text
?item=New%20phone&price=1199&cur=USD&h=41.567
```

Opened with no pay saved, the page shows the sharer's hours; with pay saved, the visitor's own hours with a comparison. Anyone with the price and the hours can work out the sharer's hourly rate; the page says so in its questions. Older links without `h` still work and show the price only.

## Development

This project has no build step and no package dependencies.

| File | Purpose |
|---|---|
| [`index.html`](index.html) | Page structure and content |
| [`app.js`](app.js) | Browser interactions, storage, sharing and result rendering |
| [`calc.js`](calc.js) | Hourly-rate, duration and grid calculations |
| [`calc.test.js`](calc.test.js) | Calculation tests |
| [`style.css`](style.css) | Layout and component styles |
| [`tokens.css`](tokens.css) | Primitive and semantic design tokens |
| [`glass-live.js`](glass-live.js) | Animated glass hero with a still-image fallback |
| [`img/`](img/) | Light and dark artwork and social preview images |
| [`render/`](render/) | Rendering tools for artwork and product images |

## Tests

Run the calculation tests with Node.js:

```powershell
node --test
```

## Deployment

Deploy the repository as a static site. No build command is required.

- **GitHub Pages:** Enable Pages in the repository settings and deploy from the main branch.
- **Cloudflare Pages or Netlify:** Create a project and upload or connect this folder.
- **Other hosts:** Upload the project files as-is.

For social previews on a custom domain, replace the relative Open Graph image path in [`index.html`](index.html) with the site's absolute image URL.

## Contributing

Contributions are welcome. Keep changes focused, avoid new dependencies, and run `node --test` before submitting a pull request.

For larger interface or product changes, align with the goals in [`PRODUCT.md`](PRODUCT.md).

## License

Hours of Work is licensed under the [MIT License](LICENSE).
