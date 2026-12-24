const shapes = {
  home:'<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon:'<path d="M20.7 13.6A8.8 8.8 0 0 1 10.4 3.3a9 9 0 1 0 10.3 10.3Z"/>',
  sunrise:'<path d="M3 17h18M6 21h12M7 17a5 5 0 1 1 10 0M12 3v5M4.5 7l2.2 2.2M1 13h2.5M19.5 7l-2.2 2.2M23 13h-2.5"/>',
  wind:'<path d="M2 8h9a3 3 0 1 0-3-3M2 12h16a3.5 3.5 0 1 0-3.2-5M4 16h9a2.8 2.8 0 1 1-2.7 3.5"/>',
  target:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  book:'<path d="M12 6C8 3 4 4 2 4v15c2 0 6-1 10 2 4-3 8-2 10-2V4c-2 0-6-1-10 2Zm0 0v15"/>',
  chart:'<path d="M4 20v-7m5 7V8m5 12V4m5 16V9" stroke-width="2.2"/>',
  settings:'<circle cx="12" cy="12" r="3.1"/><path d="M10 2h4l.8 2.5 2 .9 2.3-1.1 2.4 3.5L20 10l.2 2.3 1.8 1.8-1.5 3.7-2.5-.1-1.8 1.5-.2 2.3-4 .6-1.3-2.2-2.2-.6-2 1.1-2.8-2.9 1-2.3L4 13l-2-1.2.5-3.7L5 7.5 6.5 6 6 3.8 9.3 2.3Z" transform="rotate(14 12 12)"/>',
  sliders:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.3"/><circle cx="15" cy="17" r="2.3"/>',
  play:'<path d="M6 4v16l13-8z" fill="currentColor"/>',pause:'<path d="M8 5v14m8-14v14" stroke-width="3.5"/>',
  reset:'<path d="M3 4v6h6M3.5 9a9 9 0 1 1 .2 7"/>', check:'<path d="m4 12 5 5 11-11"/>',
  x:'<path d="m6 6 12 12M6 18 18 6"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7"/>',
  arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',upRight:'<path d="M5 19 19 5M6 5h13v13"/>',back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
  clock:'<circle cx="12" cy="12" r="9.3"/><path d="M12 6v6l4 2"/>',
  coffee:'<path d="M3 9h14v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Zm14 1h2a3 3 0 0 1 0 6h-2M5 3v2m5-2v2m5-2v2"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  radio:'<rect x="2.5" y="7.5" width="19" height="13.5" rx="3"/><path d="M4 8 18 2M6 12h4m-4 3h2"/><circle cx="15.5" cy="14.5" r="3.2"/>',
  stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
  ocean:'<path d="M2 7q2.5-3 5 0t5 0 5 0 5 0M2 12q2.5-3 5 0t5 0 5 0 5 0M2 17q2.5-3 5 0t5 0 5 0 5 0"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  edit:'<path d="m4 16 12-12q2-2 4 0t0 4L8 20l-5 1zm10-10 4 4"/>',
  pen:'<path d="M3 21 14 10M3 21l3-12 9-4 4 4-4 9ZM14 4l2-2 6 6-2 2"/><circle cx="12" cy="12" r="2"/>',
  heart:'<path d="M12 21 3.6 13A6 6 0 0 1 12 4.6 6 6 0 0 1 20.4 13Z"/>',
  search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',filter:'<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  spark:'<path d="M10 4q0 9 8 9-8 0-8 9 0-9-8-9 8 0 8-9ZM19 2v6m-3-3h6"/>',
  star:'<path d="m12 2 3 6.6 7 .9-5.1 5.1 1.1 7-6-3.4-6 3.4 1.1-7L2 9.5l7-.9z"/>',
  shuffle:'<path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3M15 7q2-1 3-1h3m-3-3 3 3-3 3"/>',
  leaf:'<path d="M3 21 15 9M6 18C-3 2 13 7 21 2c-2 7 2 23-15 16Z"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  download:'<path d="M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5"/>',upload:'<path d="M12 16V3M7 8l5-5 5 5M4 16v5h16v-5"/>',
  cloud:'<path d="M7 16a5 5 0 1 1-.4-10A6 6 0 0 1 18 9a4 4 0 0 1 0 7M7 19l-1 2m6-5-2 5m7-2-1 2"/>'
};
export function icon(name,size=20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]||shapes.leaf}</svg>`;
}
export const moods=['Rough','Low','Okay','Good','Great'];
const tones=[['#eea198','#713f38'],['#afc4e3','#364d6d'],['#f5cb80','#724f2d'],['#a9d0af','#275342'],['#c7b4e6','#503969']];
export function face(v,size=42) {
  if (!Number.isInteger(v)||!tones[v]) return '';
  const [fill,ink]=tones[v];
  const eyes=v===4 ? '<path d="M11 19q3-6 6 0m8 0q3-6 6 0"/>' : '<path d="M14 17v2m14-2v2" stroke-width="3.1"/>';
  const mouth=['M14 29q7-10 14 0','M16 27q5-4 10 0','M16 26h10','M15 25q6 8 12 0','M13 24q8 12 16 0'][v];
  return `<svg width="${size}" height="${size}" viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="20.3" fill="${fill}"/><g fill="none" stroke="${ink}" stroke-width="2.15" stroke-linecap="round">${eyes}<path d="${mouth}"/></g></svg>`;
}
