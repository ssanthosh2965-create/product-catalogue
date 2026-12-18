**Live site:** https://ssanthosh2965-create.github.io/product-catalogue/

# Product Catalogue with Search, Filters and Cart

An interactive shopping page built from a JSON file. All products are made up for practice.

## Features

- 12 products loaded from `products.json` (name, category, price, rating and image URL) and rendered with JavaScript
- Live search by product name
- Category filter and sorting (price low to high, price high to low, rating)
- Search, filter and sort work together
- Clear message when no products match
- Cart with item count and total, quantity buttons (+ and -) and remove buttons
- Cart is saved in `localStorage`, so it is still there after a page refresh
- Every image has alt text, and the layout works on phones (mobile-first)
- Keyboard friendly, with status messages for screen readers

## Files

- `index.html` - page structure
- `style.css` - mobile-first styles, category colours and animations
- `script.js` - rendering, search, filter, sort and cart logic
- `products.json` - the product data

## Published with

GitHub Pages (Settings, Pages, Deploy from branch, `main`, `/ (root)`).
