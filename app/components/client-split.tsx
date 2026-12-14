"use client";

import { useAudience } from "@/lib/audience";
import { clients, type ClientId } from "@/lib/sample";

export function standInSentence(allowed: ClientId[]) {
  const names = allowed.filter((id) => clients[id].standIn).map((id) => clients[id].name);
  if (!names.length) return "Every listed client is included in the totals.";
  if (names.length === 1) return `${names[0]} is a stand-in, so that row is empty and it is not in the totals.`;
  return `${names.join(" and ")} are stand-ins, so those rows are empty and they are not in the totals.`;
}

export function ClientSplit({
  title,
  note,
  heads,
  rows,
}: {
  title: string;
  note: string;
  heads: string[];
  rows: { id: ClientId; name: string; standIn: boolean; values: string[] }[];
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
                <td>{row.name}{row.standIn ? " · Stand-in" : ""}</td>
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
