import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';

export const isHexColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value);

export function ColorInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <div className="custom-color-input">
      <input
        type="color"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <input
        aria-label={`${label} hex code`}
        value={text}
        maxLength={7}
        pattern="#[0-9a-fA-F]{6}"
        title="Enter # and six color digits, such as #789083."
        spellCheck={false}
        required
        onChange={(e) => {
          setText(e.target.value);
          if (isHexColor(e.target.value)) onChange(e.target.value);
        }}
      />
    </div>
  );
}

export function ColorPaletteEditor({
  colors,
  onChange,
}: {
  colors: string[];
  onChange: (colors: string[]) => void;
}) {
  return (
    <fieldset className="custom-palette">
      <legend>Your own color palette</legend>
      <p>Choose up to six colors. Use the picker or enter a hex code.</p>
      <div className="custom-palette-colors">
        {colors.map((color, i) => (
          <div className="custom-palette-color" key={i}>
            <ColorInput
              label={`Palette color ${i + 1}`}
              value={color}
              onChange={(value) => onChange(colors.map((c, n) => (n === i ? value : c)))}
            />
            <button
              type="button"
              className="icon-button"
              aria-label={`Remove palette color ${i + 1}`}
              onClick={() => onChange(colors.filter((_, n) => n !== i))}
            >
              <X size={14} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="button small secondary"
          disabled={colors.length >= 6}
          onClick={() => onChange([...colors, '#789083'])}
        >
          <Plus size={15} /> Add a color
        </button>
      </div>
    </fieldset>
  );
}
