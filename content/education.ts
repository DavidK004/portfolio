import type { EducationInput } from "../src/lib/content/schemas";

export const education = [
  {
    id: "vts-subotica",
    institution: "Subotica Tech – College of Applied Sciences",
    logo: { src: "/images/logos/vts-subotica.jpg", alt: "Subotica Tech – College of Applied Sciences" },
    field: "Computer Science",
    startYear: 2023,
    endYear: 2026,
    description:
      "Bachelor's in Computer Science, finished with an average grade of 9.8/10. Coursework covered web development (HTML, CSS, JavaScript, PHP, MySQL), programming in C and C#, microcontrollers, and UI design in Figma.",
  },
] satisfies EducationInput[];
