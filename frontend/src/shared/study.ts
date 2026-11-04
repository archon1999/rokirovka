export const stagePractice: Record<
  string,
  { title: string; to: string; icon: string }
> = {
  poydevor: { title: "Donalar bilan mashq", to: "/games", icon: "Grid2X2" },
  xavfsizlik: {
    title: "Dona xavfsizligini sinash",
    to: "/puzzles?mode=practice&theme=hangingPiece",
    icon: "Shield",
  },
  taktika: {
    title: "Taktik vaziyatlarni yechish",
    to: "/puzzles?mode=practice&theme=fork",
    icon: "Target",
  },
  debyut: {
    title: "Debyutni o‘yinda sinash",
    to: "/play?mode=computer",
    icon: "Swords",
  },
  endshpil: {
    title: "Endshpil vaziyatlari",
    to: "/puzzles?mode=practice&theme=endgame",
    icon: "Flag",
  },
  amaliyot: {
    title: "Partiyani tahlil qilish",
    to: "/analysis",
    icon: "Focus",
  },
};

const lessonTopics: Record<string, { theme: string; title: string; icon: string }> = {
  "qosh-hujum": { theme: "fork", title: "Qo‘sh hujum", icon: "Swords" },
  boglash: { theme: "pin", title: "Bog‘lash", icon: "LockKeyhole" },
  "shish-hujum": { theme: "skewer", title: "Shish hujum", icon: "Target" },
  "ochilgan-hujum": { theme: "discoveredAttack", title: "Ochilgan hujum", icon: "Target" },
  "ikki-shoh": { theme: "discoveredAttack", title: "Ochilgan hujum", icon: "Target" },
  "himoyani-sanash": { theme: "hangingPiece", title: "Himoyasiz dona", icon: "Shield" },
  "farzin-bilan-mot": { theme: "mateIn1", title: "Bir yurishda mot", icon: "Crown" },
  "rux-bilan-mot": { theme: "mateIn1", title: "Bir yurishda mot", icon: "Crown" },
  oppozitsiya: { theme: "endgame", title: "Endshpil", icon: "Flag" },
  "piyodani-aylantirish": { theme: "promotion", title: "Piyodaning aylanishi", icon: "ArrowUp" },
};

export function lessonPractice(slug: string) {
  const topic = lessonTopics[slug];
  if (!topic) return null;
  return {
    title: `${topic.title} · 5 ta masala`,
    icon: topic.icon,
    to: `/puzzles?mode=practice&theme=${topic.theme}&count=5&start=1`,
  };
}

export function bookReading(topics: string[]) {
  const text = topics.join(" ").toLocaleLowerCase();
  if (/endshpil|endgame/.test(text)) return "/guides/shoh-va-piyoda";
  if (/debyut|opening/.test(text)) return "/guides/debyutni-tushunish";
  if (/taktika|taktik|mot|hisoblash/.test(text))
    return "/guides/taktik-naqshlar";
  if (/tahlil|strategy|strategiya|reja|partiya/.test(text))
    return "/guides/xatodan-rejaga";
  return "/guides/birinchi-hafta";
}
