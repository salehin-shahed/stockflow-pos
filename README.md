# StockFlow — Small Shop Inventory & Point of Sale

**Live demo:** https://salehin-shahed.github.io/stockflow-pos/
**Repo:** https://github.com/salehin-shahed/stockflow-pos

A complete, free, browser-based inventory and till system for a small shop.
No server, no sign-up, no build step — open it and start selling. Everything
is saved in the browser on the device you use.

## What it does

- **18 demo products** across Home, Clothing, Grocery, Electronics and Beauty,
  each with SKU, selling price, cost price, stock and a reorder level.
- **Live shop numbers** — retail stock value, potential profit in stock,
  units on shelves, items needing reorder, and today's sales.
- **Shop health score** based on how many lines are safely in stock.
- **Search, filter and sort** by name/SKU/category, category, stock level
  (in stock / low / out), price, stock, margin or shelf value.
- **A real till** — add products, change quantities (never beyond stock),
  apply discount and tax percentages, see the profit on the sale, choose
  Card / Cash / Bank transfer, and complete the sale. Stock drops instantly.
- **Receipts** — every sale produces a receipt you can copy or print.
- **Reorder alerts** for anything at or below its reorder level, with
  one-tap restock (+10).
- **Add, edit and delete products**, with validation (including a warning if
  cost is above selling price).
- **7-day sales chart** drawn on canvas, plus a recent-sales history.
- **CSV export** of the full inventory and of all sales.
- **Saved automatically** in `localStorage`, with a one-click reset back to
  the demo data. Fully responsive — works on a phone at the counter.

## Tech

Pure HTML, CSS and JavaScript. No framework, no dependencies, no network
calls, no external images. The chart is hand-drawn on a `<canvas>`.

```
index.html      page structure
css/style.css   styling (responsive, print-friendly receipt)
js/data.js      demo products + seeded past sales
js/app.js       state, rendering, till, chart, CSV export
```

## Run it locally

Open `index.html` in any modern browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Why it exists

Built by [Salehin Shahed](https://github.com/salehin-shahed), Founder & CEO of
FlowCraft Agency, as part of a one-project-a-day series. StockFlow doubles as
a portfolio demo and a lead magnet: it shows a small shop exactly the kind of
tool FlowCraft can build for them — their products, their branding, their till.
