import { Check, Minus } from "@getpapillon/papicons";
import { useI18n } from "../i18n";

export default function Compare() {
  const { t } = useI18n();
  const c = t.desk.compare;
  const care = `${t.care.price} ${t.care.period}`;
  const cell = (x: string) =>
    x === "+" ? (
      <>
        <Check size={22} aria-hidden="true" />
        <span className="sr-only">{c.yes}</span>
      </>
    ) : x === "-" ? (
      <>
        <Minus size={22} aria-hidden="true" />
        <span className="sr-only">{c.no}</span>
      </>
    ) : (
      x.replace("{x}", care)
    );
  return (
    <section id="comparer" className="tone-base sec sec-first on-desk" aria-labelledby="comparer-heading">
      <div className="wrap">
        <h2 id="comparer-heading" className="sub-title">
          {c.title}
        </h2>
        <table className="compare">
          <thead>
            <tr>
              <td />
              {t.offers.items.map((o) => (
                <th key={o.name} scope="col">
                  {o.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {c.rows.map(([name, ...cells]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {cells.map((x, i) => (
                  <td key={i}>{cell(x)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
