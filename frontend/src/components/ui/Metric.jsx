export function Metric({ label, value, icon: Icon, detail }) {
  return <article className="panel metric">
    <div className="metric-top">
      <span>{label}</span>
      {Icon && <div className="metric-icon">
        <Icon size={20} />
      </div>}
    </div>
    <strong>{value}</strong>
    {detail && <small>{detail}</small>}
  </article>;
}
