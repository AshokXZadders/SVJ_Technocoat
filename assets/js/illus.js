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
      ${S('M0 318 H900')}
      <!-- heritage hotel: block, arcade, central dome and corner cupolas -->
      ${S('M14 318 V176 H226 V318')}
      ${S('M14 176 H226 M20 190 H220')}
      ${[0,1,2,3,4,5,6].map(i => S(`M${34 + i * 28} 318 V286 a10 10 0 0 1 20 0 V318`)).join('')}
      ${[0,1,2,3,4,5,6].map(i => S(`M${38 + i * 28} 262 V238 a6 6 0 0 1 12 0 V262 Z`)).join('')}
      ${[0,1,2,3,4,5,6].map(i => S(`M${38 + i * 28} 222 V204 a6 6 0 0 1 12 0 V222 Z`)).join('')}
      <rect class="f" x="122" y="242" width="12" height="20" rx="1"/><rect class="f" x="66" y="206" width="12" height="16" rx="1"/><rect class="f" x="178" y="208" width="12" height="14" rx="1"/>
      ${S('M78 176 V150 H162 V176')}
      ${S('M84 150 Q84 92 120 82 Q156 92 156 150')}
      ${S('M120 82 V64')}<circle class="f" cx="120" cy="60" r="4.5"/>
      <path class="f2" d="M92 150 Q92 100 120 90 Q148 100 148 150 Z"/>
      ${S('M14 176 V156 H44 V176 M18 156 Q18 134 29 130 Q40 134 40 156 M29 130 V122')}
      ${S('M196 176 V156 H226 V176 M200 156 Q200 134 211 130 Q222 134 222 156 M211 130 V122')}
      <!-- tall slender hotel tower with crown -->
      ${S('M262 318 V58 H338 V318')}
      ${S('M270 58 L300 18 L330 58')}
      ${S('M300 18 V2')}
      ${[...Array(12)].map((_, i) => S(`M262 ${78 + i * 20} H338`, 'opacity=".55"')).join('')}
      ${S('M287 58 V318 M313 58 V318', 'opacity=".55"')}
      <rect class="f" x="289" y="100" width="22" height="16"/><rect class="f" x="315" y="180" width="21" height="16"/><rect class="f" x="264" y="240" width="21" height="16"/>
      <!-- mid-rise with balconies -->
      ${S('M362 318 V118 H468 V318')}
      ${S('M356 118 H474 M362 132 H468')}
      ${[...Array(9)].map((_, i) => S(`M356 ${154 + i * 18} H474`)).join('')}
      ${S('M415 132 V318', 'opacity=".55"')}
      <rect class="f2" x="362" y="210" width="53" height="18"/>
      <!-- airport control tower -->
      ${S('M520 318 L526 120 M552 318 L546 120')}
      ${S('M508 120 H564 L572 96 H500 Z')}
      ${S('M504 96 L512 76 H560 L568 96')}
      <path class="f" d="M513 80 H559 L565 94 H507 Z" opacity=".75"/>
      ${S('M512 76 V66 H560 V76 M536 66 V44')}<circle class="f spark" cx="536" cy="42" r="3"/>
      <!-- terminal: long wave roof on columns -->
      ${S('M588 318 V262 M890 318 V270')}
      ${S('M578 262 Q660 226 740 252 T900 258')}
      ${S('M588 270 H890', 'opacity=".55"')}
      ${[...Array(11)].map((_, i) => S(`M${612 + i * 26} 318 V${272 + (i % 2)}`, 'opacity=".55"')).join('')}
      <rect class="f2" x="640" y="282" width="120" height="36"/>
      ${S('M800 214 l34 -8 l10 6 l-34 10 z M818 210 l-10 -12 h6 l14 10 M820 214 l-6 10 h6 l10 -12', 'class="s spark"')}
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
