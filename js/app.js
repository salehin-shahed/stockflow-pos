(function () {
  "use strict";

  var STORAGE_KEY = "stockflow-v1";
  var state = loadState();
  var cart = {}; /* productId -> qty */

  var els = {};
  [
    "healthScore", "healthNote", "statRetail", "statUnits", "statProfit", "statMargin",
    "statLow", "statOut", "statToday", "statTodayCount", "resultCount", "searchInput",
    "categoryFilter", "stockFilter", "sortSelect", "productGrid", "emptyState",
    "cartItems", "cartEmpty", "discountInput", "taxInput", "paymentSelect",
    "cartSubtotal", "cartDiscount", "cartTax", "cartTotal", "cartProfit",
    "checkoutBtn", "checkoutMsg", "clearCartBtn", "alertList", "salesChart",
    "chartSummary", "salesList", "addProductBtn", "exportInventoryBtn",
    "exportSalesBtn", "resetBtn", "productModal", "productForm", "modalTitle",
    "closeModalBtn", "fieldId", "fieldName", "fieldCategory", "fieldSku",
    "fieldPrice", "fieldCost", "fieldStock", "fieldReorder", "formMsg",
    "receiptModal", "receiptText", "closeReceiptBtn", "copyReceiptBtn",
    "printReceiptBtn", "receiptMsg"
  ].forEach(function (id) { els[id] = document.getElementById(id); });

  function round2(n) { return Math.round(n * 100) / 100; }
  function money(n) {
    return "£" + Number(n).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function moneyShort(n) {
    return "£" + Math.round(n).toLocaleString("en-GB");
  }
  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function initials(name) {
    return name.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2)
      .map(function (w) { return w[0].toUpperCase(); }).join("") || "SF";
  }
  var palette = ["#0f766e", "#b45309", "#1d4ed8", "#be185d", "#6d28d9", "#15803d", "#c2410c", "#0369a1"];
  function colourFor(text) {
    var hash = 0;
    for (var i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    return palette[hash % palette.length];
  }
  function marginPct(p) { return p.price > 0 ? ((p.price - p.cost) / p.price) * 100 : 0; }
  function stockState(p) {
    if (p.stock <= 0) return "out";
    if (p.stock <= p.reorder) return "low";
    return "in";
  }
  function productById(id) {
    return state.products.find(function (p) { return p.id === id; }) || null;
  }

  function seedState() {
    return {
      products: JSON.parse(JSON.stringify(window.STOCKFLOW_SEED_PRODUCTS)),
      sales: window.stockflowSeedSales(),
      nextSale: 1015
    };
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.sales)) return parsed;
      }
    } catch (err) { /* fall through to seed */ }
    return seedState();
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (err) { /* storage full/blocked: app still works in memory */ }
  }

  /* ---------- rendering ---------- */

  function renderStats() {
    var retail = 0, costValue = 0, units = 0, low = 0, out = 0;
    state.products.forEach(function (p) {
      retail += p.price * p.stock;
      costValue += p.cost * p.stock;
      units += p.stock;
      if (stockState(p) === "low") low++;
      if (stockState(p) === "out") out++;
    });
    var today = new Date().toDateString();
    var todaySales = state.sales.filter(function (s) { return new Date(s.at).toDateString() === today; });
    var todayTotal = todaySales.reduce(function (sum, s) { return sum + s.total; }, 0);

    els.statRetail.textContent = moneyShort(retail);
    els.statUnits.textContent = units.toLocaleString("en-GB") + " units on shelves · " + state.products.length + " products";
    els.statProfit.textContent = moneyShort(retail - costValue);
    els.statMargin.textContent = (retail > 0 ? Math.round(((retail - costValue) / retail) * 100) : 0) + "% of retail value is profit";
    els.statLow.textContent = String(low + out);
    els.statOut.textContent = out + " out of stock · " + low + " running low";
    els.statToday.textContent = money(todayTotal);
    els.statTodayCount.textContent = todaySales.length + (todaySales.length === 1 ? " sale" : " sales") + " so far today";

    var healthy = state.products.filter(function (p) { return stockState(p) === "in"; }).length;
    var score = state.products.length ? Math.round((healthy / state.products.length) * 100) : 100;
    els.healthScore.textContent = score + "%";
    els.healthNote.textContent = score >= 80
      ? "Shelves look healthy. Keep an eye on the reorder list."
      : score >= 55
        ? "A few lines need reordering soon — check the alerts below."
        : "Several lines are low or out. Reorder today to protect sales.";
  }

  function renderCategoryOptions() {
    var current = els.categoryFilter.value;
    var categories = [];
    state.products.forEach(function (p) {
      if (categories.indexOf(p.category) === -1) categories.push(p.category);
    });
    categories.sort();
    els.categoryFilter.innerHTML = '<option value="all">All categories</option>' +
      categories.map(function (c) {
        return '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + "</option>";
      }).join("");
    els.categoryFilter.value = categories.indexOf(current) !== -1 ? current : "all";
  }

  function visibleProducts() {
    var query = els.searchInput.value.trim().toLowerCase();
    var category = els.categoryFilter.value;
    var stock = els.stockFilter.value;
    var list = state.products.filter(function (p) {
      if (category !== "all" && p.category !== category) return false;
      if (stock !== "all" && stockState(p) !== stock) return false;
      if (query) {
        var hay = (p.name + " " + p.sku + " " + p.category).toLowerCase();
        if (hay.indexOf(query) === -1) return false;
      }
      return true;
    });
    var sort = els.sortSelect.value;
    list.sort(function (a, b) {
      if (sort === "price-desc") return b.price - a.price;
      if (sort === "price-asc") return a.price - b.price;
      if (sort === "stock-asc") return a.stock - b.stock;
      if (sort === "margin-desc") return marginPct(b) - marginPct(a);
      if (sort === "value-desc") return b.price * b.stock - a.price * a.stock;
      return a.name.localeCompare(b.name);
    });
    return list;
  }

  function renderProducts() {
    var list = visibleProducts();
    els.resultCount.textContent = "Showing " + list.length + " of " + state.products.length + " products";
    els.emptyState.hidden = list.length !== 0;
    els.productGrid.innerHTML = list.map(function (p) {
      var stateName = stockState(p);
      var badge = stateName === "out"
        ? '<span class="badge out">Out of stock</span>'
        : stateName === "low"
          ? '<span class="badge low">Low — ' + p.stock + " left</span>"
          : '<span class="badge in">' + p.stock + " in stock</span>";
      var inCart = cart[p.id] || 0;
      return '<article class="card">' +
        '<div class="card-top"><span class="avatar" style="background:' + colourFor(p.category + p.name) + '">' + escapeHtml(initials(p.name)) + "</span>" +
        "<div><h3>" + escapeHtml(p.name) + "</h3><small>" + escapeHtml(p.category) + " · " + escapeHtml(p.sku) + "</small></div></div>" +
        '<div class="card-meta">' + badge + '<span class="margin">' + Math.round(marginPct(p)) + "% margin</span></div>" +
        '<p class="price">' + money(p.price) + ' <small>cost ' + money(p.cost) + " · shelf value " + moneyShort(p.price * p.stock) + "</small></p>" +
        '<div class="card-actions">' +
          '<button class="btn primary small" type="button" data-action="add" data-id="' + p.id + '"' + (p.stock <= inCart ? " disabled" : "") + ">Add to till" + (inCart ? " (" + inCart + ")" : "") + "</button>" +
          '<button class="btn ghost small" type="button" data-action="restock" data-id="' + p.id + '">Restock +10</button>' +
          '<button class="btn ghost small" type="button" data-action="edit" data-id="' + p.id + '">Edit</button>' +
          '<button class="btn ghost small danger" type="button" data-action="delete" data-id="' + p.id + '">Delete</button>' +
        "</div></article>";
    }).join("");
  }

  function cartLines() {
    return Object.keys(cart).map(function (id) {
      var p = productById(id);
      return p ? { product: p, qty: Math.min(cart[id], p.stock) } : null;
    }).filter(function (l) { return l && l.qty > 0; });
  }

  function cartTotals() {
    var lines = cartLines();
    var subtotal = lines.reduce(function (s, l) { return s + l.product.price * l.qty; }, 0);
    var costTotal = lines.reduce(function (s, l) { return s + l.product.cost * l.qty; }, 0);
    var discountPct = clamp(parseFloat(els.discountInput.value) || 0, 0, 90);
    var taxPct = clamp(parseFloat(els.taxInput.value) || 0, 0, 40);
    var discount = subtotal * discountPct / 100;
    var tax = (subtotal - discount) * taxPct / 100;
    var total = subtotal - discount + tax;
    return {
      lines: lines, subtotal: round2(subtotal), discount: round2(discount),
      tax: round2(tax), total: round2(total),
      profit: round2(subtotal - discount - costTotal)
    };
  }
  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  function renderCart() {
    var totals = cartTotals();
    els.cartEmpty.hidden = totals.lines.length !== 0;
    els.cartItems.innerHTML = totals.lines.map(function (l) {
      return '<div class="cart-row"><div><strong>' + escapeHtml(l.product.name) + "</strong>" +
        "<small>" + money(l.product.price) + " each · " + l.product.stock + " in stock</small></div>" +
        '<div class="qty"><button type="button" data-cart="dec" data-id="' + l.product.id + '" aria-label="Decrease quantity">−</button>' +
        "<span>" + l.qty + "</span>" +
        '<button type="button" data-cart="inc" data-id="' + l.product.id + '" aria-label="Increase quantity"' + (l.qty >= l.product.stock ? " disabled" : "") + ">+</button></div>" +
        "<strong>" + money(l.product.price * l.qty) + "</strong></div>";
    }).join("");
    els.cartSubtotal.textContent = money(totals.subtotal);
    els.cartDiscount.textContent = "−" + money(totals.discount);
    els.cartTax.textContent = money(totals.tax);
    els.cartTotal.textContent = money(totals.total);
    els.cartProfit.textContent = money(totals.profit);
    els.checkoutBtn.disabled = totals.lines.length === 0;
  }

  function renderAlerts() {
    var alerts = state.products
      .filter(function (p) { return stockState(p) !== "in"; })
      .sort(function (a, b) { return a.stock - b.stock; });
    els.alertList.innerHTML = alerts.length
      ? alerts.map(function (p) {
          return '<div class="alert-row"><div><strong>' + escapeHtml(p.name) + "</strong>" +
            "<small>" + (p.stock === 0 ? "Out of stock" : p.stock + " left") + " · reorder at " + p.reorder + "</small></div>" +
            '<button class="btn ghost small" type="button" data-action="restock" data-id="' + p.id + '">Restock +10</button></div>';
        }).join("")
      : '<p class="empty">Nothing to reorder. Every line is above its reorder level.</p>';
  }

  function lastSevenDays() {
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date();
      d.setDate(d.getDate() - i);
      days.push({ date: d, key: d.toDateString(), total: 0, count: 0 });
    }
    state.sales.forEach(function (s) {
      var key = new Date(s.at).toDateString();
      var day = days.find(function (d) { return d.key === key; });
      if (day) { day.total += s.total; day.count++; }
    });
    return days;
  }

  function renderChart() {
    var days = lastSevenDays();
    var weekTotal = days.reduce(function (s, d) { return s + d.total; }, 0);
    var weekCount = days.reduce(function (s, d) { return s + d.count; }, 0);
    els.chartSummary.textContent = money(weekTotal) + " across " + weekCount + " sales in the last 7 days.";

    var canvas = els.salesChart;
    var ctx = canvas.getContext("2d");
    var width = canvas.width, height = canvas.height;
    ctx.clearRect(0, 0, width, height);
    var max = Math.max.apply(null, days.map(function (d) { return d.total; }).concat([10]));
    var pad = 34, chartH = height - pad - 28, chartW = width - pad * 2;
    var barW = chartW / days.length;

    ctx.strokeStyle = "#e2e8f0";
    ctx.fillStyle = "#64748b";
    ctx.font = "12px system-ui, sans-serif";
    ctx.textAlign = "center";
    for (var g = 0; g <= 4; g++) {
      var y = 14 + chartH - (chartH * g / 4);
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(width - pad, y); ctx.stroke();
      ctx.textAlign = "right";
      ctx.fillText("£" + Math.round(max * g / 4), pad - 6, y + 4);
      ctx.textAlign = "center";
    }
    days.forEach(function (day, i) {
      var h = chartH * day.total / max;
      var x = pad + i * barW + barW * 0.18;
      var w = barW * 0.64;
      var yTop = 14 + chartH - h;
      ctx.fillStyle = i === days.length - 1 ? "#0f766e" : "#99d5cd";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, yTop, w, Math.max(h, 2), 6); else ctx.rect(x, yTop, w, Math.max(h, 2));
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.fillText(moneyShort(day.total), x + w / 2, yTop - 6);
      ctx.fillStyle = "#64748b";
      ctx.font = "12px system-ui, sans-serif";
      var label = day.date.toLocaleDateString("en-GB", { weekday: "short" });
      ctx.fillText(i === days.length - 1 ? "Today" : label, x + w / 2, height - 8);
    });
  }

  function renderSales() {
    var recent = state.sales.slice().sort(function (a, b) { return new Date(b.at) - new Date(a.at); }).slice(0, 10);
    els.salesList.innerHTML = recent.length
      ? recent.map(function (s) {
          var when = new Date(s.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
          var items = s.lines.map(function (l) { return l.qty + " × " + l.name; }).join(", ");
          return '<div class="sale-row"><div><strong>' + escapeHtml(s.id) + " · " + money(s.total) + "</strong>" +
            "<small>" + escapeHtml(when) + " · " + escapeHtml(s.payment) + " · profit " + money(s.profit) + "</small>" +
            "<small>" + escapeHtml(items) + "</small></div></div>";
        }).join("")
      : '<p class="empty">No sales yet. Complete one at the till.</p>';
  }

  function renderAll() {
    renderCategoryOptions();
    renderStats();
    renderProducts();
    renderCart();
    renderAlerts();
    renderChart();
    renderSales();
  }

  /* ---------- actions ---------- */

  function addToCart(id) {
    var p = productById(id);
    if (!p || p.stock <= 0) return;
    cart[id] = Math.min((cart[id] || 0) + 1, p.stock);
    els.checkoutMsg.textContent = "";
    renderProducts();
    renderCart();
  }

  function checkout() {
    var totals = cartTotals();
    if (!totals.lines.length) return;
    var sale = {
      id: "S-" + state.nextSale++,
      at: new Date().toISOString(),
      lines: totals.lines.map(function (l) {
        return { productId: l.product.id, name: l.product.name, qty: l.qty, price: l.product.price, cost: l.product.cost };
      }),
      subtotal: totals.subtotal,
      discount: totals.discount,
      tax: totals.tax,
      total: totals.total,
      profit: totals.profit,
      payment: els.paymentSelect.value
    };
    totals.lines.forEach(function (l) { l.product.stock -= l.qty; });
    state.sales.push(sale);
    cart = {};
    els.discountInput.value = "0";
    saveState();
    renderAll();
    els.checkoutMsg.textContent = "Sale " + sale.id + " complete — " + money(sale.total) + " by " + sale.payment + ". Stock updated.";
    showReceipt(sale);
  }

  function receiptText(sale) {
    var lines = [
      "STOCKFLOW — DEMO SHOP",
      "Receipt " + sale.id,
      new Date(sale.at).toLocaleString("en-GB"),
      "--------------------------------"
    ];
    sale.lines.forEach(function (l) {
      lines.push(l.qty + " x " + l.name);
      lines.push("    " + money(l.price) + " each = " + money(l.price * l.qty));
    });
    lines.push("--------------------------------");
    lines.push("Subtotal:  " + money(sale.subtotal));
    if (sale.discount) lines.push("Discount: -" + money(sale.discount));
    if (sale.tax) lines.push("Tax:       " + money(sale.tax));
    lines.push("TOTAL:     " + money(sale.total) + " (" + sale.payment + ")");
    lines.push("Thank you for shopping with us.");
    return lines.join("\n");
  }

  function showReceipt(sale) {
    els.receiptText.textContent = receiptText(sale);
    els.receiptMsg.textContent = "";
    els.receiptModal.hidden = false;
  }

  function openProductModal(product) {
    els.modalTitle.textContent = product ? "Edit product" : "Add product";
    els.fieldId.value = product ? product.id : "";
    els.fieldName.value = product ? product.name : "";
    els.fieldCategory.value = product ? product.category : "";
    els.fieldSku.value = product ? product.sku : "";
    els.fieldPrice.value = product ? product.price : "";
    els.fieldCost.value = product ? product.cost : "";
    els.fieldStock.value = product ? product.stock : "";
    els.fieldReorder.value = product ? product.reorder : "5";
    els.formMsg.textContent = "";
    els.productModal.hidden = false;
    els.fieldName.focus();
  }

  function saveProduct(event) {
    event.preventDefault();
    var name = els.fieldName.value.trim();
    var category = els.fieldCategory.value.trim();
    var price = parseFloat(els.fieldPrice.value);
    var cost = parseFloat(els.fieldCost.value);
    var stock = parseInt(els.fieldStock.value, 10);
    var reorder = parseInt(els.fieldReorder.value, 10);
    if (!name || !category || !(price > 0) || !(cost >= 0) || !(stock >= 0) || !(reorder >= 0)) {
      els.formMsg.textContent = "Please complete every field with sensible numbers.";
      return;
    }
    if (cost > price) {
      els.formMsg.textContent = "Cost is higher than the selling price — you would lose money on every sale. Check the numbers.";
      return;
    }
    var id = els.fieldId.value;
    var sku = els.fieldSku.value.trim().toUpperCase() ||
      (category.slice(0, 3).toUpperCase() + "-" + name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() + "-" + Math.floor(100 + Math.random() * 900));
    if (id) {
      var existing = productById(id);
      if (existing) Object.assign(existing, { name: name, category: category, sku: sku, price: round2(price), cost: round2(cost), stock: stock, reorder: reorder });
    } else {
      state.products.push({ id: "p" + Date.now().toString(36), name: name, category: category, sku: sku, price: round2(price), cost: round2(cost), stock: stock, reorder: reorder });
    }
    saveState();
    els.productModal.hidden = true;
    renderAll();
  }

  function downloadCsv(filename, rows) {
    var csv = rows.map(function (row) {
      return row.map(function (cell) {
        var text = String(cell == null ? "" : cell);
        return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
      }).join(",");
    }).join("\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  /* ---------- events ---------- */

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-action]");
    if (button) {
      var product = productById(button.getAttribute("data-id"));
      if (!product) return;
      var action = button.getAttribute("data-action");
      if (action === "add") addToCart(product.id);
      if (action === "restock") { product.stock += 10; saveState(); renderAll(); }
      if (action === "edit") openProductModal(product);
      if (action === "delete") {
        if (window.confirm('Delete "' + product.name + '" from StockFlow? Past sales stay in the history.')) {
          state.products = state.products.filter(function (p) { return p.id !== product.id; });
          delete cart[product.id];
          saveState();
          renderAll();
        }
      }
      return;
    }
    var cartButton = event.target.closest("[data-cart]");
    if (cartButton) {
      var id = cartButton.getAttribute("data-id");
      var item = productById(id);
      if (!item) return;
      if (cartButton.getAttribute("data-cart") === "inc") cart[id] = Math.min((cart[id] || 0) + 1, item.stock);
      else {
        cart[id] = (cart[id] || 0) - 1;
        if (cart[id] <= 0) delete cart[id];
      }
      renderProducts();
      renderCart();
    }
  });

  ["searchInput", "categoryFilter", "stockFilter", "sortSelect"].forEach(function (id) {
    els[id].addEventListener("input", renderProducts);
    els[id].addEventListener("change", renderProducts);
  });
  ["discountInput", "taxInput"].forEach(function (id) {
    els[id].addEventListener("input", renderCart);
  });
  els.clearCartBtn.addEventListener("click", function () { cart = {}; renderProducts(); renderCart(); });
  els.checkoutBtn.addEventListener("click", checkout);
  els.addProductBtn.addEventListener("click", function () { openProductModal(null); });
  els.closeModalBtn.addEventListener("click", function () { els.productModal.hidden = true; });
  els.productForm.addEventListener("submit", saveProduct);
  els.closeReceiptBtn.addEventListener("click", function () { els.receiptModal.hidden = true; });
  els.copyReceiptBtn.addEventListener("click", function () {
    var text = els.receiptText.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { els.receiptMsg.textContent = "Receipt copied — paste it anywhere."; },
        function () { els.receiptMsg.textContent = "Copy was blocked by the browser. Select the receipt text and copy it manually."; }
      );
    } else {
      els.receiptMsg.textContent = "Copy is not available here. Select the receipt text and copy it manually.";
    }
  });
  els.printReceiptBtn.addEventListener("click", function () { window.print(); });
  els.exportInventoryBtn.addEventListener("click", function () {
    var rows = [["Name", "SKU", "Category", "Price", "Cost", "Stock", "Reorder level", "Shelf value"]];
    state.products.forEach(function (p) {
      rows.push([p.name, p.sku, p.category, p.price.toFixed(2), p.cost.toFixed(2), p.stock, p.reorder, (p.price * p.stock).toFixed(2)]);
    });
    downloadCsv("stockflow-inventory.csv", rows);
  });
  els.exportSalesBtn.addEventListener("click", function () {
    var rows = [["Sale", "Date", "Payment", "Items", "Subtotal", "Discount", "Tax", "Total", "Profit"]];
    state.sales.forEach(function (s) {
      rows.push([s.id, new Date(s.at).toISOString(), s.payment,
        s.lines.map(function (l) { return l.qty + " x " + l.name; }).join("; "),
        s.subtotal.toFixed(2), s.discount.toFixed(2), s.tax.toFixed(2), s.total.toFixed(2), s.profit.toFixed(2)]);
    });
    downloadCsv("stockflow-sales.csv", rows);
  });
  els.resetBtn.addEventListener("click", function () {
    if (window.confirm("Reset StockFlow to the original demo products and sales? Your changes on this device will be cleared.")) {
      state = seedState();
      cart = {};
      saveState();
      renderAll();
      els.checkoutMsg.textContent = "Demo data restored.";
    }
  });
  [els.productModal, els.receiptModal].forEach(function (modal) {
    modal.addEventListener("click", function (event) {
      if (event.target === modal) modal.hidden = true;
    });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") { els.productModal.hidden = true; els.receiptModal.hidden = true; }
  });

  renderAll();
})();
