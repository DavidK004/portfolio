import type { ProfileInput } from "../src/lib/content/schemas";

export const profile = {
  name: "David Katrinka",
  role: "Junior Frontend Developer",
  tagline: "React & TypeScript apps for industrial automation and HR tech.",
  about:
    "Frontend developer specialising in React and TypeScript. At HTEC I build features for industrial-automation and HR-tech platforms, from module-federated micro-frontends to schema-driven forms and secure sign-in flows. I work closely with backend developers on API contracts, review pull requests, and can debug end to end thanks to a background in Python/Django and PHP/MySQL.",
  status: { text: "Currently at HTEC", availableForWork: false },
  avatar: { src: "/images/profile/avatar.jpg", alt: "David Katrinka" },
  photo: { src: "/images/profile/portrait.jpg", alt: "David Katrinka" },
  email: "david.katrinka@outlook.com",
  socials: {
    github: "https://github.com/DavidK004",
    linkedin: "https://www.linkedin.com/in/david-katrinka-850a57310",
    telegram: "https://t.me/GreenDavid004",
  },
  cvPath: "/cv/david-katrinka-cv.pdf",
} satisfies ProfileInput;
