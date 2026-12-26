import fs from "node:fs";

const FILE = "public/assets/aistudio/aquanox-mobile-preview_45dec29d.html";
const html = fs.readFileSync(FILE, "utf8");
const appStart = html.indexOf("var APP=");
const roleStart = html.indexOf("var curRole=");
let appStr = JSON.parse(html.slice(appStart + 8, roleStart).replace(/;\s*$/, ""));

// Clean stylesheet for new Admin Catalog Manager + Edit Modal + Out-of-Stock + object-contain fixes
const extraCss = `<style id="aqx-catalog-css">
.object-contain{object-fit:contain}
.aspect-square{aspect-ratio:1/1}
.z-\\[70\\]{z-index:70}
.max-h-40{max-height:10rem}
.max-h-\\[92vh\\]{max-height:92vh}
.h-16{height:4rem}.w-16{width:4rem}
.h-2\\.5{height:.625rem}.w-2\\.5{width:.625rem}
.opacity-55{opacity:.55}.opacity-50{opacity:.5}
.grayscale-\\[35\\%\\]{filter:grayscale(35%)}
.grayscale-\\[40\\%\\]{filter:grayscale(40%)}
.rounded-t-\\[26px\\]{border-top-left-radius:26px;border-top-right-radius:26px}
.rounded-\\[26px\\]{border-radius:26px}
.bg-\\[\\#FFF8F8\\]{background-color:#FFF8F8}
.bg-\\[\\#DCFCE7\\]{background-color:#DCFCE7}
.bg-\\[\\#FEE2E2\\]{background-color:#FEE2E2}
.bg-\\[\\#F7F3EA\\]{background-color:#F7F3EA}
.bg-\\[\\#FAF7F0\\]{background-color:#FAF7F0}
.bg-\\[\\#18181B\\]\\/75{background-color:rgba(24,24,27,.78)}
.bg-\\[\\#111610\\]\\/80{background-color:rgba(17,22,16,.82)}
.bg-\\[\\#0B0E0B\\]\\/60{background-color:rgba(11,14,11,.62)}
.border-\\[\\#E5E0D5\\]{border-color:#E5E0D5}
.hover\\:bg-\\[\\#DCFCE7\\]:hover{background-color:#DCFCE7}
.hover\\:bg-\\[\\#FEE2E2\\]:hover{background-color:#FEE2E2}
.hover\\:bg-\\[\\#F3EEE2\\]:hover{background-color:#F3EEE2}
.dark .dark\\:bg-\\[\\#162217\\]{background-color:#162217}
.dark .dark\\:bg-\\[\\#19261A\\]{background-color:#19261A}
.dark .dark\\:bg-\\[\\#0F1810\\]{background-color:#0F1810}
.dark .dark\\:bg-\\[\\#132E1B\\]{background-color:#132E1B}
.dark .dark\\:bg-\\[\\#361A1C\\]{background-color:#361A1C}
.dark .dark\\:bg-\\[\\#231415\\]{background-color:#231415}
.dark .dark\\:border-\\[\\#4ADE80\\]{border-color:#4ADE80}
.dark .dark\\:border-\\[\\#F87171\\]{border-color:#F87171}
.dark .dark\\:border-\\[\\#2A3F2C\\]{border-color:#2A3F2C}
@media (min-width:640px){.sm\\:rounded-\\[26px\\]{border-radius:26px}.sm\\:items-center{align-items:center}}
.inset-x-0{left:0;right:0}
.tracking-wider{letter-spacing:.05em}
</style>`;

// Also replace any existing block if re-run
const existingIdx = appStr.indexOf('<style id="aqx-catalog-css">');
if (existingIdx !== -1) {
  const existingEnd = appStr.indexOf("</style>", existingIdx) + 8;
  appStr = appStr.slice(0, existingIdx) + extraCss + appStr.slice(existingEnd);
} else {
  const headClose = appStr.indexOf("</head>");
  if (headClose === -1) throw new Error("No </head> in APP");
  appStr = appStr.slice(0, headClose) + extraCss + appStr.slice(headClose);
}

const newHtml = html.slice(0, appStart + 8) + JSON.stringify(appStr).replace(/<\/script/gi, "<\\/script") + ";" + html.slice(roleStart);
fs.writeFileSync(FILE, newHtml, "utf8");
console.log("Injected aqx-catalog-css successfully! Size:", newHtml.length);
