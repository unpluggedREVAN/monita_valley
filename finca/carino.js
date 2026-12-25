export function portrait(cat){
 const name=cat?'Harry':'Lucas';
 const ears=cat?
 '<path fill="#edb775" d="M27 58 Q10 4 25 11 L55 31 M73 29 L106 9 Q116 10 99 61"/><path fill="#f89887" stroke="none" d="M29 45L24 20L45 34 M85 33L104 18L99 46"/>':
 '<path fill="#bf713d" d="M31 62 Q-1 27 10 9 Q26 8 52 36 M80 34 Q116 -1 120 19 L102 65"/><path fill="#f49788" stroke="none" d="M32 50Q12 33 15 17L42 36 M88 35L113 17L101 50"/>';
 const face=cat?
 '<path fill="#ffda9e" d="M25 48Q29 20 64 24Q99 21 104 49L115 61L108 62L118 77L106 76L111 87L94 87Q86 99 64 99Q44 99 34 89L17 89L22 79L10 79L19 64L12 63Z"/><path fill="#d89355" stroke="none" d="M46 28l10 13-2-15M59 25l6 19 5-19M78 26l-4 15 11-12"/><path fill="none" stroke-width="2" d="M35 70L6 65M35 76L8 82M92 70L122 65M94 76L119 83"/>':
 '<path fill="#d68b4b" d="M23 55Q23 23 64 24Q106 23 105 57L100 78Q94 98 64 98Q33 98 26 76Z"/><path fill="#fff7e4" stroke="none" d="M57 26Q60 52 44 64Q19 81 50 93Q64 100 85 91Q105 77 82 64Q67 56 71 26Z"/><path fill="#f9828c" d="M57 77V87Q64 99 71 87V77"/>';
 return `<svg viewBox="0 0 128 120" role="img" aria-label="${name} con un corazón"><g class="mimo" stroke="#4a2b27" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
 ${ears}${face}
 <g fill="#ff9180" stroke="none"><ellipse cx="33" cy="68" rx="8" ry="4"/><ellipse cx="95" cy="68" rx="8" ry="4"/></g>
 <g class="ojos" fill="#352626">${[43,85].map(x=>`<circle cx="${x}" cy="55" r="9" stroke="${cat?'#c48532':'#532e24'}"/><circle cx="${x-3}" cy="52" r="3.2" fill="white" stroke="none"/>`).join('')}</g>
 <g fill="${cat?'#ffedcb':'#fff7e4'}" stroke="none"><ellipse cx="55" cy="72" rx="12" ry="9"/><ellipse cx="73" cy="72" rx="12" ry="9"/></g>
 <path d="M51 75Q58 81 64 73Q70 81 77 75M64 73V68" fill="none"/>
 <path fill="${cat?'#f48c8a':'#352626'}" d="M57 64 Q64 61 71 64 Q64 75 57 64Z"/></g>
 <g class="corazon"><path d="M95 82C79 59 48 86 95 113C141 86 111 59 95 82" stroke="#fff8e6" stroke-width="4" fill="#ff486f"/><path d="M81 87q0-6 6-6" stroke="white" stroke-width="3" fill="none" stroke-linecap="round"/></g></svg><strong>${name}</strong>`;
}
