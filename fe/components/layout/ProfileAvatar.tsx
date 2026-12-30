import styles from "./ProfileAvatar.module.css";

export function ProfileAvatar({ name, large = false }: { name: string; large?: boolean }) {
  const parts = name.trim().split(/\s+/);
  const initials = (parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts)
    .map(part => Array.from(part)[0]).join("").toUpperCase();
  return <span className={large ? styles.portrait : styles.initials} aria-hidden="true">{initials}</span>;
}
