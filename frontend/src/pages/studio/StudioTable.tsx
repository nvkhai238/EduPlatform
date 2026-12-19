import type { ReactNode } from "react";

export default function StudioTable({ title, columns, children }: { title: string; columns: string[]; children: ReactNode }) {
  return (
    <div className="card relative max-w-full overflow-x-auto !p-0" role="region" aria-label={title} tabIndex={0}>
      <table className="w-full min-w-[40rem] text-left text-sm leading-snug tabular-nums lining-nums">
        <caption className="sr-only">{title}</caption>
        <thead className="border-b border-paper-300 bg-paper-100 text-ink-600">
          <tr>
            {columns.map((column) => (
              <th scope="col" key={column} className="px-4 py-3 font-semibold tracking-wide [font-variant-caps:all-small-caps]">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-paper-300 [&>tr:hover]:bg-paper-100">{children}</tbody>
      </table>
    </div>
  );
}
