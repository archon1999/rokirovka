export const motion = {
  duration: 300,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
} as const;

export const surfaceTransition = [
  "background-color",
  "border-color",
  "color",
  "box-shadow",
  "transform",
].map((property) => `${property} var(--motion-duration) var(--motion-easing)`).join(", ");
