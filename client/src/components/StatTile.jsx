/** A single headline number: label, value and an optional supporting line. */
export function StatTile({ label, value, sub }) {
  return (
    <div className="stat-tile">
      <p className="stat-tile__label">{label}</p>
      <p className="stat-tile__value">{value}</p>
      {sub && <p className="stat-tile__sub">{sub}</p>}
    </div>
  );
}
