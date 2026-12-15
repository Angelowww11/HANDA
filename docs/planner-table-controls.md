# Table editing and numbering

The planner adds chair counts and unique table numbers. The right-click editor has its own scroll area inside the visible viewport.

## Customer behavior

1. Select a table with the right mouse button or a tap.
2. Edit the table number or chair count.
3. Press Enter or leave the field to apply the value.
4. Use Save layout to store the design in this browser.

Clicking Save also applies a valid pending field value before the editor closes. Invalid fields show their own message and invalid state.

Round tables allow zero to ten chairs. Banquet tables allow zero to eight chairs. These limits come from the current sample catalog.

Each table number ranges from 1 to 9999. New and duplicated tables receive the first available number. Customers can choose another unused number.

The canvas shows upright number badges. The placement list and exported design sheet also show the table numbers.

The sample set price stays the same. The owner confirms the final price. Reducing the chair count keeps the full table footprint reserved.

## Data and calculation boundaries

| Field or function       | Responsibility                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `Placement.chairCount`  | Stores the included chairs for one dining table. An omitted value uses the catalog default. |
| `Placement.tableNumber` | Stores the table’s unique number within its layout.                                         |
| `placementSeats`        | Supplies the shared effective chair count for seating, materials, drawing, and exports.     |
| `withTableNumbers`      | Adds stable display numbers to legacy tables without changing saved source snapshots.       |
| `nextTableNumber`       | Selects an unused number for a new table.                                                   |
| `addToPlan`             | Applies the saved chair count before shared stock validation.                               |
| Storage schema          | Rejects invalid counts, duplicate numbers, and numbers on other material types.             |
| Quote snapshot          | Retains the accepted chair counts and table numbers.                                        |
| Delivery comparison     | Reports chair-count and table-number differences.                                           |

Undo, redo, duplication, saving, and reload preserve chair counts and chair colors. A duplicate receives a new number.

The PDF uses the quotation’s saved design snapshot. Its diagram and placement schedule retain that version’s numbers and quantities.

## Future server implementation

Validate the table capacity and unique numbers on the server. Calculate stock from the actual included chair counts. Store the accepted design snapshot with its quotation version. Keep the existing owner approval and payment boundaries.

The existing future service adapters remain separate from these browser-local prototype controls.
