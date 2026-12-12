import Image from "next/image";
import Link from "next/link";
import { RESUME } from "../content";
import styles from "../portfolio.module.css";

export function Arrow() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 16 16 4M5 4h11v11" /></svg>;
}

export default function SiteHeader({ current }: { current?: "work" | "home" }) {
  return (
    <header className={styles.header}>
      <Link className={styles.brand} href={current === "home" ? "#top" : "/"}>
        <Image src="/favicon.svg" width={35} height={30} alt="" />
        Aaditya Desai
      </Link>
      <nav aria-label="Main">
        <Link href="/#work" aria-current={current === "work" ? "page" : undefined}>Work</Link>
        <Link href="/#experience">Experience</Link>
        <Link href="/#about">About</Link>
        <Link href="/#contact">Contact</Link>
      </nav>
      <a className={styles.resume} href={RESUME}>Résumé <Arrow /></a>
    </header>
  );
}
