// Ayudas de dibujo animado: contorno de grosor variable, sombra plana y ojos grandes. Lienzo 200x200.
export const K='#1a1016'
let n=0
const f=(x)=>+x.toFixed(1)
export const El=(cx,cy,rx,ry,r=0)=>{const a=r*Math.PI/180,x=rx*Math.cos(a),y=rx*Math.sin(a);return `M${f(cx-x)} ${f(cy-y)}A${rx} ${ry} ${r} 1 1 ${f(cx+x)} ${f(cy+y)}A${rx} ${ry} ${r} 1 1 ${f(cx-x)} ${f(cy-y)}Z`}
// Forma con contorno más gordo abajo a la derecha y sombra plana (sh)
export function P(d,fill,o={}){const {w=4,sh,dx=7,dy=7,ex=''}=o,i='p'+(n++)
 return `<path d="${d}" transform="translate(${f(w*.3)} ${f(w*.45)})" fill="${K}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round"/><path d="${d}" fill="${sh||fill}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round"/>${sh||ex?`<clipPath id="${i}"><path d="${d}"/></clipPath><g clip-path="url(#${i})">${sh?`<path d="${d}" transform="translate(${-dx} ${-dy})" fill="${fill}"/>`:''}${ex}</g><path d="${d}" fill="none" stroke="${K}" stroke-width="${w*.75}" stroke-linejoin="round"/>`:''}`}
// Trazo que nace y muere fino
export const T=(x1,y1,cx,cy,x2,y2,w=5,c=K)=>{const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,a=-dy/l*w,b=dx/l*w;return `<path d="M${x1} ${y1}Q${f(cx-a)} ${f(cy-b)} ${x2} ${y2}Q${f(cx+a)} ${f(cy+b)} ${x1} ${y1}Z" fill="${c}" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`}
export const F=(d,c,x='')=>`<path d="${d}" fill="${c}" ${x}/>`
export const L=(d,w=4,c=K)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
// Ojo: blanco, pupila alta con brillo, párpado (lid 0..1 de alto, li inclinación)
export function ojo(cx,cy,rx,ry,o={}){const {px=0,py=0,pr=.42,ph=.52,lid=0,lc='#fff',li=0,r=0,iris,w=3.6,pie}=o,i='o'+(n++),e=El(cx,cy,rx,ry,r),X=cx+px*rx,Y=cy+py*ry
 return `${F(e,K,`stroke="${K}" stroke-width="${w}" transform="translate(.8 1.2)"`)}${F(e,'#fff')}<clipPath id="${i}"><path d="${e}"/></clipPath><g clip-path="url(#${i})">${iris?F(El(X,Y,rx*pr*1.5,ry*ph*1.25),iris,`stroke="${K}" stroke-width="2"`):''}${F(El(X,Y,rx*pr,ry*ph),K)}${pie?`<path d="M${X} ${Y}L${X+rx*1.2} ${Y-ry*.9}V${Y-ry*.05}Z" fill="#fff"/>`:`${F(El(X-rx*pr*.3,Y-ry*ph*.4,rx*pr*.42,ry*ph*.32),'#fff')}${F(El(X+rx*pr*.35,Y+ry*ph*.45,rx*pr*.2,ry*ph*.15),'#fff')}`}${lid?`<g transform="rotate(${li} ${cx} ${cy})"><rect x="${cx-rx*2}" y="${cy-ry*2}" width="${rx*4}" height="${ry+ry*2*lid}" fill="${lc}"/><path d="M${cx-rx*2} ${cy-ry+ry*2*lid}H${cx+rx*2}" stroke="${K}" stroke-width="${w*1.1}"/></g>`:''}</g>${L(e,w)}`}
// Tentáculos, cuellos y brazos: tubo con contorno
export const tubo=(d,w,c,o=4)=>L(d,w+o*2)+L(d,w,c)
export const corona=(x,y,s=1,r=0,g='#ff4d6a',c='#ffcf2e',c2='#e39a0c')=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${P('M-30 12L-38 -20L-17 -4L0 -30L17 -4L38 -20L30 12Q0 22 -30 12Z',c,{w:4.4,sh:c2,dx:6,dy:3})}${[[-38,-21],[0,-32],[38,-21]].map(([a,b])=>P(El(a,b,5,5),'#fff',{w:3.4})).join('')}${P(El(0,5,6,5.5),g,{w:3})}${P(El(-17,3,3.6,3.6),'#fff',{w:2.6})}${P(El(17,3,3.6,3.6),'#fff',{w:2.6})}</g>`
export const pluma=(x,y,s,r,c,sh)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${P('M0 0C-16 -14 -22 -40 -6 -66C0 -60 2 -58 4 -52C8 -56 10 -58 14 -60C22 -40 18 -14 0 0Z',c,{w:4,sh})}${T(0,2,-4,-26,0,-48,2.5)}</g>`
