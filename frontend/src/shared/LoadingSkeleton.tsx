import type { ReactNode } from "react";
import { Button, Skeleton, Typography } from "@mui/material";

/** Keep the real layout classes around placeholders so responsive geometry stays shared. */
export function SkeletonLayout({ children }: { children: ReactNode }) {
  return (
    <div className="skeleton-layout" role="status" aria-busy="true">
      <span className="sr-only">Yuklanmoqda</span>
      <div className="skeleton-content" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

export function SkText({
  width = "100%",
  lines = 1,
  mobileLines = lines,
}: {
  width?: string | number;
  lines?: number;
  mobileLines?: number;
}) {
  return (
    <>
      {Array.from({ length: Math.max(lines, mobileLines) }, (_, i) => (
        <Skeleton
          key={i}
          component="span"
          className={
            "sk-text" +
            (i >= lines
              ? " sk-only-mobile"
              : i >= mobileLines
                ? " sk-only-desktop"
                : "")
          }
          animation="wave"
          width={i === lines - 1 ? width : "100%"}
        />
      ))}
    </>
  );
}

export function SkBlock({
  width = "100%",
  height = 44,
  circle = false,
  className = "",
  sizeFromClass = false,
}: {
  width?: string | number;
  height?: number | string;
  circle?: boolean;
  className?: string;
  sizeFromClass?: boolean;
}) {
  return (
    <Skeleton
      className={"sk-block " + className}
      animation="wave"
      variant={circle ? "circular" : "rounded"}
      width={sizeFromClass ? undefined : width}
      height={sizeFromClass ? undefined : height}
    />
  );
}

export function SkButton({ width = 160 }: { width?: string | number }) {
  return (
    <Button disabled className="sk-button" sx={{ width, maxWidth: "100%", padding: 0 }}>
      <SkBlock height={44} />
    </Button>
  );
}

export function SkField({ height = 46 }: { height?: number }) {
  return (
    <div className="sk-field" style={{ height }}>
      <SkText width="35%" />
      <SkBlock height={height} />
    </div>
  );
}

export function SkCopy({ children }: { children: string }) {
  return (
    <Skeleton
      component="span"
      variant="text"
      className="sk-copy"
      width="100%"
      animation="wave"
    >
      <span>{children}</span>
    </Skeleton>
  );
}

export function SkIntro({
  action = false,
  title,
  description,
  titleLines = 1,
  descriptionLines = 1,
  mobileDescriptionLines = descriptionLines,
}: {
  action?: boolean | ReactNode;
  title?: string;
  description?: string;
  titleLines?: number;
  descriptionLines?: number;
  mobileDescriptionLines?: number;
}) {
  return (
    <div className="page-intro">
      <div>
        <Typography variant="h1">
          {title ? (
            <SkCopy>{title}</SkCopy>
          ) : (
            <SkText width="75%" lines={titleLines} />
          )}
        </Typography>
        {description !== "" && descriptionLines > 0 && <Typography component="p">
          {description ? (
            <SkCopy>{description}</SkCopy>
          ) : (
            <SkText
              width="86%"
              lines={descriptionLines}
              mobileLines={mobileDescriptionLines}
            />
          )}
        </Typography>}
      </div>
      {action === true ? <SkButton /> : action}
    </div>
  );
}

export function SkSectionTitle({
  mobileLines = 1,
  action = false,
}: {
  mobileLines?: number;
  action?: boolean;
}) {
  return (
    <div className="section-title">
      <div>
        <Typography variant="h2">
          <SkText width={260} mobileLines={mobileLines} />
        </Typography>
      </div>
      {action && <SkText width={110} />}
    </div>
  );
}

export function SkBack() {
  return (
    <div className="back-link">
      <SkText width={160} />
    </div>
  );
}

export function SkBoard() {
  return <SkBlock className="sk-board chessboard" height="auto" />;
}

export function SkFocusHeader() {
  return (
    <div className="focus-header">
      <SkBlock width={36} height={36} />
      <h1>
        <SkText width={180} />
      </h1>
      <div className="focus-header-actions">
        <SkBlock width={80} height={34} />
      </div>
    </div>
  );
}
