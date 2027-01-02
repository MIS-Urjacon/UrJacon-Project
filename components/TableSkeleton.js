// Loading rows of every data table: one block per column, enough rows to fill the screen, shaped like real data
// (text lines of different lengths, a second quieter line, a pill now and then). The real header stays above it.
// Render inside <tbody>; `cols` = the number of columns of the table. Phones use MobileCardSkeleton instead.

const WIDTHS = ["w-28", "w-20", "w-32", "w-16", "w-24", "w-36"];

export default function TableSkeleton({ cols, rows = 15 }) {
  return Array.from({ length: rows }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {Array.from({ length: cols }, (_, col) => {
        const width = WIDTHS[(row * 5 + col * 3) % WIDTHS.length];
        const pill = col % 6 === 4;
        const twoLines = col % 6 === 1;
        return (
          <td key={col} className="h-12 border-b border-slate-100 px-4">
            <div className={`skeleton ${width} ${pill ? "h-5 rounded-full!" : "h-3"}`} />
            {twoLines && <div className="skeleton mt-1.5 h-2.5 w-14" />}
          </td>
        );
      })}
    </tr>
  ));
}
