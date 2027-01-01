/* Drawings: interface icons and product packs, all made in code so there are no image files. */

const ICONS = {
  home:    '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  scan:    '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8v8M12 8v8M16 8v8"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5M4 4v4.5h4.5M12 8v4.5l3 2"/>',
  about:   '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.8v.2"/>',
  search:  '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  back:    '<path d="M14 5l-7 7 7 7"/>',
  close:   '<path d="M6 6l12 12M18 6L6 18"/>',
  plus:    '<path d="M12 5v14M5 12h14"/>',
  camera:  '<path d="M4 8h4l1.5-3h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  high:    '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M9 9l6 6M15 9l-6 6"/>',
  medium:  '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17v.2"/>',
  low:     '<path d="M12 2.5l9.5 9.5-9.5 9.5L2.5 12z"/><path d="M12 8v5M12 15.8v.2"/>',
  none:    '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16.2 9.5"/>',
  unknown: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.5v.2"/>'
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

const MOTIFS = {
  grain:  c => `<g fill="${c}"><ellipse cx="60" cy="50" rx="4.5" ry="8"/><ellipse cx="51" cy="59" rx="4.5" ry="8" transform="rotate(-35 51 59)"/><ellipse cx="69" cy="59" rx="4.5" ry="8" transform="rotate(35 69 59)"/><rect x="59" y="58" width="2" height="18"/></g>`,
  ring:   c => `<g fill="none" stroke="${c}" stroke-width="5"><circle cx="54" cy="58" r="7.5"/><circle cx="67" cy="67" r="7.5"/></g>`,
  leaf:   c => `<path d="M48 73c-3-17 8-26 25-25 1 17-8 27-25 25zM48 73l15-15" fill="${c}" stroke="#fff" stroke-width="1.5"/>`,
  dot:    c => `<g fill="${c}"><circle cx="52" cy="57" r="6"/><circle cx="67" cy="55" r="5"/><circle cx="61" cy="69" r="7"/></g>`,
  square: c => `<g fill="${c}"><rect x="48" y="50" width="11" height="11" rx="2"/><rect x="61" y="50" width="11" height="11" rx="2"/><rect x="48" y="63" width="11" height="11" rx="2"/><rect x="61" y="63" width="11" height="11" rx="2"/></g>`,
  drop:   c => `<path d="M60 46c7 9 11 14 11 19a11 11 0 0 1-22 0c0-5 4-10 11-19z" fill="${c}"/>`,
  nut:    c => `<path d="M60 45c8 0 10 7 7 12-2 3-2 5 1 8 4 5 0 13-8 13s-12-8-8-13c3-3 3-5 1-8-3-5-1-12 7-12z" fill="${c}"/>`,
  pill:   c => `<g transform="rotate(-35 60 62)"><rect x="46" y="55" width="28" height="14" rx="7" fill="${c}"/><path d="M60 55h7a7 7 0 0 1 0 14h-7z" fill="#fff" stroke="${c}" stroke-width="2"/></g>`
};

const PACKS = {
  box:    c => `<rect x="33" y="16" width="54" height="90" rx="2" fill="${c}"/><path d="M33 16h54v9H33z" fill="#000" opacity=".18"/><circle cx="60" cy="62" r="22" fill="#fff"/><path d="M42 93h36M48 99h24" stroke="#fff" stroke-width="3" opacity=".7"/>`,
  bag:    c => `<path d="M31 18l4.8 4 4.8-4 4.8 4 4.9-4 4.8 4 4.9-4 4.8 4 4.8-4 4.9 4 4.8-4 4.8 4 4.9-4-3 16v56l3 16H31l3-16V34z" fill="${c}"/><path d="M34 34h52M34 90h52" stroke="#000" stroke-width="2" opacity=".18"/><circle cx="60" cy="62" r="21" fill="#fff"/>`,
  jar:    c => `<rect x="38" y="18" width="44" height="13" rx="3" fill="#33403A"/><path d="M36 33h48q6 4 6 12v50q0 10-10 10H40q-10 0-10-10V45q0-8 6-12z" fill="${c}"/><rect x="30" y="43" width="60" height="39" fill="#fff"/>`,
  bottle: c => `<rect x="51" y="9" width="18" height="9" rx="2" fill="#33403A"/><path d="M53 20h14v10q0 7 7 12 5 4 5 11v46q0 8-8 8H49q-8 0-8-8V53q0-7 5-11 7-5 7-12z" fill="${c}"/><rect x="41" y="46" width="38" height="34" fill="#fff"/>`,
  can:    c => `<path d="M43 18h34l5 8v70l-5 8H43l-5-8V26z" fill="${c}"/><path d="M43 18h34l5 8H38zM38 96h44l-5 8H43z" fill="#C9D1CC"/><circle cx="60" cy="62" r="19" fill="#fff"/>`,
  carton: c => `<path d="M44 12h32v8l9 14v72H35V34l9-14z" fill="${c}"/><path d="M44 20h32l9 14H35z" fill="#000" opacity=".18"/><circle cx="60" cy="64" r="20" fill="#fff"/>`
};

// "26" at the end of the colour makes the background a pale tint of the pack colour
const packArt = p => `<svg class="pack" viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" fill="${p.colour}26"/>${PACKS[p.pack](p.colour)}${MOTIFS[p.motif](p.colour)}</svg>`;
