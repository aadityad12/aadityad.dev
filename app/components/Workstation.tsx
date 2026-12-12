"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "../portfolio.module.css";

const screens = ["heart", "smile", "code"];

export default function Workstation() {
  const [screen, setScreen] = useState(0);
  return (
    <button className={styles.machine} type="button" aria-label={`Pixel computer displaying ${screens[screen]}. Change screen`}
      onClick={() => setScreen(current => (current + 1) % screens.length)}>
      <Image src="/workstation.png" width={230} height={174} alt="" loading="eager" />
      <Image key={screen} src={`/${screens[screen]}.png`} width={230} height={174} alt="" loading="eager" />
    </button>
  );
}
