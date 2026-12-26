import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

// Extract the pure helper functions straight from the patched bundle so we test the REAL code
const bundle = fs.readFileSync(".playwright-cli/check_bundle.mjs", "utf8");
const start = bundle.indexOf("function _aqxIsSafeImageUrl(");
const end = bundle.indexOf("function _aqxCompressImageFile(");
assert.ok(start !== -1 && end > start, "Pure helpers block must exist in bundle");
const ctx = vm.createContext({ URL, Map, Set, Array, Object, Number, Boolean, String, Math });
vm.runInContext(bundle.slice(start, end), ctx);

test("_aqxIsSafeImageUrl accepts valid relative, https, and base64 image URLs and rejects unsafe schemes", () => {
  assert.equal(ctx._aqxIsSafeImageUrl("/assets/products/ro_faucet.jpg"), true);
  assert.equal(ctx._aqxIsSafeImageUrl("https://example.com/img.png"), true);
  assert.equal(ctx._aqxIsSafeImageUrl("data:image/jpeg;base64,/9j/4AAQ"), true);
  assert.equal(ctx._aqxIsSafeImageUrl("javascript:alert(1)"), false);
  assert.equal(ctx._aqxIsSafeImageUrl("//evil.com/x.png"), false);
  assert.equal(ctx._aqxIsSafeImageUrl("data:image/svg+xml,<svg></svg>"), false);
  assert.equal(ctx._aqxIsSafeImageUrl(""), false);
});

test("_aqxNormalizeStock keeps inStock and stockQty synchronized", () => {
  assert.deepEqual({ ...ctx._aqxNormalizeStock(false, 38, 38) }, { inStock: false, stockQty: 0 });
  assert.deepEqual({ ...ctx._aqxNormalizeStock(true, 0, 25) }, { inStock: true, stockQty: 25 });
  assert.deepEqual({ ...ctx._aqxNormalizeStock(true, 12, 25) }, { inStock: true, stockQty: 12 });
  assert.deepEqual({ ...ctx._aqxNormalizeStock(true, 0, 0) }, { inStock: true, stockQty: 10 });
});

test("_aqxHydrateProducts replaces legacy SVG data URIs while preserving admin edits", () => {
  const defaults = [
    { id: "p1", name: "A", image: "/assets/a.jpg", imagePosition: "50% 50%", imageScale: 1, inStock: true, stockQty: 10 },
    { id: "p2", name: "B", image: "/assets/b.jpg", imagePosition: "50% 50%", imageScale: 1, inStock: true, stockQty: 5 },
  ];
  const saved = [
    { id: "p1", name: "Custom A", image: "data:image/svg+xml;utf8,<svg/>", inStock: false, stockQty: 0 },
  ];
  const out = ctx._aqxHydrateProducts(saved, defaults);
  assert.equal(out.length, 2);
  assert.equal(out[0].name, "Custom A");
  assert.equal(out[0].inStock, false);
  assert.equal(out[0].stockQty, 0);
  assert.equal(out[0].image, "/assets/a.jpg");
  assert.equal(out[1].id, "p2");
});

test("_aqxFilterCatalog filters by category, stock status, and query", () => {
  const items = [
    { id: "1", name: "AeroPure RO", sku: "AQX-RO-101", category: "purifiers", categoryLabel: "Purifiers", inStock: true },
    { id: "2", name: "Spun Filter", sku: "AQX-FL-401", category: "filters", categoryLabel: "Filters", inStock: false },
    { id: "3", name: "RO Faucet", sku: "AQX-SP-501", category: "spares", categoryLabel: "Spares", inStock: true },
  ];
  assert.equal(ctx._aqxFilterCatalog(items, { category: "all", stock: "all", query: "" }).length, 3);
  assert.equal(ctx._aqxFilterCatalog(items, { category: "filters", stock: "all", query: "" }).length, 1);
  assert.equal(ctx._aqxFilterCatalog(items, { category: "all", stock: "out", query: "" })[0].sku, "AQX-FL-401");
  assert.equal(ctx._aqxFilterCatalog(items, { category: "all", stock: "in", query: "faucet" })[0].id, "3");
});

test("_aqxValidateProductDraft catches invalid fields and accepts valid drafts", () => {
  const valid = { name: "RO Filter", sku: "AQX-1", mrp: "500", retailPrice: "400", wholesalePrice: "250", moq: "5", stockQty: "10", image: "/assets/a.jpg" };
  assert.equal(ctx._aqxValidateProductDraft(valid), null);
  assert.ok(ctx._aqxValidateProductDraft({ ...valid, name: "" }));
  assert.ok(ctx._aqxValidateProductDraft({ ...valid, retailPrice: "0" }));
  assert.ok(ctx._aqxValidateProductDraft({ ...valid, stockQty: "-2" }));
  assert.ok(ctx._aqxValidateProductDraft({ ...valid, image: "javascript:bad()" }));
});

test("_aqxUniqueGallery deduplicates images across catalog", () => {
  const list = [
    { name: "Aquanox Item 1", image: "/assets/products/a.jpg" },
    { name: "Aquanox Item 2", image: "/assets/products/a.jpg" },
    { name: "Aquanox Item 3", image: "/assets/products/b.jpg" },
  ];
  const g = ctx._aqxUniqueGallery(list);
  assert.equal(g.length, 2);
  assert.equal(g[0].label, "Item 1");
  assert.equal(g[1].fit, "contain");
});
