import Link from "next/link";
import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import styles from "./about.module.css";

export const metadata: Metadata = {
  title: "About | STUArts",
  description: "Learn about STUArts and its mission to support student artists.",
};

export default function AboutPage() {
  return (
    <main className={styles.page}>
      <SiteHeader active="about" />
      <div className={styles.content}>
        <section className={styles.intro}>
          <p className={styles.eyebrow}>WHY STUARTS EXISTS</p>
          <h1>More room for <em>student artists.</em></h1>
          <p>
            STUArts is a project designed to help students share and sell their
            art, connect with people who value their work, and earn money while
            they&apos;re in school.
          </p>
          <Link className={styles.action} href="/discover">
            Explore artwork <span aria-hidden="true">↗</span>
          </Link>
        </section>

        <div className={styles.values}>
          <section>
            <p className={styles.eyebrow}>THE PEOPLE BEHIND THE WORK</p>
            <h2>Put artists first</h2>
            <p>
              Finding an audience can be difficult while balancing school and
              creative work. STUArts brings artwork, artist profiles, and
              commission requests together so students have another way to
              share their work and connect with potential customers.
            </p>
          </section>
          <section>
            <p className={styles.eyebrow}>MADE BY PEOPLE</p>
            <h2>Make space for human creativity</h2>
            <p>
              The goal is to spotlight human-made art and help reduce
              AI-generated artwork in the marketplace. The current prototype
              does not automatically detect AI-generated work or guarantee
              the origin of every submission.
            </p>
          </section>
        </div>

        <section className={styles.prototype}>
          <p className={styles.eyebrow}>ABOUT THE PROTOTYPE</p>
          <h2>A starting point, with room to grow</h2>
          <p>
            Explore published artwork, preview pieces in AR on supported phones,
            and submit commission requests. This prototype does not process
            payments or complete purchases; commission estimates are not final
            quotes, and AR availability varies by device.
          </p>
          <Link href="/commission">Learn about commissions <span aria-hidden="true">↗</span></Link>
        </section>
      </div>
      <SiteFooter />
    </main>
  );
}
