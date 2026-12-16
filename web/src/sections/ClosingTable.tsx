/** The closing invitation uses the same top-view language as the planner. */
export function ClosingTable() {
  return (
    <svg className="closing-table" viewBox="0 0 260 200" fill="none" aria-hidden="true">
      <g data-table-part>
        <circle cx="130" cy="100" r="68" fill="#f4f1e8" />
        <circle cx="130" cy="100" r="52" stroke="#9aa57e" />
        <circle cx="130" cy="100" r="44" stroke="#9aa57e" />
      </g>
      <g data-table-part stroke="#c9a46a" strokeWidth="2" strokeLinecap="round">
        <path d="M33 54V151M25 54V78Q33 91 41 78V54M33 54V82M219 54V151M219 54Q232 78 219 100" />
      </g>
      <g data-table-part stroke="#9aa57e" strokeWidth="1.5">
        <path d="M222 15C205 14 207 44 221 44C235 44 238 14 222 15ZM221 44V66M212 66H230" />
      </g>
      <path data-draw-rule d="M60 190H200" stroke="#9aa57e" />
    </svg>
  );
}
