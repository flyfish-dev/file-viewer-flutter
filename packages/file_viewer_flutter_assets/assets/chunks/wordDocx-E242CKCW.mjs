import{a as L,b as ie,c as re}from"./chunk-VP3AJ32M.mjs";import{f as H,g as q,h as V,i as ee}from"./chunk-XWJCXXNR.mjs";import{E as O,M as $,N as B,h as R,xb as oe}from"./chunk-EVOJWLDG.mjs";import{c as K,d as j}from"./chunk-VIIKBQQC.mjs";import"./chunk-XTDC64UI.mjs";import"./chunk-ZQFNDGVN.mjs";import{a as J}from"./chunk-EXTZLLYL.mjs";import{l as X,m as G,s as Y}from"./chunk-6IZNB5OC.mjs";import{j as Q}from"./chunk-VBB2XZSK.mjs";import"./chunk-M6L4U24C.mjs";function U(e,o){var r;if(!e)return o;let t=((r=e.ownerDocument.defaultView)===null||r===void 0?void 0:r.getComputedStyle(e).minHeight)||"",l=/^(\d+(?:\.\d+)?)px$/.exec(t.trim()),c=l?Number(l[1]):0;return Number.isFinite(c)&&c>0?c:o}function te(e,o,r){let t=e.querySelector(".docx-wrapper");if(!t)return()=>{};let l=e.ownerDocument.defaultView,c=l?.MutationObserver,d=!1,a=[],i=()=>{if(d||t.dataset.docxPaginating==="true"||t.dataset.docxPaginationScheduled==="true")return;let p=[];for(let u of Array.from(t.children))if(u.matches("section.docx")){let n=e.ownerDocument.createElement("div");n.className=o?"docx-page-frame":"docx-flow-frame",n.dataset.docxResponsiveFrame="true";let m=l?.getComputedStyle(u).backgroundColor;m&&n.style.setProperty("--file-viewer-docx-page-background",m),u.before(n),n.appendChild(u),p.push(n)}else u.getAttribute("data-docx-responsive-frame")==="true"&&p.push(u);(p.length!==a.length||p.some((u,n)=>u!==a[n]))&&(a=p,r([...a]))},v=c?new c(i):null;return v?.observe(t,{childList:!0,attributes:!0,attributeFilter:["data-docx-paginating","data-docx-pagination-scheduled","data-docx-paginated"]}),i(),()=>{d=!0,v?.disconnect(),a=[]}}var z={width:794,height:1123},ue=new Set(["file:","about:","data:"]),C=.24,T=3,ne=.15,ve=20555,fe=e=>{let o=typeof e.renderAsync=="function"?e:e.default;if(!o||typeof o.renderAsync!="function")throw new TypeError("@file-viewer/docx did not expose a compatible renderAsync function.");return o},me=(()=>{let e={module:null,async load(){return this.module||(this.module=import("./docx-preview-E57EQTKB.mjs")),this.module}};return async()=>fe(await e.load())})(),pe=(e,o)=>{if((e.byteLength>=4?new DataView(e).getUint16(0,!1):0)!==ve)throw new Error(Q(o?.i18n||o?.options)("word.error.invalidDocx"))},S=e=>e.ownerDocument.defaultView,he=e=>{var o,r,t;let l=[e.ownerDocument.URL,(r=(o=S(e))===null||o===void 0?void 0:o.location)===null||r===void 0?void 0:r.href,(t=globalThis.location)===null||t===void 0?void 0:t.href].filter(Boolean);for(let c of l)try{return new URL(c).protocol}catch{}return""},we=(e,o)=>{var r,t;return o?.worker===!1?!1:o?.worker===!0?!0:!!(((t=(r=S(e))===null||r===void 0?void 0:r.Worker)!==null&&t!==void 0?t:globalThis.Worker)&&o?.workerUrl&&!ue.has(he(e)))},xe=e=>{var o;let r=S(e),t=(o=r?.matchMedia)!==null&&o!==void 0?o:globalThis.matchMedia;return typeof t=="function"&&t("(prefers-color-scheme: dark)").matches},ge=(e,o,r)=>{var t;if(r?.darkMode!==void 0)return r.darkMode;let l=oe((t=o?.options)===null||t===void 0?void 0:t.theme);return l==="dark"?!0:l==="light"?!1:xe(e)},ae=(e,o)=>!e||o?e:/[?&]file-viewer-docx=[^&#]*/.test(e)?e.replace(/([?&])file-viewer-docx=[^&#]*/,`$1file-viewer-docx=${R}`):`${e}${e.includes("?")?"&":"?"}file-viewer-docx=${R}`,ye=(e,o,r)=>{var t,l,c,d,a;let i=(t=o?.options)===null||t===void 0?void 0:t.docx,v=O(e.ownerDocument),p=we(e,i),u=i?.visualPagination===!0,n=ge(e,o,i),m=y=>{(y.phase==="render"||y.phase==="layout"||y.phase==="done")&&r()},M=(l=i?.externalLinkPolicy)!==null&&l!==void 0?l:"block",k=(c=i?.externalResourcePolicy)!==null&&c!==void 0?c:"block",D=(d=i?.reviewMode)!==null&&d!==void 0?d:"all",f={useWorker:p,exposeDisplayTargets:i?.exposeDisplayTargets===!0,reviewMode:D,renderComments:D==="all",breakPages:!0,fixedPageHeight:u,ignoreLastRenderedPageBreak:(a=i?.ignoreLastRenderedPageBreak)!==null&&a!==void 0?a:!u,externalLinkPolicy:M,externalResourcePolicy:k,darkMode:n,reviewPresentation:"inline",progress:m};return p&&(f.workerUrl=ae($(i,v),!!i?.workerUrl),f.workerJsZipUrl=ae(B(i,v),!!i?.workerJsZipUrl)),i?.workerTimeout!==void 0&&(f.workerTimeout=i.workerTimeout),i?.renderPageBatchSize!==void 0?f.renderPageBatchSize=i.renderPageBatchSize:i?.progressive===!1&&(f.renderPageBatchSize=Number.MAX_SAFE_INTEGER),i?.renderYieldEveryMs!==void 0&&(f.renderYieldEveryMs=i.renderYieldEveryMs),i?.strictWordCompatibility!==void 0&&(f.strictWordCompatibility=i.strictWordCompatibility),i?.paginationTolerance!==void 0&&(f.paginationTolerance=i.paginationTolerance),i?.maxDynamicPaginationPasses!==void 0&&(f.maxDynamicPaginationPasses=i.maxDynamicPaginationPasses),i?.awaitLayout!==void 0&&(f.awaitLayout=i.awaitLayout),i?.preserveComplexFieldResults!==void 0&&(f.preserveComplexFieldResults=i.preserveComplexFieldResults),i?.updatePageReferences!==void 0&&(f.updatePageReferences=i.updatePageReferences),i?.hideWebHiddenContent!==void 0&&(f.hideWebHiddenContent=i.hideWebHiddenContent),i?.renderAltChunks!==void 0&&(f.renderAltChunks=i.renderAltChunks),f},be=(e,o)=>{var r;let t=(r=S(o))===null||r===void 0?void 0:r.HTMLElement;return t?e instanceof t:e instanceof HTMLElement},Pe=`
.docx-fit-viewer {
  box-sizing: border-box;
  height: 100%;
  overflow: auto;
  background: var(--file-viewer-render-surface-background, #ececec);
  color-scheme: light;
}
.docx-fit-viewer[data-docx-dark-mode='true'] {
  background: var(--file-viewer-render-surface-background, #242424);
  color-scheme: dark;
}
.docx-fit-viewer .docx-wrapper {
  box-sizing: border-box;
  min-width: 0 !important;
  width: 100% !important;
  padding: 24px 14px 40px !important;
  background: var(--file-viewer-render-surface-background, #e7e9ec) !important;
}
.docx-fit-viewer[data-docx-dark-mode='true'] .docx-wrapper {
  background: var(--file-viewer-render-surface-background, #242424) !important;
}
.docx-fit-viewer .docx-page-frame {
  position: relative;
  width: 100%;
  min-width: 0;
  margin: 0 auto 24px;
  overflow: visible;
}
.docx-fit-viewer .docx-flow-frame {
  position: relative;
  width: 100%;
  min-width: 0;
  margin: 0 auto 28px;
  overflow: visible;
}
.docx-fit-viewer .docx-page-frame > section.docx,
.docx-fit-viewer .docx-flow-frame > section.docx {
  position: absolute;
  top: 0;
  left: 50%;
  margin: 0 !important;
  background-color: var(--file-viewer-docx-page-background, #fff);
  box-shadow: 0 2px 14px rgba(25, 35, 48, 0.18);
  box-sizing: border-box;
  overflow: hidden;
  transform-origin: top center;
}
.docx-fit-viewer[data-docx-dark-mode='true'] .docx-page-frame > section.docx,
.docx-fit-viewer[data-docx-dark-mode='true'] .docx-flow-frame > section.docx {
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.8);
  outline: 1px solid rgba(255, 255, 255, 0.15);
  outline-offset: -1px;
}
.docx-fit-viewer .docx-flow-frame > section.docx {
  height: auto !important;
  min-height: var(--docx-page-height, auto) !important;
  overflow: visible !important;
}
.docx-fit-viewer .docx-page-frame > section.docx > article,
.docx-fit-viewer .docx-flow-frame > section.docx > article {
  position: relative;
  z-index: 1;
}
`;function Se(e){let o=e.ownerDocument.createElement("style");return o.textContent=Pe,e.prepend(o),o}function ke(e,o){var r,t;e.classList.add("docx-fit-viewer");let l=Se(e),c=((t=(r=o?.options)===null||r===void 0?void 0:r.docx)===null||t===void 0?void 0:t.visualPagination)===!0,d=[],a=S(e),i=a?.ResizeObserver,v=0,p=1,u=1,n=1,m=J(),M=s=>ie(s,C,T),k=()=>{let s=u,h=n,g=!1;d.forEach(b=>{let x=b.firstElementChild;if(!be(x,e))return;x.style.transform="translateX(-50%)";let _=x.offsetWidth,E=c?x.offsetHeight:Math.max(x.scrollHeight,x.offsetHeight);if(!_||!E)return;let W=Math.max(e.clientWidth-28,120),N=Math.min(1,Math.max(C,W/_)),A=M(N*p);g||(s=A,h=N,g=!0),x.style.transform=`translateX(-50%) scale(${A})`,b.style.width=`${_*A}px`,b.style.maxWidth="none",b.style.height=`${Math.ceil(E*A)}px`}),g&&(u=s,n=h,m.emit())},D=()=>{if(!a){k();return}a.cancelAnimationFrame(v),v=a.requestAnimationFrame(()=>{k()})},f=()=>({scale:u,label:`${Math.round(u*100)}%`,canZoomIn:u<T,canZoomOut:u>C,canReset:p!==1,minScale:C,maxScale:T}),y=s=>(L(s)&&(p=s,a?.cancelAnimationFrame(v),k()),f()),I=s=>L(s)?y(M(s)/n):f(),de=()=>{for(let s of d){let h=F(s);if(h&&!(!h.offsetWidth||!h.offsetHeight))return{width:h.offsetWidth,height:P(s)?Math.max(h.scrollHeight,h.offsetHeight):h.offsetHeight}}return null},se=s=>{var h,g;let b=de(),x=re(e,s);if(!b||!x)return{applied:!1,mode:s.mode,resize:s.resize,source:s.source,reason:"unmeasurable",provider:"zoom"};let _=s.mode==="auto"?"width":s.mode,E=Y({mode:_,viewportWidth:x.width,viewportHeight:x.height,contentWidth:b.width,contentHeight:b.height,currentScale:u,minScale:(h=s.minScale)!==null&&h!==void 0?h:C,maxScale:(g=s.maxScale)!==null&&g!==void 0?g:T});if(!E||!L(E))return{applied:!1,mode:s.mode,resize:s.resize,source:s.source,reason:"unmeasurable",provider:"zoom"};let W=I(E);return{applied:!0,mode:s.mode,resize:s.resize,scale:W.scale,source:s.source,provider:"zoom"}};e.dataset.viewerZoomProvider="docx",X(e,{zoomIn:()=>y((u+ne)/Math.max(n,.01)),zoomOut:()=>y((u-ne)/Math.max(n,.01)),resetZoom:()=>y(1),setZoom:I,fit:se,getState:f,subscribe:m.subscribe});let w=i?new i(D):null;w?.observe(e);let ce=te(e,c,s=>{w?.disconnect(),w?.observe(e),d=s,d.forEach(h=>{let g=F(h);g&&w?.observe(g)}),D()});return k(),()=>{a?.cancelAnimationFrame(v),w?.disconnect(),ce(),G(e),l.remove(),e.classList.remove("docx-fit-viewer")}}function F(e){var o;let r=e.firstElementChild,t=(o=e.ownerDocument.defaultView)===null||o===void 0?void 0:o.HTMLElement;return t&&r instanceof t?r:null}function P(e){return!!e?.classList.contains("docx-flow-frame")}function le(e){return!!e?.classList.contains("docx-canvas-sheet")}function Z(e){let o=e?F(e):null;if(!o)return z;let r=q(o,z);return P(e)?{width:r.width,height:Math.max(o.scrollHeight||0,o.offsetHeight||0,U(o,z.height))}:r}function Ee(e,o){var r;if(le(e)){V(e,o),(r=e.dataset).viewerPrintPageIndex||(r.viewerPrintPageIndex="0"),e.classList.remove("docx-canvas-sheet-pending","docx-canvas-sheet-virtualized"),e.style.position="relative",e.style.contain="none",e.style.margin="0 auto 18px",e.style.boxShadow="none";return}let t=P(e),l=H(o.width),c=H(o.height);V(e,o,{heightMode:t?"min":"fixed"}),e.style.margin="0 auto 18px";let d=F(e);d&&(d.style.position="relative",d.style.top="auto",d.style.left="auto",d.style.width=l,d.style.maxWidth="none",d.style.minHeight=t?"0":c,d.style.height=t?"auto":c,d.style.margin="0 auto",d.style.transform="none",d.style.transformOrigin="top left",d.style.overflow=t?"visible":"hidden",d.style.boxShadow="none")}function De(e){let o=Array.from(e.querySelectorAll(".docx-page-frame, .docx-flow-frame, .docx-canvas-sheet")),r=o[0],t=Z(r),l=le(r)?".viewer-export-content .docx-canvas-sheet":P(r)?".viewer-export-content .docx-flow-frame":".viewer-export-content .docx-page-frame";return ee({selector:l,width:t.width,height:P(r)?U(F(r),z.height):t.height,heightMode:P(r)?"min":"fixed",pages:o.some(P)?void 0:o.map(Z)})}async function _e(e){let o=S(e),r=!!e.querySelector(".docx-canvas-sheet"),t=o?.__docxCanvasMaterializeAllPages,l=!1;r&&typeof t=="function"&&(await t.call(o,"file-viewer-print-snapshot"),await j(o),l=!0);try{let c=".docx-page-frame, .docx-flow-frame, .docx-canvas-sheet",d=Array.from(e.querySelectorAll(c)),a=e.cloneNode(!0);a.querySelectorAll('[data-docx-change-kind="comment"]').forEach(n=>n.remove()),K(e,a);let i=a.querySelector(".docx-wrapper"),v=i?i.cloneNode(!1):e.ownerDocument.createElement("div");v.classList.add("docx-print-document"),v.style.padding="0",v.style.background="transparent";let p=Array.from(a.querySelectorAll("style")).filter(n=>{var m;return!(!((m=n.textContent)===null||m===void 0)&&m.includes(".docx-fit-viewer"))}).map(n=>n.outerHTML).join("");return a.querySelectorAll(c).forEach((n,m)=>{n.dataset.viewerPrintPageIndex=String(m),Ee(n,Z(d[m])),v.appendChild(n.cloneNode(!0))}),v.childElementCount?`${p}<style>@media screen {
      .docx-print-document > :is(.docx-page-frame, .docx-flow-frame) > section.docx {
        background-color: var(--file-viewer-docx-page-background, #fff);
      }
    }</style>${v.outerHTML}`:a.innerHTML}finally{if(l&&o){let c=e.ownerDocument.createEvent("Event");c.initEvent("afterprint",!1,!1),o.dispatchEvent(c)}}}async function We(e,o,r){var t,l;pe(e,r),o.replaceChildren();let c=!1,d=()=>{var n;c||(c=!0,(n=r?.onProgressiveRender)===null||n===void 0||n.call(r))},a=ye(o,r,d),{defaultOptions:i,renderAsync:v,disposeRenderedDocument:p}=await me();o.dataset.docxWorker=a.useWorker?"self":"false",o.dataset.docxDarkMode=a.darkMode?"true":"false",await v(e,o,void 0,{...i,...a}),d();let u=ke(o,r);return(t=r?.registerExportAdapter)===null||t===void 0||t.call(r,{includeDocumentStyles:!1,getPrintMaskPages:()=>Array.from(o.querySelectorAll(".docx-page-frame, .docx-flow-frame, .docx-canvas-sheet")),beforeSnapshot:()=>{let n=S(o);n&&n.dispatchEvent(new n.Event("resize"))},printStyle:()=>De(o),toHtml:()=>_e(o)}),(l=r?.registerThumbnailAdapter)===null||l===void 0||l.call(r,{getTarget:()=>o.querySelector(".docx-page-frame, .docx-flow-frame, .docx-canvas-sheet")||o}),{$el:o,unmount(){var n,m;(n=r?.registerExportAdapter)===null||n===void 0||n.call(r,null),(m=r?.registerThumbnailAdapter)===null||m===void 0||m.call(r,null),u(),p(o),delete o.dataset.docxWorker,delete o.dataset.docxDarkMode,o.replaceChildren()}}}export{ye as createDocxOptions,We as default};
