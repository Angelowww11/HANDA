import { useState } from 'react';
import { ArrowLeft, ArrowRight, Search, Plus } from 'lucide-react';
import { catalog, finishes, hasFabric, hasChairs, itemMaterials, sources } from '../domain/catalog';
import { money } from '../domain/engine';
import { demoStock } from '../domain/planning';
import { retrieveRequest } from '../services/assistant';
import type { Placement } from '../domain/types';
import { FurniturePreview } from './FurniturePreview';
import { ChairColorControls, type ChairStyle } from './ChairColorControls';
import { slideChange } from '../services/motion';
import { tableLimit } from '../domain/tableLimits';

type Props = {
  initialItem?: string;
  initialFinish?: Placement['finish'];
  initialQuery?: string;
  palette?: string[];
  onAdd: (
    id: string,
    quantity: number,
    finish: Placement['finish'],
    chairs?: ChairStyle,
  ) => string | undefined;
};
export function CatalogKiosk({
  initialItem,
  initialFinish,
  initialQuery = '',
  palette,
  onAdd,
}: Props) {
  const [chairStyle, setChairStyle] = useState<ChairStyle>({});
  const [category, setCategory] = useState('All'),
    [query, setQuery] = useState(initialQuery),
    [chosen, setChosen] = useState(initialItem),
    [qty, setQty] = useState(1),
    [finish, setFinish] = useState<NonNullable<Placement['finish']>>(initialFinish ?? 'Ivory'),
    [error, setError] = useState('');
  const item = catalog.find((i) => i.id === chosen);
  const visible = (query.trim() ? retrieveRequest(query).items : catalog).filter(
    (i) => category === 'All' || i.category === category,
  );
  if (item)
    return (
      <div className="catalog-content product-sheet">
        <button type="button"
          className="text-button"
          onClick={() => {
            void slideChange(
              () => {
                setChosen(undefined);
                setError('');
              },
              { target: '.catalog-content', effect: 'swap', direction: 'back' },
            );
          }}
        >
          <ArrowLeft size={15} /> All items
        </button>
        <div className="product-detail">
          <div className="product-plate">
            <FurniturePreview itemId={item.id} finish={finish} {...chairStyle} />
            <small>Plan view · {item.category}</small>
          </div>
          <div>
            <span className="eyebrow">{item.category}</span>
            <h3>{item.name}</h3>
            <p>{item.description}</p>
            <p>
              <strong>{money(item.price)}</strong> per {item.seats > 1 ? 'set' : 'unit'}
            </p>
            <p>{item.specs}</p>
            <small>
              Floor space {item.width.toFixed(2)} × {item.height.toFixed(2)} m.{' '}
              {item.seats > 1 ? 'Includes chair positions.' : ''}
            </small>
          </div>
        </div>
        <div className="product-options">
          {hasFabric(item.id) && (
            <fieldset>
              <legend>Fabric finish</legend>
              <div className="swatches">
                {Object.entries(finishes).map(([name, color]) => (
                  <button type="button"
                    key={name}
                    aria-pressed={finish === name}
                    onClick={() => setFinish(name as typeof finish)}
                  >
                    <i style={{ background: color }} />
                    {name}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <label>
            Quantity
            <input
              type="number"
              min="1"
              max="50"
              value={qty || ''}
              onChange={(e) => setQty(Number(e.target.value))}
            />
          </label>
        </div>
        {hasChairs(item.id) && (
          <ChairColorControls
            value={chairStyle}
            palette={palette}
            onChange={(patch) => setChairStyle((s) => ({ ...s, ...patch }))}
          />
        )}
        <details>
          <summary>Materials and measurements</summary>
          <ul>
            {itemMaterials({
              id: 'preview',
              itemId: item.id,
              x: 0,
              y: 0,
              rotation: 0,
              finish,
              chairCount: tableLimit(item.id)?.default,
              ...chairStyle,
            }).map(([name, n]) => (
              <li key={name}>
                {n * (qty || 1)} × {name}
              </li>
            ))}
          </ul>
          <p>
            {item.refs.length
              ? 'Reference products guide these dimensions.'
              : 'These dimensions describe a sample kit.'}{' '}
            The owner measures the actual stock.
          </p>
          {item.refs.map((k) => (
            <a key={k} href={sources[k].url} target="_blank" rel="noreferrer">
              {sources[k].name} ↗{' '}
            </a>
          ))}
        </details>
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
        <div className="kiosk-action">
          <small>{demoStock[item.id]} in sample inventory</small>
          <button type="button"
            className="button primary"
            disabled={!Number.isInteger(qty) || qty < 1 || qty > 50}
            onClick={() => {
              const message = onAdd(
                item.id,
                qty,
                hasFabric(item.id) ? finish : undefined,
                hasChairs(item.id) ? chairStyle : undefined,
              );
              if (message) setError(message);
            }}
          >
            <Plus size={16} />
            Add to floor plan · {money(item.price * qty)}
          </button>
        </div>
      </div>
    );
  return (
    <div className="catalog-content kiosk">
      <label className="kiosk-search">
        <Search size={18} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find tables, fabric, curtains or stages"
          aria-label="Search the item catalog"
        />
      </label>
      <div className="category-tabs" aria-label="Item categories">
        {['All', ...new Set(catalog.map((i) => i.category))].map((c) => (
          <button type="button"
            key={c}
            aria-pressed={category === c}
            onClick={() => {
              if (c !== category)
                void slideChange(() => setCategory(c), {
                  target: '.product-grid',
                  effect: 'swap',
                });
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="product-grid">
        {visible.map((i) => (
          <button type="button"
            className="product-card"
            key={i.id}
            onClick={() => {
              void slideChange(
                () => {
                  setChosen(i.id);
                  setQty(1);
                  setFinish('Ivory');
                  setChairStyle({});
                },
                { target: '.catalog-content', effect: 'swap' },
              );
            }}
          >
            <div className="product-plate">
              <FurniturePreview itemId={i.id} />
            </div>
            <strong>{i.name}</strong>
            <small>
              {i.seats ? i.seats + ' seat' + (i.seats > 1 ? 's' : '') : i.category} ·{' '}
              {money(i.price)}
            </small>
            <ArrowRight size={15} />
          </button>
        ))}
      </div>
      {!visible.length && <p>No items match this search. Try another word or choose All.</p>}
    </div>
  );
}
