// Las barajas de la tienda. Pesan, así que van aparte: solo las descarga quien juega con una o abre su sección (ver poker.js).
import { PALO, svg } from '../cartas'
import {K,El,P,L} from './trazos'
import {fie,hoja as hoja1,flor as flor1} from './fiesta'
import {ret,ficha} from './retro'
import {neo,G,ROSA,CIAN,VIO,ORO} from './neon'
import * as royal from './royal'
import * as nochevieja from './nochevieja'
import * as equipo from './equipo'
import * as espanola from './espanola'
import * as feria from './feria'
import * as negra from './negra'
import * as pixel from './pixel'
import * as leyenda from './leyenda'
import * as superpina from './superpina'
import * as bandolero from './bandolero'
import { SLAB } from './slab'
// Los adornos pequeños escalan también el contorno
const en=(x,y,s,d)=>`<g transform="translate(${x} ${y}) scale(${s})">${d}</g>`
const hoja=(x,y,r,s)=>en(x,y,s,hoja1(0,0,r,1)),flor=(x,y,s,c,c2)=>en(x,y,s,flor1(0,0,1,c,c2))
const FIG={neo,fie,ret}
const oro=(i,a='#fff0a8',b='#f0b52e',c='#a8690c')=>`<linearGradient id="${i}" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`
const base=(f1,f2,bor,w=2)=>`<linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${f1}"/><stop offset="1" stop-color="${f2}"/></linearGradient><rect x="1.500" y="1.500" width="97" height="137" rx="12" fill="url(#b)" stroke="${bor}" stroke-width="${w}"/>`
const TINTA={neo:['#7deeff','#ff86a8'],fie:['#3b230a','#d11f36'],ret:['#15183a','#d3142c']}
const NEON=['#38e4ff','#ff4f7d']
const suit=(p,x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${c}">${PALO[p]}</g>`
const suitN=(p,x,y,s,c,w=3)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke-linejoin="round" stroke="${c}"><g opacity=".2" stroke-width="${w*3.4/s}">${PALO[p]}</g><g opacity=".32" stroke-width="${w*2/s}">${PALO[p]}</g><g stroke-width="${w/s}" fill="${c}" fill-opacity=".16">${PALO[p]}</g><g stroke="#fff" stroke-width="${w*.3/s}" opacity=".85">${PALO[p]}</g></g>`
const num=(t,n,x,y,mw,c)=>{const [w,d]=SLAB[n],s=Math.min(1.05,mw/w),k=n===10?.84:.94;return `<path transform="translate(${x} ${y}) scale(${s.toFixed(3)} ${k})" d="${d}" fill="${c}"${t==='neo'?` stroke="${c}" stroke-opacity=".22" stroke-width="3.400" paint-order="stroke"`:''}/>`}
// Pequeña piña dorada para el as y el dorso
const pinaO=(x,y,s,c='url(#o)',l='#8a5208',g='#3fa35a')=>`<g transform="translate(${x} ${y}) scale(${s})">${[-62,-34,0,34,62].map(r=>`<path transform="translate(0 -20) rotate(${r})" d="M0 2C-8 -6 -7 -20 0 -30C7 -20 8 -6 0 2Z" fill="${g}" stroke="${l}" stroke-width="1.600"/>`).join('')}<clipPath id="pc${Math.round(x)}"><ellipse cy="6" rx="19" ry="25"/></clipPath><ellipse cy="6" rx="19" ry="25" fill="${c}" stroke="${l}" stroke-width="2"/><g clip-path="url(#pc${Math.round(x)})"><path d="${Array.from({length:9},(_,i)=>`M${-56+i*11} 34L${-14+i*11} -22M${-56+i*11} -22L${-14+i*11} 34`).join('')}" stroke="${l}" stroke-width="1.500" fill="none" opacity=".8"/></g></g>`
const marco=(t)=>t==='neo'?`<rect x="5.500" y="5.500" width="89" height="129" rx="8.500" fill="none" stroke="${VIO}" stroke-width="1.100" opacity=".75"/>`:t==='fie'?`<rect x="5" y="5" width="90" height="130" rx="9" fill="none" stroke="#c98a1c" stroke-width="1.200"/>`:t==='ret'?`<rect x="5" y="5" width="90" height="130" rx="9" fill="none" stroke="#2459b0" stroke-width="1.600" stroke-dasharray="4 2.400"/>`:''
const FONDO={neo:base('#22125c','#0d0730','#c06bff',2.4),fie:base('#fffbe6','#ffe6a3','#d79a26',2.6),ret:base('#ffffff','#f3efe2','#c9c2b0')}
function carta(t,c){
 const n=c%13,p=(c/13)|0,rj=p%2,k=TINTA[t][rj],neon=t==='neo',nk=NEON[rj]
 const S=(x,y,s,w)=>neon?suitN(p,x,y,s,nk,w):suit(p,x,y,s,k)
 const ini=`<defs>${oro('o')}</defs>`+FONDO[t]
 if(n>8&&n<12){ // figuras
  const bord=neon?`<rect x="6.500" y="46" width="87" height="87" rx="7.500" fill="none" stroke="${nk}" stroke-width="5" opacity=".3"/><rect x="6.500" y="46" width="87" height="87" rx="7.500" fill="none" stroke="${nk}" stroke-width="2"/>`:`<rect x="6.500" y="46" width="87" height="87" rx="7.500" fill="none" stroke="#1a1016" stroke-width="4.200"/><rect x="6.500" y="46" width="87" height="87" rx="7.500" fill="none" stroke="${t==='ret'?'#ffcf2e':'url(#o)'}" stroke-width="2.200"/>`
  return svg(ini+`<clipPath id="k"><rect x="6.500" y="46" width="87" height="87" rx="7.500"/></clipPath>`+num(t,n,9,8,42,k)+S(60,8.500,.32,2)+`<g clip-path="url(#k)"><g transform="translate(6.500 46) scale(.435)">${FIG[t][n](p)}</g></g>`+bord)}
 if(n===12){ // as
  const y=46,s=.84,x=50-50*s
  const ad=neon?G('M50 72l4.500 11 11 4.500 -11 4.500 -4.500 11 -4.500 -11 -11 -4.500 11 -4.500Z',ORO,1.6):t==='ret'?`<path d="M50 70l5.300 11 12 1.600 -8.800 8.400 2.200 12 -10.700 -5.800 -10.700 5.800 2.200 -12 -8.800 -8.400 12 -1.600Z" fill="#ffcf2e" stroke="#8a5208" stroke-width="1.400" stroke-linejoin="round"/>`:pinaO(50,90,.62)
  const extra=t==='fie'?hoja(17,124,-50,.36)+hoja(17,124,8,.36)+hoja(83,124,50,.36)+hoja(83,124,-8,.36)+flor(17,123,.42,'#ff6fa5','#d43f7c')+flor(83,123,.42,'#ffb03a','#dd7d10'):t==='ret'?ficha(17,122,8.500,'#d3142c')+ficha(83,122,8.500,'#2459b0'):''
  const halo=t==='ret'?`<g transform="translate(${x-1.200} ${y-1.200}) scale(${s+.024})" fill="none" stroke="#ffcf2e" stroke-width="6.500" stroke-linejoin="round">${PALO[p]}</g>`:''
  return svg(ini+marco(t)+extra+halo+S(x,y,s,3.4)+ad+num(t,12,10,10,34,k)+S(66,12,.24,1.500))}
 return svg(ini+num(t,n,9,9,46,k)+S(16,56,.72,3.200)+S(66,11,.25,1.500))}
function dorso(t){
 const D=`<defs>${oro('o')}</defs>`
 const girar=(x)=>x+`<g transform="rotate(180 50 70)">${x}</g>`
 if(t==='neo'){
  const e=`M9 9C22 11 28 18 29 30M9 9C11 22 18 28 30 29`
  const esq=(tr)=>`<g transform="${tr}">${G('M10 32A22 22 0 0 0 32 10',CIAN,1.500)}${G('M10 26A16 16 0 0 0 26 10',ROSA,1.300)}<path d="M13 13L22 22M12 18L18 26M18 12L26 18" stroke="${CIAN}" stroke-width="1" opacity=".8"/></g>`
  return svg(D+base('#2a1470','#0d0730','#c06bff',2.4)+G('M12 6H88A6 6 0 0 1 94 12V128A6 6 0 0 1 88 134H12A6 6 0 0 1 6 128V12A6 6 0 0 1 12 6Z',CIAN,1.500)+esq('')+esq('translate(100 0) scale(-1 1)')+esq('translate(0 140) scale(1 -1)')+esq('translate(100 140) scale(-1 -1)')+G('M50 20L86 70L50 120L14 70Z',ROSA,1.900)+G('M50 31L78 70L50 109L22 70Z',CIAN,1.200)+G('M28 70a22 22 0 1 0 44 0a22 22 0 1 0 -44 0',VIO,1.900,'#1b0f4a')+
   // piñita de neón
   G('M50 58C60 58 64 66 64 74C64 83 58 88 50 88C42 88 36 83 36 74C36 66 40 58 50 58Z',ORO,1.700)+G('M40 64L58 86M60 64L42 86M50 58L63 72M50 58L37 72',ORO,.8)+G('M50 58C46 52 47 48 50 43C53 48 54 52 50 58M50 58C43 56 40 52 40 47C45 48 48 52 50 58M50 58C57 56 60 52 60 47C55 48 52 52 50 58','#5dff9e',1.400)+
   [[50,13],[50,127],[9.500,70],[90.500,70]].map(([x,y])=>G(`M${x} ${y-4}l1.200 2.800 2.800 1.200 -2.800 1.200 -1.200 2.800 -1.200 -2.800 -2.800 -1.200 2.800 -1.200Z`,ROSA,1)).join(''))}
 if(t==='fie')return svg(D+base('#e9ae35','#b9760f','#fff0b8',2.6)+`<g fill="none" stroke="#ffe9a6"><rect x="6" y="6" width="88" height="128" rx="8" stroke-width="1.500"/><rect x="9" y="9" width="82" height="122" rx="6" stroke-width=".8"/><circle cx="50" cy="70" r="33" stroke-width="1.500"/><circle cx="50" cy="70" r="30" stroke-width="3" stroke-dasharray=".1 6.180" stroke-linecap="round"/></g><path d="${Array.from({length:24},(_,i)=>{const a=i/24*6.2832;return `M${(50+35.5*Math.cos(a)).toFixed(1)} ${(70+35.5*Math.sin(a)).toFixed(1)}L${(50+(i%2?39:42)*Math.cos(a)).toFixed(1)} ${(70+(i%2?39:42)*Math.sin(a)).toFixed(1)}`}).join('')}" stroke="#ffe9a6" stroke-width="1.300" stroke-linecap="round"/><circle cx="50" cy="70" r="27" fill="#9a5c08" opacity=".45"/>`+pinaO(50,74,.92,'#ffd84a','#6b3f05')+
   girar(hoja(18,32,-62,.36)+hoja(24,24,-14,.36)+hoja(30,22,40,.3)+flor(20,22,.62,'#ff6fa5','#d43f7c')+hoja(82,32,62,.36)+hoja(76,24,14,.36)+hoja(70,22,-40,.3)+flor(80,22,.62,'#fff','#ffd9a0')))
 {const est=(x,y,s,r=0)=>`<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 -10l3 6.500 7 .9 -5.200 5 1.300 7 -6.100 -3.400 -6.100 3.400 1.300 -7 -5.200 -5 7 -.9Z" fill="#ffcf2e" stroke="${K}" stroke-width="1.800" stroke-linejoin="round"/>`
  const camp=(x,y,s,r)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><circle cy="12" r="3.600" fill="#c47a14" stroke="${K}" stroke-width="1.700"/><path d="M0 -14C9 -14 9 -4 10 3C11 7 14 8 14 11H-14C-14 8 -11 7 -10 3C-9 -4 -9 -14 0 -14Z" fill="#ffcf2e" stroke="${K}" stroke-width="1.900"/><path d="M-5 -8C-6 -4 -6 0 -7 4" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round"/></g>`
  const siete=(x,y,s,r)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path transform="translate(-13 -18)" d="${SLAB[5][1]}" fill="#ff3246" stroke="${K}" stroke-width="5" paint-order="stroke" stroke-linejoin="round"/></g>`
  const cer=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">${L('M4 -12Q-4 -6 -6 4M4 -12Q8 -4 7 4',2.4,'#2a9a4a')}${P(El(-6,8,6,6),'#ff3246',{w:2,sh:'#b80f26',dx:2,dy:2})}${P(El(7,8,6,6),'#ff3246',{w:2,sh:'#b80f26',dx:2,dy:2})}</g>`
  return svg(D+base('#ffffff','#f3efe2','#c9c2b0')+`<rect x="7" y="7" width="86" height="126" rx="7" fill="#2060c0"/><path d="${Array.from({length:14},(_,i)=>`M${-60+i*14} 133L${66+i*14} 7`).join('')}" stroke="#2b6fd6" stroke-width="5" clip-path="url(#z)"/><clipPath id="z"><rect x="7" y="7" width="86" height="126" rx="7"/></clipPath><rect x="10" y="10" width="80" height="120" rx="5" fill="none" stroke="#ffcf2e" stroke-width="1.400" stroke-dasharray="4 2.400"/>`+girar(ficha(23,24,9.500,'#d3142c')+camp(74,26,.62,18)+est(49,21,.62,8)+cer(50,40,.62)+est(80,45,.5,-10)+siete(24,50,.5,-10)+ficha(77,62,8,'#7a3fc0'))+ficha(50,70,17,'#17905a')+`<path transform="translate(44 60.300) scale(.44 .52)" d="${SLAB[5][1]}" fill="#fff"/>`)}
}

const suelta=(m)=>[m.carta,m.dorso,m.cambia]
const tema=(t)=>[(c)=>carta(t,c),()=>dorso(t)],grado=(v)=>[(c)=>royal.carta(v,c),()=>royal.dorso(v)]
// Con las claves de shop_items: cómo se dibuja cada carta y su dorso y, si la carta puede cambiar, de qué depende
export const BARAJAS = { 'baraja-elegante': grado(2), 'baraja-retro': tema('ret'), 'baraja-neon': tema('neo'), 'baraja-fiesta': tema('fie'), 'baraja-lujosa': grado(3), 'baraja-barroca': grado(4), 'baraja-nochevieja': suelta(nochevieja),
  'baraja-pixel': suelta(pixel), 'baraja-espanola': suelta(espanola), 'baraja-negra': suelta(negra), 'baraja-feria': suelta(feria), 'baraja-equipo': suelta(equipo),
  'baraja-leyenda': suelta(leyenda), 'baraja-superpina': suelta(superpina), 'baraja-bandolero': suelta(bandolero) }
