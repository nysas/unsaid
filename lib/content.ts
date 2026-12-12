export const domains = {
  relationships: "Relationships & Friendships",
  family: "Family",
  education: "College & Education",
  career: "Career",
  technology: "Technology",
  money: "Money",
  lifestyle: "Lifestyle",
  growth: "Personal Growth",
} as const;

export type Domain = keyof typeof domains;

export const themes = [
  { id: "orbit", name: "Orbit", description: "Stardust & violet glass" },
  { id: "meadow", name: "Meadow", description: "Honeybees & daisies" },
  { id: "bloom", name: "Bloom", description: "Lilac glass petals" },
  { id: "tide", name: "Tide", description: "Luminous koi & blue water" },
] as const;

export type Theme = typeof themes[number]["id"];

export const preferences = {
  any: "No preference",
  lived: "Someone who’s been there",
  trusted: "Someone with strong community feedback",
  mixed: "A mix of perspectives",
} as const;

export const feedbackTags = [
  "Made me feel heard",
  "Gave me a fresh perspective",
  "Shared a relatable experience",
  "Helped me find a next step",
];

export const reportReasons = [
  "Identifying information",
  "Harassment or abuse",
  "Someone may be in danger",
  "Spam",
  "Other",
];

export const contactInfo = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:^|[^\w@])@[a-z\d_][\w.]{1,29}|(?:\+?[0-9][ .()\t-]*){9,15}[0-9]|\b(?:instagram\.com|tiktok\.com|t\.me|wa\.me|snapchat\.com|discord\.gg|x\.com)\/[a-z\d_@-]+/i;
export const crisisLanguage = /\b(suicid(?:e|al)|kill myself|end my life|hurt myself|self[ -]harm|(?:don['’]?t|do not) want to live|wish i (?:were|was) dead|want to die|take my own life)\b/i;
