import type { ReactNode } from "react";
import { Link } from "react-router";
import { Brand } from "../../shared/Brand";
import { ThemeButton } from "../../shared/ThemeButton";
import { Icon } from "../../shared/Icon";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-page">
      <header className="auth-header">
        <Brand />
        <div>
          <Link className="auth-home-link" to="/">
            <Icon name="ArrowLeft" size={16} />
            Bosh sahifa
          </Link>
          <ThemeButton />
        </div>
      </header>
      <main className="auth-main" id="main">
        <section className="auth-form-section">{children}</section>
      </main>
      <footer className="auth-footer">
        <span>© {new Date().getFullYear()} Rokirovka</span>
        <Link to="/learn">
          Darslar
          <Icon name="ArrowUpRight" size={14} />
        </Link>
      </footer>
    </div>
  );
}
