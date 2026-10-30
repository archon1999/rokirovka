export const rokirovkaMarkPath =
  "M18 8h68v28h24V8h26v28h24V8h20c38 0 58 22 58 56 0 35-19 56-55 60 18 8 30 27 42 49l10 18c5 9 11 15 19 18v7H8v-7c21-9 26-20 26-40V53c0-22-4-32-16-38V8Zm98 52h18v12h11v15h-11v7c12 1 21 4 26 8l-12 29c-2 4 3 8 3 12s-8 4-7 8c1 18 19 31 24 47 3 6 4 12 1 18h-46c1-4-4-8-11-12-13-7-18-13-18-24 0-12 9-24 11-31 1-4-6-2-6-6s6-6 4-10l-12-29c-3-4 7-7 25-10v-7h-11V72h11V60Z";

export function BrandMark() {
  return (
    <svg viewBox="0 0 256 224" aria-hidden="true" focusable="false">
      <path
        d={rokirovkaMarkPath}
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
      />
    </svg>
  );
}
