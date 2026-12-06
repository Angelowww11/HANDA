import { chairPresets } from '../domain/catalog';
import type { Placement } from '../domain/types';
import { ColorInput } from './ColorPaletteEditor';

export type ChairStyle = Pick<Placement, 'chairColor' | 'cushionColor'>;
export function ChairColorControls({
  value,
  onChange,
  palette = [],
}: {
  value: ChairStyle;
  onChange: (patch: ChairStyle) => void;
  palette?: string[];
}) {
  return (
    <fieldset className="chair-colors">
      <legend>Chair colors</legend>
      <p>
        Style the frame and cushion separately. Dining sets apply these colors to every included
        chair.
      </p>
      <div className="chair-presets" aria-label="Chair color presets">
        {chairPresets.map((preset) => (
          <button
            type="button"
            key={preset.name}
            aria-pressed={
              (value.chairColor ?? chairPresets[0].frame) === preset.frame &&
              (value.cushionColor ?? chairPresets[0].cushion) === preset.cushion
            }
            onClick={() => onChange({ chairColor: preset.frame, cushionColor: preset.cushion })}
          >
            <i style={{ backgroundColor: preset.frame }} />
            <span>{preset.name} chairs</span>
          </button>
        ))}
      </div>
      <div className="chair-color-inputs">
        <div>
          <span>Frame</span>
          <ColorInput
            label="Chair frame color"
            value={value.chairColor ?? chairPresets[0].frame}
            onChange={(chairColor) => onChange({ chairColor })}
          />
        </div>
        <div>
          <span>Cushion</span>
          <ColorInput
            label="Chair cushion color"
            value={value.cushionColor ?? chairPresets[0].cushion}
            onChange={(cushionColor) => onChange({ cushionColor })}
          />
        </div>
      </div>
      {palette.length > 0 && (
        <div className="chair-theme-colors">
          <span>Use an event color for the chair frame</span>
          {palette.map((color, i) => (
            <button
              type="button"
              key={i}
              title={color}
              aria-label={`Use ${color} for chair frame`}
              style={{ backgroundColor: color }}
              onClick={() => onChange({ chairColor: color })}
            />
          ))}
        </div>
      )}
      <small>The owner checks color availability before confirming the setup.</small>
    </fieldset>
  );
}
