const paths = {
  panel: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM9 4v16',
  menu: 'M3 6h18M3 12h18M3 18h18',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6 6 6m12 12 1.4 1.4M4.6 19.4 6 18M18 6l1.4-1.4',
  moon: 'M20.9 13A9 9 0 0 1 11 3a9 9 0 1 0 9.9 10Z',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M7 14h.2m4.7 0h.2m4.7 0h.2M7 17.5h.2m4.7 0h.2',
  next: 'M9 5l7 7-7 7', prev: 'M15 5l-7 7 7 7', up: 'M6 18 18 6M7 6h11v11',
  upcoming: 'M3 6h8m-8 6h6m-6 6h8M14 6l6 6-6 6',
  week: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM9 9v11m6-11v11M3 9h18',
  board: 'M5 3.5h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2v-13q0-2 2-2ZM7.5 8v6M12 8v3m4.5-3v8',
  list: 'M3 6l1.5 1.5L7 4.5M11 6h10M3 12l1.5 1.5L7 10.5M11 12h10M3 18l1.5 1.5L7 16.5M11 18h10',
  goal: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 12h.01',
  check: 'M5 12.5 10 17l9-10', done: 'M21 11v1a9 9 0 1 1-6-8.5M8 11l4 4 9-10',
  habits: 'M20 9a8.6 8.6 0 0 0-15-2L3 10m0-5v5h5m8 4h5v5m0-5-2 3a8.6 8.6 0 0 1-15-2',
  timer: 'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM10 2h4m-2 0v3m6 3 2-2M12 14l3-4',
  clock: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 6v6l4 2',
  folder: 'M2.5 6a2 2 0 0 1 2-2H10l2.5 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2Z',
  case: 'M4.5 7h15q2 0 2 2v9q0 2-2 2h-15q-2 0-2-2V9q0-2 2-2ZM8 7V5q0-2 2-2h4q2 0 2 2v2M7 8v11m10-11v11',
  chart: 'M4 20v-7m8 7V4m8 16V9',
  alert: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 7v5.5m0 4h.01',
  settings: 'M10 3 9 5.3 7 6.5 4.5 6l-2 3.5L4 11.4v2L2.5 15l2 3.5 2.5-.6 2 1.2 1 2.3h4l1-2.3 2-1.2 2.5.6 2-3.5-1.5-1.6v-2l1.5-1.9-2-3.5-2.5.5-2-1.2L14 3ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
  spark: 'M10 3q1.5 8.5 8 9.5Q11 14 10 22 9 14 2 12.5 9 11.5 10 3ZM19 2v6m-3-3h6m-2 12v4m-2-2h4',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5',
  plus: 'M5 12h14M12 5v14', close: 'M5 5l14 14m0-14L5 19',
  filter: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  enter: 'M20 5v7q0 2-2 2H4m5-5-5 5 5 5',
  more: 'M5 12h.01M12 12h.01M19 12h.01', play: 'M7 4.5 19 12 7 19.5Z', pause: 'M8 5v14M16 5v14',
  leaf: 'M4 14C4 6 14 8 21 3c0 12-4 17-11 17-3 0-6-2-6-6ZM3 22l12-11',
  edit: 'M14 5l5 5M3 21l5-1L21 7q1-1 0-2l-2-2q-1-1-2 0L4 16Z',
  copy: 'M9 9h12v12H9zM15 5V3H3v12h2',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21q1-7 8-7t8 7',
  flag: 'M5 21V4q4-2 7 0t8 0v10q-5 2-8 0t-7 0',
  help: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM9 9a3 3 0 1 1 4 2.8q-1 .4-1 2M12 17h.01'
};

export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'icon i-' + name);
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', paths[name]);
  svg.append(path);
  return svg;
}

export function installIcons() {
  for (const element of document.querySelectorAll('[data-icon]')) {
    element.prepend(icon(element.dataset.icon));
  }
}
