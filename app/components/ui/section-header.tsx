export function SectionHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="ui-section">
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
    </header>
  );
}
