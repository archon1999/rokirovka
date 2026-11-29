import type { ReactNode } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router";
import {
  Box, Button, Pagination, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import { useSession } from "../../app/Session";
import { uzbekDate } from "../../shared/date";
import { Icon } from "../../shared/Icon";
import { authLink } from "../../shared/navigation";
import { Empty, ErrorMessage, PageIntro } from "../../shared/ui";
import { useResource } from "../../shared/useResource";
import { visitorGrid, VisitorSkeleton } from "./VisitorSkeleton";
import { FairPlayPanel } from "./FairPlayPanel";

interface VisitorReport {
  guest_count: number;
  new_guests: number;
  guest_page: number;
  guest_pages: number;
  audiences: { label: string; sessions: number; views: number }[];
  daily: { day: string; anonymous: number; guest: number; views: number }[];
  breakdowns: {
    title: string;
    metric: string;
    rows: { label: string; anonymous: number; guest: number }[];
  }[];
  guest_profiles: {
    id: number;
    name: string;
    created_at: string;
    last_seen: string | null;
    page_views: number;
    games: number;
    lessons: number;
    attempts: number;
    solved: number;
  }[];
}

const count = new Intl.NumberFormat("uz-Latn-UZ");
const localDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tashkent" });
const time = new Intl.DateTimeFormat("uz-Latn-UZ", {
  timeStyle: "short", timeZone: "Asia/Tashkent",
});

function Metric({ title, value, detail, icon }: {
  title: string;
  value: number;
  detail: string;
  icon: string;
}) {
  return (
    <Paper sx={{ p: { xs: 2, md: 3 }, minHeight: 134 }}>
      <Stack direction="row" alignItems="center" gap={1} sx={{ color: "text.secondary" }}>
        <Box sx={{ display: "flex", color: "primary.main" }}><Icon name={icon} size={19} /></Box>
        <Typography component="h2" variant="body2">{title}</Typography>
      </Stack>
      <Typography sx={{ mt: 1, fontSize: "2rem", fontWeight: 650, fontVariantNumeric: "tabular-nums" }}>
        {count.format(value)}
      </Typography>
      <Typography variant="body2" color="text.secondary">{detail}</Typography>
    </Paper>
  );
}

function ReportTable({ label, columns, children, maxHeight }: {
  label: string;
  columns: string[];
  children: ReactNode;
  maxHeight?: number;
}) {
  return (
    <TableContainer component={Paper} sx={{ maxHeight }} tabIndex={0} role="region" aria-label={label}>
      <Table size="small" stickyHeader={!!maxHeight} aria-label={label} sx={{ whiteSpace: "nowrap" }}>
        <TableHead>
          <TableRow>
            {columns.map((column, index) => (
              <TableCell key={column} scope="col" align={index === 0 ? "left" : "right"}>
                {column}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>{children}</TableBody>
      </Table>
    </TableContainer>
  );
}

export default function VisitorsPage() {
  const { user, loading: sessionLoading, error: sessionError, refresh } = useSession();
  const [params, setParams] = useSearchParams();
  const { pathname, search } = useLocation();
  const requestedDays = Number(params.get("days"));
  const days = requestedDays === 30 || requestedDays === 90 ? requestedDays : 7;
  const requestedPage = Number(params.get("page"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const { data, loading, error, reload } = useResource<VisitorReport>(
    user?.can_access_admin ? `/admin/visitors/?days=${days}&page=${page}` : null,
  );
  if (sessionLoading) return <VisitorSkeleton />;
  if (sessionError) return <Button onClick={() => void refresh().catch(() => {})}>Sessiyani qayta tekshirish</Button>;
  if (!user || user.is_guest) return <Navigate to={authLink("login", pathname + search)} replace />;
  if (!user.can_access_admin) {
    return <Empty title="Kirish cheklangan" text="Bu sahifa uchun superuser huquqi kerak." to="/" action="Bosh sahifa" />;
  }

  return (
    <>
      <PageIntro
        eyebrow="Boshqaruv"
        title="Mehmonlar va tashriflar"
        description="Mehmon profillari va akkauntsiz tashriflar statistikasi."
      />
      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ xs: "flex-start", sm: "center" }}
        justifyContent="space-between"
        gap={1.5}
        sx={{ mb: 2 }}
      >
        <ToggleButtonGroup
          size="small"
          exclusive
          value={days}
          aria-label="Statistika davri"
          onChange={(_, value: number | null) => {
            if (value !== null) setParams({ days: String(value), page: String(page) }, { replace: true });
          }}
        >
          {[7, 30, 90].map((period) => <ToggleButton key={period} value={period}>{period} kun</ToggleButton>)}
        </ToggleButtonGroup>
        <Typography color="text.secondary" variant="body2">
          Tashriflar brauzer sessiyalari bo‘yicha hisoblanadi.
        </Typography>
      </Stack>
      {loading && <VisitorSkeleton intro={false} />}
      <ErrorMessage message={error} onRetry={reload} />
      {data && (
        <Stack gap={4}>
          <Box sx={visitorGrid}>
            {data.audiences.map((audience, index) => (
              <Metric key={audience.label} title={audience.label} value={audience.sessions}
                detail={`tashrif · ${count.format(audience.views)} sahifa ko‘rildi`}
                icon={index === 0 ? "Globe" : "UserRound"} />
            ))}
            <Metric title="Jami mehmon profillari" value={data.guest_count}
              detail={`Davr ichida ${count.format(data.new_guests)} ta yangi profil`} icon="Users" />
          </Box>
          <FairPlayPanel />
          <section aria-labelledby="visitor-daily">
            <Typography variant="h2" id="visitor-daily" sx={{ mb: 1.5 }}>Kunlik faollik</Typography>
            <ReportTable label="Kunlik faollik" columns={["Sana", "Akkauntsiz tashrif", "Mehmon tashrifi", "Sahifa ko‘rishlari"]} maxHeight={340}>
              {[...data.daily].reverse().map((row) => (
                <TableRow key={row.day}>
                  <TableCell component="th" scope="row">{uzbekDate(row.day)}</TableCell>
                  <TableCell align="right">{count.format(row.anonymous)}</TableCell>
                  <TableCell align="right">{count.format(row.guest)}</TableCell>
                  <TableCell align="right">{count.format(row.views)}</TableCell>
                </TableRow>
              ))}
            </ReportTable>
          </section>
          <section aria-labelledby="visitor-profiles">
            <Typography variant="h2" id="visitor-profiles" sx={{ mb: 1.5 }}>Mehmon profillari</Typography>
            <ReportTable label="Mehmon profillari" columns={["Profil", "Yaratilgan", "Oxirgi tashrif", "Ko‘rishlar", "Partiyalar", "Darslar", "Yechilgan / urinish"]}>
              {data.guest_profiles.map((guest) => (
                <TableRow key={guest.id}>
                  <TableCell component="th" scope="row">{guest.name}</TableCell>
                  <TableCell align="right">{uzbekDate(localDay.format(new Date(guest.created_at)))}</TableCell>
                  <TableCell align="right">
                    {guest.last_seen
                      ? `${uzbekDate(localDay.format(new Date(guest.last_seen)))} · ${time.format(new Date(guest.last_seen))}`
                      : "—"}
                  </TableCell>
                  <TableCell align="right">{count.format(guest.page_views)}</TableCell>
                  <TableCell align="right">{count.format(guest.games)}</TableCell>
                  <TableCell align="right">{count.format(guest.lessons)}</TableCell>
                  <TableCell align="right">{count.format(guest.solved)} / {count.format(guest.attempts)}</TableCell>
                </TableRow>
              ))}
              {!data.guest_profiles.length && (
                <TableRow><TableCell colSpan={7}>Mehmon profillari hali yo‘q.</TableCell></TableRow>
              )}
            </ReportTable>
            {data.guest_pages > 1 && (
              <Pagination
                size="small"
                count={data.guest_pages}
                page={data.guest_page}
                onChange={(_, value) => setParams({ days: String(days), page: String(value) }, { replace: true })}
                aria-label="Mehmon profillari sahifalari"
                sx={{ mt: 1.5 }}
              />
            )}
          </section>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
            {data.breakdowns.map(({ title, metric, rows }) => (
              <section key={title} aria-label={title}>
                <Typography variant="h2" sx={{ mb: 1.5 }}>{title}</Typography>
                <ReportTable label={title} columns={[metric, "Akkauntsiz", "Mehmon"]}>
                  {rows.map((row) => (
                    <TableRow key={row.label}>
                      <TableCell component="th" scope="row" sx={{ whiteSpace: "normal" }}>{row.label}</TableCell>
                      <TableCell align="right">{count.format(row.anonymous)}</TableCell>
                      <TableCell align="right">{count.format(row.guest)}</TableCell>
                    </TableRow>
                  ))}
                  {!rows.length && (
                    <TableRow><TableCell colSpan={3}>Tanlangan davrda ma’lumot yo‘q.</TableCell></TableRow>
                  )}
                </ReportTable>
              </section>
            ))}
          </Box>
        </Stack>
      )}
    </>
  );
}
