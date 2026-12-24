'use client'

// Alt text of a cover, the same in the three editors. The field grows with its text (four
// lines where the browser cannot do it), so all of it can be read, even on a phone. A line
// break has no meaning in an alt text. Disabled while a new picture is on its way, since
// that picture brings its own text.
export function CoverAltField({ value, placeholder, disabled, onChange }: {
  value: string
  placeholder?: string
  disabled?: boolean
  onChange: (value: string) => void
}) {
  return (
    <div style={{ marginTop: '12px' }}>
      <label style={{ display: 'block' }}>
        <span style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 600, color: 'rgb(80,84,92)' }}>Texte alt de la cover (SEO)</span>
        <textarea
          rows={4}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
          onPaste={(e) => {
            const text = e.clipboardData.getData('text')
            if (!text.includes('\n')) return
            e.preventDefault()
            // Typed into the field rather than set as its value, so that undo still works.
            document.execCommand('insertText', false, text.trimEnd().replace(/\s*\n\s*/g, ' '))
          }}
          onChange={(e) => onChange(e.target.value.replace(/\s*\n\s*/g, ' '))}
          style={{
            display: 'block', width: '100%', minHeight: '36px', padding: '8px 10px', borderRadius: '11px',
            border: '1px solid rgb(224,226,232)', fontSize: '12px', lineHeight: '18px', fontFamily: 'inherit',
            background: disabled ? 'rgb(244,245,248)' : 'white', color: disabled ? 'rgb(107,114,128)' : undefined,
            resize: 'none', fieldSizing: 'content',
          }}
        />
      </label>
      <p style={{ margin: '8px 0 0', fontSize: '12px', lineHeight: '17px', color: 'rgb(107,114,128)' }}>
        Google lit ce texte pour comprendre la photo. Décris en anglais ce qu’on y voit et ajoute les mots Paris et SabShots.
      </p>
    </div>
  )
}
