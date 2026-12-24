import { plannerHref } from "../runtime/routes";
import { guideChapters } from "../content/planningExamples";
import "../styles/worked-example-links.css";

export function WorkedGuidesPreview() {
  return (
    <section
      className="home-worked-guides"
      aria-labelledby="worked-guides-home-title"
    >
      <div>
        <p className="eyebrow">BEFORE YOU CHOOSE A NUMBER</p>
        <h2 id="worked-guides-home-title">See a plan worked through.</h2>
        <p>Real questions, invented examples, visible calculations.</p>
      </div>
      <div className="home-worked-grid">
        {guideChapters.slice(0, 3).map((chapter, i) => (
          <a key={chapter.id} href={plannerHref("guides") + "#" + chapter.id}>
            <span>0{i + 1}</span>
            <h3>{chapter.title}</h3>
            <p>{chapter.summary}</p>
            <strong>Read the worked example ↗</strong>
          </a>
        ))}
      </div>
      <a className="home-worked-all" href={plannerHref("guides")}>
        All five worked examples →
      </a>
    </section>
  );
}
