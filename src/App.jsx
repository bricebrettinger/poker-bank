import React, { useState, useEffect, useRef } from "react";

if (typeof window !== "undefined" && !window.storage) {
  window.storage = {
    get: async (k) => {
      const v = localStorage.getItem(k);
      return v == null ? null : { value: v };
    },
    set: async (k, v) => {
      localStorage.setItem(k, v);
    },
    delete: async (k) => {
      localStorage.removeItem(k);
    },
  };
}

/* ============================================================
   POKER BANQUE — gère jetons, blinds, mises, pot & gains.
   Vous gardez les cartes physiques ; l'app fait le reste.
   No-Limit Texas Hold'em (la logique de mise vaut aussi pour l'Omaha).
   ============================================================ */

const CHIP_COLORS = [
  "#E0463B",
  "#3B82E0",
  "#27AE60",
  "#E8A93B",
  "#9B59B6",
  "#16A6A6",
  "#D45D9C",
  "#C9CDD4",
];

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap');

.pk-root{
  --felt:#0c1812; --felt2:#0a140f; --surface:#16241c; --surface2:#1c3025;
  --line:#2c4636; --line2:#3a5a45; --text:#f1efe4; --muted:#90a497; --muted2:#6f8579;
  --gold:#ecc973; --gold-d:#caa84e; --green:#2ec47a; --green-d:#1f9e5f;
  --red:#e2584b; --blue:#5aa6ef; --shadow:0 10px 30px rgba(0,0,0,.45);
  font-family:'Inter',system-ui,sans-serif; color:var(--text);
  min-height:100%; box-sizing:border-box;
  background:
    radial-gradient(120% 80% at 50% -10%, #1a2c20 0%, var(--felt) 55%, var(--felt2) 100%);
}
.pk-root *{box-sizing:border-box}
.num{font-family:'Oswald',sans-serif; font-variant-numeric:tabular-nums; letter-spacing:.01em}
.eyebrow{font-family:'Oswald',sans-serif; text-transform:uppercase; letter-spacing:.18em; font-size:11px; color:var(--muted); font-weight:600}

.wrap{max-width:760px; margin:0 auto; padding:18px 16px 140px}
.topbar{display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:14px}
.brand{display:flex; align-items:baseline; gap:10px}
.brand h1{font-family:'Oswald',sans-serif; font-weight:700; letter-spacing:.04em; text-transform:uppercase; font-size:20px; margin:0}
.brand .chip{width:18px;height:18px;border-radius:50%;background:conic-gradient(var(--gold) 0 25%, #1c3025 0 50%, var(--gold) 0 75%, #1c3025 0);box-shadow:0 0 0 2px var(--gold-d) inset;transform:translateY(2px)}
.iconbtn{background:var(--surface); border:1px solid var(--line); color:var(--text); border-radius:10px; padding:8px 12px; font-size:13px; font-weight:600; cursor:pointer; font-family:'Oswald',sans-serif; letter-spacing:.04em; text-transform:uppercase}
.iconbtn:hover{border-color:var(--line2); background:var(--surface2)}
.iconbtn:disabled{opacity:.4; cursor:not-allowed}

/* setup */
.card{background:linear-gradient(180deg,var(--surface),var(--felt2)); border:1px solid var(--line); border-radius:16px; padding:18px; box-shadow:var(--shadow); margin-bottom:14px}
.card h2{font-family:'Oswald',sans-serif; text-transform:uppercase; letter-spacing:.08em; font-size:14px; margin:0 0 14px; color:var(--gold)}
.row{display:flex; gap:10px; flex-wrap:wrap}
.field{flex:1; min-width:120px}
.field label{display:block; font-size:11px; text-transform:uppercase; letter-spacing:.1em; color:var(--muted); margin-bottom:6px; font-weight:600}
.input{width:100%; background:var(--felt2); border:1px solid var(--line); color:var(--text); border-radius:10px; padding:11px 12px; font-size:15px; font-family:'Oswald',sans-serif; font-variant-numeric:tabular-nums}
.input:focus{outline:none; border-color:var(--gold-d)}
.presets{display:flex; gap:6px; margin-top:8px; flex-wrap:wrap}
.preset{font-size:12px; padding:5px 9px; border-radius:999px; border:1px solid var(--line); background:transparent; color:var(--muted); cursor:pointer; font-weight:600}
.preset:hover{border-color:var(--gold-d); color:var(--text)}

.plist{display:flex; flex-direction:column; gap:8px; margin-bottom:12px}
.prow{display:flex; align-items:center; gap:10px; background:var(--felt2); border:1px solid var(--line); border-radius:12px; padding:8px 10px}
.dot{width:14px;height:14px;border-radius:50%;flex:none;box-shadow:0 0 0 1px rgba(255,255,255,.15) inset}
.prow input{flex:1; background:transparent; border:none; color:var(--text); font-size:15px; padding:6px 2px}
.prow input:focus{outline:none}
.xbtn{background:transparent;border:none;color:var(--muted);cursor:pointer;font-size:18px;line-height:1;padding:4px 8px;border-radius:8px}
.xbtn:hover{color:var(--red);background:rgba(226,88,75,.1)}

.bigbtn{width:100%; padding:15px; border:none; border-radius:14px; font-family:'Oswald',sans-serif; font-weight:700; text-transform:uppercase; letter-spacing:.06em; font-size:16px; cursor:pointer; box-shadow:var(--shadow)}
.bigbtn.gold{background:linear-gradient(180deg,var(--gold),var(--gold-d)); color:#1a1206}
.bigbtn.gold:hover{filter:brightness(1.06)}
.bigbtn:disabled{opacity:.45; cursor:not-allowed; filter:none}

/* table */
.tbar{display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:10px; flex-wrap:wrap}
.tbar .meta{display:flex; gap:14px; align-items:baseline; flex-wrap:wrap}
.tbar .meta b{font-family:'Oswald',sans-serif; font-size:15px; font-weight:600; color:var(--text)}
.tbar .meta span{font-size:11px; text-transform:uppercase; letter-spacing:.1em; color:var(--muted); font-weight:600; margin-right:4px}

.pot{text-align:center; padding:16px 0 18px}
.pot .lbl{font-family:'Oswald',sans-serif; text-transform:uppercase; letter-spacing:.22em; font-size:12px; color:var(--muted); font-weight:600}
.pot .amt{font-family:'Oswald',sans-serif; font-weight:700; font-size:54px; line-height:1; color:var(--gold); text-shadow:0 0 24px rgba(236,201,115,.25); font-variant-numeric:tabular-nums}
.pot .street{display:inline-block; margin-top:8px; font-family:'Oswald',sans-serif; text-transform:uppercase; letter-spacing:.16em; font-size:12px; color:var(--text); background:var(--surface); border:1px solid var(--line); padding:4px 14px; border-radius:999px; font-weight:600}

.seats{display:grid; grid-template-columns:repeat(2,1fr); gap:10px; margin-top:6px}
@media(max-width:520px){.seats{grid-template-columns:1fr}}
.seat{position:relative; isolation:isolate; background:linear-gradient(180deg,var(--surface),var(--felt2)); border:1px solid var(--line); border-left:4px solid var(--c,#888); border-radius:14px; padding:12px 12px 12px 13px; transition:box-shadow .2s,border-color .2s,transform .15s}
.seat.act{border-color:var(--gold); box-shadow:0 0 0 1px var(--gold), 0 0 26px rgba(236,201,115,.28); transform:translateY(-1px)}
.seat.folded{opacity:.42}
.seat.out{opacity:.3}
.seat .nm{display:flex; align-items:center; gap:7px; font-weight:600; font-size:15px}
.seat .stack{font-family:'Oswald',sans-serif; font-weight:700; font-size:26px; line-height:1; margin-top:3px; font-variant-numeric:tabular-nums}
.seat .sub{font-size:11px; color:var(--muted); margin-top:2px; min-height:14px}
.tags{position:absolute; top:10px; right:10px; display:flex; gap:5px; align-items:center}
.tag{font-family:'Oswald',sans-serif; font-size:10px; font-weight:700; letter-spacing:.06em; padding:2px 6px; border-radius:6px; text-transform:uppercase}
.tag.d{background:#fff;color:#1a1206}
.tag.sb{background:var(--blue);color:#04121f}
.tag.bb{background:var(--gold);color:#1a1206}
.tag.allin{background:var(--red);color:#fff}
.tag.fold{background:var(--surface2);color:var(--muted);border:1px solid var(--line)}
.bet{position:absolute; bottom:10px; right:10px; font-family:'Oswald',sans-serif; font-weight:700; font-size:14px; color:var(--gold); background:rgba(236,201,115,.12); border:1px solid var(--gold-d); padding:2px 8px; border-radius:999px; font-variant-numeric:tabular-nums}
.miniact{position:absolute; top:8px; right:10px; font-size:10px; color:var(--muted); font-family:'Oswald',sans-serif; letter-spacing:.08em; text-transform:uppercase}

/* action dock */
.dock{position:fixed; left:0; right:0; bottom:0; background:linear-gradient(180deg, rgba(10,20,15,.4), var(--felt2) 30%); backdrop-filter:blur(8px); border-top:1px solid var(--line); padding:12px 14px calc(12px + env(safe-area-inset-bottom)); z-index:20}
.dock-in{max-width:760px; margin:0 auto}
.dock .who{display:flex; align-items:center; justify-content:space-between; margin-bottom:9px}
.dock .who .nm{display:flex; align-items:center; gap:8px; font-family:'Oswald',sans-serif; font-weight:600; font-size:16px; text-transform:uppercase; letter-spacing:.04em}
.dock .who .info{font-size:12px; color:var(--muted); font-family:'Oswald',sans-serif; font-variant-numeric:tabular-nums}
.acts{display:flex; gap:8px}
.acts button{flex:1; padding:14px 8px; border-radius:12px; border:none; font-family:'Oswald',sans-serif; font-weight:700; text-transform:uppercase; letter-spacing:.04em; font-size:14px; cursor:pointer; line-height:1.1}
.acts .fold{background:var(--surface2); color:var(--red); border:1px solid var(--line)}
.acts .fold:hover{border-color:var(--red)}
.acts .call{background:linear-gradient(180deg,var(--green),var(--green-d)); color:#04140b}
.acts .raise{background:linear-gradient(180deg,var(--gold),var(--gold-d)); color:#1a1206}
.acts button:disabled{opacity:.4; cursor:not-allowed}
.acts button small{display:block; font-size:11px; font-weight:500; opacity:.8; font-variant-numeric:tabular-nums}

.raisepanel{margin-top:10px}
.raisetop{display:flex; align-items:center; gap:10px; margin-bottom:8px}
.stepper{display:flex; align-items:center; gap:8px; flex:1; background:var(--felt2); border:1px solid var(--line); border-radius:12px; padding:6px}
.stepper button{width:38px; height:38px; border-radius:9px; border:1px solid var(--line); background:var(--surface2); color:var(--text); font-size:20px; cursor:pointer; font-family:'Oswald',sans-serif; flex:none}
.stepper .val{flex:1; text-align:center; font-family:'Oswald',sans-serif; font-weight:700; font-size:24px; font-variant-numeric:tabular-nums}
.quick{display:flex; gap:6px; margin-bottom:8px}
.quick button{flex:1; padding:8px 4px; border-radius:9px; border:1px solid var(--line); background:var(--felt2); color:var(--muted); font-family:'Oswald',sans-serif; font-weight:600; font-size:12px; text-transform:uppercase; letter-spacing:.04em; cursor:pointer}
.quick button:hover{border-color:var(--gold-d); color:var(--text)}
.raisepanel .confirm{display:flex; gap:8px}
.raisepanel .confirm button{flex:1; padding:13px; border-radius:12px; font-family:'Oswald',sans-serif; font-weight:700; text-transform:uppercase; letter-spacing:.04em; font-size:14px; cursor:pointer; border:none}
.raisepanel .ok{background:linear-gradient(180deg,var(--gold),var(--gold-d)); color:#1a1206}
.raisepanel .cancel{background:var(--surface2); color:var(--muted); border:1px solid var(--line)}

/* gate / settle */
.gate{text-align:center; padding:24px 10px}
.gate .cards{font-size:40px; letter-spacing:6px; margin-bottom:6px}
.gate p{color:var(--muted); margin:6px 0 18px; font-size:14px}

.potpick{background:var(--felt2); border:1px solid var(--line); border-radius:14px; padding:14px; margin-bottom:10px}
.potpick .ph{display:flex; justify-content:space-between; align-items:baseline; margin-bottom:10px}
.potpick .ph .t{font-family:'Oswald',sans-serif; text-transform:uppercase; letter-spacing:.1em; font-size:13px; color:var(--text); font-weight:600}
.potpick .ph .a{font-family:'Oswald',sans-serif; font-weight:700; font-size:22px; color:var(--gold); font-variant-numeric:tabular-nums}
.winsel{display:flex; flex-wrap:wrap; gap:8px}
.winsel button{display:flex; align-items:center; gap:7px; padding:9px 13px; border-radius:10px; border:1px solid var(--line); background:var(--surface); color:var(--text); font-weight:600; font-size:14px; cursor:pointer}
.winsel button.sel{border-color:var(--gold); background:rgba(236,201,115,.14); box-shadow:0 0 0 1px var(--gold)}

/* standings */
.stand{display:flex; flex-direction:column; gap:8px}
.stand .r{display:flex; align-items:center; gap:12px; background:var(--felt2); border:1px solid var(--line); border-radius:12px; padding:12px 14px}
.stand .rk{font-family:'Oswald',sans-serif; font-weight:700; font-size:20px; color:var(--muted); width:26px; text-align:center}
.stand .nm{flex:1; font-weight:600}
.stand .v{font-family:'Oswald',sans-serif; font-weight:700; font-size:18px; font-variant-numeric:tabular-nums}
.stand .net.up{color:var(--green)} .stand .net.down{color:var(--red)}

.log{margin-top:10px; max-height:150px; overflow:auto; border:1px solid var(--line); border-radius:12px; padding:10px 12px; background:var(--felt2)}
.log div{font-size:12px; color:var(--muted); padding:2px 0; border-bottom:1px dashed rgba(255,255,255,.05); font-variant-numeric:tabular-nums}
.log div:last-child{border:none}

/* modal */
.scrim{position:fixed; inset:0; background:rgba(0,0,0,.6); display:flex; align-items:center; justify-content:center; z-index:40; padding:16px}
.modal{width:100%; max-width:420px; background:var(--surface); border:1px solid var(--line2); border-radius:16px; padding:18px; box-shadow:var(--shadow); max-height:85vh; overflow:auto}
.modal h3{font-family:'Oswald',sans-serif; text-transform:uppercase; letter-spacing:.06em; margin:0 0 12px; font-size:16px}
.manage-row{display:flex; align-items:center; gap:10px; padding:8px 0; border-bottom:1px dashed rgba(255,255,255,.07)}
.manage-row .nm{flex:1; font-weight:600}
.manage-row .st{font-family:'Oswald',sans-serif; color:var(--muted); font-variant-numeric:tabular-nums; margin-right:6px}
.smallbtn{padding:6px 10px; border-radius:8px; border:1px solid var(--line); background:var(--felt2); color:var(--text); font-size:12px; font-weight:600; cursor:pointer; font-family:'Oswald',sans-serif; letter-spacing:.03em; text-transform:uppercase}
.smallbtn:hover{border-color:var(--gold-d)}

/* tournoi — toggle mode (setup) */
.seg{display:flex; gap:6px; background:var(--felt2); border:1px solid var(--line); border-radius:12px; padding:4px; margin-bottom:14px}
.seg button{flex:1; padding:10px 8px; border-radius:9px; border:none; background:transparent; color:var(--muted); font-family:'Oswald',sans-serif; font-weight:600; text-transform:uppercase; letter-spacing:.06em; font-size:13px; cursor:pointer}
.seg button.on{background:linear-gradient(180deg,var(--gold),var(--gold-d)); color:#1a1206}

/* tournoi — structure de blindes (setup) */
.lvllist{display:flex; flex-direction:column; gap:8px; margin:12px 0}
.lvlrow{display:flex; align-items:center; gap:8px; background:var(--felt2); border:1px solid var(--line); border-radius:12px; padding:8px 10px}
.lvlrow .lvlnum{font-family:'Oswald',sans-serif; font-weight:700; font-size:13px; color:var(--muted); width:34px; flex:none; letter-spacing:.04em}
.lvlrow input{flex:1; min-width:0; background:transparent; border:none; color:var(--text); font-family:'Oswald',sans-serif; font-variant-numeric:tabular-nums; font-size:15px; padding:6px 2px; text-align:center}
.lvlrow input:focus{outline:none}
.lvlrow .sep{color:var(--muted); font-family:'Oswald',sans-serif}

/* tournoi — bandeau de niveau (table) */
.lvlbar{background:linear-gradient(180deg,var(--surface),var(--felt2)); border:1px solid var(--line); border-radius:14px; padding:12px 14px; margin-top:4px}
.lvlbar-top{display:flex; align-items:center; justify-content:space-between; gap:12px}
.lvlbar .cur{display:flex; flex-direction:column; gap:2px}
.lvlbar .cur .eyebrow{color:var(--gold)}
.lvlbar .cur b{font-family:'Oswald',sans-serif; font-weight:700; font-size:22px; font-variant-numeric:tabular-nums; line-height:1}
.lvlbar .clock{font-family:'Oswald',sans-serif; font-weight:700; font-size:34px; line-height:1; color:var(--gold); font-variant-numeric:tabular-nums; text-shadow:0 0 18px rgba(236,201,115,.2)}
.lvlbar .clock.paused{color:var(--muted); text-shadow:none}
.lvlbar .next{margin-top:8px; font-size:12px; color:var(--muted); font-family:'Oswald',sans-serif; letter-spacing:.04em; font-variant-numeric:tabular-nums}
.lvlbar .pending{margin-top:8px; font-family:'Oswald',sans-serif; font-weight:600; font-size:12px; letter-spacing:.04em; color:#1a1206; background:linear-gradient(180deg,var(--gold),var(--gold-d)); display:inline-block; padding:4px 10px; border-radius:999px; text-transform:uppercase}
.lvlbar .ctrls{display:flex; gap:8px; margin-top:10px}
.lvlbar .ctrls button{flex:1; padding:9px 8px; border-radius:10px; border:1px solid var(--line); background:var(--surface2); color:var(--text); font-family:'Oswald',sans-serif; font-weight:600; font-size:12px; text-transform:uppercase; letter-spacing:.04em; cursor:pointer}
.lvlbar .ctrls button:hover{border-color:var(--gold-d)}
.lvlbar .ctrls button:disabled{opacity:.4; cursor:not-allowed}

/* légende clavier */
.kbdhint{margin-top:9px; text-align:center; font-family:'Oswald',sans-serif; font-size:11px; letter-spacing:.04em; color:var(--muted2); text-transform:uppercase}
.kbdhint kbd{font-family:'Oswald',sans-serif; background:var(--surface2); border:1px solid var(--line); border-radius:5px; padding:1px 5px; margin:0 1px; color:var(--text); font-size:11px}
.enthint{display:inline-block; margin-top:10px; font-family:'Oswald',sans-serif; font-size:11px; letter-spacing:.06em; color:var(--muted2); text-transform:uppercase}
@media (hover:none){ .kbdhint,.enthint{display:none} }

/* ---------- table ovale ---------- */
.table-oval{position:relative; width:100%; max-width:min(95vw,1400px); max-height:calc(100dvh - 240px); aspect-ratio:16/10; margin:0 auto}
.felt-oval{position:absolute; inset:3% 1%; border-radius:50%/50%;
  background:radial-gradient(120% 130% at 50% 28%, #18402f 0%, #0e2c1f 62%, #0a2418 100%);
  border:9px solid #16321f; box-shadow:0 0 0 2px var(--line2) inset, inset 0 0 60px rgba(0,0,0,.5), var(--shadow)}
.oval-pot{position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); text-align:center; pointer-events:none; width:60%}
.oval-pot .lbl{font-family:'Oswald',sans-serif; text-transform:uppercase; letter-spacing:.22em; font-size:11px; color:var(--muted); font-weight:600}
.oval-pot .amt{font-family:'Oswald',sans-serif; font-weight:700; font-size:clamp(42px,3.8vw,54px); line-height:1; color:var(--gold); text-shadow:0 0 24px rgba(236,201,115,.25); font-variant-numeric:tabular-nums}
.oval-pot .street{display:inline-block; margin-top:6px; font-family:'Oswald',sans-serif; text-transform:uppercase; letter-spacing:.16em; font-size:11px; color:var(--text); background:var(--surface); border:1px solid var(--line); padding:3px 12px; border-radius:999px; font-weight:600}

.oval-seat{position:absolute; width:clamp(100px,8.5vw,148px); transform:translate(-50%,-50%); z-index:2}
.seat-mini{position:relative; isolation:isolate; background:linear-gradient(180deg,var(--surface),var(--felt2)); border:1px solid var(--line); border-radius:12px; padding:8px 8px 7px; text-align:center; box-shadow:var(--shadow); transition:box-shadow .2s,border-color .2s}
.seat-mini.act{border-color:var(--gold); box-shadow:0 0 0 1px var(--gold), 0 0 24px rgba(236,201,115,.32)}
.seat-mini.folded{opacity:.4}
.seat-mini.out{opacity:.3}
.seat-mini .nm{display:flex; align-items:center; justify-content:center; gap:5px; font-weight:600; font-size:clamp(10px,0.9vw,14px); line-height:1.1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
.seat-mini .stack{font-family:'Oswald',sans-serif; font-weight:700; font-size:clamp(15px,1.45vw,22px); line-height:1.1; margin-top:2px; font-variant-numeric:tabular-nums}
.tags-mini{position:absolute; top:-10px; left:50%; transform:translateX(-50%); display:flex; gap:3px; z-index:3}
.dchip{width:19px; height:19px; border-radius:50%; background:#fff; color:#1a1206; font-family:'Oswald',sans-serif; font-weight:700; font-size:11px; display:flex; align-items:center; justify-content:center; box-shadow:0 1px 3px rgba(0,0,0,.4)}

.bet-chip{position:absolute; z-index:1; transform:translate(-50%,-50%); display:flex; align-items:center; gap:5px; background:rgba(236,201,115,.14); border:1px solid var(--gold-d); color:var(--gold); font-family:'Oswald',sans-serif; font-weight:700; font-size:13px; padding:3px 9px 3px 6px; border-radius:999px; font-variant-numeric:tabular-nums; white-space:nowrap; box-shadow:var(--shadow); animation:chipIn .26s ease both}
.bet-chip .coin{width:12px; height:12px; border-radius:50%; flex:none; background:conic-gradient(var(--gold) 0 25%, var(--gold-d) 0 50%, var(--gold) 0 75%, var(--gold-d) 0); box-shadow:0 0 0 1px rgba(0,0,0,.35)}
@keyframes chipIn{from{opacity:0; transform:translate(-50%,-50%) scale(.55)} to{opacity:1; transform:translate(-50%,-50%) scale(1)}}

/* signal de changement de tour */
.iconbtn.muted{opacity:.55}
.seat-halo{position:absolute; inset:-2px; border-radius:inherit; pointer-events:none; z-index:-1; animation:seatFlash .55s ease-out both}
@keyframes seatFlash{
  0%{box-shadow:0 0 0 0 rgba(236,201,115,.55), 0 0 0 0 rgba(236,201,115,.35); opacity:1; transform:scale(1)}
  45%{box-shadow:0 0 0 6px rgba(236,201,115,0), 0 0 30px 7px rgba(236,201,115,.55); opacity:1; transform:scale(1.045)}
  100%{box-shadow:0 0 0 0 rgba(236,201,115,0); opacity:0; transform:scale(1)}
}
.nm-blink{display:inline-block; animation:nameBlink .6s ease}
@keyframes nameBlink{
  0%{color:var(--text)} 35%{color:var(--gold); text-shadow:0 0 14px rgba(236,201,115,.55)} 100%{color:var(--text); text-shadow:none}
}
@media (prefers-reduced-motion: reduce){ .seat-halo{display:none} .nm-blink{animation:none} }

/* avatars */
.avatar{position:relative; display:inline-flex; align-items:center; justify-content:center; border-radius:50%; overflow:hidden; flex:none; vertical-align:middle; background:var(--c,#888); box-shadow:0 0 0 2px var(--c,#888), 0 0 0 3px rgba(0,0,0,.28)}
.avatar img{width:100%; height:100%; object-fit:cover; display:block}
.avatar .ini{font-family:'Oswald',sans-serif; font-weight:700; color:#10231a; line-height:1; user-select:none}

/* setup : grille de profils */
.profgrid{display:grid; grid-template-columns:repeat(2,1fr); gap:8px}
@media(max-width:520px){.profgrid{grid-template-columns:1fr}}
.profcard{position:relative; display:flex; align-items:center; gap:10px; background:var(--felt2); border:1px solid var(--line); border-radius:12px; padding:8px 10px; cursor:pointer; transition:border-color .15s,box-shadow .15s}
.profcard:hover{border-color:var(--line2)}
.profcard.sel{border-color:var(--gold); box-shadow:0 0 0 1px var(--gold), inset 0 0 22px rgba(236,201,115,.08)}
.profcard .pc-body{flex:1; min-width:0}
.profcard .pc-name{font-weight:600; font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
.profcard .pc-stats{font-size:11px; color:var(--muted); font-variant-numeric:tabular-nums}
.profcard .pc-edit{background:transparent; border:none; color:var(--muted); cursor:pointer; font-size:14px; padding:4px 6px; border-radius:8px; flex:none}
.profcard .pc-edit:hover{color:var(--gold); background:rgba(236,201,115,.1)}
.profcard .pc-check{position:absolute; top:-7px; left:-7px; width:20px; height:20px; border-radius:50%; background:var(--gold); color:#1a1206; font-size:12px; font-weight:700; display:flex; align-items:center; justify-content:center; box-shadow:0 1px 4px rgba(0,0,0,.4)}

/* éditeur de profil */
.swatches{display:flex; gap:8px; flex-wrap:wrap}
.swatch{width:30px; height:30px; border-radius:50%; border:2px solid transparent; cursor:pointer; padding:0; box-shadow:0 0 0 1px rgba(255,255,255,.12) inset}
.swatch.sel{border-color:var(--text); box-shadow:0 0 0 2px var(--gold)}
.cropbox{display:flex; flex-direction:column; gap:10px; align-items:center}
.cropcanvas{width:220px; height:220px; border-radius:50%; background:var(--felt2); box-shadow:0 0 0 2px var(--line2), 0 0 0 6px rgba(0,0,0,.25); cursor:grab; touch-action:none}
.cropcanvas:active{cursor:grabbing}
.crophint{font-size:11px; color:var(--muted); font-family:'Oswald',sans-serif; text-transform:uppercase; letter-spacing:.08em}
.zoomrange{width:100%; accent-color:var(--gold)}

/* palmarès */
.modal.palmares{max-width:580px}
.ptable{overflow-x:auto}
.pthead,.ptrow{display:grid; grid-template-columns:22px minmax(96px,1fr) repeat(5,58px); align-items:center; gap:6px}
.pthead{padding:0 0 8px; border-bottom:1px solid var(--line); position:sticky; top:0}
.pthead .pt-col{background:transparent; border:none; color:var(--muted); font-family:'Oswald',sans-serif; font-size:11px; text-transform:uppercase; letter-spacing:.04em; cursor:pointer; text-align:right; padding:2px 0; font-weight:600}
.pthead .pt-col.on{color:var(--gold)}
.pthead .pt-name{font-family:'Oswald',sans-serif; font-size:11px; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); font-weight:600}
.ptrow{padding:8px 0; border-bottom:1px dashed rgba(255,255,255,.06)}
.ptrow:last-child{border:none}
.ptrow .pt-rank{font-family:'Oswald',sans-serif; font-weight:700; color:var(--muted); text-align:center}
.ptrow .pt-name{display:flex; align-items:center; gap:8px; min-width:0}
.ptrow .pt-name b{font-weight:600; font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
.ptrow .pt-col{text-align:right; font-family:'Oswald',sans-serif; font-weight:600; font-size:14px; font-variant-numeric:tabular-nums}
.ptrow .pt-col.up{color:var(--green)} .ptrow .pt-col.down{color:var(--red)}

@media (prefers-reduced-motion: reduce){ .seat,.bigbtn,.seat-mini{transition:none} .bet-chip{animation:none} }


/* ---- game layout plein écran ---- */
.pk-game{display:flex; flex-direction:column; min-height:100dvh}
.pk-game-hdr{flex-shrink:0; border-bottom:1px solid var(--line)}
.pk-game-hdr-in{max-width:840px; margin:0 auto; padding:12px 16px 8px}
.pk-game-hdr-in .tbar{margin-bottom:6px}
.pk-game-hdr-in .lvlbar{margin-top:0}
.pk-game-main{flex:1; display:flex; flex-direction:column; padding-bottom:calc(128px + env(safe-area-inset-bottom))}
.pk-game-zone{flex:1; min-height:0; display:flex; align-items:center; justify-content:center; padding:8px 16px; overflow:hidden}
.pk-game-cards{max-width:760px; margin:0 auto; width:100%; padding:0 16px}
`;

/* ---------- helpers ---------- */
const fmt = (n) => (n ?? 0).toLocaleString("fr-FR");
const clone = (o) => JSON.parse(JSON.stringify(o));

/* ---------- tournoi : structure de blindes ---------- */
const NICE_MANTISSAS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8];
// arrondit un montant à une valeur de blinde "propre" (15, 25, 50, 100, 150…)
function roundNiceBlind(x) {
  if (x <= 0) return 0;
  const mag = Math.pow(10, Math.floor(Math.log10(x)));
  const norm = x / mag;
  let best = NICE_MANTISSAS[0],
    bestDist = Infinity;
  for (const m of NICE_MANTISSAS) {
    const d = Math.abs(m - norm);
    if (d < bestDist) {
      bestDist = d;
      best = m;
    }
  }
  return Math.round(best * mag);
}
// génère une structure ×1.5 par niveau à partir de la SB/BB de départ
function genLevels(sb, bb, count = 15) {
  sb = Number(sb) || 1;
  bb = Number(bb) || 2;
  const ratio = sb / bb;
  const out = [{ sb, bb }];
  let curBb = bb;
  for (let i = 1; i < count; i++) {
    let nb = roundNiceBlind(curBb * 1.5);
    if (nb <= curBb) nb = roundNiceBlind(curBb * 2);
    if (nb <= curBb) nb = curBb + bb; // garde-fou : toujours croissant
    curBb = nb;
    out.push({ sb: Math.max(1, Math.round(curBb * ratio)), bb: curBb });
  }
  return out;
}
// mm:ss à partir d'un nombre de millisecondes
function fmtClock(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(t / 60);
  const sec = t % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

function idxAfter(players, idx, pred) {
  const n = players.length;
  for (let k = 1; k <= n; k++) {
    const j = (idx + k) % n;
    if (pred(players[j], j)) return j;
  }
  return -1;
}
const canAct = (p) => p.dealt && !p.folded && !p.allIn && p.stack > 0;
const inHandNotFolded = (s) => s.players.filter((p) => p.dealt && !p.folded);
const eligibleForButton = (p) => !p.sittingOut && p.stack > 0;

function liveTotalPot(s) {
  return (
    (s.pot || 0) + s.players.reduce((a, p) => a + (p.betThisStreet || 0), 0)
  );
}

/* ---------- game transitions (pure-ish, mutate a clone) ---------- */
// applique une montée de blinde en attente : on ne le fait QU'au début d'une main,
// jamais en plein milieu d'une main en cours.
function applyLevelUp(s) {
  const c = s.config;
  const ni = (c.currentLevel || 0) + 1;
  if (!c.levels || ni >= c.levels.length) {
    s.pendingLevelUp = false; // déjà au dernier niveau
    return;
  }
  c.currentLevel = ni;
  c.sb = c.levels[ni].sb;
  c.bb = c.levels[ni].bb;
  s.pendingLevelUp = false;
  s.levelPaused = false;
  s.levelRemainingMs = null;
  s.levelEndsAt = Date.now() + (c.levelMinutes || 15) * 60000;
}

function startHand(prev) {
  const s = clone(prev);
  if (s.config?.mode === "tournament" && s.pendingLevelUp) applyLevelUp(s);
  s.handNumber = (s.handNumber || 0) + 1;
  s.players.forEach((p) => {
    p.dealt = eligibleForButton(p);
    p.folded = false;
    p.allIn = false;
    p.betThisStreet = 0;
    p.committedThisHand = 0;
    p.hasActed = false;
  });
  const dealt = s.players.filter((p) => p.dealt);
  if (dealt.length < 2) {
    s.phase = "standings";
    return s;
  }

  s.dealerIndex = idxAfter(
    s.players,
    s.dealerIndex ?? s.players.length - 1,
    (p) => p.dealt
  );
  const dealtCount = dealt.length;
  let sbIdx, bbIdx;
  if (dealtCount === 2) {
    sbIdx = s.dealerIndex;
    bbIdx = idxAfter(s.players, s.dealerIndex, (p) => p.dealt);
  } else {
    sbIdx = idxAfter(s.players, s.dealerIndex, (p) => p.dealt);
    bbIdx = idxAfter(s.players, sbIdx, (p) => p.dealt);
  }
  postBlind(s, sbIdx, s.config.sb);
  postBlind(s, bbIdx, s.config.bb);
  s.currentBet = s.config.bb;
  s.minRaise = s.config.bb;
  s.pot = 0;
  s.street = "preflop";
  s.awaitingDeal = null;
  s.pots = null;
  s.lastResult = null;

  const startFrom = dealtCount === 2 ? s.dealerIndex : bbIdx;
  let to =
    canAct(s.players[startFrom]) && dealtCount === 2
      ? startFrom
      : idxAfter(s.players, startFrom, canAct);
  if (dealtCount === 2)
    to = canAct(s.players[s.dealerIndex])
      ? s.dealerIndex
      : idxAfter(s.players, s.dealerIndex, canAct);
  s.toAct = to;
  s.phase = "playing";
  if (s.toAct === -1) resolveStreetEnd(s); // everyone all-in preflop edge
  return s;
}

function postBlind(s, i, amt) {
  const p = s.players[i];
  const pay = Math.min(amt, p.stack);
  p.stack -= pay;
  p.betThisStreet += pay;
  p.committedThisHand += pay;
  if (p.stack === 0) p.allIn = true;
}

function raiseTo(s, i, total) {
  const p = s.players[i];
  const prevCurrent = s.currentBet;
  const pay = Math.min(total - p.betThisStreet, p.stack);
  p.stack -= pay;
  p.betThisStreet += pay;
  p.committedThisHand += pay;
  if (p.stack === 0) p.allIn = true;
  if (p.betThisStreet > prevCurrent) {
    s.currentBet = p.betThisStreet;
    s.minRaise = Math.max(s.config.bb, p.betThisStreet - prevCurrent);
    s.players.forEach((q, j) => {
      if (j !== i && q.dealt && !q.folded && !q.allIn) q.hasActed = false;
    });
  }
  postAction(s, i);
}

function doFold(s, i) {
  s.players[i].folded = true;
  postAction(s, i);
}
function doCheckCall(s, i) {
  const p = s.players[i];
  const toCall = s.currentBet - p.betThisStreet;
  if (toCall > 0) {
    const pay = Math.min(toCall, p.stack);
    p.stack -= pay;
    p.betThisStreet += pay;
    p.committedThisHand += pay;
    if (p.stack === 0) p.allIn = true;
  }
  postAction(s, i);
}
function doAllIn(s, i) {
  raiseTo(s, i, s.players[i].betThisStreet + s.players[i].stack);
}

function postAction(s, i) {
  s.players[i].hasActed = true;
  const live = inHandNotFolded(s);
  if (live.length === 1) {
    s.uncontestedWinner = live[0].id;
    finalizeUncontested(s);
    return;
  }
  if (roundComplete(s)) {
    resolveStreetEnd(s);
    return;
  }
  const nxt = idxAfter(s.players, i, canAct);
  s.toAct = nxt;
  if (nxt === -1) resolveStreetEnd(s);
}

function roundComplete(s) {
  const live = inHandNotFolded(s);
  const needAct = live.filter((p) => !p.allIn);
  return needAct.every((p) => p.hasActed && p.betThisStreet === s.currentBet);
}

function resolveStreetEnd(s) {
  // collect bets into pot
  s.players.forEach((p) => {
    s.pot += p.betThisStreet;
    p.betThisStreet = 0;
    p.hasActed = false;
  });
  s.currentBet = 0;
  s.minRaise = s.config.bb;
  const live = inHandNotFolded(s);
  const canStillBet = live.filter((p) => !p.allIn && p.stack > 0);
  if (s.street === "river" || canStillBet.length < 2) {
    s.awaitingDeal =
      s.street !== "river" && canStillBet.length < 2 ? "runout" : null;
    enterShowdown(s);
    return;
  }
  const order = ["preflop", "flop", "turn", "river"];
  const next = order[order.indexOf(s.street) + 1];
  s.street = next;
  s.awaitingDeal = next;
  s.toAct = idxAfter(s.players, s.dealerIndex, canAct);
}

function enterShowdown(s) {
  s.street = "showdown";
  const contribs = s.players
    .filter((p) => p.committedThisHand > 0)
    .map((p) => ({
      id: p.id,
      committed: p.committedThisHand,
      folded: p.folded,
    }));
  s.pots = computePots(contribs).map((pt) => ({ ...pt, winners: [] }));
  s.phase = "settle";
}

function computePots(contribs) {
  const levels = [
    ...new Set(contribs.filter((c) => c.committed > 0).map((c) => c.committed)),
  ].sort((a, b) => a - b);
  let prev = 0;
  const raw = [];
  for (const lvl of levels) {
    const contributors = contribs.filter((c) => c.committed >= lvl);
    const amount = (lvl - prev) * contributors.length;
    let eligible = contributors.filter((c) => !c.folded).map((c) => c.id);
    if (eligible.length === 0) eligible = contributors.map((c) => c.id);
    if (amount > 0) raw.push({ amount, eligible });
    prev = lvl;
  }
  const merged = [];
  for (const p of raw) {
    const last = merged[merged.length - 1];
    if (
      last &&
      last.eligible.length === p.eligible.length &&
      last.eligible.every((x) => p.eligible.includes(x))
    )
      last.amount += p.amount;
    else merged.push({ amount: p.amount, eligible: [...p.eligible] });
  }
  return merged;
}

function finalizeUncontested(s) {
  const total = liveTotalPot(s);
  const w = s.players.find((p) => p.id === s.uncontestedWinner);
  w.stack += total;
  w.handsWon = (w.handsWon || 0) + 1; // stats par-partie (dans le state → cohérent avec l'undo)
  w.biggestWon = Math.max(w.biggestWon || 0, total);
  s.players.forEach((p) => {
    p.betThisStreet = 0;
  });
  s.pot = 0;
  s.lastResult = `${w.name} remporte ${fmt(total)} (tapis non disputé).`;
  s.log = [s.lastResult, ...(s.log || [])].slice(0, 50);
  s.phase = "handover";
}

function applyPayouts(s, pots) {
  const gains = {};
  for (const pt of pots) {
    const winners = pt.winners.filter((id) => pt.eligible.includes(id));
    if (winners.length === 0) continue;
    const share = Math.floor(pt.amount / winners.length);
    let remainder = pt.amount - share * winners.length;
    // distribute remainder starting left of dealer
    const ordered = orderFromDealer(s, winners);
    ordered.forEach((id) => {
      gains[id] = (gains[id] || 0) + share;
    });
    let r = 0;
    while (remainder > 0) {
      gains[ordered[r % ordered.length]] += 1;
      remainder--;
      r++;
    }
  }
  Object.entries(gains).forEach(([id, g]) => {
    const p = s.players.find((x) => x.id === id);
    if (p) {
      p.stack += g;
      p.handsWon = (p.handsWon || 0) + 1; // stats par-partie (soumises à l'undo)
      p.biggestWon = Math.max(p.biggestWon || 0, g);
    }
  });
  const names = Object.entries(gains).map(
    ([id, g]) => `${s.players.find((p) => p.id === id).name} +${fmt(g)}`
  );
  s.lastResult = names.join("  •  ");
  s.log = [
    `Main #${s.handNumber} : ${names.join(", ")}`,
    ...(s.log || []),
  ].slice(0, 50);
  s.pot = 0;
  s.phase = "handover";
}

function orderFromDealer(s, ids) {
  const order = [];
  let idx = s.dealerIndex;
  for (let k = 0; k < s.players.length; k++) {
    idx = (idx + 1) % s.players.length;
    if (ids.includes(s.players[idx].id)) order.push(s.players[idx].id);
  }
  return order.length ? order : ids;
}

const STREET_LABEL = {
  preflop: "Pré-flop",
  flop: "Flop",
  turn: "Turn",
  river: "River",
  showdown: "Abattage",
};
const CARDS = "🂠🂠🂠";

/* ---------- profils & avatars ---------- */
const EMPTY_STATS = {
  games: 0,
  handsWon: 0,
  netTotal: 0,
  wins: 0,
  biggestPot: 0,
};
const genId = (prefix) =>
  prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function normalizeProfile(p) {
  return {
    id: p.id || genId("u_"),
    name: (p.name || "?").toString(),
    color: p.color || CHIP_COLORS[0],
    avatar: typeof p.avatar === "string" ? p.avatar : null,
    stats: { ...EMPTY_STATS, ...(p.stats || {}) },
  };
}

const CROP_FRAME = 220; // taille d'affichage du recadrage (px)

// avatar rond, anneau couleur joueur ; fallback initiale + couleur
function Avatar({ src, color, name, size = 36 }) {
  const initial = ((name || "?").trim()[0] || "?").toUpperCase();
  return (
    <span
      className="avatar"
      style={{
        "--c": color || "#888",
        width: size,
        height: size,
        fontSize: Math.round(size * 0.42),
      }}
    >
      {src ? (
        <img src={src} alt="" draggable="false" />
      ) : (
        <span className="ini">{initial}</span>
      )}
    </span>
  );
}

// calcule la zone source (carrée) visible dans le cercle de recadrage
function computeCrop(bmp, zoom, offset) {
  const bw = bmp.width,
    bh = bmp.height;
  const sSize = Math.min(bw, bh) / zoom;
  let sx = bw / 2 - offset.x - sSize / 2;
  let sy = bh / 2 - offset.y - sSize / 2;
  sx = Math.max(0, Math.min(bw - sSize, sx));
  sy = Math.max(0, Math.min(bh - sSize, sy));
  return { sx, sy, sSize };
}

// éditeur de profil : nom, couleur, import + mini-recadrage (déplacer/zoomer), suppression
function ProfileEditorModal({ profile, onSave, onDelete, onClose }) {
  const editing = !!profile;
  const [name, setName] = useState(profile?.name || "");
  const [color, setColor] = useState(profile?.color || CHIP_COLORS[0]);
  const [avatar, setAvatar] = useState(profile?.avatar || null);
  const [bmp, setBmp] = useState(null); // ImageBitmap en cours de recadrage
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [err, setErr] = useState("");
  const canvasRef = useRef(null);
  const dragRef = useRef(null);

  // libère le bitmap au démontage
  useEffect(() => {
    return () => {
      try {
        if (bmp && bmp.close) bmp.close();
      } catch (e) {}
    };
  }, [bmp]);

  // (re)dessine l'aperçu de recadrage
  useEffect(() => {
    if (!bmp || !canvasRef.current) return;
    try {
      const cv = canvasRef.current;
      const ctx = cv.getContext("2d");
      ctx.clearRect(0, 0, CROP_FRAME, CROP_FRAME);
      const { sx, sy, sSize } = computeCrop(bmp, zoom, offset);
      ctx.save();
      ctx.beginPath();
      ctx.arc(CROP_FRAME / 2, CROP_FRAME / 2, CROP_FRAME / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(bmp, sx, sy, sSize, sSize, 0, 0, CROP_FRAME, CROP_FRAME);
      ctx.restore();
    } catch (e) {
      /* aperçu indisponible : on ignore */
    }
  }, [bmp, zoom, offset]);

  async function handleFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = ""; // permet de réimporter le même fichier
    if (!file) return;
    setErr("");
    let nextBmp;
    try {
      // 'from-image' redresse l'orientation EXIF (photos iPhone)
      nextBmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch (e1) {
      try {
        nextBmp = await createImageBitmap(file);
      } catch (e2) {
        /* createImageBitmap indisponible : on abandonne proprement */
      }
    }
    if (!nextBmp) {
      setErr("Image illisible — réessayez avec une autre photo.");
      return;
    }
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setBmp(nextBmp);
  }

  function validatePhoto() {
    if (!bmp) return;
    try {
      const cv = document.createElement("canvas");
      cv.width = 128;
      cv.height = 128;
      const ctx = cv.getContext("2d");
      const { sx, sy, sSize } = computeCrop(bmp, zoom, offset);
      ctx.drawImage(bmp, sx, sy, sSize, sSize, 0, 0, 128, 128);
      const url = cv.toDataURL("image/jpeg", 0.8);
      setAvatar(url);
    } catch (e) {
      setErr("Impossible de traiter cette image.");
    }
    try {
      if (bmp.close) bmp.close();
    } catch (e) {}
    setBmp(null);
  }

  function onPointerDown(ev) {
    if (!bmp) return;
    ev.currentTarget.setPointerCapture?.(ev.pointerId);
    dragRef.current = { x: ev.clientX, y: ev.clientY };
  }
  function onPointerMove(ev) {
    if (!bmp || !dragRef.current) return;
    const dx = ev.clientX - dragRef.current.x;
    const dy = ev.clientY - dragRef.current.y;
    dragRef.current = { x: ev.clientX, y: ev.clientY };
    const { sSize } = computeCrop(bmp, zoom, offset);
    const factor = sSize / CROP_FRAME; // px source par px écran
    setOffset((o) => ({ x: o.x + dx * factor, y: o.y + dy * factor }));
  }
  function onPointerUp() {
    dragRef.current = null;
  }

  function save() {
    const nm = name.trim();
    if (!nm) {
      setErr("Le nom est obligatoire.");
      return;
    }
    onSave(
      normalizeProfile({
        id: profile?.id,
        name: nm,
        color,
        avatar,
        stats: profile?.stats,
      })
    );
  }

  return (
    <div className="scrim" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{editing ? "Modifier le profil" : "Nouveau joueur"}</h3>

        <div className="field" style={{ marginBottom: 12 }}>
          <label>Nom</label>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Prénom"
            autoFocus
          />
        </div>

        <div className="field" style={{ marginBottom: 12 }}>
          <label>Couleur</label>
          <div className="swatches">
            {CHIP_COLORS.map((c) => (
              <button
                key={c}
                className={"swatch" + (c === color ? " sel" : "")}
                style={{ background: c }}
                onClick={() => setColor(c)}
                aria-label={"Couleur " + c}
              />
            ))}
          </div>
        </div>

        <div className="field" style={{ marginBottom: 12 }}>
          <label>Photo (optionnelle)</label>
          {bmp ? (
            <div className="cropbox">
              <canvas
                ref={canvasRef}
                width={CROP_FRAME}
                height={CROP_FRAME}
                className="cropcanvas"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />
              <div className="crophint">Glissez pour cadrer</div>
              <input
                type="range"
                min="1"
                max="4"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="zoomrange"
              />
              <div className="row" style={{ gap: 8 }}>
                <button className="iconbtn" style={{ flex: 1 }} onClick={validatePhoto}>
                  Valider la photo
                </button>
                <button
                  className="iconbtn"
                  onClick={() => {
                    try {
                      if (bmp.close) bmp.close();
                    } catch (e) {}
                    setBmp(null);
                  }}
                >
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <div className="row" style={{ gap: 10, alignItems: "center" }}>
              <Avatar src={avatar} color={color} name={name} size={64} />
              <div className="row" style={{ gap: 8, flex: 1 }}>
                <label className="iconbtn" style={{ cursor: "pointer" }}>
                  {avatar ? "Changer la photo" : "Importer une photo"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFile}
                    style={{ display: "none" }}
                  />
                </label>
                {avatar && (
                  <button className="iconbtn" onClick={() => setAvatar(null)}>
                    Retirer
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {err && (
          <p style={{ color: "var(--red)", fontSize: 13, margin: "0 0 12px" }}>
            {err}
          </p>
        )}

        <div className="row" style={{ gap: 8 }}>
          <button className="bigbtn gold" style={{ flex: 1 }} onClick={save}>
            Enregistrer
          </button>
          {editing && (
            <button
              className="iconbtn"
              style={{ color: "var(--red)" }}
              onClick={() => {
                if (confirm(`Supprimer le profil « ${profile.name} » ?`))
                  onDelete(profile.id);
              }}
            >
              Supprimer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// classement général cumulé entre les parties (triable)
function PalmaresModal({ roster, sort, setSort, onClose }) {
  const cols = [
    { key: "games", label: "Parties" },
    { key: "netTotal", label: "Net" },
    { key: "handsWon", label: "Mains" },
    { key: "wins", label: "Victoires" },
    { key: "biggestPot", label: "+ gros pot" },
  ];
  const rows = [...roster].sort(
    (a, b) => (b.stats?.[sort] || 0) - (a.stats?.[sort] || 0)
  );
  return (
    <div className="scrim" onClick={onClose}>
      <div className="modal palmares" onClick={(e) => e.stopPropagation()}>
        <h3>🏆 Palmarès général</h3>
        {rows.length === 0 ? (
          <p style={{ color: "var(--muted)", fontSize: 14 }}>
            Aucun profil enregistré pour l'instant.
          </p>
        ) : (
          <div className="ptable">
            <div className="pthead">
              <span className="pt-rank" />
              <span className="pt-name">Joueur</span>
              {cols.map((c) => (
                <button
                  key={c.key}
                  className={"pt-col" + (sort === c.key ? " on" : "")}
                  onClick={() => setSort(c.key)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            {rows.map((p, i) => {
              const net = p.stats?.netTotal || 0;
              return (
                <div className="ptrow" key={p.id}>
                  <span className="pt-rank num">{i + 1}</span>
                  <span className="pt-name">
                    <Avatar src={p.avatar} color={p.color} name={p.name} size={30} />
                    <b>{p.name}</b>
                  </span>
                  <span className="pt-col num">{p.stats?.games || 0}</span>
                  <span className={"pt-col num " + (net >= 0 ? "up" : "down")}>
                    {net >= 0 ? "+" : ""}
                    {fmt(net)}
                  </span>
                  <span className="pt-col num">{p.stats?.handsWon || 0}</span>
                  <span className="pt-col num">{p.stats?.wins || 0}</span>
                  <span className="pt-col num">{fmt(p.stats?.biggestPot || 0)}</span>
                </div>
              );
            })}
          </div>
        )}
        <button className="iconbtn" style={{ marginTop: 14 }} onClick={onClose}>
          Fermer
        </button>
      </div>
    </div>
  );
}

/* ============================================================ */
export default function App() {
  const [state, setState] = useState(null);
  const [history, setHistory] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef(null);

  // setup form
  const [stack, setStack] = useState(1000);
  const [sb, setSb] = useState(10);
  const [bb, setBb] = useState(20);
  // ---- roster de profils persistants (clé poker_roster, hors state de jeu/undo) ----
  const [roster, setRoster] = useState([]);
  const rosterRef = useRef([]); // source de vérité synchrone (évite les closures périmées)
  const recordedRef = useRef(new Set()); // gameId déjà reportés (anti double-comptage à l'undo)
  const [selectedIds, setSelectedIds] = useState([]); // profils assis (ordre conservé)
  const [guests, setGuests] = useState([]); // invités ponctuels non enregistrés
  const [editorProfile, setEditorProfile] = useState(undefined); // undefined=fermé, null=nouveau, obj=édition
  const [palmaresOpen, setPalmaresOpen] = useState(false);
  const [palmaresSort, setPalmaresSort] = useState("netTotal");

  function saveRoster(next) {
    try {
      window.storage.set("poker_roster", JSON.stringify(next));
    } catch (e) {
      /* stockage plein/indisponible : on garde au moins l'état en mémoire */
    }
  }
  function commitRoster(next) {
    rosterRef.current = next;
    setRoster(next);
    saveRoster(next);
  }
  function upsertProfile(profile) {
    const prev = rosterRef.current;
    const exists = prev.some((p) => p.id === profile.id);
    const next = exists
      ? prev.map((p) => (p.id === profile.id ? profile : p))
      : [...prev, profile];
    commitRoster(next);
  }
  function deleteProfile(id) {
    commitRoster(rosterRef.current.filter((p) => p.id !== id));
    setSelectedIds((ids) => ids.filter((x) => x !== id));
  }
  // résout l'avatar d'un joueur en jeu via son profileId (l'image n'est jamais dans le state)
  const rosterMap = {};
  roster.forEach((p) => {
    rosterMap[p.id] = p;
  });
  const avatarFor = (pl) =>
    pl && pl.profileId && rosterMap[pl.profileId]
      ? rosterMap[pl.profileId].avatar
      : null;

  // setup form — tournoi
  const [mode, setMode] = useState("cash"); // "cash" | "tournament"
  const [levelMinutes, setLevelMinutes] = useState(15);
  const [levels, setLevels] = useState(() => genLevels(10, 20));

  const [raiseMode, setRaiseMode] = useState(false);
  const [raiseVal, setRaiseVal] = useState(0);
  const [manageOpen, setManageOpen] = useState(false);

  // horloge tournoi : "now" rafraîchi chaque seconde pour le compte à rebours
  const [nowTick, setNowTick] = useState(() => Date.now());
  const isTournament = !!(state && state.config && state.config.mode === "tournament");

  // largeur de fenêtre → bascule table ovale / disposition compacte (mobile)
  const [vw, setVw] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1024
  );
  useEffect(() => {
    const onResize = () => setVw(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const narrow = vw < 560;

  // ---- signal de changement de tour : son + flash (hors historique d'undo) ----
  // préférence son persistée à part (poker_prefs), pas dans le state de jeu
  const [soundOn, setSoundOn] = useState(true);
  const soundOnRef = useRef(true);
  const audioRef = useRef(null);
  const lastTurnRef = useRef(null); // dernier index notifié (anti re-render / anti undo same)
  const [flashTick, setFlashTick] = useState(0); // change → relance les animations one-shot

  // charge la préférence son
  useEffect(() => {
    (async () => {
      try {
        const r = await window.storage.get("poker_prefs");
        if (r && r.value) {
          const prefs = JSON.parse(r.value);
          if (typeof prefs.soundOn === "boolean") {
            setSoundOn(prefs.soundOn);
            soundOnRef.current = prefs.soundOn;
          }
        }
      } catch (e) {
        /* pas de préférence enregistrée */
      }
    })();
  }, []);

  // AudioContext paresseux + reprise (les navigateurs bloquent l'audio avant interaction)
  function ensureAudio() {
    try {
      if (!audioRef.current) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioRef.current = new AC();
      }
      if (audioRef.current.state === "suspended") audioRef.current.resume();
      return audioRef.current;
    } catch (e) {
      return null;
    }
  }
  // reprend l'audio à la première interaction utilisateur
  useEffect(() => {
    const wake = () => ensureAudio();
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, []);

  // « pock » discret : deux notes sinus brèves (~120ms total)
  function playTurnSound() {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [
        { f: 660, t: 0 },
        { f: 880, t: 0.07 },
      ].forEach(({ f, t }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = f;
        const start = now + t;
        const dur = 0.11;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.14, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      });
    } catch (e) {
      /* audio indisponible : on ignore proprement */
    }
  }

  function toggleSound() {
    ensureAudio(); // ce clic = interaction utilisateur → débloque l'audio
    setSoundOn((v) => {
      const nv = !v;
      soundOnRef.current = nv;
      try {
        window.storage.set("poker_prefs", JSON.stringify({ soundOn: nv }));
      } catch (e) {}
      return nv;
    });
  }

  // déclenche le signal quand un vrai tour s'ouvre pour un nouveau joueur
  useEffect(() => {
    if (!state) return;
    const open =
      state.phase === "playing" &&
      !state.awaitingDeal &&
      state.toAct >= 0 &&
      !!state.players[state.toAct];
    if (!open) {
      lastTurnRef.current = null; // pas de tour actif → réarme pour le prochain
      return;
    }
    const cur = state.toAct;
    if (lastTurnRef.current === cur) return; // re-render / undo vers le même joueur
    lastTurnRef.current = cur;
    setFlashTick((t) => t + 1); // flash visuel (toujours actif)
    if (soundOnRef.current) playTurnSound(); // bip seulement si activé
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.toAct, state?.phase, state?.awaitingDeal]);

  // contexte clavier : rempli à chaque render (cf. bas du composant), lu par le listener
  const kbd = useRef({ active: false });
  useEffect(() => {
    function onKey(e) {
      const k = kbd.current;
      if (!k || !k.active) return;
      // ne pas capter les raccourcis quand on saisit dans un champ
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable)
        return;

      // annuler : U ou Ctrl/Cmd+Z
      if (
        e.key === "u" ||
        e.key === "U" ||
        ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z"))
      ) {
        if (k.canUndo) {
          e.preventDefault();
          k.undo();
        }
        return;
      }

      // panneau de relance ouvert
      if (k.raiseMode) {
        if (e.key === "ArrowRight" || e.key === "+" || e.key === "=") {
          e.preventDefault();
          k.raiseStep(1);
        } else if (e.key === "ArrowLeft" || e.key === "-" || e.key === "_") {
          e.preventDefault();
          k.raiseStep(-1);
        } else if (e.key === "Enter") {
          e.preventDefault();
          k.raiseConfirm();
        } else if (e.key === "Escape") {
          e.preventDefault();
          k.raiseCancel();
        }
        return;
      }

      // écrans de transition : Entrée valide
      if (e.key === "Enter") {
        if (k.onEnter) {
          e.preventDefault();
          k.onEnter();
        }
        return;
      }

      // actions de jeu (seulement quand c'est à quelqu'un de parler)
      if (!k.actor) return;
      const key = e.key.toLowerCase();
      if (key === "f") {
        e.preventDefault();
        k.fold();
      } else if (key === "c" || e.key === " ") {
        e.preventDefault();
        k.checkCall();
      } else if (key === "r") {
        if (k.canRaise) {
          e.preventDefault();
          k.openRaise();
        }
      } else if (key === "a") {
        e.preventDefault();
        k.allIn();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // load persisted (jeu + roster)
  useEffect(() => {
    (async () => {
      try {
        const r = await window.storage.get("poker_state");
        if (r && r.value) {
          const saved = JSON.parse(r.value);
          if (saved && saved.phase && saved.phase !== "setup") setState(saved);
        }
      } catch (e) {
        /* no saved game */
      }
      try {
        const rr = await window.storage.get("poker_roster");
        if (rr && rr.value) {
          const parsed = JSON.parse(rr.value);
          if (Array.isArray(parsed)) {
            const norm = parsed.map(normalizeProfile);
            rosterRef.current = norm;
            setRoster(norm);
          }
        }
      } catch (e) {
        /* pas de roster enregistré */
      }
      setLoaded(true);
    })();
  }, []);

  // report des stats au roster en fin de partie — une seule fois (hors undo)
  function reportGame(gs) {
    if (!gs || gs.recordedToRoster || recordedRef.current.has(gs.gameId)) return;
    recordedRef.current.add(gs.gameId);
    const ranked = [...gs.players].sort((a, b) => b.stack - a.stack);
    const firstId = ranked[0] && ranked[0].profileId;
    const next = rosterRef.current.map((p) => ({
      ...p,
      stats: { ...EMPTY_STATS, ...p.stats },
    }));
    let changed = false;
    gs.players.forEach((pl) => {
      if (!pl.profileId) return; // invités : non comptabilisés
      const prof = next.find((x) => x.id === pl.profileId);
      if (!prof) return;
      const net = (pl.stack || 0) - (pl.buyIn || 0);
      prof.stats.games += 1;
      prof.stats.netTotal += net;
      prof.stats.handsWon += pl.handsWon || 0;
      prof.stats.biggestPot = Math.max(prof.stats.biggestPot, pl.biggestWon || 0);
      if (pl.profileId === firstId) prof.stats.wins += 1;
      changed = true;
    });
    if (changed) commitRoster(next);
    // marque le state sans passer par l'historique d'undo
    setState((cur) => (cur ? { ...cur, recordedToRoster: true } : cur));
  }

  // déclenche le report dès qu'on entre en classement de fin de partie
  useEffect(() => {
    if (state && state.phase === "standings" && !state.recordedToRoster) {
      reportGame(state);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.phase, state?.recordedToRoster]);

  // persist
  useEffect(() => {
    if (!loaded) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        if (state)
          await window.storage.set("poker_state", JSON.stringify(state));
        else await window.storage.delete("poker_state");
      } catch (e) {}
    }, 250);
  }, [state, loaded]);

  // horloge tournoi : 1 tick/seconde. Rafraîchit l'affichage et, à expiration,
  // arme la montée de blinde (appliquée au prochain startHand, jamais en cours de main).
  useEffect(() => {
    if (!isTournament) return;
    const tick = () => {
      setNowTick(Date.now());
      setState((cur) => {
        if (!cur || cur.config?.mode !== "tournament") return cur;
        if (cur.levelPaused || cur.pendingLevelUp) return cur;
        const cl = cur.config.currentLevel || 0;
        if (!cur.config.levels[cl + 1]) return cur; // dernier niveau : on s'arrête
        if ((cur.levelEndsAt || 0) - Date.now() > 0) return cur;
        const s = clone(cur);
        s.pendingLevelUp = true; // sans passer par l'historique (pas d'undo timer)
        return s;
      });
    };
    const id = setInterval(tick, 1000);
    tick();
    return () => clearInterval(id);
  }, [isTournament]);

  // pause / reprise du timer (fige le temps restant, hors historique)
  function toggleLevelPause() {
    setState((cur) => {
      if (!cur || cur.config?.mode !== "tournament") return cur;
      const s = clone(cur);
      if (s.levelPaused) {
        s.levelEndsAt = Date.now() + (s.levelRemainingMs || 0);
        s.levelPaused = false;
        s.levelRemainingMs = null;
      } else {
        s.levelRemainingMs = Math.max(0, (s.levelEndsAt || 0) - Date.now());
        s.levelPaused = true;
        s.levelEndsAt = null;
      }
      return s;
    });
  }

  // « niveau suivant » manuel : termine le niveau courant, applique au prochain startHand
  function nextLevelManual() {
    setState((cur) => {
      if (!cur || cur.config?.mode !== "tournament") return cur;
      const cl = cur.config.currentLevel || 0;
      if (!cur.config.levels[cl + 1] || cur.pendingLevelUp) return cur;
      const s = clone(cur);
      s.pendingLevelUp = true;
      s.levelPaused = false;
      s.levelRemainingMs = null;
      s.levelEndsAt = Date.now();
      return s;
    });
  }

  function pushHistory(cur) {
    setHistory((h) => [clone(cur), ...h].slice(0, 25));
  }
  function act(fn) {
    setState((cur) => {
      pushHistory(cur);
      const s = clone(cur);
      fn(s);
      return s;
    });
    setRaiseMode(false);
  }
  function undo() {
    setHistory((h) => {
      if (!h.length) return h;
      setState(h[0]);
      return h.slice(1);
    });
    setRaiseMode(false);
  }

  /* ---------- setup : sélection des joueurs ---------- */
  const seatCount = selectedIds.length + guests.length;
  function toggleSelect(id) {
    setSelectedIds((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : ids.length + guests.length < 10 ? [...ids, id] : ids
    );
  }
  function addGuest() {
    if (seatCount >= 10) return;
    const used = new Set([
      ...selectedIds
        .map((id) => rosterRef.current.find((p) => p.id === id)?.color)
        .filter(Boolean),
      ...guests.map((g) => g.color),
    ]);
    const color = CHIP_COLORS.find((c) => !used.has(c)) || CHIP_COLORS[guests.length % CHIP_COLORS.length];
    setGuests((g) => [...g, { id: genId("guest_"), name: `Invité ${g.length + 1}`, color }]);
  }
  function updateGuest(id, name) {
    setGuests((g) => g.map((x) => (x.id === id ? { ...x, name } : x)));
  }
  function removeGuest(id) {
    setGuests((g) => g.filter((x) => x.id !== id));
  }
  function handleSaveProfile(profile) {
    upsertProfile(profile);
    if (!selectedIds.includes(profile.id) && editorProfile === null)
      setSelectedIds((ids) => [...ids, profile.id]); // nouveau profil → assis d'office
    setEditorProfile(undefined);
  }
  function handleDeleteProfile(id) {
    deleteProfile(id);
    setEditorProfile(undefined);
  }

  /* ---------- setup tournoi ---------- */
  function pickMode(m) {
    setMode(m);
    if (m === "tournament") setLevels(genLevels(sb, bb)); // structure fraîche depuis SB/BB
  }
  function regenLevels() {
    setLevels(genLevels(sb, bb));
  }
  function updateLevel(i, key, val) {
    setLevels(levels.map((lv, j) => (j === i ? { ...lv, [key]: val } : lv)));
  }
  function addLevel() {
    const last = levels[levels.length - 1] || { sb: Number(sb), bb: Number(bb) };
    const nb = roundNiceBlind(Number(last.bb) * 1.5) || Number(last.bb) + Number(bb);
    const ratio = Number(last.sb) / Number(last.bb) || 0.5;
    setLevels([...levels, { sb: Math.max(1, Math.round(nb * ratio)), bb: nb }]);
  }
  function removeLevel(i) {
    if (levels.length > 1) setLevels(levels.filter((_, j) => j !== i));
  }

  // sièges retenus : profils sélectionnés (dans l'ordre) puis invités
  function seatedSeats() {
    const profs = selectedIds
      .map((id) => rosterRef.current.find((p) => p.id === id))
      .filter(Boolean)
      .map((p) => ({ profileId: p.id, name: p.name, color: p.color }));
    return [...profs, ...guests.map((g) => ({ profileId: null, name: g.name, color: g.color }))];
  }

  function newGame() {
    const seats = seatedSeats().filter((x) => (x.name || "").trim());
    if (seats.length < 2) return;
    const players = seats.map((seat, i) => ({
      id: "p" + i + "_" + Math.random().toString(36).slice(2, 6),
      profileId: seat.profileId || null,
      name: seat.name.trim(),
      color: seat.color || CHIP_COLORS[i % CHIP_COLORS.length],
      stack: Number(stack),
      buyIn: Number(stack),
      sittingOut: false,
      dealt: false,
      folded: false,
      allIn: false,
      betThisStreet: 0,
      committedThisHand: 0,
      hasActed: false,
      handsWon: 0,
      biggestWon: 0,
    }));
    const base = {
      phase: "playing",
      gameId: genId("g_"),
      recordedToRoster: false,
      config: {
        startingStack: Number(stack),
        sb: Number(sb),
        bb: Number(bb),
        mode: "cash",
      },
      players,
      dealerIndex: players.length - 1,
      handNumber: 0,
      log: [],
    };
    if (mode === "tournament") {
      // structure nettoyée (numérique, BB > 0, niveaux croissants conservés tels quels)
      const lv = levels
        .map((l) => ({ sb: Number(l.sb) || 0, bb: Number(l.bb) || 0 }))
        .filter((l) => l.bb > 0);
      if (lv.length === 0) lv.push({ sb: Number(sb), bb: Number(bb) });
      const mins = Math.max(1, Number(levelMinutes) || 15);
      base.config = {
        ...base.config,
        mode: "tournament",
        sb: lv[0].sb,
        bb: lv[0].bb,
        levelMinutes: mins,
        levels: lv,
        currentLevel: 0,
      };
      base.levelEndsAt = Date.now() + mins * 60000;
      base.levelPaused = false;
      base.levelRemainingMs = null;
      base.pendingLevelUp = false;
    }
    setHistory([]);
    setState(startHand(base));
  }
  function resetAll() {
    setState(null);
    setHistory([]);
    try {
      window.storage.delete("poker_state");
    } catch (e) {}
  }
  // « Terminer » : reporte les stats (idempotent) puis efface la partie
  function terminateGame() {
    if (!confirm("Terminer et effacer cette partie ?")) return;
    if (state) reportGame(state);
    setManageOpen(false);
    resetAll();
  }
  // export du palmarès en .json (blob + lien de téléchargement)
  function exportRoster() {
    try {
      const blob = new Blob([JSON.stringify(rosterRef.current, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "palmares-poker.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => {
        try {
          URL.revokeObjectURL(url);
        } catch (e) {}
      }, 0);
    } catch (e) {
      alert("Export impossible.");
    }
  }
  // import .json : fusion (par défaut) ou remplacement, avec confirmation
  async function importRoster(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        alert("Fichier de palmarès invalide.");
        return;
      }
      const incoming = parsed.map(normalizeProfile);
      const replace = confirm(
        "Importer le palmarès :\n\nOK = REMPLACER le palmarès actuel\nAnnuler = FUSIONNER avec l'existant"
      );
      let next;
      if (replace) {
        next = incoming;
      } else {
        const map = {};
        rosterRef.current.forEach((p) => (map[p.id] = p));
        incoming.forEach((p) => (map[p.id] = p)); // en cas de conflit, l'import prime
        next = Object.values(map);
      }
      commitRoster(next);
      alert(`Palmarès importé (${incoming.length} profil(s)).`);
    } catch (err) {
      alert("Impossible de lire ce fichier.");
    }
  }

  // par défaut le clavier est inactif ; réarmé plus bas sur l'écran de table
  // eslint-disable-next-line react-hooks/refs
  kbd.current.active = false;

  if (!loaded)
    return (
      <div className="pk-root">
        <style>{STYLES}</style>
        <div className="wrap" />
      </div>
    );

  /* ============ SETUP SCREEN ============ */
  if (!state) {
    return (
      <div className="pk-root">
        <style>{STYLES}</style>
        <div className="wrap">
          <div className="topbar">
            <div className="brand">
              <span className="chip" />
              <h1>Poker Banque</h1>
            </div>
          </div>
          <p style={{ color: "var(--muted)", marginTop: -6, fontSize: 14 }}>
            Vous gardez les cartes — l'app gère jetons, blinds, mises, pot et
            gains.
          </p>

          <div className="card">
            <h2>Réglages de la partie</h2>
            <div className="seg">
              <button
                className={mode === "cash" ? "on" : ""}
                onClick={() => pickMode("cash")}
              >
                Cash game
              </button>
              <button
                className={mode === "tournament" ? "on" : ""}
                onClick={() => pickMode("tournament")}
              >
                Tournoi
              </button>
            </div>
            <div className="row">
              <div className="field">
                <label>Cave de départ</label>
                <input
                  className="input"
                  type="number"
                  value={stack}
                  onChange={(e) => setStack(e.target.value)}
                />
                <div className="presets">
                  {[500, 1000, 2000, 5000].map((v) => (
                    <button
                      key={v}
                      className="preset"
                      onClick={() => setStack(v)}
                    >
                      {fmt(v)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>{mode === "tournament" ? "SB (niveau 1)" : "Petite blinde"}</label>
                <input
                  className="input"
                  type="number"
                  value={sb}
                  onChange={(e) => setSb(e.target.value)}
                />
              </div>
              <div className="field">
                <label>{mode === "tournament" ? "BB (niveau 1)" : "Grosse blinde"}</label>
                <input
                  className="input"
                  type="number"
                  value={bb}
                  onChange={(e) => setBb(e.target.value)}
                />
              </div>
            </div>
            <div className="presets" style={{ marginTop: 10 }}>
              {[
                [5, 10],
                [10, 20],
                [25, 50],
                [50, 100],
              ].map(([a, b]) => (
                <button
                  key={a}
                  className="preset"
                  onClick={() => {
                    setSb(a);
                    setBb(b);
                  }}
                >
                  {a}/{b}
                </button>
              ))}
            </div>
          </div>

          {mode === "tournament" && (
            <div className="card">
              <h2>Structure du tournoi</h2>
              <div className="row">
                <div className="field" style={{ maxWidth: 200 }}>
                  <label>Durée d'un niveau (min)</label>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    value={levelMinutes}
                    onChange={(e) => setLevelMinutes(e.target.value)}
                  />
                  <div className="presets">
                    {[10, 15, 20, 30].map((v) => (
                      <button
                        key={v}
                        className="preset"
                        onClick={() => setLevelMinutes(v)}
                      >
                        {v} min
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lvllist">
                {levels.map((lv, i) => (
                  <div className="lvlrow" key={i}>
                    <span className="lvlnum">N{i + 1}</span>
                    <input
                      type="number"
                      value={lv.sb}
                      onChange={(e) => updateLevel(i, "sb", e.target.value)}
                    />
                    <span className="sep">/</span>
                    <input
                      type="number"
                      value={lv.bb}
                      onChange={(e) => updateLevel(i, "bb", e.target.value)}
                    />
                    {levels.length > 1 && (
                      <button className="xbtn" onClick={() => removeLevel(i)}>
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="row" style={{ gap: 8 }}>
                <button className="iconbtn" onClick={addLevel}>
                  + Niveau
                </button>
                <button className="iconbtn" onClick={regenLevels}>
                  ↻ Régénérer depuis SB/BB
                </button>
              </div>
            </div>
          )}

          <div className="card">
            <h2>Joueurs à la table ({seatCount})</h2>
            {roster.length === 0 && guests.length === 0 && (
              <p style={{ color: "var(--muted)", fontSize: 13, marginTop: -4 }}>
                Aucun profil pour l'instant. Créez vos joueurs — ils seront
                conservés d'une partie à l'autre.
              </p>
            )}

            {roster.length > 0 && (
              <div className="profgrid">
                {roster.map((p) => {
                  const sel = selectedIds.includes(p.id);
                  return (
                    <div
                      key={p.id}
                      className={"profcard" + (sel ? " sel" : "")}
                      onClick={() => toggleSelect(p.id)}
                    >
                      <Avatar src={p.avatar} color={p.color} name={p.name} size={44} />
                      <div className="pc-body">
                        <div className="pc-name">{p.name}</div>
                        <div className="pc-stats num">
                          {(p.stats?.games || 0)} parties · {fmt(p.stats?.netTotal || 0)} net
                        </div>
                      </div>
                      <button
                        className="pc-edit"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditorProfile(p);
                        }}
                        aria-label="Modifier"
                      >
                        ✎
                      </button>
                      {sel && <span className="pc-check">✓</span>}
                    </div>
                  );
                })}
              </div>
            )}

            {guests.length > 0 && (
              <div className="plist" style={{ marginTop: 10 }}>
                {guests.map((g) => (
                  <div className="prow" key={g.id}>
                    <span className="dot" style={{ background: g.color }} />
                    <input
                      value={g.name}
                      onChange={(e) => updateGuest(g.id, e.target.value)}
                      placeholder="Invité"
                    />
                    <span className="eyebrow" style={{ marginRight: 4 }}>
                      Invité
                    </span>
                    <button className="xbtn" onClick={() => removeGuest(g.id)}>
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="row" style={{ gap: 8, marginTop: 12 }}>
              <button className="iconbtn" onClick={() => setEditorProfile(null)}>
                + Nouveau joueur
              </button>
              <button
                className="iconbtn"
                onClick={addGuest}
                disabled={seatCount >= 10}
              >
                + Invité ponctuel
              </button>
              <button className="iconbtn" onClick={() => setPalmaresOpen(true)}>
                🏆 Palmarès
              </button>
            </div>
          </div>

          <button
            className="bigbtn gold"
            onClick={newGame}
            disabled={seatCount < 2}
          >
            Lancer la partie ({seatCount})
          </button>
        </div>

        {editorProfile !== undefined && (
          <ProfileEditorModal
            profile={editorProfile}
            onSave={handleSaveProfile}
            onDelete={handleDeleteProfile}
            onClose={() => setEditorProfile(undefined)}
          />
        )}
        {palmaresOpen && (
          <PalmaresModal
            roster={roster}
            sort={palmaresSort}
            setSort={setPalmaresSort}
            onClose={() => setPalmaresOpen(false)}
          />
        )}
      </div>
    );
  }

  /* ============ STANDINGS ============ */
  if (state.phase === "standings") {
    const ranked = [...state.players]
      .map((p) => ({ ...p, net: p.stack - p.buyIn }))
      .sort((a, b) => b.stack - a.stack);
    return (
      <div className="pk-root">
        <style>{STYLES}</style>
        <div className="wrap">
          <div className="topbar">
            <div className="brand">
              <span className="chip" />
              <h1>Classement</h1>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <button className="iconbtn" onClick={() => setPalmaresOpen(true)}>
                🏆 Palmarès
              </button>
              <button className="iconbtn" onClick={resetAll}>
                Nouvelle partie
              </button>
            </div>
          </div>
          <div className="card">
            <h2>Résultats — {state.handNumber} mains jouées</h2>
            <div className="stand">
              {ranked.map((p, i) => (
                <div className="r" key={p.id}>
                  <span className="rk">{i + 1}</span>
                  <Avatar src={avatarFor(p)} color={p.color} name={p.name} size={32} />
                  <span className="nm">{p.name}</span>
                  <span className="v">{fmt(p.stack)}</span>
                  <span
                    className={"v net " + (p.net >= 0 ? "up" : "down")}
                    style={{ width: 78, textAlign: "right" }}
                  >
                    {p.net >= 0 ? "+" : ""}
                    {fmt(p.net)}
                  </span>
                </div>
              ))}
            </div>
          </div>
          {state.players.filter(eligibleForButton).length >= 2 && (
            <button
              className="bigbtn gold"
              onClick={() =>
                act((s) => {
                  Object.assign(s, startHand(s));
                })
              }
            >
              Continuer à jouer
            </button>
          )}
        </div>
        {palmaresOpen && (
          <PalmaresModal
            roster={roster}
            sort={palmaresSort}
            setSort={setPalmaresSort}
            onClose={() => setPalmaresOpen(false)}
          />
        )}
      </div>
    );
  }

  /* ============ TABLE / PLAYING / GATES / SETTLE / HANDOVER ============ */
  const s = state;
  const total = liveTotalPot(s);
  const actor =
    s.phase === "playing" && !s.awaitingDeal && s.toAct >= 0
      ? s.players[s.toAct]
      : null;

  const dealtCount = s.players.filter((p) => p.dealt).length;
  let sbIdx = -1,
    bbIdx = -1;
  if (dealtCount === 2) {
    sbIdx = s.dealerIndex;
    bbIdx = idxAfter(s.players, s.dealerIndex, (p) => p.dealt);
  } else {
    sbIdx = idxAfter(s.players, s.dealerIndex, (p) => p.dealt);
    bbIdx = idxAfter(s.players, sbIdx, (p) => p.dealt);
  }

  // bandeau tournoi : niveau courant, compte à rebours, prochain palier
  let lvl = null;
  if (isTournament) {
    const cl = s.config.currentLevel || 0;
    const cur = s.config.levels[cl] || { sb: s.config.sb, bb: s.config.bb };
    const next = s.config.levels[cl + 1] || null;
    let remainingMs;
    if (s.pendingLevelUp) remainingMs = 0;
    else if (s.levelPaused) remainingMs = s.levelRemainingMs || 0;
    else remainingMs = Math.max(0, (s.levelEndsAt || 0) - nowTick);
    lvl = { cl, cur, next, remainingMs };
  }

  // raise bounds for actor
  let rMin = 0,
    rMax = 0,
    toCall = 0;
  if (actor) {
    toCall = s.currentBet - actor.betThisStreet;
    rMin = Math.min(
      actor.betThisStreet + actor.stack,
      s.currentBet + s.minRaise
    );
    if (s.currentBet === 0)
      rMin = Math.min(
        actor.betThisStreet + actor.stack,
        Math.max(s.config.bb, s.minRaise)
      );
    rMax = actor.betThisStreet + actor.stack;
  }
  function openRaise() {
    setRaiseVal(Math.min(rMin, rMax));
    setRaiseMode(true);
  }
  const potRaise = () => {
    // pot-sized raise ≈ current pot + 2*toCall + currentBet matching
    const target = s.currentBet + (total + toCall);
    return Math.max(rMin, Math.min(rMax, target));
  };

  function settleWinner(potIdx, id) {
    act((st) => {
      const pt = st.pots[potIdx];
      pt.winners = pt.winners.includes(id)
        ? pt.winners.filter((x) => x !== id)
        : [...pt.winners, id];
    });
  }
  const allPotsHaveWinner = s.pots && s.pots.every((p) => p.winners.length > 0);

  // action validée par Entrée sur les écrans de transition
  let onEnter = null;
  if (s.phase === "playing" && s.awaitingDeal && s.awaitingDeal !== "runout")
    onEnter = () => act((st) => { st.awaitingDeal = null; });
  else if (s.phase === "settle" && allPotsHaveWinner)
    onEnter = () => act((st) => applyPayouts(st, st.pots));
  else if (s.phase === "handover")
    onEnter = () => act((st) => { Object.assign(st, startHand(st)); });

  // contexte pour les raccourcis clavier (lu par le listener global, stable)
  // eslint-disable-next-line react-hooks/refs
  kbd.current = {
    active: true,
    actor: !!actor,
    raiseMode,
    canUndo: history.length > 0,
    canRaise: !!(actor && actor.stack > toCall && rMax > s.currentBet),
    fold: () => act((st) => doFold(st, st.toAct)),
    checkCall: () => act((st) => doCheckCall(st, st.toAct)),
    allIn: () => act((st) => doAllIn(st, st.toAct)),
    openRaise,
    undo,
    onEnter,
    raiseStep: (dir) =>
      setRaiseVal((v) => Math.max(rMin, Math.min(rMax, v + dir * s.config.bb))),
    raiseConfirm: () => act((st) => raiseTo(st, st.toAct, raiseVal)),
    raiseCancel: () => setRaiseMode(false),
  };

  // tags D / SB / BB / tapis / couché, partagés par les deux dispositions
  const seatTags = (p, i, dealerAsChip) => (
    <>
      {i === s.dealerIndex && p.dealt &&
        (dealerAsChip ? (
          <span className="dchip">D</span>
        ) : (
          <span className="tag d">D</span>
        ))}
      {i === sbIdx && p.dealt && <span className="tag sb">SB</span>}
      {i === bbIdx && p.dealt && <span className="tag bb">BB</span>}
      {p.allIn && <span className="tag allin">Tapis</span>}
      {p.dealt && p.folded && <span className="tag fold">Couché</span>}
    </>
  );

  // bandeau de niveau (tournoi), partagé par les deux dispositions
  const bannerEl = lvl && (
    <div className="lvlbar">
      <div className="lvlbar-top">
        <div className="cur">
          <span className="eyebrow">Niveau {lvl.cl + 1}</span>
          <b className="num">
            {fmt(lvl.cur.sb)}/{fmt(lvl.cur.bb)}
          </b>
        </div>
        <div className={"clock" + (s.levelPaused ? " paused" : "")}>
          {fmtClock(lvl.remainingMs)}
        </div>
      </div>
      <div className="next">
        {lvl.next
          ? `Niveau ${lvl.cl + 2} : ${fmt(lvl.next.sb)}/${fmt(
              lvl.next.bb
            )} dans ${fmtClock(lvl.remainingMs)}`
          : "Dernier niveau"}
      </div>
      {s.pendingLevelUp && (
        <div className="pending">Blindes ↑ à la prochaine main</div>
      )}
      <div className="ctrls">
        <button onClick={toggleLevelPause} disabled={s.pendingLevelUp}>
          {s.levelPaused ? "▶ Reprendre" : "⏸ Pause"}
        </button>
        <button
          onClick={nextLevelManual}
          disabled={!lvl.next || s.pendingLevelUp}
        >
          Niveau suivant
        </button>
      </div>
    </div>
  );

  // bloc pot classique (disposition compacte)
  const potBlock = (
    <div className="pot">
      <div className="lbl">Pot</div>
      <div className="amt">{fmt(total)}</div>
      <div className="street">{STREET_LABEL[s.street] || ""}</div>
    </div>
  );

  return (
    <div className="pk-root pk-game">
      <style>{STYLES}</style>

      {/* HEADER — centré, largeur raisonnable */}
      <div className="pk-game-hdr">
        <div className="pk-game-hdr-in">
          <div className="tbar">
            <div className="brand">
              <span className="chip" />
              <h1>Poker Banque</h1>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <button
                className={"iconbtn" + (soundOn ? "" : " muted")}
                onClick={toggleSound}
                title={soundOn ? "Son activé" : "Son coupé"}
                aria-label={soundOn ? "Couper le son" : "Activer le son"}
              >
                {soundOn ? "🔔" : "🔕"}
              </button>
              <button
                className="iconbtn"
                onClick={undo}
                disabled={!history.length}
              >
                ↶ Annuler
              </button>
              <button className="iconbtn" onClick={() => setManageOpen(true)}>
                Gérer
              </button>
            </div>
          </div>

          <div className="tbar">
            <div className="meta">
              <div>
                <span>Main</span>
                <b className="num">#{s.handNumber}</b>
              </div>
              <div>
                <span>Blindes</span>
                <b className="num">
                  {fmt(s.config.sb)}/{fmt(s.config.bb)}
                </b>
              </div>
              <div>
                <span>Joueurs</span>
                <b className="num">{dealtCount}</b>
              </div>
            </div>
          </div>

          {bannerEl}
        </div>
      </div>

      {/* MAIN — table + contenu */}
      <div className="pk-game-main">

        {/* TABLE OVALE — plein écran */}
        {!narrow && (
          <div className="pk-game-zone">
          <div className="table-oval">
            <div className="felt-oval" />
            <div className="oval-pot">
              <div className="lbl">Pot</div>
              <div className="amt">{fmt(total)}</div>
              <div className="street">{STREET_LABEL[s.street] || ""}</div>
            </div>
            {s.players.map((p, i) => {
              const n = s.players.length;
              const ang = Math.PI / 2 + (i / n) * 2 * Math.PI; // joueur 0 en bas
              const sx = 50 + 42 * Math.cos(ang);
              const sy = 50 + 41 * Math.sin(ang);
              const isAct = actor && s.toAct === i;
              const cls = [
                "seat-mini",
                isAct ? "act" : "",
                p.dealt && p.folded ? "folded" : "",
                !p.dealt ? "out" : "",
              ].join(" ");
              return (
                <div
                  className="oval-seat"
                  key={p.id}
                  style={{ left: sx + "%", top: sy + "%" }}
                >
                  <div className={cls} style={{ "--c": p.color }}>
                    {isAct && <span className="seat-halo" key={flashTick} />}
                    <div className="tags-mini">{seatTags(p, i, true)}</div>
                    <div className="nm">
                      <Avatar src={avatarFor(p)} color={p.color} name={p.name} size={30} />
                      {p.name}
                    </div>
                    <div
                      className="stack num"
                      style={{
                        color:
                          p.stack === 0 && p.dealt
                            ? "var(--muted)"
                            : "var(--text)",
                      }}
                    >
                      {fmt(p.stack)}
                    </div>
                  </div>
                </div>
              );
            })}
            {/* cartes distribuées — animation (DOM impératif via ref) */}
            {/* mises "devant" chaque joueur, à ~60% vers le pot central */}
            {s.players.map((p, i) => {
              if (!(p.betThisStreet > 0)) return null;
              const n = s.players.length;
              const ang = Math.PI / 2 + (i / n) * 2 * Math.PI;
              const sx = 50 + 42 * Math.cos(ang);
              const sy = 50 + 41 * Math.sin(ang);
              const bx = sx + (50 - sx) * 0.6;
              const by = sy + (50 - sy) * 0.6;
              return (
                <div
                  className="bet-chip"
                  key={"bet" + p.id}
                  style={{ left: bx + "%", top: by + "%" }}
                >
                  <span className="coin" />
                  {fmt(p.betThisStreet)}
                </div>
              );
            })}
          </div>
          </div>
        )}

        {/* SIÈGES COMPACTS (mobile < 560 px) */}
        {narrow && (
          <div style={{ padding: "0 16px" }}>
            {potBlock}
        <div className="seats">
          {s.players.map((p, i) => {
            const isAct = actor && s.toAct === i;
            const cls = [
              "seat",
              isAct ? "act" : "",
              p.dealt && p.folded ? "folded" : "",
              !p.dealt ? "out" : "",
            ].join(" ");
            return (
              <div className={cls} key={p.id} style={{ "--c": p.color }}>
                {isAct && <span className="seat-halo" key={flashTick} />}
                <div className="tags">
                  {i === s.dealerIndex && p.dealt && (
                    <span className="tag d">D</span>
                  )}
                  {i === sbIdx && p.dealt && <span className="tag sb">SB</span>}
                  {i === bbIdx && p.dealt && <span className="tag bb">BB</span>}
                  {p.allIn && <span className="tag allin">Tapis</span>}
                  {p.dealt && p.folded && (
                    <span className="tag fold">Couché</span>
                  )}
                </div>
                <div className="nm">
                  <Avatar src={avatarFor(p)} color={p.color} name={p.name} size={28} />
                  {p.name}
                </div>
                <div
                  className="stack num"
                  style={{
                    color:
                      p.stack === 0 && p.dealt ? "var(--muted)" : "var(--text)",
                  }}
                >
                  {fmt(p.stack)}
                </div>
                <div className="sub">
                  {!p.dealt
                    ? p.sittingOut
                      ? "Absent"
                      : "Éliminé"
                    : isAct
                    ? "À lui de parler…"
                    : "\u00A0"}
                </div>
                {p.betThisStreet > 0 && (
                  <div className="bet num">{fmt(p.betThisStreet)}</div>
                )}
              </div>
            );
          })}
        </div>
          </div>
        )}

        {/* CARTES DE TRANSITION — centrées, largeur raisonnable */}
        <div className="pk-game-cards">

        {/* GATE: distribute community cards */}
        {s.phase === "playing" &&
          s.awaitingDeal &&
          s.awaitingDeal !== "runout" && (
            <div className="card" style={{ marginTop: 14 }}>
              <div className="gate">
                <div className="cards">{CARDS}</div>
                <p>
                  Distribuez le{" "}
                  <b style={{ color: "var(--text)" }}>
                    {STREET_LABEL[s.awaitingDeal]}
                  </b>
                  , puis reprenez les mises.
                </p>
                <button
                  className="bigbtn gold"
                  onClick={() => act((st) => { st.awaitingDeal = null; })}
                >
                  Cartes distribuées — continuer
                </button>
                <div className="enthint">↵ Entrée</div>
              </div>
            </div>
          )}

        {/* SETTLE: pick winners */}
        {s.phase === "settle" && (
          <div className="card" style={{ marginTop: 14 }}>
            <h2>Abattage — désignez le(s) gagnant(s)</h2>
            {s.awaitingDeal === "runout" && (
              <p
                style={{
                  color: "var(--muted)",
                  marginTop: -6,
                  marginBottom: 14,
                  fontSize: 13,
                }}
              >
                Tapis : distribuez les cartes communes restantes, abattez les
                mains, puis désignez le gagnant.
              </p>
            )}
            {s.pots.map((pt, pi) => (
              <div className="potpick" key={pi}>
                <div className="ph">
                  <span className="t">
                    {s.pots.length > 1
                      ? pi === 0
                        ? "Pot principal"
                        : `Pot annexe ${pi}`
                      : "Pot"}
                  </span>
                  <span className="a num">{fmt(pt.amount)}</span>
                </div>
                <div className="winsel">
                  {pt.eligible.map((id) => {
                    const pl = s.players.find((x) => x.id === id);
                    return (
                      <button
                        key={id}
                        className={pt.winners.includes(id) ? "sel" : ""}
                        onClick={() => settleWinner(pi, id)}
                      >
                        <Avatar src={avatarFor(pl)} color={pl.color} name={pl.name} size={24} />
                        {pl.name}
                      </button>
                    );
                  })}
                </div>
                {pt.winners.length > 1 && (
                  <div
                    style={{
                      fontSize: 12,
                      color: "var(--muted)",
                      marginTop: 8,
                    }}
                  >
                    Partage entre {pt.winners.length} joueurs (split pot).
                  </div>
                )}
              </div>
            ))}
            <button
              className="bigbtn gold"
              disabled={!allPotsHaveWinner}
              onClick={() => act((st) => applyPayouts(st, st.pots))}
            >
              Distribuer le pot
            </button>
            {allPotsHaveWinner && <div className="enthint">↵ Entrée</div>}
          </div>
        )}

        {/* HANDOVER */}
        {s.phase === "handover" && (
          <div className="card" style={{ marginTop: 14 }}>
            <div className="gate">
              <div className="cards" style={{ fontSize: 30 }}>
                🏆
              </div>
              <p
                style={{ color: "var(--gold)", fontSize: 16, fontWeight: 600 }}
              >
                {s.lastResult}
              </p>
              <button
                className="bigbtn gold"
                onClick={() =>
                  act((st) => {
                    Object.assign(st, startHand(st));
                  })
                }
              >
                Main suivante
              </button>
              <div className="enthint">↵ Entrée</div>
            </div>
          </div>
        )}

        {/* LOG */}
        {s.log && s.log.length > 0 && (
          <div className="card" style={{ marginTop: 14 }}>
            <h2>Historique</h2>
            <div className="log">
              {s.log.map((l, i) => (
                <div key={i}>{l}</div>
              ))}
            </div>
          </div>
        )}

        </div>{/* /pk-game-cards */}
      </div>{/* /pk-game-main */}

      {/* ACTION DOCK */}
      {actor && (
        <div className="dock">
          <div className="dock-in">
            <div className="who">
              <div className="nm">
                <Avatar src={avatarFor(actor)} color={actor.color} name={actor.name} size={30} />
                <span className="nm-blink" key={flashTick}>
                  {actor.name}
                </span>
              </div>
              <div className="info num">
                Tapis {fmt(actor.stack)} · Pot {fmt(total)}
                {toCall > 0 ? ` · Suivre ${fmt(toCall)}` : ""}
              </div>
            </div>

            {!raiseMode ? (
              <div className="acts">
                <button
                  className="fold"
                  onClick={() => act((st) => doFold(st, st.toAct))}
                >
                  Se coucher
                </button>
                <button
                  className="call"
                  onClick={() => act((st) => doCheckCall(st, st.toAct))}
                >
                  {toCall <= 0
                    ? "Checker"
                    : actor.stack <= toCall
                    ? "Tapis (suivre)"
                    : "Suivre"}
                  {toCall > 0 && (
                    <small>{fmt(Math.min(toCall, actor.stack))}</small>
                  )}
                </button>
                {actor.stack > toCall && rMax > s.currentBet ? (
                  <button className="raise" onClick={openRaise}>
                    {s.currentBet === 0 ? "Miser" : "Relancer"}
                  </button>
                ) : (
                  <button
                    className="raise"
                    onClick={() => act((st) => doAllIn(st, st.toAct))}
                  >
                    Tapis<small>{fmt(actor.stack)}</small>
                  </button>
                )}
              </div>
            ) : (
              <div className="raisepanel">
                <div className="quick">
                  <button onClick={() => setRaiseVal(Math.min(rMax, rMin))}>
                    Min
                  </button>
                  <button
                    onClick={() =>
                      setRaiseVal(
                        Math.min(
                          rMax,
                          Math.max(rMin, Math.round(s.currentBet + total * 0.5))
                        )
                      )
                    }
                  >
                    ½ Pot
                  </button>
                  <button onClick={() => setRaiseVal(potRaise())}>Pot</button>
                  <button onClick={() => setRaiseVal(rMax)}>Tapis</button>
                </div>
                <div className="raisetop">
                  <div className="stepper">
                    <button
                      onClick={() =>
                        setRaiseVal((v) => Math.max(rMin, v - s.config.bb))
                      }
                    >
                      −
                    </button>
                    <span className="val num">{fmt(raiseVal)}</span>
                    <button
                      onClick={() =>
                        setRaiseVal((v) => Math.min(rMax, v + s.config.bb))
                      }
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="confirm">
                  <button
                    className="cancel"
                    onClick={() => setRaiseMode(false)}
                  >
                    Retour
                  </button>
                  <button
                    className="ok"
                    onClick={() => act((st) => raiseTo(st, st.toAct, raiseVal))}
                  >
                    {raiseVal >= rMax
                      ? "Tapis"
                      : s.currentBet === 0
                      ? "Miser"
                      : "Relancer"}{" "}
                    {fmt(raiseVal)}
                  </button>
                </div>
              </div>
            )}

            {/* légende clavier (cachée sur écrans tactiles) */}
            <div className="kbdhint">
              {raiseMode ? (
                <>
                  <kbd>←</kbd>/<kbd>→</kbd> ±1 BB · <kbd>Entrée</kbd> valider ·{" "}
                  <kbd>Échap</kbd> annuler
                </>
              ) : (
                <>
                  <kbd>F</kbd> coucher · <kbd>C</kbd>/<kbd>Espace</kbd> suivre ·{" "}
                  <kbd>R</kbd> relancer · <kbd>A</kbd> tapis · <kbd>U</kbd>{" "}
                  annuler
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MANAGE MODAL */}
      {manageOpen && (
        <div className="scrim" onClick={() => setManageOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Gérer la partie</h3>
            {s.players.map((p, i) => (
              <div className="manage-row" key={p.id}>
                <Avatar src={avatarFor(p)} color={p.color} name={p.name} size={28} />
                <span className="nm">
                  {p.name}
                  {p.sittingOut
                    ? " (absent)"
                    : p.stack === 0
                    ? " (éliminé)"
                    : ""}
                </span>
                <span className="st num">{fmt(p.stack)}</span>
                <button
                  className="smallbtn"
                  onClick={() =>
                    act((st) => {
                      st.players[i].stack += st.config.startingStack;
                      st.players[i].buyIn += st.config.startingStack;
                      st.players[i].sittingOut = false;
                    })
                  }
                >
                  Recave
                </button>
                <button
                  className="smallbtn"
                  onClick={() =>
                    act((st) => {
                      st.players[i].sittingOut = !st.players[i].sittingOut;
                    })
                  }
                >
                  {p.sittingOut ? "Revenir" : "Absent"}
                </button>
              </div>
            ))}
            <div className="row" style={{ gap: 8, marginTop: 16 }}>
              <button
                className="iconbtn"
                style={{ flex: 1 }}
                onClick={() => {
                  setManageOpen(false);
                  setPalmaresOpen(true);
                }}
              >
                🏆 Palmarès
              </button>
              <button className="iconbtn" onClick={exportRoster}>
                Exporter
              </button>
              <label className="iconbtn" style={{ cursor: "pointer" }}>
                Importer
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={importRoster}
                  style={{ display: "none" }}
                />
              </label>
            </div>
            <div className="row" style={{ gap: 8, marginTop: 8 }}>
              <button
                className="iconbtn"
                style={{ flex: 1 }}
                onClick={() => {
                  setManageOpen(false);
                  act((st) => {
                    st.phase = "standings";
                  });
                }}
              >
                Voir le classement
              </button>
              <button
                className="iconbtn"
                style={{ flex: 1, color: "var(--red)" }}
                onClick={terminateGame}
              >
                Terminer
              </button>
            </div>
          </div>
        </div>
      )}

      {palmaresOpen && (
        <PalmaresModal
          roster={roster}
          sort={palmaresSort}
          setSort={setPalmaresSort}
          onClose={() => setPalmaresOpen(false)}
        />
      )}
    </div>
  );
}
