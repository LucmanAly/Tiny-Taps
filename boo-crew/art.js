// The little cast is built in parts, so feet can kick and faces can change independently.
const svg = (content, box='0 0 300 340', cls='drawing') =>
  `<svg class="${cls}" viewBox="${box}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linejoin="round" stroke-linecap="round">${content}</svg>`;
const grad = (name, ...colors) => `<linearGradient id="${name}" x1=".27" y1="0" x2=".54" y2="1">${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="#${color}"/>`).join('')}</linearGradient>`;
const defs = `<svg style="position:absolute" width="0" height="0" aria-hidden="true"><defs>
${grad('leaf','ebff92','a7ef67','63da85','3bc8a6')}
${grad('jade','b3f768','6ede87','2bb997')}
${grad('tangerine','ffbd3d','ff7634','ed374a')}
${grad('grape','af80ff','7946d6','493498')}
${grad('plum','694191','413073','271b49')}
${grad('swirl','fadfff','d5c4ff','9f96f3')}
${grad('cream','fffff9','fff5d8','ffe7c6','d6b6eb')}
${grad('milk','ffffff','fffdf5','e5e6ff','abb3fc')}
${grad('sheet','fffefa','fefeff','e1e6ff','a4b8ff')}
${grad('iris','191231','2f1942','5a3371')}
${grad('coral','ff8c77','ff535c','d83159')}
${grad('yellow','fff694','ffd335','ff9425')}
${grad('pumpkin','ffde54','ffa323','ff6d19','dd3a24')}
${grad('sea','bcffff','61f7de','17bcab')}
<radialGradient id="blush"><stop stop-color="#ff7580"/><stop offset="1" stop-color="#ff94a3" stop-opacity="0"/></radialGradient>
<radialGradient id="cheek"><stop stop-color="#ffa051"/><stop offset="1" stop-color="#ffb558" stop-opacity="0"/></radialGradient>
<path id="star" d="M0-21Q2-21 7-9L20-7Q24-7 21-3L11 6L13 19Q13 22 9 20L0 15L-11 20Q-15 21-14 17L-12 6L-22-4Q-24-7-20-8L-7-9Q-2-21 0-21Z"/>
<path id="shine" d="M0-22Q2-4 15 0Q2 2 0 22Q-2 3-15 0Q-3-3 0-22"/>
<path id="heart" d="M0-8C-12-27-36-6 0 19C36-6 12-27 0-8Z"/>
</defs></svg>`;
const eyes = (x,y,w,h) => `
<g transform="translate(${x} ${y}) scale(${w/18} ${h/22})">
 <g class="open-eye" stroke="none">
 <ellipse rx="18" ry="22" fill="url(#iris)" stroke="#22152e" stroke-width="2.5"/>
 <ellipse cx="-5" cy="-8" rx="6.1" ry="6.5" fill="#fff"/><circle cx="7" cy="4" r="3.1" fill="#ffe4f9"/>
 <path d="M-9 13Q-3 19 5 16" stroke="#9460bb" stroke-width="3"/>
 </g>
 <path class="closed-eye" d="M-16 3Q0-15 16 3" stroke="#311a47" stroke-width="7"/>
</g>`;
const blush=(x,y,z=false)=>`<g stroke="none" transform="translate(${x} ${y})"><ellipse rx="28" ry="16" fill="url(#${z?'cheek':'blush'})"/><ellipse rx="15" ry="7" fill="${z?'#ff9860':'#ff889c'}" opacity=".72"/><path d="M-7 0l3-4M1 1l3-4" stroke="#ffddd0" stroke-width="2"/></g>`;
const smile = (x,y,scale,tooth) => `<g transform="translate(${x} ${y}) scale(${scale})"><g class="smile">
<path d="M-22-6Q-26-14-17-12Q0-9 17-12Q26-14 22-5C12 25-11 25-22-6Z" fill="#501a3c" stroke="#301331" stroke-width="4"/>
<path stroke="none" d="M-14 4Q-3-4 13 5Q0 22-14 4" fill="#ff738b"/>
${tooth?'<path d="M-16-10L-16-3Q-15 2-6 0Q-3-1-4-9M6-9L6-5Q7-2 14-4L15-10" fill="white" stroke="none"/>':''}</g></g>`;
const pair = (part,draw) => [0,1].map(i=>`<g transform="${i?'translate(300 0) scale(-1 1)':'translate(0 0)'}"><g class="${part} ${part}${i}">${draw(i)}</g></g>`).join('');
const zombie = svg(`
<g stroke="#28163e" stroke-width="5">
${pair('foot',()=>`
<path d="M105 270L103 307L134 308L138 271" fill="url(#jade)"/>
<path d="M103 288L133 290L132 304L101 304Z" fill="#ffedc6" stroke-width="3.5"/>
<path fill="#241839" d="M137 316Q138 327 127 328L85 328C74 328 72 316 78 309Q84 298 98 300L101 295L133 296Q140 296 137 316Z"/>
<path d="M80 314Q87 299 102 305L107 300L133 300L134 314Z" fill="url(#grape)" stroke="none"/>
<path d="M102 303L107 309M111 301L116 307" stroke="#ffce45" stroke-width="3.5"/>
<path d="M79 317Q100 320 136 316L134 323Q106 327 82 324Z" fill="#ffcf8a" stroke-width="1.5"/>`)}
<path fill="url(#plum)" d="M105 235H195L203 282L171 280L160 286L150 268L141 286L124 280L97 283Z"/>
<path d="M107 271L127 268M174 269L190 272" stroke="#9076da" stroke-width="4"/>
${pair('arm',i=>`
<g transform="rotate(${i?12:24} 104 213)">
<path d="M91 205Q78 221 68 231C54 222 46 227 52 237C32 229 25 243 41 247C27 253 36 264 49 260C45 273 60 273 69 259Q90 251 108 229Z" fill="url(#jade)"/>
<path d="M69 231Q73 241 68 247M44 247l7 1M49 260L56 255" stroke="#258d72" stroke-width="3"/>
<path d="M106 195Q83 196 73 219L79 219L78 231L92 229L94 241L118 227Z" fill="url(#coral)"/>
</g>`)}
<path d="M112 190L182 186Q198 201 202 255L185 250L181 260L162 255L150 263L135 256L107 261L112 251L96 255Z" fill="url(#coral)"/>
<path d="M109 218Q149 232 190 215L185 199H113Z" fill="#ba2758" stroke="none"/>
<path d="M148 219L169 216L154 232L166 230L140 252L146 236L135 237Z" fill="url(#yellow)" stroke-width="3"/>
<g class="head"><g transform="rotate(-5 150 158)">
${pair('ear',()=>`<path d="M61 133C17 105 19 174 61 168" fill="url(#jade)"/><path d="M43 143Q47 139 53 150" stroke="#348971"/>`)}
<path d="M48 105Q42 48 101 45L194 45C249 44 255 75 251 114L252 150Q257 202 192 212Q145 219 96 211Q43 200 48 156Z" fill="url(#leaf)"/>
<path d="M54 113L55 79L229 64L247 109Q214 85 199 84Q199 96 201 101Q177 102 148 86Q131 100 104 102L108 92Q82 96 54 113" fill="#47a86f" opacity=".48" stroke="none"/>
<path d="M54 114Q48 170 65 184Q87 206 143 207" stroke="#e7ffac" stroke-width="4" opacity=".6"/>
<path fill="url(#plum)" d="M48 125Q35 102 41 77L31 76Q33 53 57 42Q50 37 46 28Q71 30 89 20L87 10Q118 22 150 13Q187 5 211 29Q228 21 242 26L231 39Q259 47 263 78L254 76Q260 103 249 125L238 90Q213 90 191 70L194 92Q163 87 147 71Q133 86 113 88L117 76Q95 88 68 85L62 115Z"/>
<path d="M52 66Q62 43 90 43L81 38Q109 39 122 32Q154 18 188 31Q165 30 150 41Q118 62 81 55L84 60Q65 58 52 66M208 45Q237 44 246 68Q228 51 208 53Z" fill="#9956c6" stroke="none"/>
<path d="M106 42Q123 41 134 34M69 50L76 48" stroke="#d495ed" stroke-width="4"/>
<path d="M194 104L218 119M204 105L199 113M214 110L209 119" stroke="#377154" stroke-width="3.2"/>
<path d="M83 119Q89 111 100 113M202 122Q209 120 215 127" stroke="#2d2343" stroke-width="5"/>
${blush(87,170,true)}${blush(217,170,true)}
${eyes(103,148,17.5,21)}${eyes(199,148,17.5,21)}
${smile(152,176,1,true)}
<g transform="rotate(-16 87 102)">
<rect x="66" y="94" width="42" height="16" rx="7" fill="#ffcd82" stroke-width="3"/>
<rect x="79" y="96" width="16" height="12" fill="#e68a53" stroke="none"/>
<path d="M73 102h.5M101 102h.5" stroke="#b7634a" stroke-width="3"/></g>
</g></g></g>`);
const ghost=svg(`
<g stroke="#2d1951" stroke-width="5">
<path d="M52 187C52 125 93 95 148 95C211 95 249 131 248 195C247 246 275 274 258 294C240 315 212 277 192 295C174 312 157 329 131 307C97 273 85 315 52 299C26 286 53 248 52 187Z" fill="url(#sheet)"/>
<path d="M61 174C88 138 198 140 243 180C231 133 202 104 143 102Q78 101 61 174" fill="#7783e0" stroke="none" opacity=".4"/>
<path d="M57 236C54 261 32 299 69 297Q80 298 99 288Q70 291 78 259Q62 295 56 279Q53 273 57 236M134 296Q162 322 177 299C193 274 219 281 230 288Q203 268 183 259Q195 277 175 292Q155 312 134 296M229 225Q238 271 251 290Q263 292 253 266Z" fill="#848ee3" opacity=".52" stroke="none"/>
<path d="M65 191L65 202M79 157Q70 166 68 175" stroke="white" stroke-width="7"/>
${pair('arm',i=>`
<g transform="rotate(${i?-10:9} 66 230)">
<path d="M59 214C20 169-12 227 56 255Q74 260 78 248" fill="url(#milk)"/>
<path d="M26 223Q24 205 41 211" stroke="white" stroke-width="5"/></g>`)}
${blush(86,219)}${blush(214,219)}
${eyes(104,195,16,21)}${eyes(196,195,16,21)}
${smile(150,223,1.18,false)}
<g class="hat"><g transform="rotate(-10 150 109)">
<path d="M32 129C19 99 89 83 144 83C194 83 282 99 265 132C255 146 205 121 154 122C94 120 42 154 32 129Z" fill="url(#plum)"/>
<path d="M37 125C57 102 225 97 261 128" stroke="#a564dc" stroke-width="5"/>
<path d="M69 107Q91 78 111 44Q122 28 140 26Q175 18 213 27Q224 30 217 39Q187 40 203 67L228 106Q163 121 69 107Z" fill="url(#grape)"/>
<path d="M177 32Q197 28 211 33Q192 37 195 53Q178 49 177 32M88 97L122 46Q128 36 152 33Q120 52 115 91Z" fill="#d59cff" stroke="none" opacity=".6"/>
<path d="M195 46L168 46" stroke="#522f8b" stroke-width="4"/>
<path d="M87 79Q138 91 209 77L224 102Q167 118 73 102Z" fill="url(#tangerine)" stroke-width="4"/>
<path d="M91 86Q123 93 152 90" stroke="#ffda65" stroke-width="4"/>
<use href="#star" transform="translate(164 95) rotate(7) scale(1.1)" fill="url(#yellow)" stroke-width="4"/>
<path d="M159 89L163 82M153 91L148 91" stroke="#fff8c0" stroke-width="3"/>
<use href="#shine" fill="#ffe375" transform="translate(139 60) scale(.52)" stroke="none"/>
<circle cx="174" cy="62" r="3" stroke="none" fill="#ffc45c"/>
</g></g></g>`);

const skeleton=svg(`
<g stroke="#281638" stroke-width="5">
${pair('foot',()=>`
<path fill="url(#cream)" d="M111 275C99 267 114 256 121 265C128 256 143 268 133 276L130 295Q143 304 131 313L105 309Q101 301 115 295Z"/>
<path fill="url(#cream)" d="M133 320C131 332 97 329 85 326C73 324 80 304 96 302C108 299 128 300 133 310Z"/>
<path d="M93 320L95 315M106 322L107 315" stroke="#a17aa7" stroke-width="3"/>`)}
${pair('arm',i=>`
<g transform="rotate(${i?24:0} 109 211)">
<path d="M112 222L91 242C86 249 76 244 78 238Q68 237 75 227L94 206Q92 194 106 198Q120 197 116 214Z" fill="url(#cream)"/>
<path d="M76 227L57 221C56 212 44 208 41 217L34 211C24 203 19 214 24 220C12 215 10 230 19 231C12 236 20 246 28 242Q27 254 43 247L54 237L72 245Q81 251 86 243Q95 233 84 229Z" fill="url(#cream)"/>
<path d="M24 220L34 226M19 231L32 232M27 243L36 238M42 217L47 224M57 221L54 237" stroke-width="3.6"/>
</g>`)}
<path d="M113 203Q92 225 109 244L124 253L118 268Q150 286 180 268L176 250L194 234L187 203Z" fill="#392359"/>
<path d="M150 218L150 262" stroke="url(#cream)" stroke-width="11"/>
${pair('rib',()=>`<path d="M147 225L114 217M147 238L113 231M147 250L122 244" stroke="#fff2dd" stroke-width="8"/>`)}
<path d="M154 262Q184 248 185 264Q185 279 163 278Q150 290 137 278Q115 280 115 265Q115 249 146 262Z" fill="url(#cream)" stroke-width="4"/>
<path d="M133 267l5 3M166 267l-5 3" stroke="#916a9b"/>
<g class="head"><g transform="rotate(5 150 171)">
<path d="M83 181C26 177 26 103 63 63C109 12 231 17 254 100C269 162 238 177 218 181L214 198Q207 215 150 215Q93 215 87 198Z" fill="url(#cream)"/>
<path d="M52 115C55 64 97 34 157 40" stroke="#fff" stroke-width="8"/>
<path d="M195 49Q243 68 248 118" stroke="#fff4cf" stroke-width="5"/>
<path d="M67 95Q80 83 94 87M208 88Q222 85 233 98" stroke="#a7718d" stroke-width="4"/>
${blush(75,159)}${blush(225,159)}
${eyes(102,128,30,30)}${eyes(198,128,30,30)}
<path d="M141 162Q151 138 159 162Q161 169 150 166Q139 169 141 162Z" stroke="none" fill="#342044"/>
<g class="smile" stroke="#37203e" stroke-width="5">
<path d="M103 171Q148 205 197 171M119 174L114 186M139 181L137 195M161 181L163 195M182 173L187 185"/>
</g>
<g transform="rotate(13 187 42)">
<path d="M135 48Q124 40 143 37L233 37Q249 40 239 47C216 58 166 58 135 48Z" fill="url(#grape)"/>
<path d="M156 39L148 6Q187-6 225 6L219 39Q188 47 156 39Z" fill="url(#plum)"/>
<path d="M154 23Q184 30 222 23L219 39Q190 45 157 39Z" stroke-width="3.5" fill="url(#tangerine)"/>
<path d="M161 10L168 9M175 8L189 8" stroke="#ad80eb" stroke-width="4"/>
</g>
</g></g>
<g transform="rotate(-7 150 216)">
${pair('tie',()=>`<path d="M151 213Q111 188 111 208Q104 233 120 232L151 221" fill="url(#tangerine)" stroke-width="4"/>
<path d="M122 216l19 1" stroke="#b63146" stroke-width="4"/>`)}
<circle cx="150" cy="216" r="12" stroke-width="4" fill="url(#tangerine)"/>
<path d="M145 213L149 210" stroke-width="3" stroke="#ffe598"/></g>
</g>`);
const icon = art=>svg('<g stroke="#35183f" stroke-width="3.3">'+art+'</g>', '0 0 64 64','icon');
const notes=icon(`<path fill="url(#grape)" d="M17 40L17 16Q17 11 22 10L48 5Q54 4 54 10L54 41C54 52 33 56 32 45Q31 34 46 35L46 19L25 23L25 49C25 59 5 64 3 53Q1 40 17 40Z"/><path stroke="#f2c8fc" d="M23 16L45 12M9 50L13 48" stroke-width="3"/>`);
const sparkle=svg('<use href="#shine" fill="#ffe471"/>','-16 -22 32 44','glint');

// Articulated guests at the door share a 300 × 340 stage.
const boots=(shoe='plum',stocking='plum')=>pair('foot',()=>`
  <path fill="url(#${stocking})" d="M107 256L112 307L136 311L141 256Z"/>
  <path fill="url(#${shoe})" d="M138 300L139 320Q138 329 128 329H88Q74 329 75 319Q80 305 100 307L104 300Z"/>
  <path d="M78 322H136" stroke="#ad6d8e" stroke-width="3.5"/>
  <path d="M85 316Q87 312 94 312" stroke="#b393d7" stroke-width="4"/>`);
const sleeves=(cloth,skin)=>pair('arm',i=>`
  <g transform="rotate(${i?26:6} 105 216)">
  <path d="M69 236Q50 215 46 226L45 235Q15 224 30 243C17 244 22 257 33 257Q34 270 58 261L76 251" fill="url(#${skin})"/>
  <path d="M30 243L38 246M33 257L41 254M45 235L51 238" stroke-width="3.5" stroke="#7b4266"/>
  <path d="M72 217L49 229L64 260L88 248" fill="url(#cream)"/>
  <path d="M116 205Q83 198 61 222L73 255L121 237" fill="url(#${cloth})"/>
  <circle cx="78" cy="238" r="3" fill="#ffd659" stroke="none"/></g>`);
const vampire=svg(`<g stroke="#251535" stroke-width="5">
  <path fill="url(#coral)" d="M88 219L47 163L251 162L211 221Q227 268 282 297Q243 290 224 310Q190 298 155 315Q109 298 71 310Q54 290 17 297Q72 251 88 219Z"/>
  ${pair('cape',()=>`<path d="M51 281Q83 244 88 226L130 243L130 295Q87 279 51 281" fill="#9f1d54" stroke="none"/>
    <path d="M67 281Q76 260 103 245" stroke="#ff9e80" stroke-width="4"/>`)}
  ${boots()}${sleeves('plum','swirl')}
  <path d="M100 197Q149 183 200 197L213 282L164 280L150 266L131 281L88 284Z" fill="url(#plum)"/>
  <path d="M115 197L150 263L186 194Z" fill="url(#milk)" stroke-width="3"/>
  <path d="M99 217L125 251L124 231L145 264M201 217L175 251L176 231L155 264" fill="#924d9f" stroke-width="3.5"/>
  <circle cx="150" cy="266" r="5" fill="url(#yellow)" stroke-width="2"/>
  <g class="head">
    ${pair('ear',()=>`<path d="M61 132Q32 123 16 105Q9 104 13 126Q20 172 65 173" fill="url(#swirl)"/><path d="M48 141L27 127Q29 147 46 152" fill="#fa8faf" stroke="#ac60ad" stroke-width="3"/>`)}
    <path d="M47 130Q34 34 145 35Q255 33 253 130Q259 215 150 214Q37 214 47 130Z" fill="url(#swirl)"/>
    <path d="M53 132Q47 71 89 59Q123 64 149 108Q177 60 202 59Q244 68 248 132Q251 58 198 46L84 47Q48 54 53 132Z" fill="#9076d5" stroke="none" opacity=".6"/>
    <path d="M51 134Q25 91 43 55L31 46Q61 45 80 29Q137 0 192 22Q214 24 236 12L228 33Q262 34 267 67L258 65Q268 101 249 135Q236 82 213 67Q177 71 150 99Q118 69 87 67Q63 77 51 134Z" fill="url(#iris)"/>
    <path d="M58 83Q57 51 107 32L98 43Q147 17 211 37Q181 34 155 54Q111 45 58 83M205 51Q239 45 249 83Q236 60 205 51" fill="#6e489e" stroke="none"/>
    <path d="M110 40Q126 33 143 33M152 33L158 33M75 57L82 53" stroke="#be8fe6" stroke-width="5"/>
    <path d="M81 112Q94 99 108 106M190 106Q204 99 218 112" stroke="#45215c" stroke-width="5"/>
    ${blush(82,165)}${blush(218,165)}
    ${eyes(101,141,20,24)}${eyes(199,141,20,24)}
    <g transform="translate(150 174)"><g class="smile">
      <path d="M-30-11Q0-5 30-11Q27 19 0 20Q-23 20-30-11Z" fill="#46102f" stroke-width="4"/>
      <path d="M-16 10Q0-1 16 10Q0 23-16 10" fill="#ff7080" stroke="none"/>
      <path d="M-27-10L-19 7Q-16 10-10-8ZM27-10L19 7Q16 10 10-8Z" fill="white" stroke-width="1.8"/>
    </g></g>
  </g>
  ${pair('bow',()=>`<path d="M150 217Q112 193 110 209Q106 239 120 236L151 224" fill="url(#coral)" stroke-width="4"/><path d="M123 216L139 221" stroke="#b22652" stroke-width="3.5"/>`)}
  <circle cx="150" cy="220" r="11" fill="url(#yellow)" stroke-width="3.5"/>
</g>`);
const witch=svg(`<defs>${grad('ginger','ffca44','ff7925','cc3054')}${grad('peach','fff4ca','ffdbac','f5a180')}</defs>
 <g stroke="#341338" stroke-width="5">
  ${pair('curl',()=>`<path d="M149 182L137 88Q47 46 37 119Q22 140 36 163Q-2 190 25 220Q48 245 71 217Q79 200 67 199Q55 199 58 210Q32 195 61 178Q65 222 126 221Z" fill="url(#ginger)"/>
  <path d="M26 202Q19 180 46 173M37 211L39 214" stroke="#ffcc50" stroke-width="4"/>`)}
  ${boots('plum','sea')}
  ${pair('stripe',()=>`<path d="M109 289L136 292M110 296L135 299" stroke-width="5"/><path d="M100 305L117 315" stroke="#fdce44" stroke-width="6"/>`)}
  ${sleeves('grape','peach')}
  <path d="M101 199L113 226Q104 252 72 270Q81 294 116 284Q150 300 185 284Q216 292 228 270Q198 252 186 226L192 198Z" fill="url(#grape)"/>
  <path d="M84 267Q151 288 217 267M114 235Q150 240 186 235" stroke="url(#sea)" stroke-width="9"/>
  <use href="#star" transform="translate(150 236) scale(.65)" stroke-width="4" fill="url(#yellow)"/>
  <g class="head">
    <path d="M52 152C41 75 111 53 149 53S256 78 247 152Q247 214 150 218Q53 215 52 152Z" fill="url(#peach)"/>
    <path d="M44 164Q10 83 85 61Q157 35 232 71Q267 86 245 167Q237 155 218 101Q177 134 130 114L152 100Q117 126 83 119L85 102Q58 114 44 164" fill="url(#ginger)"/>
    <path d="M66 111Q69 94 105 87M109 107L120 102M147 108Q180 116 201 96" stroke="#ffdc67" stroke-width="4"/>
    ${blush(83,176)}${blush(217,176)}${eyes(103,151,19,22)}${eyes(197,151,19,22)}
    <path d="M88 146L79 138M213 146L221 138" stroke-width="4"/>
    ${smile(150,179,.95,false)}
    <g class="hat"><g transform="rotate(-7 150 78)">
      <path d="M13 88Q26 64 95 60Q194 38 280 90Q298 111 267 115Q116 76 37 102Q7 115 13 88Z" fill="url(#plum)"/>
      <path d="M53 79Q99 52 117 20Q133-6 196 9L233 24Q254 38 228 47Q221 36 196 40L244 86Q148 68 53 79Z" fill="url(#grape)"/>
      <path d="M80 57Q143 38 209 50L238 79Q139 68 59 80Z" fill="url(#sea)" stroke-width="4"/>
      <path d="M166 36C134 46 143 93 178 89Q195 86 199 69Q165 80 166 36Z" fill="url(#yellow)" stroke-width="3.5"/>
      <use href="#shine" fill="#ffffc6" transform="translate(181 53) scale(.46)" stroke="none"/>
      <path d="M126 29Q144 11 183 20M31 88Q50 79 75 79" stroke="#dc9df7" stroke-width="5"/>
    </g></g>
  </g></g>`);
const wolf=svg(`<defs>${grad('fur','ffda88','c47951','99455a')}</defs>
 <g stroke="#371934" stroke-width="5">
  <g class="tail"><path d="M183 272Q238 267 236 227Q237 195 276 198L264 209Q285 211 285 241Q277 319 183 296" fill="url(#fur)"/>
  <path d="M241 244Q238 208 267 202L258 213Q279 209 280 244L265 230L261 245L253 231Z" fill="url(#cream)" stroke="none"/></g>
  ${boots('fur','plum')}${sleeves('coral','fur')}
  <path d="M105 203L89 277L127 282L150 268L166 282L210 277L196 200Z" fill="url(#coral)"/>
  <path d="M119 222L114 274M179 223L187 274M101 241H200M97 265H202" stroke="#651d4f" stroke-opacity=".55" stroke-width="8"/>
  <path d="M151 211V265" stroke-width="4"/>
  <circle cx="158" cy="240" r="4" fill="#ffea77" stroke="none"/><circle cx="158" cy="256" r="4" fill="#ffea77" stroke="none"/>
  <path d="M97 206L151 235L206 204Z" fill="url(#sea)"/>
  <g class="head">
    ${pair('ear',()=>`<path d="M51 109Q18 23 38 12Q79 11 116 67" fill="url(#fur)"/><path d="M53 86Q41 62 47 35Q71 42 90 68" fill="#ff9c9c" stroke="#874254" stroke-width="4"/>`)}
    <path d="M45 119Q53 57 118 48L104 32Q125 29 148 40L146 25Q184 26 198 54Q243 62 255 119L271 116Q272 144 259 151L275 158Q259 197 217 195Q191 218 150 218Q108 218 82 195Q40 197 25 158L41 151Q29 144 29 116Z" fill="url(#fur)"/>
    <path d="M150 128Q90 41 55 131Q61 161 43 162Q54 181 90 181Q114 213 150 213Q192 211 210 181Q240 181 257 162Q239 156 246 131Q209 41 150 128" fill="url(#cream)" stroke="none"/>
    <path d="M128 70L143 84M153 59L157 77M181 67L175 80" stroke="#9d4a49" stroke-width="6"/>
    ${blush(72,160)}${blush(228,160)}${eyes(99,133,18,22)}${eyes(201,133,18,22)}
    <path d="M132 147Q127 134 150 134Q175 134 168 147Q150 168 132 147Z" fill="url(#iris)" stroke-width="3"/>
    <path d="M139 141L148 140" stroke="#fff" stroke-width="3"/>
    ${smile(150,174,1.14,true)}
  </g></g>`);
const guests=[
  ['vampire','Vampire',vampire,'#dc9cff'],['ghost','Ghost',ghost,'#72fcff'],['zombie','Zombie',zombie,'#a4fb5e'],
  ['witch','Witch',witch,'#fc96ff'],['skeleton','Skeleton',skeleton,'#ffdb6a'],['wolf','Werewolf',wolf,'#ffa245']
];

// Big, distinct silhouettes. The treat determines what is inside the bubbles.
const snackArt=body=>svg(`<g stroke="#431733" stroke-width="3.8">${body}</g>`,'0 0 100 100','food');
const berry=snackArt(`<g transform="rotate(12 50 50)">
  <path d="M50 92C38 92 8 65 10 44Q10 14 50 23Q91 13 90 44C93 66 62 92 50 92Z" fill="url(#coral)"/>
  <path d="M18 47Q20 32 33 31" stroke="#ffd5a4" stroke-width="6"/><path d="M68 76Q81 64 84 52" stroke="#ca1645" stroke-width="4"/>
  ${[[24,54],[36,44],[51,51],[64,40],[76,54],[35,64],[63,64],[50,76]].map(([x,y])=>`<path d="M${x} ${y}v2" stroke="#ffe784" stroke-width="4"/>`).join('')}
  <path d="M50 19Q49 7 58 4L62 11L57 19Q72 9 81 18L65 26Q77 27 77 35Q59 35 54 30L45 41L40 29Q23 34 17 27L34 20Q19 9 27 8Q38 7 50 19Z" fill="url(#leaf)" stroke="#24402e" stroke-width="3.4"/>
</g>`);
const cookie=snackArt(`<circle cx="50" cy="52" r="43" fill="#c85c24"/>
  <path d="M8 40Q9 19 28 15Q44 0 62 11Q84 11 88 32Q98 51 84 68Q79 85 55 85Q35 92 21 76Q2 66 8 40Z" fill="#ffbe54" stroke-width="3"/>
  <path d="M16 44Q18 28 31 22M36 19L44 16" stroke="#ffea89" stroke-width="6"/>
  <g fill="#622344" stroke-width="2.2"><path d="M29 33L39 26Q46 28 44 38L32 42Z"/><path d="M61 27Q74 24 72 35Q70 42 62 39Z"/><path d="M46 54Q44 45 53 47Q64 56 55 60Z"/><path d="M22 55Q26 50 32 57Q35 68 23 66Z"/><path d="M68 62L76 50L82 61L75 65Z"/><path d="M39 76Q32 68 48 67L50 75Z"/></g>
  <path d="M25 45h.5M51 23h.5M68 70h.5M57 69h.5M66 48h.5" stroke="#d4742d" stroke-width="4"/>
  <path d="M23 36L25 32M56 33L57 34M39 50v1M63 59l1 2" stroke="#fff298" stroke-width="3"/>`);
const cupcake=snackArt(`
  <path d="M12 54L20 84Q51 99 80 84L88 54Z" fill="url(#sea)"/>
  <path d="M28 60L32 84M43 61L44 86M57 61L56 86M72 60L68 84" stroke="#168ba5" stroke-width="4"/>
  <path d="M13 62Q1 52 15 42Q11 34 25 28Q28 18 44 15Q51 13 50 6Q65 9 66 21Q87 26 82 39Q100 44 89 59Q82 68 70 60Q63 72 49 62Q39 72 30 61Q20 67 13 62Z" fill="url(#milk)"/>
  <path d="M26 29Q55 39 67 22M16 43Q46 55 81 39" stroke="#daa4e8" stroke-width="4"/>
  <path d="M24 54l3-2M70 54l3 1M57 35l-4 3" stroke="#ff4a92" stroke-width="4"/>
  <path d="M32 38l3 1M75 32l-1 2M44 56l-3-1" stroke="#ea9422" stroke-width="4"/>
  <circle cx="47" cy="16" r="11" fill="url(#coral)" stroke-width="3"/>
  <path d="M47 6Q49-1 57 1" stroke-width="3"/><path d="M42 14l2-2" stroke="#ffccd9" stroke-width="3"/>`);
const goodies=[
  {name:'strawberry',art:berry,symbol:'heart',inside:'<use href="#heart" fill="url(#coral)" stroke="#96274c" stroke-width="1.6"/>'},
  {name:'cookie',art:cookie,symbol:'star',inside:'<use href="#star" fill="url(#yellow)" stroke="#ab501f" stroke-width="1.6"/>'},
  {name:'cupcake',art:cupcake,symbol:'music',inside:'<g transform="translate(-21 -22) scale(.68)">'+notes.slice(notes.indexOf('<g'),-6)+'</g>'}
];
const bubbleArt=k=>svg(`<circle r="46" stroke="#592b76" stroke-width="3" fill="var(--bubble)"/>
  <circle r="44" stroke="#fffaff" stroke-width="2.6" fill="#fff9ed" fill-opacity=".18"/>
  <path d="M-34-15Q-29-27-15-33M-7-35L-4-36" stroke="#fff" stroke-width="6.5"/>
  <path d="M-21 31Q3 49 28 24" stroke="#fff9c7" stroke-width="4.6" opacity=".8"/><circle cx="33" cy="13" r="4" fill="white"/>
  <g transform="scale(1.21)">${goodies[k].inside}</g>`,'-50 -50 100 100','bubble');

// Each visitor brings a different surprise. Anchor the prop to the head, hand
// or costume so it follows the same movement as the rest of the puppet.
const giftArt=(()=>{
  const glasses=`
    <path d="M52 136L78 143Q105 155 143 140Q150 134 159 140L223 143L248 136" fill="none" stroke="#fc335d" stroke-width="10"/>
    ${pair('lens',()=>`<g transform="translate(100 143) scale(2.21)">
      <use href="#heart" fill="url(#plum)" stroke="#661831" stroke-width="5"/>
      <use href="#heart" fill="url(#iris)" stroke="url(#coral)" stroke-width="3.3"/>
      <path d="M-14-5Q-13-11-8-10" stroke="#fff" stroke-width="2.3" fill="none"/>
      <use href="#shine" transform="translate(-3 0) scale(.36)" fill="#fff493" stroke="none"/>
      <circle cx="7" cy="2" r="1.65" fill="#ffed8a" stroke="none"/>
    </g>`)}
    <path d="M143 140Q150 135 157 140" stroke="#ffb042" stroke-width="7" fill="none"/>`;
  const bow=`<g transform="translate(150 268) rotate(-9)"><g stroke="#42214c" stroke-width="4">
    <path d="M-2 0Q-60-53-59-14L-59 16Q-51 48-2 6Q59 50 59 12L59-14Q58-50-2 0Z" fill="url(#coral)"/>
    <path d="M-33-4L-8 2L-34 7M33-4L8 2L34 7" fill="none" stroke="#ac1148"/>
    <path d="M-48-11L-45-16M40-16L46-16M-47 13H-45M46 13H48" stroke="#ffffb1" stroke-width="6"/>
    <circle r="15" fill="url(#yellow)"/>
    <path d="M-8-3L-3-8" stroke="#fff"/>
    </g></g>`;
  const daisy=`<g transform="translate(224 27) rotate(16)">
   <path d="M-4 39Q16 52 42 23Q39 4 6 17Q-15 1-39 3Q-50 25-4 39Z" fill="url(#leaf)" stroke="#195e48" stroke-width="4"/>
   <g class="petals" fill="url(#yellow)" stroke="#803721" stroke-width="3">
     ${Array.from({length:10},(_,i)=>`<ellipse rx="11" ry="18" cy="-24" transform="rotate(${36*i})"/>`).join('')}
   </g>
   <circle r="21" fill="#ab4d39" stroke="#522032" stroke-width="4"/>
   <path d="M-9-4V-2M9-4V-2M-6 6Q0 12 6 6" fill="none" stroke-width="3.7" stroke="#fffacf"/>
   </g>`;
  const wand=`<g transform="translate(45 241) rotate(-22)">
    <path d="M0-45V1" stroke="#402456" stroke-width="13"/>
    <path d="M0-45V1" stroke="#ffe59e" stroke-width="7"/>
    <use href="#star" transform="translate(0 -59) scale(1.36)" fill="url(#yellow)" stroke="#803651" stroke-width="3.2"/>
    <use href="#shine" transform="translate(0 -60) scale(.62)" stroke="none" fill="white"/>
    <use href="#shine" transform="translate(-21 -90) scale(.52)" stroke="#ffbc18" stroke-width="5" fill="#fffddf"/>
    <use href="#shine" transform="translate(26 -82) scale(.46)" stroke="#ffbc18" stroke-width="5" fill="#fffddf"/>
   </g>`;
  const shaker=`<g transform="translate(40 231) rotate(-12)" stroke="#50213f" stroke-width="4">
    <rect x="-5" y="-34" width="10" height="40" rx="5" fill="#ffab5c"/>
    <ellipse cy="-52" rx="23" ry="32" fill="url(#coral)"/>
    <path d="M-21-62Q1-54 21-62L22-46Q0-37-22-46Z" fill="url(#yellow)" stroke-width="2"/>
    <path d="M-14-53L-11-51M0-51V-50M13-53L12-52" stroke="#378589"/>
    <path d="M-12-68L-6-74" stroke="#ffceba"/></g>`;
  const crown=`<g transform="translate(150 61) rotate(-6)" stroke="#753240" stroke-width="4">
   <path d="M-47 0L-57-49Q-32-29-24-30L0-67L24-30L57-49L46 0Q0 12-47 0Z" fill="url(#yellow)"/>
   <rect x="-48" y="-10" width="96" height="15" rx="6" fill="url(#yellow)"/>
   <path d="M-11-26L0-40L11-26L0-14Z" fill="url(#coral)" stroke-width="3"/>
   <circle cy="-65" r="8" fill="url(#yellow)"/><circle cx="-57" cy="-49" r="7" fill="url(#yellow)"/><circle cx="57" cy="-49" r="7" fill="url(#yellow)"/>
   <path d="M-39-25L-38-23M39-25L38-23" stroke="#fffcbb" stroke-width="7"/>
   </g>`;
  return [
    ['.head',glasses,'heart glasses'],['.drawing',bow,'a big bow'],['.head',daisy,'a spinning sunflower'],
    ['.arm0 > g',wand,'a magic wand'],['.arm > g',shaker,'maracas'],['.head',crown,'a crown']
  ];
})();
function giveGift(root,i){
  const [selector,art,label]=giftArt[i];
  root.querySelectorAll(selector).forEach(part=>{
    const prop=document.createElementNS('http://www.w3.org/2000/svg','g');
    prop.classList.add('gift');
    prop.setAttribute('stroke-linejoin','round');prop.setAttribute('stroke-linecap','round');
    prop.innerHTML=art;
    part.appendChild(prop);
  });
  return label;
}
