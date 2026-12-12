import { AWARDS, CERTS, EDUCATION, OPEN_SOURCE, OSS, SKILLS } from "../../content";
import PhoneFold from "./PhoneFold";

export default function Credentials() {
  return (
    <section id="education" className="section wrap">
      <div className="section-head"><h2>Education and recognition</h2></div>
      <div className="cred-grid">
        <div className="cred-block">
          <h3>Education</h3>
          <ul className="cred-list">
            {EDUCATION.map((entry) => (
              <li key={entry.school}>
                <strong>{entry.school}</strong>
                <p>{entry.degree}</p>
                <p className="cred-quiet">{entry.when}, {entry.note}</p>
                <details className="cred-more-d">
                  <summary>Courses</summary>
                  <p className="cred-quiet">{entry.courses}</p>
                </details>
              </li>
            ))}
          </ul>
          <h3 className="cred-sub">Certifications</h3>
          <PhoneFold moreLabel={`Show ${CERTS.length} certifications`} lessLabel="Hide certifications">
            <ul className="cred-list cred-certs pf-extra">{CERTS.map((cert) => <li key={cert}>{cert}</li>)}</ul>
          </PhoneFold>
        </div>
        <div className="cred-block">
          <h3>Recognition</h3>
          <PhoneFold moreLabel={`Show ${AWARDS.length - 3} more`} lessLabel="Show fewer">
            <ul className="cred-list">
              {AWARDS.map((award, i) => (
                <li key={award.t} className={i >= 3 ? "pf-extra" : undefined}>
                  <strong>{award.t}</strong><p className="cred-quiet">{award.d}</p>
                </li>
              ))}
            </ul>
          </PhoneFold>
        </div>
        <div className="cred-block">
          <h3>Open source</h3>
          <ul className="cred-list">
            {OPEN_SOURCE.map((entry) => <li key={entry.href}>
              <strong><a href={entry.href}>{entry.name}</a></strong><p className="cred-quiet">{entry.what}</p><p>{entry.pr}</p>
            </li>)}
          </ul>
          <a className="arrow-link cred-more" href={OSS}>All my contributions <span aria-hidden="true">→</span></a>
        </div>
      </div>
      <details className="cred-tools">
        <summary>
          <span className="cred-tools-h">Tools</span>
          <span className="cred-tools-peek">{SKILLS.slice(0, 4).flatMap((k) => k.items.slice(0, 2)).join(", ")} and more</span>
        </summary>
        <dl className="cred-tool-grid">
          {SKILLS.map((skill) => (
            <div className="cred-tool" key={skill.area}>
              <dt>{skill.area}</dt>
              <dd>{skill.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}
