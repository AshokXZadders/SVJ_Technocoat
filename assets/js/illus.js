/* SVJ Technocoat — editorial line illustrations (ink line + gold flats).
   Usage: <div class="illus" data-illus="chamber"></div>. Lines draw themselves when scrolled into view. */
(function () {
  const S = (d, extra = '') => `<path class="s" d="${d}" ${extra}/>`;
  const floor = S('M14 292 H386');
  const person = (x, y, o = {}) => {      // standing figure, feet at y. o.flip faces left, o.arm = path for working arm
    const f = o.flip ? -1 : 1, X = v => x + v * f;
    return `<circle class="s" cx="${X(0)}" cy="${y - 136}" r="14"/>` +                                   // head
      S(`M${X(-16)} ${y - 118} Q${X(0)} ${y - 128} ${X(16)} ${y - 118} L${X(20)} ${y - 60} L${X(-20)} ${y - 60} Z`) + // coat
      S(`M${X(-9)} ${y - 60} L${X(-12)} ${y - 2} M${X(9)} ${y - 60} L${X(12)} ${y - 2}`) +   // legs
      S(`M${X(-12)} ${y - 2} h${-10 * f} M${X(12)} ${y - 2} h${10 * f}`) +                  // feet
      (o.arm || S(`M${X(14)} ${y - 112} L${X(26)} ${y - 74}`));
  };
  const lib = {
    skyline: `
      ${S('M10 316 H892')}
      <circle class="f2" cx="132" cy="118" r="58"/>
      ${S('M28 316 L30 178 H236 L238 316')}
      ${S('M22 178 H244')}
      ${S('M88 178 Q90 96 134 86 Q176 96 180 178')}
      ${S('M134 86 L133 64')}<circle class="k" cx="133" cy="58" r="5"/>
      ${S('M38 178 Q40 146 54 144 Q68 146 70 178 M54 144 V132')}
      ${S('M198 178 Q200 146 214 144 Q228 146 230 178 M214 144 V132')}
      ${[0, 1, 2, 3, 4].map(i => S(`M${52 + i * 38} 316 V290 Q${52 + i * 38} 272 ${66 + i * 38} 272 Q${80 + i * 38} 272 ${80 + i * 38} 290 V316`)).join('')}
      ${[0, 1, 2].map(i => S(`M${68 + i * 54} 230 h18 v24 h-18 z`)).join('')}
      <rect class="f" x="122" y="232" width="18" height="22"/>
      ${S('M286 316 L288 70 H356 L358 316')}
      ${S('M284 70 L322 24 L360 70')}
      ${S('M322 24 V4')}
      ${S('M300 120 h44 M300 170 h44 M300 220 h44', 'opacity=".5"')}
      <rect class="f" x="300" y="128" width="20" height="26"/>
      ${S('M398 316 V138 H486 V316')}
      ${S('M386 138 H498 M388 188 H496 M388 238 H496')}
      ${S('M416 158 h16 M452 208 h16 M416 258 h16', 'opacity=".5"')}
      ${S('M546 316 L552 132 M578 316 L572 132')}
      ${S('M528 132 H596 L606 102 H518 Z')}
      <path class="f" d="M532 108 H592 L598 98 H526 Z"/>
      ${S('M526 98 L536 80 H588 L598 98')}
      ${S('M562 80 V58')}<circle class="k" cx="562" cy="52" r="5"/>
      ${S('M622 248 Q700 206 770 236 T892 238')}
      ${S('M640 316 V242 M716 316 V226 M792 316 V236 M866 316 V238')}
      <rect class="f2" x="664" y="270" width="104" height="46"/>
      ${S('M760 160 l46 -12 l12 7 l-46 13 z M786 152 l-14 -16 h9 l18 13 M788 160 l-8 14 h8 l14 -16')}
      ${S('M700 176 q24 -14 50 -10', 'opacity=".45"')}
      ${person(516, 316)}
    `,
    chamber: `
      ${floor}
      ${S('M176 286 V84 q0 -14 14 -14 H330 q14 0 14 14 V286')}
      ${S('M176 286 H344')}
      <circle class="f2" cx="262" cy="170" r="70"/>
      ${S('M262 92 a78 78 0 1 0 0.1 0')}
      ${S('M262 104 a66 66 0 1 0 0.1 0')}
      ${S('M262 112 V230 M232 120 V222 M292 120 V222')}
      <rect class="f" x="226" y="134" width="12" height="20" rx="2"/><rect class="f" x="256" y="150" width="12" height="26" rx="2"/>
      <rect class="f" x="286" y="140" width="12" height="18" rx="2"/><rect class="f" x="226" y="178" width="12" height="16" rx="2"/>
      <rect class="f" x="286" y="182" width="12" height="22" rx="2"/>
      <circle class="f spark" cx="246" cy="128" r="2.4"/><circle class="f spark" cx="280" cy="210" r="2"/><circle class="f spark" cx="250" cy="200" r="1.8"/>
      ${S('M184 170 Q150 170 140 120 M140 120 a24 84 0 1 0 0.1 0', 'transform="translate(-4 2)"')}
      ${S('M138 166 a14 52 0 1 0 0.1 0')}
      ${S('M214 70 V40 H310 V70 M240 40 V22 H284 V40')}
      ${S('M352 118 h26 v74 h-26 z')}
      <circle class="k" cx="365" cy="134" r="3.2"/><circle class="f" cx="365" cy="150" r="3.2"/>${S('M358 170 h14 M358 178 h14')}
      ${person(78, 290, { arm: S('M90 172 L118 196 M66 172 L92 200') })}
      <rect class="f" x="92" y="194" width="32" height="7" rx="2"/>
      ${S('M30 292 l-4 -26 h22 l-4 26', 'opacity=".7"')}
    `,
    laser: `
      ${floor}
      <g transform="translate(78 58) scale(.8)">
      ${S('M36 210 H364 V236 H36 Z')}
      ${S('M52 236 V290 M348 236 V290 M200 236 V290')}
      ${S('M60 200 H340 V210 H60 Z')}
      ${S('M40 118 H360 V138 H40 Z')}
      ${S('M40 138 V210 M360 138 V210')}
      ${S('M196 100 h40 v56 h-40 z')}
      ${S('M206 156 L216 176 L226 156')}
      <rect class="f" x="214.6" y="176" width="2.8" height="24"/>
      <circle class="f2" cx="216" cy="200" r="16"/>
      ${S('M216 200 l-18 -14 M216 200 l20 -16 M216 200 l-24 4 M216 200 l26 2', 'class="s spark"')}
      ${S('M206 112 h20 M206 122 h12')}
      ${[0, 1, 2, 3].map(r => [0, 1, 2].map(c => S(`M${296 + c * 22} ${36 + r * 18} a8 8 0 1 0 0.1 0`)).join('')).join('')}
      ${S('M282 22 H364 V112 H282 Z')}
      <rect class="f" x="96" y="203" width="90" height="4" rx="1"/>
          </g>
      ${person(44, 290, { arm: S('M56 172 L84 160') })}
    `,
    bender: `
      ${floor}
      ${S('M140 290 V176 H352 V290')}
      ${S('M140 176 H352 M150 196 H342')}
      <rect class="f" x="140" y="276" width="212" height="6"/>
      ${S('M176 156 a24 24 0 1 0 0.1 0')}
      <circle class="k" cx="176" cy="180" r="3"/>
      ${S('M372 178 H184 Q152 178 152 146 V64')}
      ${S('M372 186 H184')}
      <rect class="f" x="138" y="112" width="12" height="40" rx="3"/>
      ${S('M372 168 v26 h10 v-26 z')}
      ${S('M300 176 V96 M280 64 h64 v40 h-64 z')}
      ${S('M290 76 h30 M290 86 h40 M290 94 h20')}
      <circle class="f" cx="334" cy="76" r="3"/>
      ${person(70, 290, { arm: S('M82 172 L120 168') })}
      <circle class="f" cx="124" cy="166" r="4"/>
    `,
    welder: `
      ${floor}
      ${S('M96 214 H300 V224 H96 Z')}
      ${S('M110 224 V290 M286 224 V290 M110 270 H286')}
      ${S('M128 214 H214 Q226 214 222 202 L206 156 H146 Q134 156 134 144 V96')}
      ${S('M150 214 H232 Q244 214 240 202 L224 162')}
      ${S('M134 96 L152 92 M146 156 L164 162 M128 214 L150 214')}
      <circle class="f2" cx="206" cy="158" r="24"/>
      <circle class="f" cx="206" cy="158" r="5"/>
      ${S('M206 158 l-16 -18 M206 158 l18 -16 M206 158 l-22 6 M206 158 l12 20 M206 158 l24 4', 'class="s spark"')}
      ${S('M328 118 q-24 0 -24 22 v12 h30 q6 -18 -6 -34 z')}
      <rect class="f" x="306" y="132" width="10" height="12" rx="2"/>
      ${S('M316 160 Q330 156 342 164 L348 236 L312 236 Z')}
      ${S('M322 236 L318 290 M338 236 L344 290 M318 290 h-12 M344 290 h12')}
      ${S('M318 172 L262 168 L222 160')}
      ${S('M336 178 L284 196 L232 172', 'opacity=".75"')}
      ${S('M222 160 L212 158')}
      ${S('M346 240 Q370 250 372 290', 'opacity=".6"')}
    `,
    furniture: `
      ${floor}
      ${S('M150 288 H232 Q244 288 240 276 L222 226 H160 Q148 226 148 214 V150')}
      ${S('M150 150 L168 146')}
      <rect class="f" x="152" y="206" width="76" height="14" rx="6"/>
      <rect class="f" x="146" y="152" width="12" height="52" rx="5"/>
      ${S('M276 214 a46 8 0 1 0 0.1 0')}
      ${S('M286 222 L280 288 M318 222 L326 288 M302 222 V288 M284 262 H324')}
      ${S('M296 214 q-6 -20 6 -30 q12 10 6 30 M302 184 V150 M302 160 l-12 -16 M302 170 l14 -14')}
      ${S('M70 288 h40 M90 288 V60 Q90 30 140 34 Q196 40 214 96')}
      ${S('M190 96 a26 18 0 0 1 48 0 z')}
      <circle class="f" cx="214" cy="104" r="6"/>
      <path class="f2" d="M196 108 L170 200 H262 L234 108 Z"/>
    `
  };
  function mount(el) {
    const k = el.dataset.illus; if (!lib[k]) return;
    el.innerHTML = `<svg viewBox="${el.dataset.vb || '0 0 400 310'}" role="img" aria-label="${el.getAttribute('aria-label') || k + ' illustration'}">${lib[k]}</svg>`;
    el.querySelectorAll('.s').forEach(p => p.setAttribute('pathLength', '1'));
  }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .25 });
  document.querySelectorAll('[data-illus]').forEach(el => { el.classList.add('illus'); mount(el); io.observe(el); });
})();
