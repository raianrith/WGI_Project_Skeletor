"use client";

import { useAudience } from "@/lib/audience";
import { type ClientId } from "@/lib/sample";

export function ClientSplit({
  title,
  note,
  heads,
  rows,
}: {
  title: string;
  note: string;
  heads: string[];
  rows: { id: ClientId; name: string; values: string[] }[];
}) {
  const { setScope } = useAudience();
  return (
    <figure className="chart client-split">
      <figcaption>{title}</figcaption>
      <p className="chart-note">{note}</p>
      <div className="table-scroll">
        <table className="plain">
          <thead>
            <tr>
              <th>Client</th>
              {heads.map((head) => (
                <th key={head} className="num">{head}</th>
              ))}
              <th><span className="sr">Open</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.name}</td>
                {row.values.map((value, index) => (
                  <td key={heads[index] ?? index} className="num">{value}</td>
                ))}
                <td><button type="button" className="row-open" onClick={() => setScope(row.id)}>Open</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
