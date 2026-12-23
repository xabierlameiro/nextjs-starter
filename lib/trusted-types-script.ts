/**
 * Inline script that registers the default Trusted Types policy. It runs in <head>
 * before any chunk is loaded.
 *
 * Turbopack loads chunks by assigning `script.src`, and React creates script elements
 * from an empty tag. `require-trusted-types-for 'script'` blocks both, which turns each
 * client-side navigation into a full page load. This policy allows exactly those two
 * cases. Returning null makes the browser throw, so every other sink stays closed.
 *
 * If you serve assets from a CDN (`assetPrefix`), allow that origin here.
 */
export const TRUSTED_TYPES_SCRIPT = `if(window.trustedTypes){trustedTypes.createPolicy('default',{createHTML:function(h){return h==='<script></'+'script>'?h:null},createScriptURL:function(u){var r=new URL(u,location.href);return r.origin===location.origin&&r.pathname.startsWith('/_next/static/')?u:null}})}`;
