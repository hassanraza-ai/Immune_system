const paths = {
  rest: '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',
  food: '<path d="M12 8C1 2 2 20 9 21l3-1 3 1C22 20 23 2 12 8Zm0 0Q11 2 16 2"/>',
  play: '<path stroke="none" fill="currentColor" d="M6 3 21 12 6 21Z"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  next: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6"/>',
  settings:
    '<circle cx="12" cy="12" r="3.25"/><path d="M10 2h4l.65 2.3 2.15.92 2.12-1.05 2.88 3-1.2 2 .94 2.1 1.3.3v2.3l-2 .56-.98 2.1.95 2.15-2.75 2.52-2.1-1.1-2.02.81L13.5 22h-3l-.65-2.15-2.1-.89-2.05 1.15-2.9-2.92 1.14-2.15-.9-2L1.5 12.5v-2.1l2.1-.62.84-2.05-1.05-2 2.7-2.63 2.06 1.2 1.32-.48z"/>',
  map: '<path d="m2.5 5 6-2 7 2 6-2v16l-6 2-7-2-6 2zm6-2v16m7-14v16"/>',
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  zoom: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  eye: '<path d="M1 12Q12-4 23 12 12 28 1 12Z"/><circle cx="12" cy="12" r="3.4"/>',
  shield: '<path d="M12 2 3 5v6q0 7 9 11 9-4 9-11V5Z"/><path d="M12 7v9m-4.5-4.5h9"/>',
  check: '<path d="m4 12 5 5 11-11"/>',
  reset: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  pulse: '<path d="M1 12h6l3-8 4 16 3-8h6"/>',
  signal: '<path d="m14 2-11 12h7l-1 8 12-13h-8Z"/>',
  focus: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
  full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
}
export const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
  paths[k] +
  '</svg>'
