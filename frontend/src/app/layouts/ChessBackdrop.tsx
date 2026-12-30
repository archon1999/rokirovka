export function ChessBackdrop() {
  return (
    <div className="rk-backdrop" aria-hidden="true">
      <div className="rk-backdrop__gradient" />
      <div className="rk-backdrop__checker" />

      {/* Faint Knight line-art silhouette on the left */}
      <svg
        className="rk-backdrop__piece rk-backdrop__knight"
        viewBox="0 0 260 320"
        fill="none"
      >
        <path
          d="M52 276h156l-10-28H62l-10 28Zm22-28h112c0-40-18-62-16-102 2-32 16-62 4-96-6-18-24-30-42-34l-8-14-14 14c-12 2-24 10-32 22L48 92c-10 14-8 34 8 42l22 10c10 4 20 0 28-6l14-10c-2 22-18 40-34 58-22 24-22 44-12 62Z"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="94" cy="76" r="4" stroke="currentColor" strokeWidth="2" />
        <path
          d="M142 54c14 18 16 44 10 74M88 228h68"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>

      {/* Delicate golden constellation lines & sparkle stars on the right */}
      <svg
        className="rk-backdrop__constellation"
        viewBox="0 0 260 220"
        fill="none"
      >
        <path
          d="M14 134L98 92L168 118L228 64M98 92L126 34M98 92L186 168M14 134L104 176"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="14" cy="134" r="3" fill="currentColor" />
        <circle cx="98" cy="92" r="4" fill="currentColor" />
        <circle cx="168" cy="118" r="2.8" fill="currentColor" />
        <circle cx="228" cy="64" r="3.2" fill="currentColor" />
        <circle cx="126" cy="34" r="2.4" fill="currentColor" />
        <circle cx="186" cy="168" r="2.8" fill="currentColor" />
        <circle cx="104" cy="176" r="2.2" fill="currentColor" />
        <path
          d="M228 52v24M216 64h24"
          stroke="currentColor"
          strokeWidth="1.1"
          opacity="0.7"
        />
      </svg>
    </div>
  );
}
