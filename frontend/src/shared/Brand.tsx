import { Link } from "react-router";
import { BrandMark } from "./BrandMark";
export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Rokirovka bosh sahifa">
      <span className="brand-mark">
        <BrandMark />
      </span>
      <span>
        rokirovka<span className="brand-dot">.</span>
      </span>
    </Link>
  );
}
