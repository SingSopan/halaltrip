import Image from "next/image";
import Link from "next/link";
import logo from "@/public/brand/ruangtrip-logo.png";
import styles from "./Brand.module.css";

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Ruangtrip, ke beranda" scroll>
      <Image src={logo} alt="Ruangtrip.com — Your Trusted Journey" className={styles.logo} sizes="(max-width: 720px) 150px, 196px" />
    </Link>
  );
}
