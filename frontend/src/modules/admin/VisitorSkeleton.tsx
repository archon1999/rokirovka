import { Box, Paper, Skeleton } from "@mui/material";
import { SkeletonLayout, SkIntro } from "../../shared/LoadingSkeleton";

export const visitorGrid = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(3, minmax(0, 1fr))" },
  gap: 2,
};

export function VisitorSkeleton({ intro = true }: { intro?: boolean }) {
  return (
    <SkeletonLayout>
      {intro && <SkIntro title="Mehmonlar va tashriflar" description="Mehmon profillari va akkauntsiz tashriflar statistikasi." />}
      <Box sx={visitorGrid}>
        {[0, 1, 2].map((card) => (
          <Paper key={card} sx={{ p: { xs: 2, md: 3 }, minHeight: 134 }}>
            <Skeleton width={132} />
            <Skeleton width={60} height={51} />
            <Skeleton width={116} />
          </Paper>
        ))}
      </Box>
      <Box sx={{ mt: 4 }}>
        <Skeleton width={196} height={36} />
        <Paper sx={{ mt: 1.5, p: 2 }}>
          {[0, 1, 2, 3, 4, 5, 6].map((row) => <Skeleton key={row} height={34} />)}
        </Paper>
      </Box>
    </SkeletonLayout>
  );
}
