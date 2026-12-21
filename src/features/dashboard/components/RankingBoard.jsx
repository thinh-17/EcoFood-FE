import { useState } from "react";

import { initials, money, percent } from "../lib/businessInsights.js";

/** Decorative: the name beside it already labels the item. */
function RankingImage({ name, url, label = name.trim().charAt(0).toUpperCase() }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) return <span className="ranking-image" aria-hidden="true">{label}</span>;
  return <img className="ranking-image" src={url} alt="" loading="lazy" onError={() => setFailed(true)} />;
}

/** Rows arrive sorted by revenue: the first three get a card, the rest stay a table. */
export function RankingBoard({ title, nameHeader, rows, currency, withImage = false }) {
  const podium = rows.slice(0, 3);
  const rest = rows.slice(3);
  const top = Math.max(1, ...rows.map((row) => Number(row.revenue)));
  const total = rows.reduce((sum, row) => sum + Number(row.revenue), 0);
  const image = (row) => withImage && <RankingImage key={row.imageUrl} name={row.name} url={row.imageUrl} />;
  return <article className="insight-panel">
    <h2>{title}</h2>
    {!rows.length && <p>No sales in this period.</p>}
    <ol className="ranking-podium">
      {podium.map((row, index) => {
        const share = total > 0 ? (Number(row.revenue) / total) * 100 : 0;
        return <li key={row.id} className={`ranking-card ranking-card--${index + 1}${withImage ? " ranking-card--cover" : ""}`}>
          <div className="ranking-card__media">
            <RankingImage key={row.imageUrl} name={row.name} url={withImage ? row.imageUrl : null} label={withImage ? undefined : initials(row.name)} />
            <span className="ranking-card__rank">{index + 1}</span>
          </div>
          <div className="ranking-card__body">
            <span className="ranking-card__name">{row.name}</span>
            <strong className="ranking-card__revenue">{money(row.revenue, currency)}</strong>
            <div className="ranking-card__share">
              <span className="ranking-card__bar" aria-hidden="true"><span style={{ width: `${Math.max(0, share)}%` }} /></span>
              <span>{percent(share)} of total revenue</span>
            </div>
            <span className="ranking-card__gap">{index === 0 ? "Top revenue" : `${money(Number(rows[0].revenue) - Number(row.revenue), currency)} behind #1`}</span>
            <dl>
              <div><dt>Profit</dt><dd>{money(row.profit, currency)}</dd></div>
              <div><dt>Margin</dt><dd>{percent(row.marginPercent)}</dd></div>
              <div><dt>Quantity</dt><dd>{row.quantity}</dd></div>
              <div><dt>Invoices</dt><dd>{row.invoices}</dd></div>
            </dl>
          </div>
        </li>;
      })}
    </ol>
    {rest.length > 0 && <div className="business-table"><table className="ranking-table">
      <thead><tr><th>#</th><th>{nameHeader}</th><th>Quantity</th><th>Invoices</th><th>Revenue</th><th>Profit</th><th>Margin</th></tr></thead>
      <tbody>{rest.map((row, index) => <tr key={row.id}>
        <td>{index + 4}</td>
        <td><div className="ranking-name">{image(row)}<span>{row.name}<span className="insight-share" style={{ width: `${(Number(row.revenue) / top) * 100}%` }} /></span></div></td>
        <td>{row.quantity}</td><td>{row.invoices}</td><td>{money(row.revenue, currency)}</td><td>{money(row.profit, currency)}</td><td>{percent(row.marginPercent)}</td>
      </tr>)}</tbody>
    </table></div>}
  </article>;
}
