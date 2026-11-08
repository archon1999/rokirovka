import { useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router";
import {
  Alert,
  Button,
  IconButton,
  InputAdornment,
  TextField,
} from "@mui/material";
import { Icon } from "../../shared/Icon";
import { post } from "../../shared/api";
import { authLink, safeReturnPath } from "../../shared/navigation";
import { useSession } from "../../app/Session";
import type { User } from "../../shared/types";
import { AuthLayout } from "./AuthLayout";
import { AuthFormSkeleton } from "./AuthSkeleton";

export default function AuthPage() {
  const { pathname } = useLocation();
  const register = pathname === "/register";
  const [params] = useSearchParams();
  const next = safeReturnPath(params.get("next"));
  const navigate = useNavigate();
  const { user, setUser, ensureUser, loading } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setError("");
    setPassword("");
    setVisible(false);
    document.title =
      (register ? "Akkaunt yaratish" : "Akkauntga kirish") + " — Rokirovka";
    window.scrollTo(0, 0);
  }, [register]);
  if (!loading && user && !user.is_guest) return <Navigate to={next} replace />;
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setError("");
    setBusy(true);
    try {
      const data = await post<{ user: User }>(
        register ? "/auth/register/" : "/auth/login/",
        { name, email, password },
      );
      setUser(data.user);
      navigate(next, { replace: true });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };
  const guest = async () => {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      await ensureUser();
      navigate(next, { replace: true });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };
  return (
    <AuthLayout>
      {loading ? (
        <AuthFormSkeleton register={register} />
      ) : (
        <div className="auth-form-card">
          <h1>{register ? "Akkaunt yaratish" : "Akkauntga kirish"}</h1>
          {user?.is_guest && register && (
            <Alert
              severity="success"
              icon={<Icon name="CheckCircle2" size={19} />}
            >
              Mehmon sifatida bajargan dars va mashqlaringiz saqlanadi.
            </Alert>
          )}
          <form
            onSubmit={submit}
            className="auth-form"
            aria-label={register ? "Ro‘yxatdan o‘tish" : "Akkauntga kirish"}
          >
            {register && (
              <TextField
                label="Ismingiz"
                autoComplete="name"
                autoFocus
                disabled={busy}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                inputProps={{ minLength: 2, maxLength: 80 }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Icon name="UserRound" size={18} />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            )}
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              inputProps={{ autoCapitalize: "none", spellCheck: false }}
              autoFocus={!register}
              disabled={busy}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Icon name="Mail" size={18} />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <TextField
              label="Parol"
              type={visible ? "text" : "password"}
              autoComplete={register ? "new-password" : "current-password"}
              required
              value={password}
              disabled={busy}
              onChange={(e) => setPassword(e.target.value)}
              inputProps={{ minLength: register ? 8 : 1 }}
              helperText={
                register
                  ? "Kamida 8 belgi. Harf va raqamlarni birlashtiring."
                  : undefined
              }
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Icon name="LockKeyhole" size={18} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        type="button"
                        disabled={busy}
                        aria-label={
                          visible ? "Parolni yashirish" : "Parolni ko‘rsatish"
                        }
                        onClick={() => setVisible((v) => !v)}
                        aria-pressed={visible}
                        edge="end"
                      >
                        <Icon name={visible ? "EyeOff" : "Eye"} size={18} />
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
            {error && (
              <Alert severity="error" role="alert">
                {error}
              </Alert>
            )}
            <Button
              variant="contained"
              size="large"
              type="submit"
              disabled={busy}
              fullWidth
            >
              {busy ? "Kutilmoqda…" : register ? "Akkaunt yaratish" : "Kirish"}
              <Icon name="ArrowRight" size={18} />
            </Button>
          </form>
          <p className="auth-switch">
            {register ? "Akkauntingiz bormi?" : "Akkauntingiz yo‘qmi?"}{" "}
            <Button
              component={Link}
              variant="text"
              disabled={busy}
              to={authLink(register ? "login" : "register", next)}
            >
              {register ? "Kirish" : "Ro‘yxatdan o‘tish"}
              <Icon name="ArrowUpRight" size={14} />
            </Button>
          </p>
          <div className="auth-divider">
            <span>yoki</span>
          </div>
          <Button fullWidth variant="outlined" onClick={guest} disabled={busy}>
            <Icon name="Compass" size={18} />
            Mehmon sifatida davom etish
          </Button>
        </div>
      )}
    </AuthLayout>
  );
}
