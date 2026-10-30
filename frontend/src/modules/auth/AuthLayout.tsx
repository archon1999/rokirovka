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
        <section className="auth-story" aria-label="Rokirovka bilan o‘rganish">
          <div className="auth-story-top">
            <span className="auth-edition">Rokirovka profili</span>
          </div>
          <h2>
            Darslar va natijalar
            <br />
            <span>profilingizda.</span>
          </h2>
          <p>
            Mehmon natijalari akkaunt yaratganda saqlanadi. Email orqali boshqa
            qurilmadan ham kirishingiz mumkin.
          </p>
          <ul className="auth-benefits">
            <li>
              <Icon name="GraduationCap" size={21} />
              <span>Tugallangan darslar va takrorlashlar</span>
            </li>
            <li>
              <Icon name="Bookmark" size={21} />
              <span>Saqlangan kitob va qo‘llanmalar</span>
            </li>
            <li>
              <Icon name="BarChart3" size={21} />
              <span>Masala natijalari va partiyalar tarixi</span>
            </li>
          </ul>
        </section>
        <section className="auth-form-section">{children}</section>
      </main>
      <footer className="auth-footer">
        <span>© {new Date().getFullYear()} Rokirovka</span>
        <Link to="/learn">
          Avval darslarni ko‘rish
          <Icon name="ArrowUpRight" size={14} />
        </Link>
      </footer>
    </div>
  );
}
