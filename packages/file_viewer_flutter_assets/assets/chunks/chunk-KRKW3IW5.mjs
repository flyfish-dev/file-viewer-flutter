import{a as w,b as I,c as N}from"./chunk-VP3AJ32M.mjs";import{b as L,d as T,e as V}from"./chunk-YRU7PR5V.mjs";import{f as M,h as Z,i as R}from"./chunk-XWJCXXNR.mjs";import{a as $}from"./chunk-EXTZLLYL.mjs";import{l as O,m as W,s as F}from"./chunk-6IZNB5OC.mjs";var G='<span class="msdoc-page-break"></span>',U='<p class="msdoc-paragraph"><br></p>',E={width:794,height:1123},y=.24,_=3,j=.15,Y=`
.msdoc-stage{
  box-sizing:border-box;
  min-height:100%;
  padding:32px 24px 48px;
  background:var(--file-viewer-render-surface-background,#ececec);
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:24px;
}
.msdoc-page{
  width:min(100%,794px);
  box-sizing:border-box;
}
.msdoc-page > .msdoc-root{
  box-sizing:border-box;
  width:100%;
  max-width:none;
  min-height:1123px;
  padding:clamp(24px,7%,96px) clamp(20px,6%,88px);
  background:#fff;
  border:1px solid #d9d9d9;
  box-shadow:0 1px 3px rgba(0,0,0,0.08), 0 12px 32px rgba(0,0,0,0.12);
  overflow-wrap:anywhere;
}
/* \u8868\u683C\u4E0D\u80FD\u6CBF\u7528\u6B63\u6587\u7684 anywhere \u65AD\u8BCD\uFF0C\u5426\u5219\u65E7 DOC \u7684\u5217\u5BBD\u548C\u5355\u5143\u683C\u5185\u5BB9\u4F1A\u88AB\u8FC7\u5EA6\u538B\u7F29\u3002 */
.msdoc-page .msdoc-table{
  display:table;
  width:auto;
  max-width:100%;
  table-layout:fixed;
  border-collapse:collapse;
  border-spacing:0;
}
.msdoc-page .msdoc-table tbody,
.msdoc-page .msdoc-table tr{
  width:auto;
}
.msdoc-page .msdoc-cell{
  min-width:1.5em;
  padding:4px 6px;
  vertical-align:top;
  word-break:normal;
  overflow-wrap:normal;
  white-space:normal;
}
.msdoc-page .msdoc-cell .msdoc-paragraph{
  margin:0 0 4px;
  word-break:normal;
  overflow-wrap:break-word;
}
.msdoc-page .msdoc-cell .msdoc-paragraph:last-child{
  margin-bottom:0;
}
.msdoc-page .msdoc-cell span{
  white-space:normal;
}
.msdoc-page .msdoc-page-break{
  display:none;
}
[data-viewer-theme='dark'] .msdoc-stage{
  background:var(--file-viewer-render-surface-background,#111827);
}
[data-viewer-theme='dark'] .msdoc-page > .msdoc-root{
  color-scheme:dark;
  background:#161b22;
  border-color:rgba(139,148,158,.24);
  color:#e6edf3;
  box-shadow:0 18px 44px rgba(0,0,0,.36);
}
[data-viewer-theme='dark'] .msdoc-page > .msdoc-root span[style*='color:#000000']{
  color:#e6edf3!important;
}
[data-viewer-theme='dark'] .msdoc-page .msdoc-link{
  color:#58a6ff;
}
[data-viewer-theme='dark'] .msdoc-page .msdoc-attachment{
  border-color:rgba(139,148,158,.3);
  background:#21262d;
  color:#58a6ff;
}
@media (prefers-color-scheme:dark){
  [data-viewer-theme='system'] .msdoc-stage{
    background:var(--file-viewer-render-surface-background,#111827);
  }
  [data-viewer-theme='system'] .msdoc-page > .msdoc-root{
    color-scheme:dark;
    background:#161b22;
    border-color:rgba(139,148,158,.24);
    color:#e6edf3;
    box-shadow:0 18px 44px rgba(0,0,0,.36);
  }
  [data-viewer-theme='system'] .msdoc-page > .msdoc-root span[style*='color:#000000']{
    color:#e6edf3!important;
  }
  [data-viewer-theme='system'] .msdoc-page .msdoc-link{
    color:#58a6ff;
  }
  [data-viewer-theme='system'] .msdoc-page .msdoc-attachment{
    border-color:rgba(139,148,158,.3);
    background:#21262d;
    color:#58a6ff;
  }
}
@media (max-width: 860px){
  .msdoc-stage{
    padding:16px 12px 24px;
    gap:16px;
  }
  .msdoc-page{
    width:100%;
  }
  .msdoc-page > .msdoc-root{
    min-height:auto;
    padding:24px 20px;
    box-shadow:none;
  }
}
`,J=`
.msdoc-zoom-viewer{
  box-sizing:border-box;
  height:100%;
  overflow:auto;
  background:var(--file-viewer-render-surface-background,#ececec);
}
[data-viewer-theme='dark'] .msdoc-zoom-viewer{
  background:var(--file-viewer-render-surface-background,#111827);
}
@media (prefers-color-scheme:dark){
  [data-viewer-theme='system'] .msdoc-zoom-viewer{
    background:var(--file-viewer-render-surface-background,#111827);
  }
}
.msdoc-zoom-viewer .msdoc-stage{
  min-width:max-content;
}
.msdoc-zoom-viewer .msdoc-page{
  position:relative;
  max-width:none;
  overflow:visible;
}
.msdoc-zoom-viewer .msdoc-page > .msdoc-root{
  position:absolute;
  top:0;
  left:50%;
  width:${E.width}px;
  max-width:none;
  margin:0;
  transform-origin:top center;
}
`,Q=r=>r.ownerDocument.defaultView;function q(r){return r.replace(/<(p|table|section)([^>]*?)style="([^"]*?\bbreak-before\s*:\s*page;?[^"]*?)"([^>]*)>/gi,o=>`${G}${o}`)}function ee(r,o){return o?.length&&o.every(i=>w(i.width)&&w(i.height))?`<div class="msdoc-stage">${o.map(i=>`<section class="msdoc-page" data-msdoc-page-width="${i.width}" data-msdoc-page-height="${i.height}"><div class="msdoc-root" style="width:${i.width}px;min-height:${i.height}px;padding:0">${i.html}</div></section>`).join("")}</div>`:`<div class="msdoc-stage">${q(r).split(G).map(i=>`<section class="msdoc-page"><div class="msdoc-root">${i||U}</div></section>`).join("")}</div>`}function D(r){let o=Number(r.dataset.msdocPageWidth),e=Number(r.dataset.msdocPageHeight);return w(o)&&w(e)?{width:o,height:e}:E}function oe(r){let o=r.cloneNode(!0);return o.classList.remove("msdoc-zoom-viewer"),o.querySelectorAll("style[data-msdoc-zoom]").forEach(e=>e.remove()),o.querySelectorAll(".msdoc-stage, .msdoc-page, .msdoc-root").forEach(e=>{e.style.height="auto",e.style.maxHeight="none",e.style.overflow="visible",e.style.transform="none"}),o.querySelectorAll(".msdoc-page").forEach((e,l)=>{let i=D(e);e.dataset.viewerPrintPageIndex=String(l),Z(e,i,{heightMode:"min"}),e.style.position="relative",e.style.width=M(i.width),e.style.maxWidth="none",e.style.margin="0 auto 18px";let a=e.querySelector(".msdoc-root");a&&(a.style.position="relative",a.style.top="auto",a.style.left="auto",a.style.width=M(i.width),a.style.maxWidth="none",a.style.minHeight=M(i.height),a.style.height="auto",a.style.transform="none",a.style.transformOrigin="top left",a.style.boxShadow="none",a.style.border="0",a.style.overflow="visible")}),o.innerHTML}function re(r){let o=r.querySelector(".msdoc-page"),e=o?D(o):E;return R({selector:".viewer-export-content .msdoc-page",width:e.width,height:e.height,heightMode:"min"})}function te(r){let o=Array.from(r.querySelectorAll(".msdoc-page"));if(!o.length)return()=>{};r.classList.add("msdoc-zoom-viewer");let e=Q(r),l=e?.ResizeObserver,i=r.ownerDocument.createElement("style");i.dataset.msdocZoom="true",i.textContent=J,r.prepend(i);let a=$(),c=0,m=1,d=1,n=1,p=t=>I(t,y,_),v=()=>{let t=d,s=n,f=!1;o.forEach(g=>{let u=g.querySelector(".msdoc-root");if(!u)return;let k=D(g),b=u.offsetWidth||k.width,P=Math.max(u.scrollHeight,u.offsetHeight,k.height),X=Math.max(r.clientWidth-48,120),H=Math.min(1,Math.max(y,X/b)),z=p(H*m);f||(t=z,s=H,f=!0),u.style.transform=`translateX(-50%) scale(${z})`,g.style.width=`${Math.ceil(Math.max(b*z,120))}px`,g.style.height=`${Math.ceil(P*z)}px`}),f&&(d=t,n=s,a.emit())},A=()=>{if(!e){v();return}e.cancelAnimationFrame(c),c=e.requestAnimationFrame(()=>{v()})},x=()=>({scale:d,label:`${Math.round(d*100)}%`,canZoomIn:d<_,canZoomOut:d>y,canReset:m!==1,minScale:y,maxScale:_}),S=t=>(w(t)&&(m=t,e?.cancelAnimationFrame(c),v()),x()),C=t=>w(t)?S(p(t)/n):x(),B=()=>{var t;let s=(t=o[0])===null||t===void 0?void 0:t.querySelector(".msdoc-root");return!s?.offsetWidth||!s.offsetHeight?null:{width:s.offsetWidth,height:Math.max(s.scrollHeight,s.offsetHeight)}},K=t=>{var s,f;let g=B(),u=N(r,t);if(!g||!u)return{applied:!1,mode:t.mode,resize:t.resize,source:t.source,reason:"unmeasurable",provider:"zoom"};let k=t.mode==="auto"?"width":t.mode,b=F({mode:k,viewportWidth:u.width,viewportHeight:u.height,contentWidth:g.width,contentHeight:g.height,currentScale:d,minScale:(s=t.minScale)!==null&&s!==void 0?s:y,maxScale:(f=t.maxScale)!==null&&f!==void 0?f:_});if(!b||!w(b))return{applied:!1,mode:t.mode,resize:t.resize,source:t.source,reason:"unmeasurable",provider:"zoom"};let P=C(b);return{applied:!0,mode:t.mode,resize:t.resize,scale:P.scale,source:t.source,provider:"zoom"}};r.dataset.viewerZoomProvider="doc",O(r,{zoomIn:()=>S((d+j)/Math.max(n,.01)),zoomOut:()=>S((d-j)/Math.max(n,.01)),resetZoom:()=>S(1),setZoom:C,fit:K,getState:x,subscribe:a.subscribe});let h=l?new l(A):null;return h?.observe(r),o.forEach(t=>{let s=t.querySelector(".msdoc-root");s&&h?.observe(s)}),v(),()=>{e?.cancelAnimationFrame(c),h?.disconnect(),W(r),i.remove(),r.classList.remove("msdoc-zoom-viewer")}}async function ie(r,o,e){var l,i,a,c,m,d,n,p,v;let A=await V(r,{renderOptions:{reviewMode:(a=(i=(l=e?.options)===null||l===void 0?void 0:l.docx)===null||i===void 0?void 0:i.reviewMode)!==null&&a!==void 0?a:"all",css:L(),externalLinkPolicy:(d=(m=(c=e?.options)===null||c===void 0?void 0:c.docx)===null||m===void 0?void 0:m.externalLinkPolicy)!==null&&d!==void 0?d:"block",externalResourcePolicy:(v=(p=(n=e?.options)===null||n===void 0?void 0:n.docx)===null||p===void 0?void 0:p.externalResourcePolicy)!==null&&v!==void 0?v:"block"}});return ae(A,o,e)}function ae(r,o,e){var l,i;let a=o.ownerDocument.defaultView;if(!a)throw new Error("The DOC target must belong to a browser document");let c=o.ownerDocument.createElement("style");c.dataset.msdoc="",c.textContent=`${r.css}
${Y}`;let m=o.ownerDocument.createElement("div");m.append(T(ee(r.html,r.layoutPages),a)),o.replaceChildren(c,...Array.from(m.childNodes));let d=te(o);return(l=e?.registerExportAdapter)===null||l===void 0||l.call(e,{includeDocumentStyles:!1,getPrintMaskPages:()=>Array.from(o.querySelectorAll(".msdoc-page")),printStyle:()=>re(o),toHtml:()=>oe(o)}),(i=e?.registerThumbnailAdapter)===null||i===void 0||i.call(e,{getTarget:()=>o.querySelector(".msdoc-page")||o}),{$el:o,unmount(){var n,p;(n=e?.registerExportAdapter)===null||n===void 0||n.call(e,null),(p=e?.registerThumbnailAdapter)===null||p===void 0||p.call(e,null),d(),o.replaceChildren()}}}export{ie as a,ae as b};
