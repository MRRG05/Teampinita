import { PerspectiveCamera, Scene } from 'three'
export function arteria(K) { return { dur: 2, esc: new Scene(), cam: new PerspectiveCamera(60, K.W / K.H, 0.1, 100), update(dt, t) { if (t > 0.5) this.done = true } } }
