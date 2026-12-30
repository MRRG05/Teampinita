import './juegosAnuncio.css'

// Dibujo del anuncio de los tres juegos del 28-dic: cada ficha lleva a su juego
const SUDOKU = [5, 0, 7, 0, 1, 0, 9, 0, 3]
export default function JuegosAnuncio({ onIr }) {
  return (
    <div className="ja">
      <button onClick={() => onIr({ dosmil: true })}><i className="ja-2048"><u>2</u><u>0</u><u>4</u><u>8</u></i><b>2048</b><small>Salón</small></button>
      <button onClick={() => onIr({ sudoku: true })}><i className="ja-sudoku">{SUDOKU.map((n, i) => <u key={i}>{n || ''}</u>)}</i><b>Sudokupiña</b><small>Salón</small></button>
      <button onClick={() => onIr({ sala: 'ajedrez' })}><i className="ja-ajedrez"><u /><u /><u /><u /><span>♞{'\uFE0E'}</span></i><b>Ajedrez</b><small>Casino</small></button>
    </div>
  )
}
