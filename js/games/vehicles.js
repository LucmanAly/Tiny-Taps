// Things That Go: a town where something is always going wrong, and a garage
// full of vehicles that would love to help. The child finds the right one, and
// then works it with a finger: js/games/vehicles/town.js runs the town and
// js/games/vehicles/jobs/ holds the nine things that can happen in it.
//
// Every sound is an effect or a real animal; no word is ever spoken.

import { openTown } from './vehicles/town.js';

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="tgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc0f5"/><stop offset="1" stop-color="#d8f3ff"/></linearGradient>
    <clipPath id="tgCard"><rect x="8" y="8" width="84" height="84" rx="20"/></clipPath></defs>
  <g clip-path="url(#tgCard)">
    <rect x="8" y="8" width="84" height="84" fill="url(#tgSky)"/>
    <g stroke="#6b4a3a" stroke-width="2.2" stroke-linejoin="round">
      <path d="M4 40H22V84H4Z" fill="#ffd1a8"/><path d="M0 42L13 26L26 42Z" fill="#5f8fd8"/><rect x="11" y="48" width="8" height="9" rx="1.5" fill="#e4f5ff"/>
      <path d="M78 44H98V84H78Z" fill="#bfe5c9"/><path d="M74 46L87 30L102 46Z" fill="#e0685a"/><rect x="82" y="52" width="8" height="9" rx="1.5" fill="#e4f5ff"/>
    </g>
    <rect x="4" y="78" width="92" height="18" fill="#8d8aa3"/><path d="M8 88H92" stroke="#fff" stroke-width="3" stroke-dasharray="11 8"/>
    <path d="M18 80C10 84 10 90 20 88S30 82 24 78Z" fill="#fff" opacity=".9"/>
    <g transform="rotate(-9 50 62)" stroke="#6b4a3a" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M18 42L62 38M19 48L62 44M27 41.500V47M36 40.500V46.500M45 40V45.500M54 39V44.5" stroke="#8f87a8" fill="none"/>
      <path d="M16 50H58V40Q58 36 62 36H76Q80 36 82 40L88 54Q90 56 90 60V72H16Z" fill="#ee4b3f"/>
      <path d="M16 60H90V64H16Z" fill="#fff6e3" stroke="none"/>
      <path d="M63 41H75Q77 41 78 43L83 55H63Z" fill="#dff0ff"/>
      <path d="M66 36V31Q66 28 70 28T74 31V36Z" fill="#4a9aff"/>
      <circle cx="35" cy="57" r="6.5" fill="#ffd45e"/>
      <circle cx="31" cy="73" r="8.5" fill="#4a4060"/><circle cx="31" cy="73" r="3.5" fill="#ffd45e"/>
      <circle cx="75" cy="73" r="8.5" fill="#4a4060"/><circle cx="75" cy="73" r="3.5" fill="#ffd45e"/>
      <g stroke="none"><circle cx="69" cy="49" r="4.6" fill="#fff"/><circle cx="78" cy="49" r="4.6" fill="#fff"/><circle cx="70" cy="49.5" r="2.5" fill="#3a3357"/><circle cx="79" cy="49.5" r="2.5" fill="#3a3357"/></g>
      <path d="M69 58Q74 65 80 58Z" fill="#8c2f45" stroke-width="1.8"/>
    </g>
  </g>
</svg>`;

export default { id: 'vehicles', title: 'Things That Go', icon: ICON, start: openTown };
