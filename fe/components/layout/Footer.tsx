import { Brand } from "./Brand";

export function Footer() {
  return (
    <footer className="footer">
      <Brand />
      <span>© {new Date().getFullYear()} HalalTrip</span>
    </footer>
  );
}
