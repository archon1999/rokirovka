import { useEffect, useState } from "react";
import type { PlayerPhotoData } from "./types";
import responsiveImages from "./player-images.json";

export function PlayerPhoto({
  name,
  photo,
  priority = false,
  sizes,
}: {
  name: string;
  photo?: PlayerPhotoData;
  priority?: boolean;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [photo?.url]);
  const image = photo ? responsiveImages[photo.url as keyof typeof responsiveImages] : undefined;
  return (
    <span className="player-photo">
      {photo && !failed ? (
        <img
          src={photo.url}
          srcSet={image?.variants.map((variant) => `${variant.url} ${variant.width}w`).join(", ")}
          sizes={sizes ?? (priority ? "(max-width: 600px) 160px, 280px" : "auto, 160px")}
          width={image?.width}
          height={image?.height}
          fetchPriority={priority ? "high" : undefined}
          alt={name}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden="true">
          {name
            .split(" ")
            .map((word) => word[0])
            .slice(0, 2)
            .join("")}
        </span>
      )}
    </span>
  );
}
