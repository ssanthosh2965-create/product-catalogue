(function () {
  "use strict";

  var PRODUCTS_URL = "products.json";
  var CART_KEY = "product-catalogue-cart";
  var MAX_QTY = 99;

  var WARNING = "\u26A0 ";
  var RUPEE = "\u20B9";
  var STAR = "\u2605";
  var CROSS = "\u2715";
  var MINUS = "\u2212";

  // Page elements
  var filtersForm = document.getElementById("filters");
  var searchInput = document.getElementById("search");
  var categorySelect = document.getElementById("category");
  var sortSelect = document.getElementById("sort");
  var resetButton = document.getElementById("reset-filters");
  var grid = document.getElementById("product-grid");
  var resultCount = document.getElementById("result-count");
  var loadStatus = document.getElementById("load-status");
  var emptyMessage = document.getElementById("empty-message");
  var cartTitle = document.getElementById("cart-title");
  var cartStatus = document.getElementById("cart-status");
  var cartEmpty = document.getElementById("cart-empty");
  var cartItems = document.getElementById("cart-items");
  var cartSummary = document.getElementById("cart-summary");
  var cartCount = document.getElementById("cart-count");
  var cartTotal = document.getElementById("cart-total");
  var cartBadge = document.getElementById("cart-badge");
  var clearButton = document.getElementById("clear-cart");

  var products = [];
  var cart = []; // [{ id: 1, qty: 2 }]
  var announceToggle = false;

  // ---------- Small helpers ----------
  function money(amount) {
    return RUPEE + Number(amount).toLocaleString("en-IN");
  }

  function makeEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function makeButton(className, text, action, id, label) {
    var button = makeEl("button", className, text);
    button.type = "button";
    button.setAttribute("data-action", action);
    button.setAttribute("data-id", String(id));
    if (label) button.setAttribute("aria-label", label);
    return button;
  }

  function findProduct(id) {
    for (var i = 0; i < products.length; i += 1) {
      if (products[i].id === id) return products[i];
    }
    return null;
  }

  function findCartItem(id) {
    for (var i = 0; i < cart.length; i += 1) {
      if (cart[i].id === id) return cart[i];
    }
    return null;
  }

  function animate(el, className) {
    el.classList.remove(className);
    void el.offsetWidth; // restart the animation
    el.classList.add(className);
  }

  function announce(message) {
    announceToggle = !announceToggle;
    cartStatus.textContent = message + (announceToggle ? "" : "\u00A0");
  }

  // ---------- Cart storage (localStorage) ----------
  function loadCart() {
    try {
      var raw = localStorage.getItem(CART_KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return [];
      var seen = {};
      var clean = [];
      list.forEach(function (item) {
        if (
          item &&
          typeof item.id === "number" &&
          Number.isInteger(item.qty) &&
          item.qty >= 1 &&
          item.qty <= MAX_QTY &&
          !seen[item.id]
        ) {
          seen[item.id] = true;
          clean.push({ id: item.id, qty: item.qty });
        }
      });
      return clean;
    } catch (err) {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (err) {
      // Storage may be blocked; the cart still works for this visit.
    }
  }

  function totals() {
    var count = 0;
    var total = 0;
    cart.forEach(function (item) {
      var product = findProduct(item.id);
      if (!product) return;
      count += item.qty;
      total += product.price * item.qty;
    });
    return { count: count, total: total };
  }

  // ---------- Search, filter and sort (all work together) ----------
  function visibleProducts() {
    var term = searchInput.value.trim().toLowerCase();
    var category = categorySelect.value;

    var list = products.filter(function (product) {
      var matchesCategory = category === "all" || product.category === category;
      var matchesSearch = product.name.toLowerCase().indexOf(term) !== -1;
      return matchesCategory && matchesSearch;
    });

    var mode = sortSelect.value;
    if (mode === "price-asc") {
      list.sort(function (a, b) { return a.price - b.price || a.id - b.id; });
    } else if (mode === "price-desc") {
      list.sort(function (a, b) { return b.price - a.price || a.id - b.id; });
    } else if (mode === "rating") {
      list.sort(function (a, b) { return b.rating - a.rating || a.id - b.id; });
    }
    return list;
  }

  function createCard(product, index) {
    var card = makeEl("li", "product-card");
    card.style.animationDelay = Math.min(index, 11) * 0.04 + "s";

    var imageWrap = makeEl("div", "product-img-wrap");
    var image = makeEl("img", "product-img");
    image.src = product.image;
    image.alt = product.name;
    image.width = 400;
    image.height = 300;
    image.loading = "lazy";
    imageWrap.appendChild(image);
    card.appendChild(imageWrap);

    var body = makeEl("div", "product-body");

    var badge = makeEl("span", "badge", product.category);
    badge.setAttribute("data-category", product.category);
    body.appendChild(badge);

    body.appendChild(makeEl("h3", "product-name", product.name));

    var rating = makeEl("p", "product-rating");
    var star = makeEl("span", "star", STAR);
    star.setAttribute("aria-hidden", "true");
    rating.appendChild(star);
    rating.appendChild(makeEl("span", "", " " + Number(product.rating).toFixed(1)));
    rating.appendChild(makeEl("span", "sr-only", " out of 5 stars"));
    body.appendChild(rating);

    body.appendChild(makeEl("p", "product-price", money(product.price)));

    body.appendChild(
      makeButton("btn add-btn", "Add to cart", "add", product.id, "Add " + product.name + " to cart")
    );

    card.appendChild(body);
    return card;
  }

  function renderProducts() {
    var list = visibleProducts();

    grid.textContent = "";
    list.forEach(function (product, index) {
      grid.appendChild(createCard(product, index));
    });

    resultCount.textContent = "Showing " + list.length + " of " + products.length + " products";

    if (list.length === 0) {
      emptyMessage.textContent =
        WARNING + "No products match your search and filters. Try a different word or click \"Clear filters\".";
      emptyMessage.hidden = false;
    } else {
      emptyMessage.hidden = true;
      emptyMessage.textContent = "";
    }
  }

  // ---------- Cart rendering ----------
  function createCartItem(product, qty) {
    var item = makeEl("li", "cart-item");

    var top = makeEl("div", "cart-item-top");
    var info = makeEl("div");
    info.appendChild(makeEl("p", "cart-item-name", product.name));
    info.appendChild(makeEl("p", "cart-item-price", money(product.price) + " each"));
    top.appendChild(info);
    top.appendChild(
      makeButton("remove-btn", CROSS, "remove", product.id, "Remove " + product.name + " from cart")
    );
    item.appendChild(top);

    var bottom = makeEl("div", "cart-item-bottom");
    var qtyBox = makeEl("div", "qty");
    qtyBox.appendChild(
      makeButton("qty-btn", MINUS, "dec", product.id, "Decrease quantity of " + product.name)
    );
    qtyBox.appendChild(makeEl("span", "qty-num", String(qty)));
    qtyBox.appendChild(
      makeButton("qty-btn", "+", "inc", product.id, "Increase quantity of " + product.name)
    );
    bottom.appendChild(qtyBox);
    bottom.appendChild(makeEl("span", "item-total", money(product.price * qty)));
    item.appendChild(bottom);

    return item;
  }

  function renderCart() {
    cartItems.textContent = "";
    cart.forEach(function (entry) {
      var product = findProduct(entry.id);
      if (product) cartItems.appendChild(createCartItem(product, entry.qty));
    });

    var sums = totals();
    cartBadge.textContent = sums.count;
    cartCount.textContent = sums.count;
    cartTotal.textContent = money(sums.total);
    cartEmpty.hidden = sums.count > 0;
    cartSummary.hidden = sums.count === 0;
  }

  function focusCartControl(id, action) {
    var selector = 'button[data-action="' + action + '"][data-id="' + id + '"]';
    var control = cartItems.querySelector(selector);
    if (control) control.focus();
  }

  function focusCartTitle() {
    cartTitle.setAttribute("tabindex", "-1");
    cartTitle.focus();
  }

  // ---------- Cart actions ----------
  function addToCart(id, button) {
    var product = findProduct(id);
    if (!product) return;

    var entry = findCartItem(id);
    if (entry) {
      if (entry.qty >= MAX_QTY) {
        announce("Maximum quantity reached for " + product.name + ".");
        return;
      }
      entry.qty += 1;
    } else {
      cart.push({ id: id, qty: 1 });
    }

    saveCart();
    renderCart();
    animate(cartBadge, "pop");
    if (button) animate(button, "added");

    var sums = totals();
    announce(product.name + " added to cart. Cart has " + sums.count + " items, total " + money(sums.total) + ".");
  }

  function removeFromCart(id) {
    var product = findProduct(id);
    cart = cart.filter(function (entry) { return entry.id !== id; });
    saveCart();
    renderCart();
    focusCartTitle();
    announce((product ? product.name : "Item") + " removed from cart.");
  }

  function changeQuantity(id, change) {
    var entry = findCartItem(id);
    var product = findProduct(id);
    if (!entry || !product) return;

    var next = entry.qty + change;
    if (next < 1) {
      removeFromCart(id);
      return;
    }
    if (next > MAX_QTY) {
      announce("Maximum quantity reached for " + product.name + ".");
      return;
    }

    entry.qty = next;
    saveCart();
    renderCart();
    focusCartControl(id, change > 0 ? "inc" : "dec");

    var sums = totals();
    announce(product.name + " quantity " + next + ". Cart total " + money(sums.total) + ".");
  }

  function clearCart() {
    cart = [];
    saveCart();
    renderCart();
    focusCartTitle();
    announce("Cart emptied.");
  }

  // ---------- Events ----------
  filtersForm.addEventListener("submit", function (event) {
    event.preventDefault();
  });

  searchInput.addEventListener("input", renderProducts);
  categorySelect.addEventListener("change", renderProducts);
  sortSelect.addEventListener("change", renderProducts);

  resetButton.addEventListener("click", function () {
    searchInput.value = "";
    categorySelect.value = "all";
    sortSelect.value = "default";
    renderProducts();
    searchInput.focus();
  });

  grid.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-action]");
    if (!button || button.getAttribute("data-action") !== "add") return;
    addToCart(Number(button.getAttribute("data-id")), button);
  });

  cartItems.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-action]");
    if (!button) return;
    var id = Number(button.getAttribute("data-id"));
    var action = button.getAttribute("data-action");

    if (action === "inc") changeQuantity(id, 1);
    else if (action === "dec") changeQuantity(id, -1);
    else if (action === "remove") removeFromCart(id);
  });

  clearButton.addEventListener("click", clearCart);

  // ---------- Start ----------
  function fillCategories() {
    var names = [];
    products.forEach(function (product) {
      if (names.indexOf(product.category) === -1) names.push(product.category);
    });
    names.sort();
    names.forEach(function (name) {
      var option = makeEl("option", "", name);
      option.value = name;
      categorySelect.appendChild(option);
    });
  }

  async function init() {
    cart = loadCart();

    loadStatus.textContent = "Loading products...";
    loadStatus.hidden = false;

    try {
      var response = await fetch(PRODUCTS_URL);
      if (!response.ok) throw new Error("HTTP " + response.status);
      var data = await response.json();
      if (!Array.isArray(data)) throw new Error("Bad data");

      products = data.filter(function (product) {
        return (
          product &&
          typeof product.id === "number" &&
          typeof product.name === "string" &&
          typeof product.category === "string" &&
          typeof product.price === "number" &&
          typeof product.rating === "number" &&
          typeof product.image === "string"
        );
      });
    } catch (err) {
      loadStatus.textContent =
        WARNING + "We could not load the products. Please check your internet connection and refresh the page.";
      renderCart();
      return;
    }

    loadStatus.hidden = true;
    loadStatus.textContent = "";

    // Forget saved items whose product no longer exists
    cart = cart.filter(function (entry) { return findProduct(entry.id) !== null; });
    saveCart();

    fillCategories();
    renderProducts();
    renderCart();
  }

  init();
})();
