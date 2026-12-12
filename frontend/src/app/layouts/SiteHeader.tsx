import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import {
  Button,
  Drawer,
  IconButton,
  Menu,
  MenuItem,
  Tooltip,
  ButtonBase,
} from "@mui/material";
import { SkeletonLayout, SkBlock } from "../../shared/LoadingSkeleton";
import { Brand } from "../../shared/Brand";
import { WinterMenu } from "../../shared/WinterMenu";
import { ThemeButton } from "../../shared/ThemeButton";
import { Icon } from "../../shared/Icon";
import { authLink } from "../../shared/navigation";
import { post } from "../../shared/api";
import { useSession } from "../Session";
import { exploreNavigation, primaryNavigation, worldNavigation } from "../navigation";
import { useToast } from "../providers/Toast";

export function SiteHeader({ onSearch }: { onSearch: () => void }) {
  const { user, setUser, loading } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState(false);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; group: "world" | "more" } | null>(null);
  const [busy, setBusy] = useState(false);
  const notify = useToast();
  const next = location.pathname + location.search;
  useEffect(() => {
    setDrawer(false);
    setAnchor(null);
    setMenu(null);
  }, [location.key]);
  const logout = async () => {
    setBusy(true);
    try {
      await post("/auth/logout/");
      setUser(null);
      setAnchor(null);
      navigate("/");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Asosiy navigatsiya">
            {primaryNavigation.map((item) => (
              <NavLink to={item.to} key={item.to}>
                <Icon name={item.icon} size={17} />
                <span>{item.label}</span>
              </NavLink>
            ))}
            {([
              { group: "world", label: "Shaxmat olami", icon: "Globe", items: worldNavigation },
              { group: "more", label: "Yana", icon: "MoreHorizontal", items: exploreNavigation },
            ] as const).map(({ group, label, icon, items }) => {
              const expanded = menu?.group === group;
              const active = items.some(({ to }) => location.pathname === to || location.pathname.startsWith(to + "/"));
              return (
                <ButtonBase
                  key={group}
                  type="button"
                  className={`nav-more${active ? " active" : ""}`}
                  aria-label={group === "world" ? label : "Boshqa bo‘limlar"}
                  aria-haspopup="menu"
                  aria-expanded={expanded}
                  aria-controls={expanded ? "explore-menu" : undefined}
                  onClick={(event) => setMenu({ anchor: event.currentTarget, group })}
                >
                  <Icon name={icon} size={18} />
                  {label}
                  <Icon name="ChevronDown" size={13} />
                </ButtonBase>
              );
            })}
          </nav>
          <div className="header-actions">
            <Tooltip title="Qidirish · Ctrl K">
              <IconButton aria-label="Qidirish" onClick={onSearch}>
                <Icon name="Search" size={19} />
              </IconButton>
            </Tooltip>
            {location.pathname !== "/analysis" && <WinterMenu />}
            <ThemeButton className="header-theme-toggle" />
            <span className="header-action-separator" />
            {loading ? (
              <SkeletonLayout>
                <SkBlock
                  className="header-profile-skeleton"
                  sizeFromClass
                />
              </SkeletonLayout>
            ) : user ? (
              <Tooltip title="Profil">
                <Button
                  className="header-profile"
                  onClick={(e) => setAnchor(e.currentTarget)}
                  aria-label="Profil menyusi"
                  aria-haspopup="menu"
                  aria-expanded={!!anchor}
                >
                  <Icon name="UserRound" size={18} />
                  <span className="header-profile-name">
                    {user.is_guest ? "Mehmon" : user.name.split(" ")[0]}
                  </span>
                  <Icon name="ChevronDown" size={14} />
                </Button>
              </Tooltip>
            ) : (
              <Button
                component={Link}
                to={authLink("login", next)}
                variant="contained"
                className="header-login"
                aria-label="Kirish"
              >
                <Icon name="LogIn" size={17} />
                <span>Kirish</span>
              </Button>
            )}
            <IconButton
              className="mobile-menu-toggle"
              aria-label="Menyuni ochish"
              onClick={() => setDrawer(true)}
            >
              <Icon name="Menu" size={22} />
            </IconButton>
          </div>
        </div>
      </header>
      <Menu
        id="explore-menu"
        anchorEl={menu?.anchor}
        open={!!menu}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { className: "explore-menu" } }}
      >
        {(menu?.group === "world" ? worldNavigation : exploreNavigation).map((item) => (
          <MenuItem component={NavLink} to={item.to} key={item.to}>
            <Icon name={item.icon} size={19} />
            {item.label}
            <Icon name="ArrowUpRight" size={15} />
          </MenuItem>
        ))}
      </Menu>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { className: "profile-menu" } }}
      >
        <div className="profile-menu-heading">
          <strong>{user?.name}</strong>
          <span>{user?.is_guest ? "Mehmon profili" : user?.email}</span>
        </div>
        <MenuItem component={Link} to="/dashboard">
          <Icon name="BarChart3" size={18} />
          Mening mashg‘ulotim
        </MenuItem>
        {user?.can_access_admin && (
          <MenuItem component={Link} to="/admin/" onClick={() => setAnchor(null)}>
            <Icon name="ShieldCheck" size={18} />
            Mehmonlar va tashriflar
          </MenuItem>
        )}
        {user?.is_guest && (
          <MenuItem component={Link} to={authLink("register", next)}>
            <Icon name="UserPlus" size={18} />
            Akkaunt yaratish
          </MenuItem>
        )}
        <MenuItem component={Link} to="/library?tab=saved">
          <Icon name="Bookmark" size={18} />
          Saqlanganlar
        </MenuItem>
        <MenuItem onClick={logout} disabled={busy}>
          <Icon name="LogOut" size={18} />
          Profildan chiqish
        </MenuItem>
      </Menu>
      <Drawer
        anchor="right"
        open={drawer}
        onClose={() => setDrawer(false)}
        slotProps={{ paper: { className: "mobile-drawer-paper" } }}
      >
        <div className="mobile-menu">
          <div className="mobile-menu-heading">
            <Brand />
            <IconButton
              aria-label="Menyuni yopish"
              onClick={() => setDrawer(false)}
            >
              <Icon name="X" size={21} />
            </IconButton>
          </div>
          <span className="nav-section-label">Asosiy bo‘limlar</span>
          {primaryNavigation.map((item) => (
            <NavLink key={item.to} to={item.to}>
              <span className="mobile-nav-icon">
                <Icon name={item.icon} size={20} />
              </span>
              <span>
                <strong>{item.label}</strong>
                <small>{item.description}</small>
              </span>
              <Icon name="ChevronRight" size={16} />
            </NavLink>
          ))}
          <span className="nav-section-label">Shaxmat olami</span>
          <div className="mobile-explore">
            {worldNavigation.map((item) => (
              <NavLink key={item.to} to={item.to}>
                <Icon name={item.icon} size={18} />
                {item.label}
              </NavLink>
            ))}
          </div>
          <span className="nav-section-label">Boshqa bo‘limlar</span>
          <div className="mobile-explore">
            {exploreNavigation.map((item) => (
              <NavLink key={item.to} to={item.to}>
                <Icon name={item.icon} size={18} />
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="mobile-menu-appearance">
            <span>Ko‘rinish</span>
            <ThemeButton tooltip={false} />
          </div>
          <Button
            component={Link}
            to="/dashboard"
            variant="contained"
            fullWidth
          >
            <Icon name="BarChart3" size={18} />
            Mening mashg‘ulotim
          </Button>
        </div>
      </Drawer>
    </>
  );
}
