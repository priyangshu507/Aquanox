import fs from "node:fs";

const FILE = "public/assets/aistudio/aquanox-mobile-preview_45dec29d.html";
const html = fs.readFileSync(FILE, "utf8");

// Save backup once if not already backed up
const BACKUP = ".playwright-cli/aquanox-backup-before-admin-catalog.html";
if (!fs.existsSync(BACKUP)) {
  fs.mkdirSync(".playwright-cli", { recursive: true });
  fs.writeFileSync(BACKUP, html, "utf8");
}

const appStart = html.indexOf("var APP=");
const roleStart = html.indexOf("var curRole=");
if (appStart === -1 || roleStart === -1) {
  throw new Error("Could not locate APP string boundaries");
}

let appStr = JSON.parse(html.slice(appStart + 8, roleStart).replace(/;\s*$/, ""));

function replaceExact(src, target, replacement, label) {
  const first = src.indexOf(target);
  if (first === -1) throw new Error("Anchor not found: " + label);
  if (src.indexOf(target, first + 1) !== -1) throw new Error("Duplicate anchor: " + label);
  return src.slice(0, first) + replacement + src.slice(first + target.length);
}

// 1. Capture immutable defaults snapshot right after real image map loop
appStr = replaceExact(
  appStr,
  "for(let e of S){let t=m[e.id];t&&Object.assign(e,{image:t,imagePosition:t===_?`50% 28%`:`50% 50%`,imageScale:1})}var C=[",
  "for(let e of S){let t=m[e.id];t&&Object.assign(e,{image:t,imagePosition:t===_?`50% 28%`:`50% 50%`,imageScale:1})}var _AQX_DEF_PRODUCTS=S.map(function(e){return Object.assign({},e)}),_AQX_DEF_CATS=x.filter(function(e){return e.id!==`all`}),C=[",
  "defaults_snapshot"
);

// 2. Upgrade `er` image component: reset error state when src changes + support `fit` prop
const oldEr = "function er({src:e,alt:t,position:n=`50% 50%`,scale:r=1,className:i=``}){let[a,o]=l.useState(!1);return a?V.jsxs(`div`,{className:`flex flex-col items-center justify-center bg-[#EFF2EC] text-[#556254] ${i}`,role:`img`,\"aria-label\":t,children:[V.jsx(it,{className:`h-8 w-8 text-[#2D4C26]/70`,strokeWidth:1.6}),V.jsx(`span`,{className:`mt-2 px-4 text-center text-xs font-medium text-[#556254] line-clamp-2`,children:t})]}):V.jsx(`div`,{className:`relative overflow-hidden ${typeof e===`string`&&e.startsWith(`/assets/`)?`bg-white`:`bg-[#EFF2EC]`} ${i}`,children:V.jsx(`img`,{src:e,alt:t,referrerPolicy:`no-referrer`,decoding:`async`,onError:()=>o(!0),style:{objectPosition:n,transformOrigin:n,transform:r===1?void 0:`scale(${r})`},className:`h-full w-full ${typeof e===`string`&&e.startsWith(`/assets/`)?`object-contain p-1`:`object-cover`} transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]`})})}";
const newEr = "function er({src:e,alt:t,position:n=`50% 50%`,scale:r=1,fit:s,className:i=``}){let[a,o]=l.useState(!1);l.useEffect(()=>{o(!1)},[e]);let c=s===`contain`||(s!==`cover`&&typeof e===`string`&&(e.startsWith(`/assets/`)||e.startsWith(`data:image/png`)));return a||!e?V.jsxs(`div`,{className:`flex flex-col items-center justify-center bg-[#EFF2EC] text-[#556254] ${i}`,role:`img`,\"aria-label\":t,children:[V.jsx(it,{className:`h-8 w-8 text-[#2D4C26]/70`,strokeWidth:1.6}),V.jsx(`span`,{className:`mt-2 px-4 text-center text-xs font-medium text-[#556254] line-clamp-2`,children:t})]}):V.jsx(`div`,{className:`relative overflow-hidden ${c?`bg-white`:`bg-[#EFF2EC]`} ${i}`,children:V.jsx(`img`,{src:e,alt:t,referrerPolicy:`no-referrer`,decoding:`async`,onError:()=>o(!0),style:{objectPosition:n,transformOrigin:n,transform:r===1?void 0:`scale(${r})`},className:`h-full w-full ${c?`object-contain p-1`:`object-cover`} transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]`})})}";
appStr = replaceExact(appStr, oldEr, newEr, "er_component");

// 3. Storefront product card: pass imageFit + show crisp Out of Stock overlay & dimming
const oldCardImg = "V.jsx(er,{src:e.image,alt:e.name,position:e.imagePosition,scale:e.imageScale,className:`aspect-[4/3] w-full group-hover:[&_img]:scale-[1.04]`})";
const newCardImg = "V.jsxs(`div`,{className:`relative`,children:[V.jsx(er,{src:e.image,alt:e.name,position:e.imagePosition,scale:e.imageScale,fit:e.imageFit,className:`aspect-[4/3] w-full group-hover:[&_img]:scale-[1.04] ${e.inStock?``:`opacity-55 grayscale-[35%]`}`}),!e.inStock&&V.jsx(`span`,{className:`pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center bg-[#18181B]/75 py-1 text-[10px] font-bold uppercase tracking-wider text-white`,children:`Out of Stock`})]})";
appStr = replaceExact(appStr, oldCardImg, newCardImg, "card_img_oos");

// Also pass fit on product detail and related image renderers
const pdpImgTarget = "V.jsx(er,{src:e.image,alt:e.name,position:e.imagePosition,scale:e.imageScale,className:`";
if (appStr.includes(pdpImgTarget)) {
  appStr = appStr.replaceAll(
    pdpImgTarget,
    "V.jsx(er,{src:e.image,alt:e.name,position:e.imagePosition,scale:e.imageScale,fit:e.imageFit,className:`"
  );
}

// 4. Hydrate products safely from localStorage (migrates any legacy SVG images while keeping all admin overrides)
appStr = replaceExact(
  appStr,
  "if(t.products&&t.orders&&t.dealers&&t.serviceTickets)return{products:t.products,",
  "if(t.products&&t.orders&&t.dealers&&t.serviceTickets)return{products:_aqxHydrateProducts(t.products,_AQX_DEF_PRODUCTS),",
  "state_init_hydrate"
);

// 5. Inject pure catalog helpers + AqxCatalogManager + AqxCatalogEditModal right before function oi(
const injectedCode = `
function _aqxIsSafeImageUrl(url){
  if(typeof url!==\`string\`)return !1;
  let u=url.trim();
  if(!u)return !1;
  if(u.startsWith(\`/\`)&&!u.startsWith(\`//\`))return !0;
  if(/^data:image\\/(png|jpeg|jpg|webp|gif);base64,/i.test(u))return !0;
  try{
    let p=new URL(u);
    return p.protocol===\`https:\`||p.protocol===\`http:\`;
  }catch{return !1}
}
function _aqxNormalizeStock(nextInStock,currentQty,defaultQty){
  let qty=Number.isFinite(Number(currentQty))?Math.max(0,Math.round(Number(currentQty))):0;
  let def=Number.isFinite(Number(defaultQty))&&Number(defaultQty)>0?Math.round(Number(defaultQty)):10;
  if(!nextInStock)return {inStock:!1,stockQty:0};
  return {inStock:!0,stockQty:qty>0?qty:def};
}
function _aqxHydrateProducts(saved,defaults){
  if(!Array.isArray(saved)||saved.length===0)return defaults;
  let defMap=new Map(defaults.map(p=>[p.id,p]));
  let merged=saved.map(p=>{
    let d=defMap.get(p.id);
    if(!d)return p;
    let badImg=!p.image||typeof p.image!==\`string\`||p.image.startsWith(\`data:image/svg+xml\`);
    return Object.assign({},d,p,{image:badImg?d.image:p.image,imagePosition:badImg?d.imagePosition:(p.imagePosition||\`50% 50%\`),imageScale:badImg?d.imageScale:(p.imageScale||1)});
  });
  let seen=new Set(merged.map(p=>p.id));
  for(let d of defaults)if(!seen.has(d.id))merged.push(Object.assign({},d));
  return merged;
}
function _aqxFilterCatalog(products,opts){
  let cat=opts&&opts.category||\`all\`;
  let stock=opts&&opts.stock||\`all\`;
  let q=(opts&&opts.query||\`\`).trim().toLowerCase();
  return products.filter(p=>{
    if(cat!==\`all\`&&p.category!==cat)return !1;
    if(stock===\`in\`&&!p.inStock)return !1;
    if(stock===\`out\`&&p.inStock)return !1;
    if(!q)return !0;
    return \`\${p.name} \${p.sku} \${p.categoryLabel} \${p.shortDesc||\`\`} \${p.highlightTag||\`\`}\`.toLowerCase().includes(q);
  });
}
function _aqxValidateProductDraft(draft){
  let errs=[];
  if(!draft.name||draft.name.trim().length<2)errs.push(\`Enter a valid product name.\`);
  if(!draft.sku||draft.sku.trim().length<2)errs.push(\`Enter a valid SKU.\`);
  let mrp=Number(draft.mrp),ret=Number(draft.retailPrice),ws=Number(draft.wholesalePrice),moq=Number(draft.moq),qty=Number(draft.stockQty);
  if(!Number.isFinite(ret)||ret<=0)errs.push(\`Retail price must be greater than ₹0.\`);
  if(!Number.isFinite(ws)||ws<=0)errs.push(\`Wholesale price must be greater than ₹0.\`);
  if(!Number.isFinite(mrp)||mrp<=0)errs.push(\`MRP must be greater than ₹0.\`);
  if(!Number.isFinite(moq)||moq<1)errs.push(\`MOQ must be at least 1.\`);
  if(!Number.isFinite(qty)||qty<0)errs.push(\`Stock quantity cannot be negative.\`);
  if(!_aqxIsSafeImageUrl(draft.image))errs.push(\`Use a valid image URL (https://, /assets/..., or upload a photo).\`);
  return errs.length>0?errs[0]:null;
}
function _aqxUniqueGallery(defaults){
  let seen=new Set(),out=[];
  for(let p of defaults){
    if(!p.image||seen.has(p.image))continue;
    seen.add(p.image);
    out.push({url:p.image,label:p.name.replace(/^Aquanox\\s+/i,\`\`).slice(0,22),fit:p.image.startsWith(\`/assets/\`)?\`contain\`:\`cover\`});
  }
  return out;
}
function _aqxCompressImageFile(file){
  return new Promise((resolve,reject)=>{
    if(!file||!file.type||!file.type.startsWith(\`image/\`)){reject(new Error(\`Please choose a PNG, JPG, or WebP image file.\`));return}
    let reader=new FileReader();
    reader.onerror=()=>reject(new Error(\`Could not read the selected image.\`));
    reader.onload=()=>{
      let img=new Image();
      img.onerror=()=>reject(new Error(\`Invalid image file.\`));
      img.onload=()=>{
        try{
          let maxW=560,maxH=420;
          let ratio=Math.min(maxW/img.width,maxH/img.height,1);
          let w=Math.max(1,Math.round(img.width*ratio));
          let h=Math.max(1,Math.round(img.height*ratio));
          let canvas=document.createElement(\`canvas\`);
          canvas.width=w;canvas.height=h;
          let ctx=canvas.getContext(\`2d\`);
          ctx.fillStyle=\`#FFFFFF\`;
          ctx.fillRect(0,0,w,h);
          ctx.drawImage(img,0,0,w,h);
          resolve(canvas.toDataURL(\`image/jpeg\`,0.8));
        }catch{reject(new Error(\`Could not process image.\`))}
      };
      img.src=String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function AqxCatalogManager({products:items,query:q,onQueryChange:setQ,onUpdateProduct:onSave,onEditItem:openEdit}){
  let[cat,setCat]=l.useState(\`all\`);
  let[stockFilter,setStockFilter]=l.useState(\`all\`);
  let inCount=l.useMemo(()=>items.filter(p=>p.inStock).length,[items]);
  let outCount=items.length-inCount;
  let filtered=l.useMemo(()=>_aqxFilterCatalog(items,{category:cat,stock:stockFilter,query:q}),[items,cat,stockFilter,q]);
  let defMap=l.useMemo(()=>new Map(_AQX_DEF_PRODUCTS.map(p=>[p.id,p])),[]);
  let catChips=l.useMemo(()=>[{id:\`all\`,label:\`All\`,count:items.length},..._AQX_DEF_CATS.map(c=>({id:c.id,label:c.shortLabel,count:items.filter(p=>p.category===c.id).length}))],[items]);
  let toggleStock=p=>{
    let def=defMap.get(p.id);
    let next=_aqxNormalizeStock(!p.inStock,p.stockQty,def?def.stockQty:10);
    onSave(p.id,next);
  };
  return V.jsxs(\`section\`,{className:\`aqx-owner-card rounded-[22px] p-4 sm:p-5\`,children:[
    V.jsxs(\`div\`,{className:\`flex flex-col gap-3\`,children:[
      V.jsxs(\`div\`,{className:\`flex flex-wrap items-start justify-between gap-2\`,children:[
        V.jsxs(\`div\`,{children:[
          V.jsxs(\`h2\`,{className:\`font-display text-lg sm:text-xl font-bold text-[#111610] dark:text-[#EEF3EC]\`,children:[\`Catalog Manager (\`,filtered.length,\`)\`]}),
          V.jsx(\`p\`,{className:\`text-xs text-[#667365] dark:text-[#8EA08B]\`,children:\`Tap any item to change image, stock, or price — updates live in Customer & Dealer apps.\`})
        ]})
      ]}),
      V.jsxs(\`div\`,{className:\`grid grid-cols-3 gap-2\`,children:[
        V.jsxs(\`button\`,{type:\`button\`,onClick:()=>setStockFilter(\`all\`),className:\`rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer \${stockFilter===\`all\`?\`border-[#2D4C26] bg-[#EBF2E7] dark:border-[#8CC470] dark:bg-[#1E321F]\`:\`border-[#DFD9C8] bg-[#FAF7F0] dark:border-[#253827] dark:bg-[#152116]\`}\`,children:[
          V.jsx(\`p\`,{className:\`text-[10px] font-semibold uppercase tracking-wide text-[#667365] dark:text-[#8EA08B]\`,children:\`All Items\`}),
          V.jsx(\`p\`,{className:\`font-mono text-base font-bold text-[#111610] dark:text-[#EEF3EC]\`,children:items.length})
        ]}),
        V.jsxs(\`button\`,{type:\`button\`,onClick:()=>setStockFilter(stockFilter===\`in\`?\`all\`:\`in\`),className:\`rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer \${stockFilter===\`in\`?\`border-[#15803D] bg-[#DCFCE7] dark:border-[#4ADE80] dark:bg-[#132E1B]\`:\`border-[#DFD9C8] bg-[#FAF7F0] dark:border-[#253827] dark:bg-[#152116]\`}\`,children:[
          V.jsx(\`p\`,{className:\`text-[10px] font-semibold uppercase tracking-wide text-[#15803D] dark:text-[#6EE7A0]\`,children:\`In Stock\`}),
          V.jsx(\`p\`,{className:\`font-mono text-base font-bold text-[#15803D] dark:text-[#6EE7A0]\`,children:inCount})
        ]}),
        V.jsxs(\`button\`,{type:\`button\`,onClick:()=>setStockFilter(stockFilter===\`out\`?\`all\`:\`out\`),className:\`rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer \${stockFilter===\`out\`?\`border-[#B91C1C] bg-[#FEE2E2] dark:border-[#F87171] dark:bg-[#361A1C]\`:\`border-[#DFD9C8] bg-[#FAF7F0] dark:border-[#253827] dark:bg-[#152116]\`}\`,children:[
          V.jsx(\`p\`,{className:\`text-[10px] font-semibold uppercase tracking-wide text-[#B91C1C] dark:text-[#FCA5A5]\`,children:\`Out of Stock\`}),
          V.jsx(\`p\`,{className:\`font-mono text-base font-bold text-[#B91C1C] dark:text-[#FCA5A5]\`,children:outCount})
        ]})
      ]}),
      V.jsxs(\`div\`,{className:\`relative\`,children:[
        V.jsx(Et,{className:\`pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7568]\`,"aria-hidden":\`true\`}),
        V.jsx(\`input\`,{type:\`search\`,value:q,onChange:ev=>setQ(ev.target.value),placeholder:\`Search item name, SKU, or category...\`,"aria-label": \`Search catalog items\`,className:\`aqx-input h-9 w-full rounded-full pl-9 pr-8 text-xs\`}),
        q&&V.jsx(\`button\`,{type:\`button\`,onClick:()=>setQ(\`\`),"aria-label":\`Clear catalog search\`,className:\`absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#6B7568] hover:text-[#111610] cursor-pointer\`,children:V.jsx(B,{className:\`h-3.5 w-3.5\`})})
      ]}),
      V.jsx(\`div\`,{className:\`flex gap-1.5 overflow-x-auto pb-1\`,children:catChips.map(c=>V.jsxs(\`button\`,{type:\`button\`,onClick:()=>setCat(c.id),className:\`h-7 shrink-0 rounded-full border px-2.5 text-[11px] font-semibold transition-all cursor-pointer \${cat===c.id?\`border-[#2D4C26] bg-[#2D4C26] text-white dark:border-[#8CC470] dark:bg-[#8CC470] dark:text-[#0B120C]\`:\`border-[#DFD9C8] bg-[#FFFDF8] text-[#525C4F] hover:border-[#2D4C26]/40 dark:border-[#253827] dark:bg-[#152116] dark:text-[#A3B2A0]\`}\`,children:[c.label,\` (\`,c.count,\`)\`]},c.id))})
    ]}),
    V.jsx(\`div\`,{className:\`mt-3 space-y-2.5\`,children:filtered.length===0?
      V.jsxs(\`div\`,{className:\`rounded-2xl border border-dashed border-[#DFD9C8] py-10 text-center text-xs text-[#667365] dark:border-[#253827] dark:text-[#8EA08B]\`,children:[
        V.jsx(\`p\`,{className:\`font-semibold\`,children:\`No items match your filter.\`}),
        V.jsx(\`button\`,{type:\`button\`,onClick:()=>{setCat(\`all\`);setStockFilter(\`all\`);setQ(\`\`)},className:\`mt-2 rounded-full border border-[#DFD9C8] px-3 py-1 font-semibold text-[#2D4C26] cursor-pointer dark:border-[#253827] dark:text-[#8CC470]\`,children:\`Clear filters\`})
      ]}):
      filtered.map(p=>V.jsxs(\`article\`,{className:\`rounded-2xl border p-2.5 sm:p-3 transition-colors \${p.inStock?\`border-[#DFD9C8] bg-[#FFFDF8] dark:border-[#253827] dark:bg-[#141F15]\`:\`border-[#FECACA] bg-[#FFF8F8] dark:border-[#5C282B] dark:bg-[#231415]\`}\`,children:[
        V.jsxs(\`div\`,{className:\`flex items-start gap-2.5\`,children:[
          V.jsxs(\`button\`,{type:\`button\`,onClick:()=>openEdit(p.id),"aria-label":\`Edit image & details for \${p.name}\`,className:\`group relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#DFD9C8] bg-white cursor-pointer dark:border-[#253827]\`,children:[
            V.jsx(er,{src:p.image,alt:p.name,position:p.imagePosition,scale:p.imageScale,fit:p.imageFit,className:\`h-full w-full \${p.inStock?\`\`:\`opacity-50 grayscale-[40%]\`}\`}),
            V.jsx(\`span\`,{className:\`absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#111610]/80 text-white shadow\`,children:V.jsx(St,{className:\`h-2.5 w-2.5\`,"aria-hidden":\`true\`})})
          ]}),
          V.jsxs(\`div\`,{className:\`min-w-0 flex-1\`,children:[
            V.jsx(\`p\`,{className:\`line-clamp-2 text-[12.5px] font-bold leading-snug text-[#111610] dark:text-[#EEF3EC]\`,children:p.name}),
            V.jsxs(\`p\`,{className:\`mt-0.5 truncate font-mono text-[10.5px] text-[#667365] dark:text-[#8EA08B]\`,children:[p.sku,\` · \`,p.categoryLabel,\` · Qty \`,p.stockQty]}),
            V.jsxs(\`div\`,{className:\`mt-1 flex flex-wrap items-baseline gap-x-2 text-[11px]\`,children:[
              V.jsxs(\`span\`,{className:\`font-mono font-bold tabular-nums text-[#111610] dark:text-[#EEF3EC]\`,children:[\`Retail \`,k(p.retailPrice)]}),
              V.jsxs(\`span\`,{className:\`font-mono font-semibold tabular-nums text-[#2D4C26] dark:text-[#8CC470]\`,children:[\`Dealer \`,k(p.wholesalePrice)]})
            ]})
          ]})
        ]}),
        V.jsxs(\`div\`,{className:\`mt-2.5 flex items-center justify-end gap-2 border-t border-[#EAE4D5]/80 pt-2 dark:border-[#243625]\`,children:[
          V.jsxs(\`button\`,{type:\`button\`,onClick:()=>openEdit(p.id),"aria-label":\`Edit \${p.name}\`,className:\`inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#D4DDD0] bg-white px-3 text-[11px] font-semibold text-[#111610] hover:bg-[#F3EEE2] cursor-pointer dark:border-[#2A3F2C] dark:bg-[#19261A] dark:text-[#EEF3EC]\`,children:[
            V.jsx(St,{className:\`h-3 w-3\`,"aria-hidden":\`true\`}),
            \`Edit / Image\`
          ]}),
          V.jsx(\`button\`,{type:\`button\`,onClick:()=>toggleStock(p),"aria-label":p.inStock?\`Mark \${p.name} out of stock\`:\`Mark \${p.name} in stock\`,className:\`inline-flex h-8 flex-1 items-center justify-center rounded-full border px-3 text-[11px] font-semibold transition-colors cursor-pointer \${p.inStock?\`border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7] dark:border-[#2A5734] dark:bg-[#132818] dark:text-[#6EE7A0]\`:\`border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] dark:border-[#5C282B] dark:bg-[#2E1718] dark:text-[#FCA5A5]\`}\`,children:p.inStock?\`In Stock\`:\`Out of Stock\`})
        ]})
      ]},p.id))
    })
  ]});
}

function AqxCatalogEditModal({product:item,onClose:close,onSave:save}){
  let def=l.useMemo(()=>_AQX_DEF_PRODUCTS.find(p=>p.id===item.id)||item,[item]);
  let gallery=l.useMemo(()=>_aqxUniqueGallery(_AQX_DEF_PRODUCTS),[]);
  let fileRef=l.useRef(null);
  let[draft,setDraft]=l.useState(()=>({
    name:item.name,
    sku:item.sku,
    category:item.category,
    mrp:String(item.mrp),
    retailPrice:String(item.retailPrice),
    wholesalePrice:String(item.wholesalePrice),
    moq:String(item.moq),
    stockQty:String(item.stockQty),
    inStock:Boolean(item.inStock),
    highlightTag:item.highlightTag||\`\`,
    shortDesc:item.shortDesc||\`\`,
    image:item.image||\`\`,
    imageFit:item.imageFit||(item.image&&item.image.startsWith(\`/assets/\`)?\`contain\`:\`cover\`),
    imagePosition:item.imagePosition||\`50% 50%\`,
    imageScale:item.imageScale||1
  }));
  let[urlInput,setUrlInput]=l.useState(item.image&&!item.image.startsWith(\`data:\`)?item.image:\`\`);
  let[err,setErr]=l.useState(\`\`);
  let[busy,setBusy]=l.useState(!1);
  let[showGallery,setShowGallery]=l.useState(!1);
  let patch=p=>{setErr(\`\`);setDraft(prev=>Object.assign({},prev,p))};
  let setStockState=next=>{
    let norm=_aqxNormalizeStock(next,Number(draft.stockQty),def.stockQty);
    patch({inStock:norm.inStock,stockQty:String(norm.stockQty)});
  };
  let handleFile=async ev=>{
    let file=ev.target.files&&ev.target.files[0];
    ev.target.value=\`\`;
    if(!file)return;
    setBusy(!0);setErr(\`\`);
    try{
      let dataUrl=await _aqxCompressImageFile(file);
      patch({image:dataUrl,imageFit:\`contain\`,imagePosition:\`50% 50%\`,imageScale:1});
      setUrlInput(\`\`);
    }catch(ex){setErr(ex.message||\`Failed to load image.\`)}
    finally{setBusy(!1)}
  };
  let applyUrl=()=>{
    let u=urlInput.trim();
    if(!_aqxIsSafeImageUrl(u)){setErr(\`Enter a valid https://, http://, or /assets/... image URL.\`);return}
    patch({image:u,imageFit:\`contain\`,imagePosition:\`50% 50%\`,imageScale:1});
  };
  let resetPhoto=()=>{
    patch({image:def.image,imageFit:def.image.startsWith(\`/assets/\`)?\`contain\`:\`cover\`,imagePosition:def.imagePosition||\`50% 50%\`,imageScale:def.imageScale||1});
    setUrlInput(def.image&&!def.image.startsWith(\`data:\`)?def.image:\`\`);
  };
  let resetAll=()=>{
    setDraft({
      name:def.name,sku:def.sku,category:def.category,mrp:String(def.mrp),
      retailPrice:String(def.retailPrice),wholesalePrice:String(def.wholesalePrice),
      moq:String(def.moq),stockQty:String(def.stockQty),inStock:Boolean(def.inStock),
      highlightTag:def.highlightTag||\`\`,shortDesc:def.shortDesc||\`\`,
      image:def.image,imageFit:def.image.startsWith(\`/assets/\`)?\`contain\`:\`cover\`,
      imagePosition:def.imagePosition||\`50% 50%\`,imageScale:def.imageScale||1
    });
    setUrlInput(def.image&&!def.image.startsWith(\`data:\`)?def.image:\`\`);
    setErr(\`\`);
  };
  let handleSubmit=ev=>{
    ev.preventDefault();
    let msg=_aqxValidateProductDraft(draft);
    if(msg){setErr(msg);return}
    let catObj=_AQX_DEF_CATS.find(c=>c.id===draft.category);
    let qty=Math.max(0,Math.round(Number(draft.stockQty)||0));
    let finalInStock=qty===0?!1:Boolean(draft.inStock);
    save(item.id,{
      name:draft.name.trim(),
      sku:draft.sku.trim(),
      category:draft.category,
      categoryLabel:catObj?catObj.label:item.categoryLabel,
      mrp:Math.round(Number(draft.mrp)),
      retailPrice:Math.round(Number(draft.retailPrice)),
      wholesalePrice:Math.round(Number(draft.wholesalePrice)),
      moq:Math.max(1,Math.round(Number(draft.moq))),
      stockQty:finalInStock?qty:0,
      inStock:finalInStock,
      highlightTag:draft.highlightTag.trim()||void 0,
      shortDesc:draft.shortDesc.trim(),
      image:draft.image.trim(),
      imageFit:draft.imageFit,
      imagePosition:draft.imagePosition,
      imageScale:draft.imageScale
    });
    close();
  };
  return V.jsxs(\`div\`,{className:\`fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#0B0E0B]/60 backdrop-blur-sm\`,role:\`dialog\`,\"aria-modal\":\`true\`,"aria-label":\`Edit \${item.name}\`,children:[
    V.jsx(\`button\`,{type:\`button\`,onClick:close,"aria-label":\`Close edit dialog\`,className:\`absolute inset-0 cursor-default\`}),
    V.jsxs(\`form\`,{onSubmit:handleSubmit,className:\`relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-[26px] sm:rounded-[26px] border border-[#DFD9C8] bg-[#FFFDF8] shadow-2xl dark:border-[#253827] dark:bg-[#111B12]\`,children:[
      V.jsxs(\`div\`,{className:\`flex items-center justify-between border-b border-[#DFD9C8] px-4 py-3 dark:border-[#253827]\`,children:[
        V.jsxs(\`div\`,{className:\`min-w-0 pr-2\`,children:[
          V.jsx(\`p\`,{className:\`font-mono text-[10.5px] font-semibold uppercase tracking-wide text-[#2D4C26] dark:text-[#8CC470]\`,children:\`Edit Catalog Item · \${item.sku}\`}),
          V.jsx(\`h3\`,{className:\`truncate text-sm font-bold text-[#111610] dark:text-[#EEF3EC]\`,children:item.name})
        ]}),
        V.jsx(\`button\`,{type:\`button\`,onClick:close,"aria-label":\`Close edit modal\`,className:\`rounded-full p-1.5 text-[#667365] hover:bg-[#EDE8DC] cursor-pointer dark:text-[#A3B2A0] dark:hover:bg-[#1E2E20]\`,children:V.jsx(B,{className:\`h-4.5 w-4.5\`})})
      ]}),
      V.jsxs(\`div\`,{className:\`flex-1 space-y-4 overflow-y-auto px-4 py-4 text-xs\`,children:[
        V.jsxs(\`div\`,{className:\`rounded-2xl border border-[#DFD9C8] bg-[#F7F3EA] p-3 dark:border-[#253827] dark:bg-[#162217]\`,children:[
          V.jsxs(\`div\`,{className:\`flex items-center justify-between mb-2\`,children:[
            V.jsx(\`span\`,{className:\`text-[11px] font-bold text-[#303B2F] dark:text-[#D3DDD0]\`,children:\`Product Image\`}),
            V.jsxs(\`div\`,{className:\`flex gap-1\`,children:[
              V.jsx(\`button\`,{type:\`button\`,onClick:()=>patch({imageFit:\`contain\`}),className:\`rounded-full px-2 py-0.5 text-[10px] font-semibold cursor-pointer \${draft.imageFit===\`contain\`?\`bg-[#2D4C26] text-white dark:bg-[#8CC470] dark:text-[#0B120C]\`:\`bg-white text-[#525C4F] dark:bg-[#1E2E20] dark:text-[#A3B2A0]\`}\`,children:\`Fit\`}),
              V.jsx(\`button\`,{type:\`button\`,onClick:()=>patch({imageFit:\`cover\`}),className:\`rounded-full px-2 py-0.5 text-[10px] font-semibold cursor-pointer \${draft.imageFit===\`cover\`?\`bg-[#2D4C26] text-white dark:bg-[#8CC470] dark:text-[#0B120C]\`:\`bg-white text-[#525C4F] dark:bg-[#1E2E20] dark:text-[#A3B2A0]\`}\`,children:\`Fill\`})
            ]})
          ]}),
          V.jsx(er,{src:draft.image,alt:draft.name,position:draft.imagePosition,scale:draft.imageScale,fit:draft.imageFit,className:\`aspect-[4/3] w-full rounded-xl border border-[#DFD9C8] bg-white dark:border-[#253827]\`}),
          V.jsx(\`input\`,{ref:fileRef,type:\`file\`,accept:\`image/*\`,onChange:handleFile,className:\`hidden\`}),
          V.jsxs(\`div\`,{className:\`mt-2.5 grid grid-cols-3 gap-1.5\`,children:[
            V.jsx(\`button\`,{type:\`button\`,disabled:busy,onClick:()=>fileRef.current&&fileRef.current.click(),className:\`aqx-gloss-btn h-8 rounded-full text-[11px] font-semibold cursor-pointer disabled:opacity-50\`,children:busy?\`Loading...\`:\`Upload Photo\`}),
            V.jsx(\`button\`,{type:\`button\`,onClick:()=>setShowGallery(v=>!v),className:\`h-8 rounded-full border border-[#D4DDD0] bg-white text-[11px] font-semibold text-[#111610] cursor-pointer dark:border-[#2A3F2C] dark:bg-[#19261A] dark:text-[#EEF3EC]\`,children:showGallery?\`Hide Gallery\`:\`Pick Photo\`}),
            V.jsx(\`button\`,{type:\`button\`,onClick:resetPhoto,className:\`inline-flex h-8 items-center justify-center gap-1 rounded-full border border-[#D4DDD0] bg-white text-[11px] font-semibold text-[#525C4F] cursor-pointer dark:border-[#2A3F2C] dark:bg-[#19261A] dark:text-[#A3B2A0]\`,children:[V.jsx(Tt,{className:\`h-3 w-3\`}),\`Reset\`]})
          ]}),
          showGallery&&V.jsx(\`div\`,{className:\`mt-2.5 grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto rounded-xl border border-[#DFD9C8] bg-white p-1.5 dark:border-[#253827] dark:bg-[#0F1810]\`,children:gallery.map(g=>V.jsx(\`button\`,{type:\`button\`,title:g.label,onClick:()=>{patch({image:g.url,imageFit:g.fit,imagePosition:\`50% 50%\`,imageScale:1});setUrlInput(g.url.startsWith(\`data:\`)?\`\`:g.url)},className:\`aspect-square overflow-hidden rounded-lg border p-0.5 cursor-pointer \${draft.image===g.url?\`border-[#2D4C26] ring-2 ring-[#2D4C26]/40 dark:border-[#8CC470]\`:\`border-[#E5E0D5] dark:border-[#253827]\`}\`,children:V.jsx(\`img\`,{src:g.url,alt:g.label,className:\`h-full w-full \${g.fit===\`contain\`?\`object-contain\`:\`object-cover\`} rounded-md\`})},g.url.slice(-28)+g.label))}),
          V.jsxs(\`div\`,{className:\`mt-2.5 flex gap-1.5\`,children:[
            V.jsx(\`input\`,{type:\`url\`,value:urlInput,onChange:ev=>setUrlInput(ev.target.value),placeholder:\`Or paste image URL (https://...)\`,"aria-label":\`Image URL\`,className:\`aqx-input h-8 flex-1 rounded-full px-3 text-[11px]\`}),
            V.jsx(\`button\`,{type:\`button\`,onClick:applyUrl,className:\`h-8 shrink-0 rounded-full border border-[#2D4C26] bg-white px-3 text-[11px] font-semibold text-[#2D4C26] cursor-pointer dark:border-[#8CC470] dark:bg-[#19261A] dark:text-[#8CC470]\`,children:\`Apply\`})
          ]})
        ]}),
        V.jsxs(\`div\`,{className:\`rounded-2xl border border-[#DFD9C8] bg-[#FFFDF8] p-3 dark:border-[#253827] dark:bg-[#162217]\`,children:[
          V.jsx(\`p\`,{className:\`text-[11px] font-bold text-[#303B2F] dark:text-[#D3DDD0] mb-2\`,children:\`Stock Status\`}),
          V.jsxs(\`div\`,{className:\`grid grid-cols-2 gap-2\`,children:[
            V.jsx(\`button\`,{type:\`button\`,onClick:()=>setStockState(!0),className:\`h-9 rounded-full border text-xs font-bold cursor-pointer \${draft.inStock?\`border-[#15803D] bg-[#DCFCE7] text-[#15803D] dark:border-[#4ADE80] dark:bg-[#132E1B] dark:text-[#6EE7A0]\`:\`border-[#DFD9C8] bg-white text-[#525C4F] dark:border-[#253827] dark:bg-[#141F15] dark:text-[#8EA08B]\`}\`,children:\`In Stock\`}),
            V.jsx(\`button\`,{type:\`button\`,onClick:()=>setStockState(!1),className:\`h-9 rounded-full border text-xs font-bold cursor-pointer \${!draft.inStock?\`border-[#B91C1C] bg-[#FEE2E2] text-[#B91C1C] dark:border-[#F87171] dark:bg-[#361A1C] dark:text-[#FCA5A5]\`:\`border-[#DFD9C8] bg-white text-[#525C4F] dark:border-[#253827] dark:bg-[#141F15] dark:text-[#8EA08B]\`}\`,children:\`Out of Stock\`})
          ]}),
          V.jsxs(\`div\`,{className:\`mt-2.5\`,children:[
            V.jsx(\`label\`,{htmlFor:\`adm-qty\`,className:\`block text-[10.5px] font-semibold text-[#525C4F] dark:text-[#A3B2A0]\`,children:\`Stock Quantity (0 marks Out of Stock)\`}),
            V.jsx(\`input\`,{id:\`adm-qty\`,type:\`number\`,min:0,value:draft.stockQty,onChange:ev=>{let v=ev.target.value;let n=Number(v);patch({stockQty:v,inStock:Number.isFinite(n)&&n>0})},className:\`aqx-input mt-1 h-9 w-full rounded-xl px-3 font-mono text-xs tabular-nums\`})
          ]})
        ]}),
        V.jsxs(\`div\`,{className:\`space-y-2.5\`,children:[
          V.jsxs(\`div\`,{children:[
            V.jsx(\`label\`,{htmlFor:\`adm-name\`,className:\`block text-[10.5px] font-semibold text-[#525C4F] dark:text-[#A3B2A0]\`,children:\`Product Name\`}),
            V.jsx(\`input\`,{id:\`adm-name\`,value:draft.name,onChange:ev=>patch({name:ev.target.value}),className:\`aqx-input mt-1 h-9 w-full rounded-xl px-3 text-xs\`})
          ]}),
          V.jsxs(\`div\`,{className:\`grid grid-cols-2 gap-2\`,children:[
            V.jsxs(\`div\`,{children:[
              V.jsx(\`label\`,{htmlFor:\`adm-sku\`,className:\`block text-[10.5px] font-semibold text-[#525C4F] dark:text-[#A3B2A0]\`,children:\`SKU\`}),
              V.jsx(\`input\`,{id:\`adm-sku\`,value:draft.sku,onChange:ev=>patch({sku:ev.target.value}),className:\`aqx-input mt-1 h-9 w-full rounded-xl px-3 font-mono text-xs\`})
            ]}),
            V.jsxs(\`div\`,{children:[
              V.jsx(\`label\`,{htmlFor:\`adm-cat\`,className:\`block text-[10.5px] font-semibold text-[#525C4F] dark:text-[#A3B2A0]\`,children:\`Category\`}),
              V.jsx(\`select\`,{id:\`adm-cat\`,value:draft.category,onChange:ev=>patch({category:ev.target.value}),className:\`aqx-input mt-1 h-9 w-full rounded-xl px-2 text-xs\`,children:_AQX_DEF_CATS.map(c=>V.jsx(\`option\`,{value:c.id,children:c.label},c.id))})
            ]})
          ]}),
          V.jsxs(\`div\`,{className:\`grid grid-cols-2 gap-2\`,children:[
            V.jsxs(\`div\`,{children:[
              V.jsx(\`label\`,{htmlFor:\`adm-mrp\`,className:\`block text-[10.5px] font-semibold text-[#525C4F] dark:text-[#A3B2A0]\`,children:\`MRP (₹)\`}),
              V.jsx(\`input\`,{id:\`adm-mrp\`,type:\`number\`,min:1,value:draft.mrp,onChange:ev=>patch({mrp:ev.target.value}),className:\`aqx-input mt-1 h-9 w-full rounded-xl px-3 font-mono text-xs tabular-nums\`})
            ]}),
            V.jsxs(\`div\`,{children:[
              V.jsx(\`label\`,{htmlFor:\`adm-ret\`,className:\`block text-[10.5px] font-semibold text-[#525C4F] dark:text-[#A3B2A0]\`,children:\`Retail Price (₹)\`}),
              V.jsx(\`input\`,{id:\`adm-ret\`,type:\`number\`,min:1,value:draft.retailPrice,onChange:ev=>patch({retailPrice:ev.target.value}),className:\`aqx-input mt-1 h-9 w-full rounded-xl px-3 font-mono text-xs tabular-nums\`})
            ]}),
            V.jsxs(\`div\`,{children:[
              V.jsx(\`label\`,{htmlFor:\`adm-ws\`,className:\`block text-[10.5px] font-semibold text-[#525C4F] dark:text-[#A3B2A0]\`,children:\`Wholesale (₹)\`}),
              V.jsx(\`input\`,{id:\`adm-ws\`,type:\`number\`,min:1,value:draft.wholesalePrice,onChange:ev=>patch({wholesalePrice:ev.target.value}),className:\`aqx-input mt-1 h-9 w-full rounded-xl px-3 font-mono text-xs tabular-nums\`})
            ]}),
            V.jsxs(\`div\`,{children:[
              V.jsx(\`label\`,{htmlFor:\`adm-moq\`,className:\`block text-[10.5px] font-semibold text-[#525C4F] dark:text-[#A3B2A0]\`,children:\`Dealer MOQ\`}),
              V.jsx(\`input\`,{id:\`adm-moq\`,type:\`number\`,min:1,value:draft.moq,onChange:ev=>patch({moq:ev.target.value}),className:\`aqx-input mt-1 h-9 w-full rounded-xl px-3 font-mono text-xs tabular-nums\`})
            ]})
          ]}),
          V.jsxs(\`div\`,{children:[
            V.jsx(\`label\`,{htmlFor:\`adm-tag\`,className:\`block text-[10.5px] font-semibold text-[#525C4F] dark:text-[#A3B2A0]\`,children:\`Tag (optional)\`}),
            V.jsx(\`input\`,{id:\`adm-tag\`,value:draft.highlightTag,onChange:ev=>patch({highlightTag:ev.target.value}),placeholder:\`Bestseller, New, Value Pack...\`,className:\`aqx-input mt-1 h-9 w-full rounded-xl px-3 text-xs\`})
          ]}),
          V.jsxs(\`div\`,{children:[
            V.jsx(\`label\`,{htmlFor:\`adm-desc\`,className:\`block text-[10.5px] font-semibold text-[#525C4F] dark:text-[#A3B2A0]\`,children:\`Short Description\`}),
            V.jsx(\`textarea\`,{id:\`adm-desc\`,rows:2,value:draft.shortDesc,onChange:ev=>patch({shortDesc:ev.target.value}),className:\`aqx-input mt-1 w-full rounded-xl px-3 py-2 text-xs\`})
          ]})
        ]}),
        err&&V.jsx(\`p\`,{role:\`alert\`,className:\`rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[11px] font-semibold text-[#B91C1C] dark:border-[#5C282B] dark:bg-[#2E1718] dark:text-[#FCA5A5]\`,children:err})
      ]}),
      V.jsxs(\`div\`,{className:\`flex items-center justify-between gap-2 border-t border-[#DFD9C8] bg-[#FAF7F0] px-4 py-3 dark:border-[#253827] dark:bg-[#141F15]\`,children:[
        V.jsxs(\`button\`,{type:\`button\`,onClick:resetAll,className:\`inline-flex h-9 items-center gap-1 rounded-full border border-[#DFD9C8] bg-white px-3 text-[11px] font-semibold text-[#525C4F] cursor-pointer dark:border-[#253827] dark:bg-[#19261A] dark:text-[#A3B2A0]\`,children:[V.jsx(Tt,{className:\`h-3 w-3\`}),\`Reset Item\`]}),
        V.jsxs(\`div\`,{className:\`flex gap-2\`,children:[
          V.jsx(\`button\`,{type:\`button\`,onClick:close,className:\`h-9 rounded-full border border-[#DFD9C8] bg-white px-3.5 text-xs font-semibold text-[#525C4F] cursor-pointer dark:border-[#253827] dark:bg-[#19261A] dark:text-[#A3B2A0]\`,children:\`Cancel\`}),
          V.jsx(\`button\`,{type:\`submit\`,className:\`aqx-gloss-btn h-9 rounded-full px-4 text-xs font-bold cursor-pointer\`,children:\`Save Changes\`})
        ]})
      ]})
    ]})
  ]});
}
`;

appStr = replaceExact(
  appStr,
  "function oi({products:e,orders:t,dealers:n,serviceTickets:r,notifications:i,liveIncomingOrderId:a,onDismissLiveBanner:o,onUpdateOrderStatus:s,onSimulateLiveOrder:c,onReviewDealer:u,onUpdateServiceTicket:d,onUpdateProduct:f}){let[p,m]=l.useState(`overview`),",
  injectedCode + "function oi({products:e,orders:t,dealers:n,serviceTickets:r,notifications:i,liveIncomingOrderId:a,onDismissLiveBanner:o,onUpdateOrderStatus:s,onSimulateLiveOrder:c,onReviewDealer:u,onUpdateServiceTicket:d,onUpdateProduct:f}){let[p,m]=l.useState(`overview`),[aqxEditId,setAqxEditId]=l.useState(null),aqxEditItem=e.find(it=>it.id===aqxEditId)||null,",
  "oi_inject_state"
);

// 6. Replace old catalog section with AqxCatalogManager
const catStart = appStr.indexOf("p===`catalog`&&V.jsxs(`section`,");
const catEnd = appStr.indexOf("p===`notifications`&&V.jsxs(`section`,");
if (catStart === -1 || catEnd === -1 || catEnd <= catStart) {
  throw new Error("Could not find catalog section bounds");
}
appStr =
  appStr.slice(0, catStart) +
  "p===`catalog`&&V.jsx(AqxCatalogManager,{products:e,query:C,onQueryChange:w,onUpdateProduct:f,onEditItem:setAqxEditId})," +
  appStr.slice(catEnd);

// 7. Mount AqxCatalogEditModal right before the order drawer `j&&V.jsxs`
appStr = replaceExact(
  appStr,
  "j&&V.jsxs(`div`,{className:`fixed inset-0 z-50 flex justify-end",
  "aqxEditItem&&V.jsx(AqxCatalogEditModal,{product:aqxEditItem,onClose:()=>setAqxEditId(null),onSave:f}),j&&V.jsxs(`div`,{className:`fixed inset-0 z-50 flex justify-end",
  "mount_edit_modal"
);

// 8. Serialize APP safely for inline HTML <script> (must escape </script>)
const newHtml = html.slice(0, appStart + 8) + JSON.stringify(appStr).replace(/<\/script/gi, "<\\/script") + ";" + html.slice(roleStart);
fs.writeFileSync(FILE, newHtml, "utf8");

// Extract inline <script type="module"> for syntax check
const modStart = appStr.indexOf('<script type="module"');
const modContentStart = appStr.indexOf(">", modStart) + 1;
const modEnd = appStr.indexOf("</script>", modContentStart);
fs.writeFileSync(".playwright-cli/check_bundle.mjs", appStr.slice(modContentStart, modEnd), "utf8");

console.log("Successfully patched", FILE, "new size:", newHtml.length, "bytes");
