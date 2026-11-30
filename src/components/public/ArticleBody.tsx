import type { ArticleBlock } from "@/content/articles";

export function ArticleBody({ blocks }: { blocks: ArticleBlock[] }) {
  return (
    <div className="prose-mes">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h2":
            return <h2 key={i}>{b.text}</h2>;
          case "h3":
            return <h3 key={i}>{b.text}</h3>;
          case "ul":
            return (
              <ul key={i}>
                {b.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i}>
                {b.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
            );
          case "callout":
            return (
              <aside key={i} className="my-8 rounded-2xl border border-accent/30 bg-accent/[0.06] p-5 not-italic">
                <p className="mono text-[11px] uppercase tracking-[0.18em] text-brand">{b.title}</p>
                <p className="mt-2 text-[15.5px] leading-relaxed text-fg/90">{b.text}</p>
              </aside>
            );
          default:
            return <p key={i}>{b.text}</p>;
        }
      })}
    </div>
  );
}
