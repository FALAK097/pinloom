export const CSS = `:host{all:initial}
.pl{--paper:#F7F3EB;--surface:#FFFDF8;--ink:#14151A;--soft:#4D4F59;--mute:#797A84;--line:#D8D0C1;--coral:#FF5A36;--iris:#2F49FF;--butter:#FFE38A;--mint:#BFE5CF;--sky:#B9D6FF;--lilac:#DCCBFF;--accent:#2F49FF;--font:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;font-family:var(--font);font-size:15px;line-height:1.45;font-weight:400;font-style:normal;color:var(--ink);text-align:left;letter-spacing:normal;word-spacing:normal;text-transform:none;text-indent:0;white-space:normal;direction:ltr;pointer-events:none;-webkit-font-smoothing:antialiased;}
.pl *,.pl *::before,.pl *::after{box-sizing:border-box}
.pl [hidden]{display:none!important}
.pl :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;appearance:none;-webkit-appearance:none;text-transform:none;letter-spacing:inherit;box-shadow:none}
.pl :where(button):disabled{cursor:default}
.pl :where(input,textarea){font:inherit;color:inherit;letter-spacing:inherit}
.pl :focus{outline:none}
.pl :focus-visible{outline:2.5px solid var(--iris);outline-offset:2px}
.pl ::selection{background:var(--butter);color:var(--ink)}
.pl svg{display:block;flex:none}
.pl-launcher{position:fixed;right:calc(18px + env(safe-area-inset-right,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));pointer-events:auto;display:inline-flex;align-items:center;gap:9px;height:48px;padding:0 16px 0 9px;border:1.5px solid var(--ink);border-radius:999px;background:var(--surface);color:var(--ink);font-size:14.5px;font-weight:750;line-height:1;letter-spacing:-.005em;white-space:nowrap;box-shadow:3px 3px 0 0 var(--ink);transition:transform .16s ease,box-shadow .16s ease;animation:pl-pop .24s cubic-bezier(.2,.8,.2,1) backwards}
.pl-launcher:hover{transform:translate(-1px,-1px);box-shadow:4px 4px 0 0 var(--ink)}
.pl-launcher:active{transform:translate(1.5px,1.5px);box-shadow:1px 1px 0 0 var(--ink)}
.pl-launcher-ico{width:28px;height:28px;border-radius:9px;background:var(--coral);border:1.5px solid var(--ink);display:inline-grid;place-items:center;flex:none;color:var(--ink)}
.pl-count{min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:var(--ink);color:var(--surface);font-size:11.5px;font-weight:750;display:inline-grid;place-items:center;line-height:1}
.pl-backdrop{position:fixed;inset:0;pointer-events:auto;background:rgba(20,21,26,.34);animation:pl-fade .18s ease backwards}
.pl-layer{position:fixed;inset:0;pointer-events:none;overflow:hidden}
.pl-box{position:fixed;left:0;top:0;border:2px solid var(--accent);border-radius:6px;background:rgba(47,73,255,.09);box-shadow:0 0 0 1px rgba(255,253,248,.95),0 0 0 5px rgba(47,73,255,.14)}
.pl-tag{position:fixed;left:0;top:0;max-width:min(320px,calc(100vw - 12px));padding:4px 8px;border-radius:7px;background:var(--ink);color:var(--surface);font-family:var(--mono);font-size:11px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:2px 2px 0 0 var(--accent)}
.pl-hint{position:fixed;top:calc(14px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);pointer-events:auto;display:flex;align-items:center;gap:8px;height:42px;padding:0 5px 0 13px;border:1.5px solid var(--ink);border-radius:999px;background:var(--ink);color:var(--surface);font-size:13px;font-weight:650;line-height:1;white-space:nowrap;box-shadow:3px 3px 0 0 var(--coral);max-width:calc(100vw - 20px);animation:pl-down .2s cubic-bezier(.2,.8,.2,1) backwards}
.pl-pulse{width:8px;height:8px;border-radius:50%;background:var(--coral);flex:none;animation:pl-pulse 1.4s ease-in-out infinite}
.pl-hint-touch{display:none}
.pl-kbd{display:inline-flex;align-items:center;justify-content:center;height:22px;padding:0 6px;border-radius:6px;border:1px solid rgba(255,253,248,.35);background:rgba(255,253,248,.12);font-family:var(--mono);font-size:10.5px;font-weight:600;color:var(--surface)}
.pl-hintx{width:30px;height:30px;display:inline-grid;place-items:center;border-radius:50%;color:var(--surface);background:transparent;flex:none;transition:background-color .12s ease}
.pl-hintx:hover{background:rgba(255,253,248,.16)}
.pl-draftbar{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);pointer-events:auto;display:flex;align-items:center;gap:10px;height:48px;padding:0 6px 0 14px;border:1.5px solid var(--ink);border-radius:999px;background:var(--surface);color:var(--ink);font-size:13px;font-weight:650;line-height:1;white-space:nowrap;box-shadow:3px 3px 0 0 var(--ink);max-width:calc(100vw - 20px);animation:pl-pop .2s cubic-bezier(.2,.8,.2,1) backwards}
.pl-draftbar-text{display:inline-flex;align-items:center;gap:7px}
.pl-draftbar-text::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--coral);display:inline-block;flex:none}
.pl-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:42px;padding:0 16px;border:1.5px solid var(--ink);border-radius:999px;font-size:14px;font-weight:700;line-height:1;white-space:nowrap;transition:transform .14s ease,box-shadow .14s ease,background-color .14s ease,opacity .14s ease;}
.pl-btn:disabled{opacity:.55}
.pl-btn-primary{background:var(--coral);color:var(--ink);box-shadow:3px 3px 0 0 var(--ink)}
.pl-btn-primary:not(:disabled):hover{transform:translate(-1px,-1px);box-shadow:4px 4px 0 0 var(--ink)}
.pl-btn-primary:not(:disabled):active{transform:translate(2px,2px);box-shadow:1px 1px 0 0 var(--ink)}
.pl-btn-ghost{background:var(--surface);color:var(--ink);box-shadow:2px 2px 0 0 var(--ink)}
.pl-btn-ghost:not(:disabled):hover{transform:translate(-1px,-1px);box-shadow:3px 3px 0 0 var(--ink);background:var(--paper)}
.pl-btn-ghost:not(:disabled):active{transform:translate(1.5px,1.5px);box-shadow:1px 1px 0 0 var(--ink)}
.pl-btn-dark{background:var(--ink);color:var(--surface);border-color:var(--ink);box-shadow:none}
.pl-btn-dark:hover{background:#2B2D37}
.pl-btn-sm{height:34px;padding:0 13px;font-size:13px;background:var(--surface);box-shadow:2px 2px 0 0 var(--ink)}

.pl-btn-xs{height:32px;padding:0 12px;font-size:12.5px}
.pl-full{width:100%}
.pl-grow{flex:1 1 auto}
.pl-panel{position:fixed;top:18px;right:18px;bottom:18px;width:392px;max-width:calc(100vw - 36px);pointer-events:auto;display:flex;flex-direction:column;overflow:hidden;background:var(--surface);border:1.5px solid var(--ink);border-radius:20px;box-shadow:6px 6px 0 0 var(--ink);animation:pl-pop .22s cubic-bezier(.2,.8,.2,1) backwards}
.pl-head{padding:14px 16px 15px;background:var(--paper);border-bottom:1.5px solid var(--ink);flex:none}
.pl-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.pl-brand{display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:750;line-height:1;letter-spacing:-.01em}
.pl-brandmark{width:24px;height:24px;border-radius:8px;background:var(--coral);border:1.5px solid var(--ink);display:inline-grid;place-items:center;color:var(--ink);flex:none}
.pl-project{display:inline-block;max-width:100%;height:24px;line-height:21px;padding:0 10px;border:1.5px solid var(--ink);border-radius:999px;background:var(--butter);color:var(--ink);font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
.pl-title{margin:9px 0 0;font-size:22px;line-height:1.15;font-weight:760;letter-spacing:-.025em;overflow-wrap:anywhere}
.pl-sub{margin:5px 0 0;font-size:13.5px;line-height:1.45;color:var(--soft)}
.pl-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px 16px 16px;}
.pl-sectionrow{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:9px}
.pl-kicker{margin:0;font-size:11.5px;font-weight:750;text-transform:uppercase;letter-spacing:.07em;color:var(--soft)}
.pl-mini{font-size:12px;font-weight:600;color:var(--mute);white-space:nowrap}
.pl-notes{display:flex;flex-direction:column;gap:9px}
.pl-note{border:1.5px solid var(--ink);border-radius:14px;background:var(--paper);padding:10px 11px 11px;overflow-wrap:anywhere}
.pl-note-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.pl-type{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px;border:1.5px solid var(--ink);border-radius:999px;background:var(--surface);font-size:11px;font-weight:750;line-height:1;white-space:nowrap;letter-spacing:.01em}
.pl-dot{width:8px;height:8px;border-radius:50%;border:1px solid var(--ink);display:inline-block;flex:none;background:var(--surface)}
.pl-t-change .pl-dot{background:var(--butter)}
.pl-t-copy .pl-dot{background:var(--sky)}
.pl-t-bug .pl-dot{background:var(--coral)}
.pl-t-question .pl-dot{background:var(--lilac)}
.pl-status{margin-left:auto;display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px;border:1.5px solid var(--ink);border-radius:999px;font-size:11px;font-weight:700;line-height:1;white-space:nowrap}
.pl-status i{width:7px;height:7px;border-radius:50%;display:inline-block;flex:none}
.pl-st-open{background:var(--surface)}
.pl-st-open i{background:var(--coral)}
.pl-st-res{background:var(--mint)}
.pl-st-res i{background:var(--ink)}
.pl-note-text{margin:8px 0 0;font-size:14px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--ink)}
.pl-sel{display:inline-block;max-width:100%;margin-top:8px;padding:2px 7px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--soft);font-family:var(--mono);font-size:11px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
.pl-reply{margin-top:8px;padding:7px 9px 8px;border-radius:10px;background:#FFF8E1;border:1px solid #E8DCB8}
.pl-reply-who{display:block;font-size:10.5px;font-weight:750;text-transform:uppercase;letter-spacing:.05em;color:var(--soft)}
.pl-reply-text{margin:3px 0 0;font-size:13px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
.pl-empty{border:1.5px dashed #C9C1B2;border-radius:14px;padding:20px 16px;text-align:center;color:var(--soft);display:flex;flex-direction:column;align-items:center;gap:4px;background:rgba(255,253,248,.6)}
.pl-empty strong{font-size:14px;font-weight:700;color:var(--ink)}
.pl-empty span{font-size:13px;line-height:1.45}
.pl-empty-sm{padding:14px 12px}
.pl-banner{display:flex;gap:9px;align-items:flex-start;margin-bottom:12px;padding:10px 11px;border:1.5px solid var(--ink);border-radius:14px;background:var(--mint);box-shadow:2px 2px 0 0 var(--ink);font-size:13px;line-height:1.4}
.pl-banner-ico{width:22px;height:22px;border-radius:50%;border:1.5px solid var(--ink);background:var(--surface);display:inline-grid;place-items:center;flex:none;margin-top:1px}
.pl-banner strong{display:block;font-size:13.5px;font-weight:750}
.pl-banner span{display:block}
.pl-foot{padding:12px 16px calc(14px + env(safe-area-inset-bottom,0px));border-top:1.5px solid var(--ink);background:var(--surface);display:flex;flex-direction:column;gap:8px;flex:none}
.pl-foot .pl-btn{height:46px;font-size:15px}
.pl-sheet{position:fixed;right:18px;bottom:18px;width:404px;max-width:calc(100vw - 24px);max-height:min(80vh,660px);pointer-events:auto;display:flex;flex-direction:column;overflow:hidden;background:var(--surface);border:1.5px solid var(--ink);border-radius:20px;box-shadow:6px 6px 0 0 var(--ink);animation:pl-pop .2s cubic-bezier(.2,.8,.2,1) backwards}
.pl-sheet-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:14px 14px 13px 16px;background:var(--paper);border-bottom:1.5px solid var(--ink);flex:none}
.pl-sheet-head>div{min-width:0}
.pl-sheet-title{margin:0;font-size:18px;line-height:1.2;font-weight:760;letter-spacing:-.02em;overflow-wrap:anywhere}
.pl-sheet-sub{margin:4px 0 0;font-size:12.5px;line-height:1.4;color:var(--soft)}
.pl-iconbtn{width:34px;height:34px;flex:none;display:inline-grid;place-items:center;border:1.5px solid var(--ink);border-radius:999px;background:var(--surface);color:var(--ink);box-shadow:2px 2px 0 0 var(--ink);transition:transform .14s ease,box-shadow .14s ease}
.pl-iconbtn:hover{transform:translate(-1px,-1px);box-shadow:3px 3px 0 0 var(--ink)}
.pl-iconbtn:active{transform:translate(1px,1px);box-shadow:1px 1px 0 0 var(--ink)}
.pl-sheet-body{padding:13px 16px 15px;overflow-y:auto;overscroll-behavior:contain;flex:1 1 auto;min-height:0;}
.pl-sheet-foot{display:flex;gap:8px;padding:12px 16px calc(14px + env(safe-area-inset-bottom,0px));border-top:1.5px solid var(--ink);background:var(--surface);flex:none}
.pl-sheet-foot .pl-btn{height:46px;font-size:14.5px}
.pl-drafts{display:flex;flex-direction:column;gap:8px}
.pl-draft{border:1.5px solid var(--ink);border-radius:14px;background:var(--paper);padding:9px 10px 10px;overflow-wrap:anywhere}
.pl-draft-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}
.pl-draft-text{margin:0;font-size:14px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
.pl-draft .pl-sel{margin-top:7px}
.pl-remove{width:30px;height:30px;flex:none;display:inline-grid;place-items:center;border:1.5px solid var(--ink);border-radius:999px;background:var(--surface);color:var(--ink);transition:background-color .12s ease,transform .12s ease}
.pl-remove:hover{background:#FFD9CF;transform:translateY(-1px)}
.pl-namewrap{margin-top:12px}
.pl-input{display:block;width:100%;height:44px;padding:0 12px;border:1.5px solid var(--ink);border-radius:12px;background:var(--surface);color:var(--ink);font-size:14.5px;line-height:1.4}
.pl-input::placeholder,.pl-textarea::placeholder{color:#6F7079;opacity:1}
.pl-input:focus-visible,.pl-textarea:focus-visible{outline:2.5px solid var(--iris);outline-offset:1px}
.pl-error{display:flex;align-items:flex-start;gap:8px;margin-top:11px;padding:9px 11px;border:1.5px solid var(--ink);border-radius:12px;background:var(--butter);font-size:13px;line-height:1.4;font-weight:600}
.pl-error svg{margin-top:1px}
.pl-types{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.pl-chip{display:inline-flex;align-items:center;gap:5px;height:34px;padding:0 11px 0 9px;border:1.5px solid var(--ink);border-radius:999px;background:var(--surface);color:var(--ink);font-size:13px;font-weight:700;line-height:1;white-space:nowrap;transition:transform .12s ease,box-shadow .12s ease,background-color .12s ease,color .12s ease}
.pl-chip:hover{background:var(--paper)}
.pl-chip.is-on{background:var(--ink);color:var(--surface);box-shadow:2px 2px 0 0 var(--coral)}
.pl-chip .pl-dot{width:9px;height:9px}
.pl-textarea{display:block;width:100%;min-height:100px;max-height:220px;padding:10px 12px;border:1.5px solid var(--ink);border-radius:12px;background:var(--surface);color:var(--ink);font-size:15px;line-height:1.45;resize:none}
.pl-composer-sel{margin-top:7px;background:var(--surface);color:var(--soft)}
.pl-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@keyframes pl-fade{from{opacity:0}to{opacity:1}}
@keyframes pl-pop{from{opacity:0;transform:translateY(12px) scale(.985)}to{opacity:1;transform:none}}
@keyframes pl-up{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
@keyframes pl-down{from{opacity:0;transform:translate(-50%,-12px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes pl-pulse{0%,100%{opacity:1}50%{opacity:.3}}
.pl-shot{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;font-weight:700;cursor:pointer}
.pl-shot[hidden]{display:none}
.pl-shot input{width:15px;height:15px;margin:0;accent-color:var(--coral)}
@media (max-width:640px){
.pl-launcher{right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px))}
.pl-panel{top:auto;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));width:auto;max-width:none;max-height:min(86vh,720px);border-radius:22px;animation-name:pl-up}
.pl-sheet{left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));width:auto;max-width:none;max-height:min(88vh,720px);border-radius:22px;animation-name:pl-up}
.pl-hint{top:calc(10px + env(safe-area-inset-top,0px))}
.pl-draftbar{bottom:calc(14px + env(safe-area-inset-bottom,0px))}
.pl-title{font-size:20px}
.pl-sheet-foot .pl-btn{padding:0 14px}
.pl-input,.pl-textarea{font-size:16px}
}
@media (hover:none){
.pl-hint-desk,.pl-hint-kbd{display:none}
.pl-hint-touch{display:inline}
}
@media (prefers-reduced-motion:reduce){
.pl *,.pl *::before,.pl *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important}
}`
