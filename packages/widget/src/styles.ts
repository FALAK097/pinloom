export const CSS = `:host{all:initial}
.pl{--paper:#F5F5F4;--surface:#FFFFFF;--ink:#141312;--soft:#504B46;--mute:#6E6761;--line:#E2DFDC;--line-strong:#C8C3BE;--coral:#E54D2E;--coral-deep:#CE3F22;--primary:#E54D2E;--butter:#F9DFA0;--mint:#ECFDF3;--sky:#F0F9FF;--accent:#E54D2E;--font:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;font-family:var(--font);font-size:14px;line-height:1.5;font-weight:400;font-style:normal;color:var(--ink);text-align:left;letter-spacing:normal;word-spacing:normal;text-transform:none;text-indent:0;white-space:normal;direction:ltr;pointer-events:none;-webkit-font-smoothing:antialiased;}
.pl *,.pl *::before,.pl *::after{box-sizing:border-box}
.pl [hidden]{display:none!important}
.pl :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;appearance:none;-webkit-appearance:none;text-transform:none;letter-spacing:inherit;box-shadow:none}
.pl :where(button):disabled{cursor:default}
.pl :where(input,textarea){font:inherit;color:inherit;letter-spacing:inherit}
.pl :focus{outline:none}
.pl :focus-visible{outline:2px solid var(--primary);outline-offset:2px}
.pl ::selection{background:#FDE0D8;color:#7C1F0C}
.pl svg{display:block;flex:none}
.pl-launcher{position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));pointer-events:auto;display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 16px 0 8px;border:1px solid var(--line);border-radius:9999px;background:var(--surface);color:var(--ink);font-size:14px;font-weight:600;line-height:1;white-space:nowrap;box-shadow:0 16px 40px -8px rgba(20,19,18,.18),0 4px 12px -2px rgba(20,19,18,.06);transition:transform .14s cubic-bezier(.2,.8,.2,1),box-shadow .14s cubic-bezier(.2,.8,.2,1);animation:pl-pop .2s cubic-bezier(.2,.8,.2,1) backwards}
.pl-launcher:hover{transform:translateY(-1px)}
.pl-launcher:active{transform:translateY(0)}
.pl-launcher-ico{width:28px;height:28px;border-radius:6px;background:transparent;overflow:hidden;display:inline-grid;place-items:center;flex:none;color:#fff}
.pl-count{min-width:24px;height:24px;padding:0 8px;border-radius:9999px;background:var(--coral);color:#fff;font-size:12px;font-weight:600;display:inline-grid;place-items:center;line-height:1}
.pl-backdrop{position:fixed;inset:0;pointer-events:auto;background:rgba(20,19,18,.32);animation:pl-fade .14s ease backwards}
.pl-layer{position:fixed;inset:0;pointer-events:none;overflow:hidden}
.pl-box{position:fixed;left:0;top:0;border:2px solid var(--accent);border-radius:6px;background:rgba(229,77,46,.08);box-shadow:0 0 0 1px rgba(255,255,255,.95),0 0 0 4px rgba(229,77,46,.16)}
.pl-tag{position:fixed;left:0;top:0;max-width:min(320px,calc(100vw - 16px));padding:4px 8px;border-radius:6px;background:var(--ink);color:#fff;font-family:var(--mono);font-size:12px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 8px 24px rgba(20,19,18,.2)}
.pl-hint{position:fixed;top:calc(16px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);pointer-events:auto;display:flex;align-items:center;gap:8px;height:40px;padding:0 4px 0 12px;border:1px solid var(--line);border-radius:9999px;background:var(--surface);color:var(--ink);font-size:13px;font-weight:500;line-height:1;white-space:nowrap;box-shadow:0 16px 40px -8px rgba(20,19,18,.16);max-width:calc(100vw - 24px);animation:pl-down .2s cubic-bezier(.2,.8,.2,1) backwards}
.pl-pulse{width:8px;height:8px;border-radius:9999px;background:var(--coral);flex:none;animation:pl-pulse 1.4s ease-in-out infinite}
.pl-hint-touch{display:none}
.pl-kbd{display:inline-flex;align-items:center;justify-content:center;height:24px;padding:0 8px;border-radius:6px;border:1px solid var(--line);background:var(--paper);font-family:var(--mono);font-size:12px;font-weight:500;color:var(--soft)}
.pl-hintx{width:32px;height:32px;display:inline-grid;place-items:center;border-radius:9999px;color:var(--soft);background:transparent;flex:none;transition:background-color .14s ease}
.pl-hintx:hover{background:var(--paper);color:var(--ink)}
.pl-draftbar{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);pointer-events:auto;display:flex;align-items:center;gap:12px;height:48px;padding:0 8px 0 16px;border:1px solid var(--line);border-radius:9999px;background:var(--surface);color:var(--ink);font-size:13px;font-weight:500;line-height:1;white-space:nowrap;box-shadow:0 16px 40px -8px rgba(20,19,18,.16);max-width:calc(100vw - 24px);animation:pl-pop .2s cubic-bezier(.2,.8,.2,1) backwards}
.pl-draftbar-text{display:inline-flex;align-items:center;gap:8px}
.pl-draftbar-text::before{content:"";width:8px;height:8px;border-radius:9999px;background:var(--coral);display:inline-block;flex:none}
.pl-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 16px;border:1px solid var(--line-strong);border-radius:8px;background:var(--surface);color:var(--ink);font-size:14px;font-weight:500;line-height:1;white-space:nowrap;transition:background-color .14s ease,border-color .14s ease,opacity .14s ease}
.pl-btn:disabled{opacity:.48}
.pl-btn-primary{border-color:var(--coral);background:var(--coral);color:#fff}
.pl-btn-primary:not(:disabled):hover{background:var(--coral-deep);border-color:var(--coral-deep)}
.pl-btn-ghost{border-color:var(--line-strong);background:var(--surface);color:var(--ink)}
.pl-btn-ghost:not(:disabled):hover{background:var(--paper);border-color:var(--mute)}
.pl-btn-dark{background:var(--ink);color:#fff;border-color:var(--ink)}
.pl-btn-dark:hover{background:#2E2D2B}
.pl-btn-sm,.pl-btn-xs{height:32px;padding:0 12px;font-size:13px;background:var(--surface);border-color:var(--line)}
.pl-full{width:100%}
.pl-grow{flex:1 1 auto}
.pl-panel{position:fixed;top:16px;right:16px;bottom:16px;width:392px;max-width:calc(100vw - 32px);pointer-events:auto;display:flex;flex-direction:column;overflow:hidden;background:var(--surface);border:1px solid var(--line);border-radius:16px;box-shadow:0 16px 40px -8px rgba(20,19,18,.18),0 4px 12px -2px rgba(20,19,18,.06);animation:pl-pop .2s cubic-bezier(.2,.8,.2,1) backwards}
.pl-head{padding:16px;background:var(--surface);border-bottom:1px solid var(--line);flex:none}
.pl-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
.pl-brand{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;line-height:1}
.pl-brandmark{width:24px;height:24px;border-radius:6px;background:transparent;overflow:hidden;display:inline-grid;place-items:center;color:#fff;flex:none}
.pl-project{display:inline-block;max-width:100%;height:24px;line-height:22px;padding:0 12px;border:1px solid #F7CFC4;border-radius:9999px;background:#FFF1ED;color:#A83219;font-size:12px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
.pl-title{margin:8px 0 0;font-size:18px;line-height:1.25;font-weight:600;letter-spacing:-.015em;overflow-wrap:anywhere}
.pl-sub{margin:4px 0 0;font-size:13px;line-height:1.45;color:var(--soft)}
.pl-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:16px}
.pl-sectionrow{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:8px}
.pl-kicker{margin:0;font-size:12px;font-weight:500;color:var(--mute)}
.pl-mini{font-size:12px;font-weight:500;color:var(--mute);white-space:nowrap}
.pl-notes{display:flex;flex-direction:column;gap:8px}
.pl-note{border:1px solid var(--line);border-radius:12px;background:var(--paper);padding:12px;overflow-wrap:anywhere}
.pl-note-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.pl-type{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:1px solid var(--line);border-radius:9999px;background:var(--surface);font-size:12px;font-weight:500;line-height:1;white-space:nowrap;color:var(--soft)}
.pl-dot{width:8px;height:8px;border-radius:9999px;display:inline-block;flex:none;background:var(--surface)}
.pl-t-change .pl-dot,.pl-t-copy .pl-dot{background:#0284C7}
.pl-t-bug .pl-dot{background:#D92D20}
.pl-t-question .pl-dot{background:#D97706}
.pl-status{margin-left:auto;display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:1px solid var(--line);border-radius:9999px;font-size:12px;font-weight:500;line-height:1;white-space:nowrap}
.pl-status i{width:6px;height:6px;border-radius:9999px;display:inline-block;flex:none}
.pl-st-open{background:#FFFAEB;border-color:#F9DFA0;color:#9A4A06}
.pl-st-open i{background:#D97706}
.pl-st-res{background:var(--mint);border-color:#B7E9CC;color:#0D7A3C}
.pl-st-res i{background:#12A150}
.pl-note-text{margin:8px 0 0;font-size:14px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--ink)}
.pl-sel{display:inline-block;max-width:100%;margin-top:8px;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--soft);font-family:var(--mono);font-size:12px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
.pl-note-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-top:8px}
.pl-badge,.pl-path{display:inline-flex;align-items:center;max-width:100%;height:22px;padding:0 8px;border:1px solid var(--line);border-radius:9999px;background:var(--surface);color:var(--soft);font-size:11px;font-weight:500;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl-path{font-family:var(--mono);min-width:0;flex:0 1 auto}
.pl-reply{margin-top:8px;padding:8px 12px;border-radius:8px;background:#FFF1ED;border:1px solid #F7CFC4}
.pl-reply-who{display:block;font-size:12px;font-weight:600;color:#A83219}
.pl-reply-text{margin:4px 0 0;font-size:13px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
.pl-empty{border:1px dashed var(--line-strong);border-radius:12px;padding:24px 16px;text-align:center;color:var(--soft);display:flex;flex-direction:column;align-items:center;gap:4px;background:var(--paper)}
.pl-empty strong{font-size:14px;font-weight:600;color:var(--ink)}
.pl-empty span{font-size:13px;line-height:1.45}
.pl-empty-sm{padding:16px 12px}
.pl-banner{display:flex;gap:8px;align-items:flex-start;margin-bottom:12px;padding:12px;border:1px solid #B7E9CC;border-radius:12px;background:var(--mint);font-size:13px;line-height:1.45;color:#0D7A3C}
.pl-banner-ico{width:24px;height:24px;border-radius:9999px;background:var(--surface);color:#12A150;display:inline-grid;place-items:center;flex:none}
.pl-banner strong{display:block;font-size:14px;font-weight:600}
.pl-banner span{display:block}
.pl-foot{padding:12px 16px calc(16px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line);background:var(--surface);display:flex;flex-direction:column;gap:8px;flex:none}
.pl-foot .pl-btn{height:44px;font-size:14px}
.pl-sheet{position:fixed;right:16px;bottom:16px;width:400px;max-width:calc(100vw - 32px);max-height:min(80vh,660px);pointer-events:auto;display:flex;flex-direction:column;overflow:hidden;background:var(--surface);border:1px solid var(--line);border-radius:16px;box-shadow:0 16px 40px -8px rgba(20,19,18,.18),0 4px 12px -2px rgba(20,19,18,.06);animation:pl-pop .2s cubic-bezier(.2,.8,.2,1) backwards}
.pl-sheet-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:16px;background:var(--surface);border-bottom:1px solid var(--line);flex:none}
.pl-sheet-head>div{min-width:0}
.pl-sheet-title{margin:0;font-size:18px;line-height:1.25;font-weight:600;letter-spacing:-.015em;overflow-wrap:anywhere}
.pl-sheet-sub{margin:4px 0 0;font-size:13px;line-height:1.4;color:var(--soft)}
.pl-iconbtn{width:32px;height:32px;flex:none;display:inline-grid;place-items:center;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--soft);transition:background-color .14s ease}
.pl-iconbtn:hover{background:var(--paper);color:var(--ink)}
.pl-sheet-body{padding:16px;overflow-y:auto;overscroll-behavior:contain;flex:1 1 auto;min-height:0}
.pl-sheet-foot{display:flex;gap:8px;padding:12px 16px calc(16px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line);background:var(--surface);flex:none}
.pl-sheet-foot .pl-btn{height:44px;font-size:14px}
.pl-drafts{display:flex;flex-direction:column;gap:8px}
.pl-draft{border:1px solid var(--line);border-radius:12px;background:var(--paper);padding:12px;overflow-wrap:anywhere}
.pl-draft-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.pl-draft-text{margin:0;font-size:14px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
.pl-draft .pl-sel{margin-top:8px}
.pl-remove{width:32px;height:32px;flex:none;display:inline-grid;place-items:center;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--soft);transition:background-color .14s ease,color .14s ease}
.pl-remove:hover{background:#FEF3F2;color:#B42318}
.pl-namewrap{margin-top:12px}
.pl-input{display:block;width:100%;height:40px;padding:0 12px;border:1px solid var(--line-strong);border-radius:8px;background:var(--surface);color:var(--ink);font-size:14px;line-height:1.4}
.pl-input::placeholder,.pl-textarea::placeholder{color:#6E6761;opacity:1}
.pl-input:focus-visible,.pl-textarea:focus-visible{outline:2px solid var(--primary);outline-offset:1px}
.pl-error{display:flex;align-items:flex-start;gap:8px;margin-top:12px;padding:12px;border:1px solid #F9C9C5;border-radius:8px;background:#FEF3F2;color:#B42318;font-size:13px;line-height:1.4;font-weight:500}
.pl-types{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
.pl-chip{display:inline-flex;align-items:center;gap:4px;height:32px;padding:0 12px;border:1px solid var(--line-strong);border-radius:9999px;background:var(--surface);color:var(--soft);font-size:13px;font-weight:500;line-height:1;white-space:nowrap;transition:background-color .14s ease,border-color .14s ease,color .14s ease}
.pl-chip:hover{background:var(--paper);color:var(--ink)}
.pl-chip.is-on{background:var(--ink);border-color:var(--ink);color:#fff}
.pl-chip .pl-dot{width:8px;height:8px}
.pl-textarea{display:block;width:100%;min-height:96px;max-height:220px;padding:12px;border:1px solid var(--line-strong);border-radius:8px;background:var(--surface);color:var(--ink);font-size:14px;line-height:1.5;resize:none}
.pl-composer-sel{margin-top:8px;background:var(--paper);color:var(--soft)}
.pl-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@keyframes pl-fade{from{opacity:0}to{opacity:1}}
@keyframes pl-pop{from{opacity:0;transform:translateY(12px) scale(.985)}to{opacity:1;transform:none}}
@keyframes pl-down{from{opacity:0;transform:translate(-50%,-12px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes pl-pulse{0%,100%{opacity:1}50%{opacity:.3}}
.pl-shot{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:13px;font-weight:500;cursor:pointer}
.pl-shot[hidden]{display:none}
.pl-shot input{width:16px;height:16px;margin:0;accent-color:var(--coral)}
.pl-gate{position:fixed;inset:0;pointer-events:auto;display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;background:rgba(20,19,18,.32);animation:pl-fade .14s ease backwards}
.pl-gate-card{width:100%;max-width:360px;margin:auto;padding:20px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:0 16px 40px -8px rgba(20,19,18,.18),0 4px 12px -2px rgba(20,19,18,.06);animation:pl-pop .2s cubic-bezier(.2,.8,.2,1) backwards}
.pl-gate-brand{display:flex;align-items:center;gap:8px;margin-bottom:12px;font-size:13px;font-weight:600;line-height:1}
.pl-gate-title{margin:0;font-size:18px;line-height:1.25;font-weight:600;letter-spacing:-.015em;overflow-wrap:anywhere}
.pl-gate-sub{margin:6px 0 14px;font-size:13px;line-height:1.45;color:var(--soft)}
.pl-gate-label{display:block;margin-bottom:6px;font-size:13px;font-weight:500}
.pl-gate-actions{display:flex;flex-direction:column;gap:8px;margin-top:14px}
.pl-gate-actions .pl-btn{height:44px;font-size:14px}
.pl-gate-card .pl-error{margin-top:10px}
@media (max-width:640px){
.pl-input,.pl-textarea{font-size:16px}
.pl-remove,.pl-iconbtn,.pl-hintx{width:40px;height:40px}
.pl-btn-sm,.pl-btn-xs,.pl-chip{height:40px}
.pl-note{padding:12px}
.pl-badge,.pl-path{height:24px}
}
@media (hover:none){
.pl-hint-desk,.pl-hint-kbd{display:none}
.pl-hint-touch{display:inline}
}
@media (prefers-reduced-motion:reduce){
.pl *,.pl *::before,.pl *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important}
}`