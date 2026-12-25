export default function PageHero({ title, lead }: { title: string; lead: string }) {
  return (
    <section className="tone-base phero" aria-labelledby="page-heading">
      <div className="wrap">
        <h1 id="page-heading" className="display phero-title">
          {title}
        </h1>
        <p className="phero-lead">{lead}</p>
      </div>
    </section>
  );
}
