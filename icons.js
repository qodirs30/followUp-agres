/* Lucide icons — see assets/Lucide-LICENSE.txt */
const paths = {
  "layout-dashboard":
    '\u003crect width="7" height="9" x="3" y="3" rx="1" /\u003e \u003crect width="7" height="5" x="14" y="3" rx="1" /\u003e \u003crect width="7" height="9" x="14" y="12" rx="1" /\u003e \u003crect width="7" height="5" x="3" y="16" rx="1" /\u003e',
  "users-round":
    '\u003cpath d="M18 21a8 8 0 0 0-16 0" /\u003e \u003ccircle cx="10" cy="8" r="5" /\u003e \u003cpath d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3" /\u003e',
  "settings-2":
    '\u003cpath d="M20 7h-9" /\u003e \u003cpath d="M14 17H5" /\u003e \u003ccircle cx="17" cy="17" r="3" /\u003e \u003ccircle cx="7" cy="7" r="3" /\u003e',
  x: '\u003cpath d="M18 6 6 18" /\u003e \u003cpath d="m6 6 12 12" /\u003e',
  "chevron-down": '\u003cpath d="m6 9 6 6 6-6" /\u003e',
  "calendar-days":
    '\u003cpath d="M8 2v4" /\u003e \u003cpath d="M16 2v4" /\u003e \u003crect width="18" height="18" x="3" y="4" rx="2" /\u003e \u003cpath d="M3 10h18" /\u003e \u003cpath d="M8 14h.01" /\u003e \u003cpath d="M12 14h.01" /\u003e \u003cpath d="M16 14h.01" /\u003e \u003cpath d="M8 18h.01" /\u003e \u003cpath d="M12 18h.01" /\u003e \u003cpath d="M16 18h.01" /\u003e',
  "clock-3":
    '\u003ccircle cx="12" cy="12" r="10" /\u003e \u003cpolyline points="12 6 12 12 16.5 12" /\u003e',
  goal: '\u003cpath d="M12 13V2l8 4-8 4" /\u003e \u003cpath d="M20.561 10.222a9 9 0 1 1-12.55-5.29" /\u003e \u003cpath d="M8.002 9.997a5 5 0 1 0 8.9 2.02" /\u003e',
  inbox:
    '\u003cpolyline points="22 12 16 12 14 15 10 15 8 12 2 12" /\u003e \u003cpath d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /\u003e',
  history:
    '\u003cpath d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /\u003e \u003cpath d="M3 3v5h5" /\u003e \u003cpath d="M12 7v5l4 2" /\u003e',
  "list-checks":
    '\u003cpath d="m3 17 2 2 4-4" /\u003e \u003cpath d="m3 7 2 2 4-4" /\u003e \u003cpath d="M13 6h8" /\u003e \u003cpath d="M13 12h8" /\u003e \u003cpath d="M13 18h8" /\u003e',
  "message-square-text":
    '\u003cpath d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /\u003e \u003cpath d="M13 8H7" /\u003e \u003cpath d="M17 12H7" /\u003e',
  layers:
    '\u003cpath d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" /\u003e \u003cpath d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" /\u003e \u003cpath d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" /\u003e',
  "circle-check":
    '\u003ccircle cx="12" cy="12" r="10" /\u003e \u003cpath d="m9 12 2 2 4-4" /\u003e',
  "user-round":
    '\u003ccircle cx="12" cy="8" r="5" /\u003e \u003cpath d="M20 21a8 8 0 0 0-16 0" /\u003e',
  laptop:
    '\u003cpath d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16" /\u003e',
  "sticky-note":
    '\u003cpath d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z" /\u003e \u003cpath d="M15 3v4a2 2 0 0 0 2 2h4" /\u003e',
  "check-check":
    '\u003cpath d="M18 6 7 17l-5-5" /\u003e \u003cpath d="m22 10-7.5 7.5L13 16" /\u003e',
  eye: '\u003cpath d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /\u003e \u003ccircle cx="12" cy="12" r="3" /\u003e',
  check: '\u003cpath d="M20 6 9 17l-5-5" /\u003e',
  "hard-drive":
    '\u003cline x1="22" x2="2" y1="12" y2="12" /\u003e \u003cpath d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /\u003e \u003cline x1="6" x2="6.01" y1="16" y2="16" /\u003e \u003cline x1="10" x2="10.01" y1="16" y2="16" /\u003e',
  plus: '\u003cpath d="M5 12h14" /\u003e \u003cpath d="M12 5v14" /\u003e',
  "arrow-right":
    '\u003cpath d="M5 12h14" /\u003e \u003cpath d="m12 5 7 7-7 7" /\u003e',
  "message-circle": '\u003cpath d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /\u003e',
  "calendar-check":
    '\u003cpath d="M8 2v4" /\u003e \u003cpath d="M16 2v4" /\u003e \u003crect width="18" height="18" x="3" y="4" rx="2" /\u003e \u003cpath d="M3 10h18" /\u003e \u003cpath d="m9 16 2 2 4-4" /\u003e',
  search:
    '\u003ccircle cx="11" cy="11" r="8" /\u003e \u003cpath d="m21 21-4.3-4.3" /\u003e',
  users:
    '\u003cpath d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /\u003e \u003ccircle cx="9" cy="7" r="4" /\u003e \u003cpath d="M22 21v-2a4 4 0 0 0-3-3.87" /\u003e \u003cpath d="M16 3.13a4 4 0 0 1 0 7.75" /\u003e',
  user: '\u003cpath d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /\u003e \u003ccircle cx="12" cy="7" r="4" /\u003e',
  "message-square":
    '\u003cpath d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /\u003e',
  database:
    '\u003cellipse cx="12" cy="5" rx="9" ry="3" /\u003e \u003cpath d="M3 5V19A9 3 0 0 0 21 19V5" /\u003e \u003cpath d="M3 12A9 3 0 0 0 21 12" /\u003e',
};
export function icon(name, size = 18) {
  return `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ""}</svg>`;
}
