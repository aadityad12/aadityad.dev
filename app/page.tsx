import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EDUCATION, EMAIL, EXPERIENCE, GITHUB, LINKEDIN, NOTES, PORTFOLIO, RESUME } from "./content";
import Workstation from "./components/Workstation";
import SiteHeader, { Arrow } from "./components/SiteHeader";
import styles from "./portfolio.module.css";

const title = "Aaditya Desai · Computer Engineering @ SJSU";
const description = `${PORTFOLIO.introduction} ${PORTFOLIO.status}.`;
const image = { url: "/og/home.png", width: 1200, height: 630, alt: "Aaditya Desai, computer engineering at San José State: a JIT compiler, bare-metal firmware, on-device vision, tools for AI agents" };

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", siteName: "Aaditya Desai", type: "website", images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image.url] },
};

function Socials() {
  return <>
    <a href={GITHUB}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="currentColor"><path d="M12 .8a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.56v-2.14c-3.21.7-3.89-1.36-3.89-1.36-.52-1.34-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.26-1.28-5.26-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.51-1.47.11-3.06 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.77.12 3.06.74.81 1.18 1.84 1.18 3.1 0 4.43-2.7 5.4-5.27 5.69.42.36.78 1.06.78 2.14v3.16c0 .31.21.68.8.56A11.5 11.5 0 0 0 12 .8Z"/></svg>GitHub
    </a>
    <a href={LINKEDIN}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M2 0h16q2 0 2 2v16q0 2-2 2H2q-2 0-2-2V2Q0 0 2 0Zm1 7h3v10H3Zm1.5-5a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6ZM8 7v10h3v-5.5c0-2.8 3.3-2.9 3.3 0V17h3v-6c0-4.9-4.6-5-6.3-2.7V7Z"/></svg>LinkedIn
    </a>
  </>;
}

function Heading({ children }: { children: string }) {
  return <h2><svg aria-hidden="true" viewBox="0 0 15 15" fill="currentColor"><path d="M6 0h3v4h2V2h2v2h-2v2h4v3h-4v2h2v2h-2v-2H9v4H6v-4H4v2H2v-2h2V9H0V6h4V4H2V2h2v2h2z" /></svg>{children}</h2>;
}

export default function Home() {
  const others = NOTES.filter(note => !PORTFOLIO.projects.some(project => project.id === note.id))
    .sort((first, second) => first.order - second.order);
  return (
    <div className={styles.page} id="top">
      <SiteHeader current="home" />
      <main id="main">
        <section className={styles.hero}>
          <div>
            <p className={styles.status}>{PORTFOLIO.status}</p>
            <h1>Aaditya Desai<span>.</span></h1>
            <p className={styles.intro}>{PORTFOLIO.introduction}</p>
            <div className={styles.actions}>
              <a className={styles.primary} href={`mailto:${EMAIL}`}>
                <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m3 6 9 7 9-7"/></svg>
                Get in touch
              </a>
              <Socials />
            </div>
          </div>
          <Workstation />
        </section>
        <section className={styles.section} id="work">
          <div className={styles.workTitle}>
            <Heading>Selected work</Heading>
            <a href="#more-work">More projects <span aria-hidden="true">↓</span></a>
          </div>
          <div className={styles.cards}>
            {PORTFOLIO.projects.map(({ id, proof, summary }) => {
              const note = NOTES.find(project => project.id === id)!;
              return <Link href={`/work/${id}/`} key={id} className={styles.project}>
                <div className={styles.art}><Image src={`/${id}.png`} width={160} height={94} alt="" /></div>
                <h3>{note.title}<Arrow /></h3>
                <p>{summary}</p>
                <strong>{proof}</strong>
              </Link>;
            })}
          </div>
          <div id="more-work" className={styles.more}>
            <h3>More projects</h3>
            {others.map(note => <Link key={note.id} href={`/work/${note.id}/`}><b>{note.title}</b><span>{note.oneLiner}</span><Arrow /></Link>)}
          </div>
        </section>
        <section className={`${styles.section} ${styles.split}`} id="experience">
          <Heading>Experience</Heading>
          <div>{EXPERIENCE.map(job => <details key={job.org} className={styles.job}>
            <summary><span><b>{job.org}</b>{job.role}<small>{job.when}</small></span></summary>
            <ul>{job.points.map(point => <li key={point}>{point}</li>)}</ul>
            {job.link && <Link href={job.link.href}>Explore {job.link.label} <Arrow /></Link>}
          </details>)}</div>
        </section>
        <section className={`${styles.section} ${styles.split}`} id="about">
          <Heading>About me</Heading>
          <div className={styles.about}>
            <p>{PORTFOLIO.about}</p><p>{PORTFOLIO.lab} <Link href="/work/alta/">See Alta <Arrow /></Link></p>
            {EDUCATION.map(entry => <div key={entry.school}><b>{entry.school}</b>{entry.degree}<small>{entry.when} · {entry.note}</small></div>)}
          </div>
        </section>
        <section className={`${styles.section} ${styles.split}`} id="contact">
          <Heading>Get in touch</Heading>
          <div><a className={styles.email} href={`mailto:${EMAIL}`}>{EMAIL} <Arrow /></a><p>{PORTFOLIO.contact}</p></div>
        </section>
      </main>
      <footer className={styles.actions}><Socials /><a href={RESUME}>Résumé <Arrow /></a><a href="#top">Back to top ↑</a></footer>
    </div>
  );
}
