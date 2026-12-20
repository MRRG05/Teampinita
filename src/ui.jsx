import { useEffect, useState } from 'react'

let push = null
export function ask(text, { ok = 'Sí', cancel = 'Cancelar' } = {}) {
  return new Promise(res => push ? push({ text, ok, cancel, res }) : res(window.confirm(text)))
}
export function notify(text) { return new Promise(res => push ? push({ text, ok: 'Vale', res }) : (alert(text), res(true))) }

export function DialogHost() {
  const [d, setD] = useState(null)
  useEffect(() => { push = setD; return () => { push = null } }, [])
  if (!d) return null
  const close = (v) => { setD(null); d.res(v) }
  return (
    <div className="modal-bg">
      <div className="modal">
        <p>{d.text}</p>
        <div className="row center">
          {d.cancel && <button className="btn" onClick={() => close(false)}>{d.cancel}</button>}
          <button className="btn primary" onClick={() => close(true)}>{d.ok}</button>
        </div>
      </div>
    </div>
  )
}
