'use client'

// Editable list of two-field rows (a spot and its description, a question and
// its answer): edit, move up or down, remove, add. The caller owns the list.
type Row<A extends string, B extends string> = Record<A | B, string>

const fieldStyle: React.CSSProperties = {
  width: '100%', padding: '10px 12px', borderRadius: '11px',
  border: '1px solid rgb(224,226,232)', fontSize: '14px', fontFamily: 'inherit', background: 'white',
}
const miniBtn: React.CSSProperties = { height: '34px', padding: '0 10px', borderRadius: '9px', border: '1px solid rgb(228,230,236)', background: 'white', fontSize: '12px', fontWeight: 600, cursor: 'pointer', color: 'rgb(60,64,72)' }

export default function PairListEditor<A extends string, B extends string>({
  rows, first, second, firstLabel, secondLabel, addLabel, onChange,
}: {
  rows: Row<A, B>[]
  first: A
  second: B
  firstLabel: string
  secondLabel: string
  addLabel: string
  onChange: (rows: Row<A, B>[]) => void
}) {
  function edit(index: number, key: A | B, value: string) {
    onChange(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)))
  }

  function move(index: number, delta: number) {
    const target = index + delta
    if (target < 0 || target >= rows.length) return
    const next = [...rows]
    next[index] = rows[target]
    next[target] = rows[index]
    onChange(next)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {rows.map((row, i) => (
        <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', flexWrap: 'wrap', border: '1px solid rgb(236,238,242)', borderRadius: '14px', padding: '12px' }}>
          <div style={{ flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <input value={row[first]} onChange={(e) => edit(i, first, e.target.value)} aria-label={`${firstLabel} ${i + 1}`} placeholder={firstLabel} style={{ ...fieldStyle, fontWeight: 600 }} />
            <textarea value={row[second]} onChange={(e) => edit(i, second, e.target.value)} aria-label={`${secondLabel} ${i + 1}`} placeholder={secondLabel} rows={3} style={{ ...fieldStyle, resize: 'vertical' }} />
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Monter" className="min-w-[34px]" style={{ ...miniBtn, opacity: i === 0 ? 0.4 : 1 }}>↑</button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label="Descendre" className="min-w-[34px]" style={{ ...miniBtn, opacity: i === rows.length - 1 ? 0.4 : 1 }}>↓</button>
            <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))} style={{ ...miniBtn, color: 'rgb(190,40,40)' }}>Suppr.</button>
          </div>
        </div>
      ))}
      <div>
        <button type="button" onClick={() => onChange([...rows, { [first]: '', [second]: '' } as Row<A, B>])} style={{ padding: '11px 18px', borderRadius: '12px', border: '1.5px dashed rgb(200,204,212)', background: 'white', color: 'rgb(60,64,72)', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
          {addLabel}
        </button>
      </div>
    </div>
  )
}
