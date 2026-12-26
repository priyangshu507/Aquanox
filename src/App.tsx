/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { seedAquanoxProducts } from "./seedProducts";

export default function App() {
  return (
    <main className="h-screen w-screen overflow-hidden bg-[#1b211b]">
      <iframe
        src="/assets/aistudio/aquanox-mobile-preview_45dec29d.html"
        title="Aquanox Mobile Preview"
        className="block h-full w-full border-0"
      />

      <button
        type="button"
        onClick={async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          btn.textContent = "Seeding...";
          try {
            const count = await seedAquanoxProducts();
            btn.textContent = `Done (${count} products)`;
          } catch (err) {
            console.error(err);
            btn.textContent = "Error (check console)";
            btn.disabled = false;
          }
        }}
        style={{
          position: "fixed",
          bottom: 16,
          right: 16,
          zIndex: 9999,
          padding: "10px 14px",
          background: "#0284c7",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        Seed 54 Products
      </button>
    </main>
  );
}
