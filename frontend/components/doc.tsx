export function Doc({ title, sections }: { title: string; sections: [string, string][] }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="font-display text-4xl">{title}</h1>
      {sections.map(([h, t]) => <section key={h} className="mt-8"><h2 className="font-bold">{h}</h2><p className="mt-2 leading-relaxed text-muted">{t}</p></section>)}
    </article>
  );
}
