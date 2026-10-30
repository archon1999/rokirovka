export function ChessBackdrop() {
  return (
    <div className="chess-backdrop" aria-hidden="true">
      <div className="chess-backdrop-grid" />
      <svg className="chess-backdrop-knight" viewBox="0 0 120 160" fill="none" focusable="false">
        <path d="M22 133c-1-33 8-51 29-70l-27 9L13 58 42 17l21 12L76 9c31 24 36 67 15 99l-3 25H22Zm1 0h66l12 17H13l10-17Z" />
        <path d="M66 42c20 17 23 41 9 65M42 123h23" />
        <circle cx="46" cy="47" r="3" />
      </svg>
      <svg className="chess-backdrop-rook" viewBox="0 0 120 160" fill="none" focusable="false">
        <path d="M18 16h21v20h12V16h19v20h12V16h21v48H18V16Zm15 48h55l-6 61H40l-7-61Zm-2 61h59l12 25H19l12-25ZM46 78v30" />
      </svg>
    </div>
  );
}
