/* StockFlow demo data — fictional products for a general small shop. */
window.STOCKFLOW_SEED_PRODUCTS = [
  { id: "p01", name: "Organic cotton tote bag", sku: "HOM-TOTE-01", category: "Home", price: 12.5, cost: 5.2, stock: 42, reorder: 10 },
  { id: "p02", name: "Ceramic mug — speckled", sku: "HOM-MUG-02", category: "Home", price: 9.99, cost: 4.1, stock: 8, reorder: 12 },
  { id: "p03", name: "Soy candle — cedar & sage", sku: "HOM-CND-03", category: "Home", price: 16, cost: 6.8, stock: 25, reorder: 8 },
  { id: "p04", name: "Linen cushion cover 45cm", sku: "HOM-CSH-04", category: "Home", price: 18.5, cost: 7.9, stock: 0, reorder: 6 },
  { id: "p05", name: "Women's modest maxi dress", sku: "CLO-DRS-05", category: "Clothing", price: 39.99, cost: 17.5, stock: 18, reorder: 6 },
  { id: "p06", name: "Premium chiffon hijab", sku: "CLO-HJB-06", category: "Clothing", price: 14.99, cost: 5.6, stock: 56, reorder: 15 },
  { id: "p07", name: "Men's cotton panjabi", sku: "CLO-PNJ-07", category: "Clothing", price: 34.5, cost: 15.2, stock: 11, reorder: 6 },
  { id: "p08", name: "Kids' embroidered kurta set", sku: "CLO-KID-08", category: "Clothing", price: 24.99, cost: 10.4, stock: 5, reorder: 8 },
  { id: "p09", name: "Raw honey 340g jar", sku: "GRO-HON-09", category: "Grocery", price: 8.75, cost: 4.3, stock: 30, reorder: 10 },
  { id: "p10", name: "Medjool dates 500g box", sku: "GRO-DAT-10", category: "Grocery", price: 11.99, cost: 6.1, stock: 22, reorder: 8 },
  { id: "p11", name: "Extra virgin olive oil 500ml", sku: "GRO-OIL-11", category: "Grocery", price: 13.5, cost: 7.2, stock: 14, reorder: 6 },
  { id: "p12", name: "Assam loose-leaf tea 250g", sku: "GRO-TEA-12", category: "Grocery", price: 7.99, cost: 3.4, stock: 3, reorder: 10 },
  { id: "p13", name: "Wireless earbuds with case", sku: "ELE-EAR-13", category: "Electronics", price: 29.99, cost: 14.8, stock: 19, reorder: 6 },
  { id: "p14", name: "USB-C fast-charge cable 2m", sku: "ELE-CBL-14", category: "Electronics", price: 9.99, cost: 3.2, stock: 64, reorder: 20 },
  { id: "p15", name: "LED desk lamp — warm white", sku: "ELE-LMP-15", category: "Electronics", price: 21.5, cost: 9.6, stock: 7, reorder: 6 },
  { id: "p16", name: "Natural argan hair oil 100ml", sku: "BEA-OIL-16", category: "Beauty", price: 15.99, cost: 6.4, stock: 27, reorder: 8 },
  { id: "p17", name: "Shea butter body cream 200ml", sku: "BEA-CRM-17", category: "Beauty", price: 12.99, cost: 5.1, stock: 4, reorder: 8 },
  { id: "p18", name: "Bamboo toothbrush — pack of 4", sku: "BEA-TTH-18", category: "Beauty", price: 6.5, cost: 2.3, stock: 48, reorder: 15 }
];

/* Past sales are generated relative to "today" so the 7-day chart is always alive. */
window.stockflowSeedSales = function () {
  var plan = [
    { daysAgo: 6, items: [["p06", 3], ["p09", 2]], payment: "Card" },
    { daysAgo: 6, items: [["p14", 2], ["p13", 1]], payment: "Cash" },
    { daysAgo: 5, items: [["p05", 1], ["p06", 2]], payment: "Card" },
    { daysAgo: 5, items: [["p03", 2]], payment: "Card" },
    { daysAgo: 4, items: [["p10", 2], ["p12", 1]], payment: "Cash" },
    { daysAgo: 4, items: [["p01", 4], ["p02", 2]], payment: "Card" },
    { daysAgo: 3, items: [["p07", 1], ["p18", 2]], payment: "Bank transfer" },
    { daysAgo: 3, items: [["p16", 2], ["p17", 1]], payment: "Card" },
    { daysAgo: 2, items: [["p06", 5], ["p05", 1]], payment: "Card" },
    { daysAgo: 2, items: [["p11", 1], ["p09", 1], ["p10", 1]], payment: "Cash" },
    { daysAgo: 1, items: [["p13", 2]], payment: "Card" },
    { daysAgo: 1, items: [["p03", 1], ["p01", 2]], payment: "Card" },
    { daysAgo: 0, items: [["p06", 2], ["p14", 1]], payment: "Card" },
    { daysAgo: 0, items: [["p09", 3]], payment: "Cash" }
  ];
  var byId = {};
  window.STOCKFLOW_SEED_PRODUCTS.forEach(function (p) { byId[p.id] = p; });
  return plan.map(function (entry, index) {
    var when = new Date();
    when.setDate(when.getDate() - entry.daysAgo);
    when.setHours(10 + (index % 7), 15, 0, 0);
    var lines = entry.items.map(function (pair) {
      var product = byId[pair[0]];
      return { productId: product.id, name: product.name, qty: pair[1], price: product.price, cost: product.cost };
    });
    var subtotal = lines.reduce(function (sum, l) { return sum + l.price * l.qty; }, 0);
    var profit = lines.reduce(function (sum, l) { return sum + (l.price - l.cost) * l.qty; }, 0);
    return {
      id: "S-" + (1001 + index),
      at: when.toISOString(),
      lines: lines,
      subtotal: round2(subtotal),
      discount: 0,
      tax: 0,
      total: round2(subtotal),
      profit: round2(profit),
      payment: entry.payment
    };
  });
  function round2(n) { return Math.round(n * 100) / 100; }
};
