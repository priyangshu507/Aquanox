import fs from "node:fs";

const FILE = "public/assets/aistudio/aquanox-mobile-preview_45dec29d.html";
const html = fs.readFileSync(FILE, "utf8");
const a = html.indexOf("var APP="), r = html.indexOf("var curRole=");
if (a === -1 || r === -1) throw new Error("APP bounds missing");

let appStr = JSON.parse(html.slice(a + 8, r).replace(/;\s*$/, ""));

function replaceExact(src, target, replacement, label) {
  const i = src.indexOf(target);
  if (i === -1) throw new Error("Missing anchor: " + label);
  if (src.indexOf(target, i + 1) !== -1) throw new Error("Duplicate anchor: " + label);
  return src.slice(0, i) + replacement + src.slice(i + target.length);
}

// 1. Add _aqxCompactProducts + upgrade _aqxHydrateProducts to expand "__def__" marker
const oldHydrateStart = appStr.indexOf("function _aqxHydrateProducts(saved,defaults){");
const oldHydrateEnd = appStr.indexOf("function _aqxFilterCatalog(");
if (oldHydrateStart === -1 || oldHydrateEnd === -1) throw new Error("Hydrate bounds missing");

const newHydrateBlock = `function _aqxCompactProducts(products,defaults){
  if(!Array.isArray(products))return products;
  let defMap=new Map(defaults.map(p=>[p.id,p]));
  return products.map(p=>{
    let d=defMap.get(p.id);
    if(!d)return p;
    if(p.image===d.image)return Object.assign({},p,{image:\`__def__\`});
    return p;
  });
}
function _aqxHydrateProducts(saved,defaults){
  if(!Array.isArray(saved)||saved.length===0)return defaults;
  let defMap=new Map(defaults.map(p=>[p.id,p]));
  let merged=saved.map(p=>{
    let d=defMap.get(p.id);
    if(!d)return p;
    let isDef=!p.image||p.image===\`__def__\`||typeof p.image!==\`string\`||p.image.startsWith(\`data:image/svg+xml\`);
    return Object.assign({},d,p,{image:isDef?d.image:p.image,imagePosition:isDef?(d.imagePosition||\`50% 50%\`):(p.imagePosition||\`50% 50%\`),imageScale:isDef?(d.imageScale||1):(p.imageScale||1)});
  });
  let seen=new Set(merged.map(p=>p.id));
  for(let d of defaults)if(!seen.has(d.id))merged.push(Object.assign({},d));
  return merged;
}
`;
appStr = appStr.slice(0, oldHydrateStart) + newHydrateBlock + appStr.slice(oldHydrateEnd);

// 2. Fix localStorage save + BroadcastChannel sync:
//    - Compact unchanged product base64 images to "__def__" (1.5 MB -> ~15 KB!)
//    - Hydrate incoming BroadcastChannel & storage payloads safely
//    - Notify user if localStorage quota is exceeded instead of failing silently
const oldSync = "l.useEffect(()=>{if(s.current)s.current=!1;else try{localStorage.setItem(me,JSON.stringify(e)),o.current?.postMessage({type:`SYNC_STATE`,payload:e})}catch{}},[e]),l.useEffect(()=>{if(typeof BroadcastChannel>`u`)return;let e=new BroadcastChannel(`aquanox_live_sync_v1`);o.current=e,e.onmessage=e=>{if(e.data?.type===`SYNC_STATE`&&e.data.payload){let n=e.data.payload;t(e=>{if(n.orders.length>e.orders.length){let e=n.orders[0];e&&(a(e.id),c(`New Order Received: ${e.id}`,`${e.customerName} placed a ${e.type} order.`,`success`))}return s.current=!0,n})}};let n=e=>{if(e.key===me&&e.newValue)try{let n=JSON.parse(e.newValue);s.current=!0,t(n)}catch{}};return window.addEventListener(`storage`,n),()=>{e.close(),window.removeEventListener(`storage`,n)}},[c]);";
const newSync = "l.useEffect(()=>{if(s.current){s.current=!1;return}let compact=Object.assign({},e,{products:_aqxCompactProducts(e.products,_AQX_DEF_PRODUCTS)});try{localStorage.setItem(me,JSON.stringify(compact))}catch(err){c(`Storage limit reached`,`Try a smaller photo or reset unused custom images.`,`warning`)}try{o.current?.postMessage({type:`SYNC_STATE`,payload:compact})}catch{}},[e,c]),l.useEffect(()=>{if(typeof BroadcastChannel>`u`)return;let e=new BroadcastChannel(`aquanox_live_sync_v1`);o.current=e,e.onmessage=e=>{if(e.data?.type===`SYNC_STATE`&&e.data.payload){let n=Object.assign({},e.data.payload,{products:_aqxHydrateProducts(e.data.payload.products,_AQX_DEF_PRODUCTS)});s.current=!0;t(e=>{if(n.orders&&e.orders&&n.orders.length>e.orders.length){let t=n.orders[0];t&&(a(t.id),c(`New Order Received: ${t.id}`,`${t.customerName} placed a ${t.type} order.`,`success`))}return n})}};let n=e=>{if(e.key===me&&e.newValue)try{let n=JSON.parse(e.newValue);if(n&&n.products){n.products=_aqxHydrateProducts(n.products,_AQX_DEF_PRODUCTS);s.current=!0;t(n)}}catch{}};return window.addEventListener(`storage`,n),()=>{e.close(),window.removeEventListener(`storage`,n)}},[c]);";
appStr = replaceExact(appStr, oldSync, newSync, "sync_compact");

// 3. Upgrade AqxCatalogEditModal:
//    - Auto-apply pasted URL on Save Changes (even if user didn't click Apply!)
//    - Clear status feedback ("Photo ready — tap Save Changes")
//    - Escape key closes modal cleanly
//    - Key on modal guarantees fresh state when switching items
//    - Compress uploaded images slightly tighter (max 520px, quality 0.78)
appStr = appStr.replace(
  "let maxW=560,maxH=420;",
  "let maxW=520,maxH=390;"
);

const oldModalState = "let[showGallery,setShowGallery]=l.useState(!1);\n  let patch=p=>{setErr(``);setDraft(prev=>Object.assign({},prev,p))};";
const newModalState = "let[showGallery,setShowGallery]=l.useState(!1);\n  let[photoNotice,setPhotoNotice]=l.useState(``);\n  l.useEffect(()=>{let onKey=ev=>{if(ev.key===`Escape`)close()};window.addEventListener(`keydown`,onKey);return()=>window.removeEventListener(`keydown`,onKey)},[close]);\n  let patch=p=>{setErr(``);setDraft(prev=>Object.assign({},prev,p))};";
appStr = replaceExact(appStr, oldModalState, newModalState, "modal_state_esc");

// Update handleFile / applyUrl / resetPhoto / resetAll to set photoNotice
appStr = replaceExact(
  appStr,
  "patch({image:dataUrl,imageFit:`contain`,imagePosition:`50% 50%`,imageScale:1});\n      setUrlInput(``);",
  "patch({image:dataUrl,imageFit:`contain`,imagePosition:`50% 50%`,imageScale:1});\n      setUrlInput(``);\n      setPhotoNotice(`Photo loaded — tap Save Changes to update.`);",
  "handle_file_notice"
);
appStr = replaceExact(
  appStr,
  "patch({image:u,imageFit:`contain`,imagePosition:`50% 50%`,imageScale:1});",
  "patch({image:u,imageFit:`contain`,imagePosition:`50% 50%`,imageScale:1});\n    setPhotoNotice(`Image URL applied — tap Save Changes.`);",
  "apply_url_notice"
);
appStr = replaceExact(
  appStr,
  "setUrlInput(def.image&&!def.image.startsWith(`data:`)?def.image:``);\n  };\n  let resetAll=",
  "setUrlInput(def.image&&!def.image.startsWith(`data:`)?def.image:``);\n    setPhotoNotice(`Default photo restored — tap Save Changes.`);\n  };\n  let resetAll=",
  "reset_photo_notice"
);

// Auto-apply typed URL inside handleSubmit if user didn't click Apply!
const oldSubmitStart = "let handleSubmit=ev=>{\n    ev.preventDefault();\n    let msg=_aqxValidateProductDraft(draft);";
const newSubmitStart = "let handleSubmit=ev=>{\n    ev.preventDefault();\n    let typedUrl=urlInput.trim();\n    let effDraft=draft;\n    if(typedUrl&&typedUrl!==draft.image&&typedUrl!==(item.image||``)){\n      if(!_aqxIsSafeImageUrl(typedUrl)){setErr(`Enter a valid https://, http://, or /assets/... image URL.`);return}\n      effDraft=Object.assign({},draft,{image:typedUrl,imageFit:`contain`,imagePosition:`50% 50%`,imageScale:1});\n    }\n    let msg=_aqxValidateProductDraft(effDraft);";
appStr = replaceExact(appStr, oldSubmitStart, newSubmitStart, "submit_auto_apply_url");

// Save from effDraft instead of draft
appStr = replaceExact(
  appStr,
  "let catObj=_AQX_DEF_CATS.find(c=>c.id===draft.category);\n    let qty=Math.max(0,Math.round(Number(draft.stockQty)||0));\n    let finalInStock=qty===0?!1:Boolean(draft.inStock);\n    save(item.id,{\n      name:draft.name.trim(),\n      sku:draft.sku.trim(),\n      category:draft.category,\n      categoryLabel:catObj?catObj.label:item.categoryLabel,\n      mrp:Math.round(Number(draft.mrp)),\n      retailPrice:Math.round(Number(draft.retailPrice)),\n      wholesalePrice:Math.round(Number(draft.wholesalePrice)),\n      moq:Math.max(1,Math.round(Number(draft.moq))),\n      stockQty:finalInStock?qty:0,\n      inStock:finalInStock,\n      highlightTag:draft.highlightTag.trim()||void 0,\n      shortDesc:draft.shortDesc.trim(),\n      image:draft.image.trim(),\n      imageFit:draft.imageFit,\n      imagePosition:draft.imagePosition,\n      imageScale:draft.imageScale\n    });",
  "let catObj=_AQX_DEF_CATS.find(c=>c.id===effDraft.category);\n    let qty=Math.max(0,Math.round(Number(effDraft.stockQty)||0));\n    let finalInStock=qty===0?!1:Boolean(effDraft.inStock);\n    save(item.id,{\n      name:effDraft.name.trim(),\n      sku:effDraft.sku.trim(),\n      category:effDraft.category,\n      categoryLabel:catObj?catObj.label:item.categoryLabel,\n      mrp:Math.round(Number(effDraft.mrp)),\n      retailPrice:Math.round(Number(effDraft.retailPrice)),\n      wholesalePrice:Math.round(Number(effDraft.wholesalePrice)),\n      moq:Math.max(1,Math.round(Number(effDraft.moq))),\n      stockQty:finalInStock?qty:0,\n      inStock:finalInStock,\n      highlightTag:effDraft.highlightTag.trim()||void 0,\n      shortDesc:effDraft.shortDesc.trim(),\n      image:effDraft.image.trim(),\n      imageFit:effDraft.imageFit,\n      imagePosition:effDraft.imagePosition,\n      imageScale:effDraft.imageScale\n    });",
  "submit_save_effdraft"
);

// Show photoNotice cleanly right under image URL input
appStr = replaceExact(
  appStr,
  "V.jsx(`button`,{type:`button`,onClick:applyUrl,className:`h-8 shrink-0 rounded-full border border-[#2D4C26] bg-white px-3 text-[11px] font-semibold text-[#2D4C26] cursor-pointer dark:border-[#8CC470] dark:bg-[#19261A] dark:text-[#8CC470]`,children:`Apply`})\n          ]})",
  "V.jsx(`button`,{type:`button`,onClick:applyUrl,className:`h-8 shrink-0 rounded-full border border-[#2D4C26] bg-white px-3 text-[11px] font-semibold text-[#2D4C26] cursor-pointer dark:border-[#8CC470] dark:bg-[#19261A] dark:text-[#8CC470]`,children:`Apply`})\n          ]}),\n          photoNotice&&V.jsx(`p`,{className:`mt-2 rounded-lg bg-[#DCFCE7] px-2.5 py-1 text-[10.5px] font-semibold text-[#15803D] dark:bg-[#132E1B] dark:text-[#6EE7A0]`,children:photoNotice})" ,
  "show_photo_notice"
);

// Pass key on gallery click notice & modal mount
appStr = replaceExact(
  appStr,
  "patch({image:g.url,imageFit:g.fit,imagePosition:`50% 50%`,imageScale:1});setUrlInput(g.url.startsWith(`data:`)?``:g.url)",
  "patch({image:g.url,imageFit:g.fit,imagePosition:`50% 50%`,imageScale:1});setUrlInput(g.url.startsWith(`data:`)?``:g.url);setPhotoNotice(`Gallery photo selected — tap Save Changes.`);",
  "gallery_notice"
);

appStr = replaceExact(
  appStr,
  "aqxEditItem&&V.jsx(AqxCatalogEditModal,{product:aqxEditItem,onClose:()=>setAqxEditId(null),onSave:f})",
  "aqxEditItem&&V.jsx(AqxCatalogEditModal,{product:aqxEditItem,onClose:()=>setAqxEditId(null),onSave:f},aqxEditItem.id)",
  "modal_key"
);

// 4. Re-serialize safely
const outHtml = html.slice(0, a + 8) + JSON.stringify(appStr).replace(/<\/script/gi, "<\\/script") + ";" + html.slice(r);
fs.writeFileSync(FILE, outHtml, "utf8");

// Syntax-check extracted ES module
const modStart = appStr.indexOf('<script type="module"');
const modBody = appStr.slice(appStr.indexOf(">", modStart) + 1, appStr.indexOf("</script>", modStart));
fs.writeFileSync(".playwright-cli/check_bundle.mjs", modBody, "utf8");

console.log("Applied storage compaction + URL auto-apply + Escape/notice fixes! Size:", outHtml.length);
