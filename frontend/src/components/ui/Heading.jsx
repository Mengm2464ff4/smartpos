export function Heading({ title, subtitle, children }) {
  return <div className="page-heading">
    <div>
      <p className="eyebrow">SMARTPOS WORKSPACE</p>
      <h1>{title}</h1>
      <p className="muted">{subtitle}</p>
    </div>
    <div className="actions">{children}</div>
  </div>;
}
