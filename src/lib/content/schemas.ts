import * as zod from "zod";
import { isCalendarDate, isYearMonth } from "./dates";

export const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CV_PATH = /^\/cv\/.+\.pdf$/;
const MIN_YEAR = 1900;
const MAX_YEAR = 2100;

const kebabId = zod.string().regex(KEBAB_CASE, "must be kebab-case (a-z, 0-9, hyphens)");
const text = zod.string().trim().min(1, "must not be empty");

const httpsUrl = zod.string().refine(
  (value) => {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  },
  { message: "must be an https URL" },
);

const yearMonth = zod.string().refine(isYearMonth, { message: "must be a valid YYYY-MM month" });
const calendarDate = zod.string().refine(isCalendarDate, { message: "must be a valid YYYY-MM-DD date" });
const year = zod.number().int().min(MIN_YEAR).max(MAX_YEAR);

const imageSource = zod.string().refine((value) => value.startsWith("/") && !value.startsWith("//"), {
  message: "must be a path starting with / (under public/)",
});

const altText = zod
  .string()
  .trim()
  .min(1, "alt text must not be empty")
  .refine((value) => !/^image of/i.test(value), {
    message: 'alt text must not start with "image of"',
  });

const contentImageSchema = zod.strictObject({ src: imageSource, alt: altText });

export const profileSchema = zod.strictObject({
  name: text,
  role: text,
  tagline: text.min(50).max(90),
  about: text.max(400),
  status: zod.strictObject({ text: text.max(24), availableForWork: zod.boolean() }),
  avatar: contentImageSchema,
  photo: contentImageSchema,
  email: zod.email(),
  socials: zod.strictObject({ github: httpsUrl, linkedin: httpsUrl, telegram: httpsUrl }),
  cvPath: zod.string().regex(CV_PATH, "must match /cv/<file>.pdf"),
});

export const skillCategorySchema = zod.strictObject({ id: kebabId, label: text });

export const skillSchema = zod.strictObject({
  id: kebabId,
  name: text,
  category: kebabId,
  description: text.max(60),
  icon: text.optional(),
  featured: zod.boolean(),
  order: zod.number(),
});

export const experienceSchema = zod
  .strictObject({
    id: kebabId,
    employer: text,
    employmentType: zod.enum(["full-time", "internship", "freelance"]),
    logo: zod.strictObject({ src: imageSource }).optional(),
    position: text,
    start: yearMonth,
    end: yearMonth.nullable(),
    highlights: zod.array(text.max(160)).min(1).max(4),
    tech: zod.array(kebabId),
  })
  .superRefine((value, context) => {
    if (value.end !== null && isYearMonth(value.start) && isYearMonth(value.end)) {
      if (value.end < value.start) {
        context.addIssue({
          code: "custom",
          path: ["end"],
          message: "must not be before start",
        });
      }
    }
  });

export const educationSchema = zod
  .strictObject({
    id: kebabId,
    institution: text,
    logo: contentImageSchema,
    field: text,
    startYear: year,
    endYear: year.nullable(),
    description: text.max(500),
  })
  .superRefine((value, context) => {
    if (value.endYear !== null && value.endYear < value.startYear) {
      context.addIssue({
        code: "custom",
        path: ["endYear"],
        message: "must not be before startYear",
      });
    }
  });

export const projectFrontmatterSchema = zod
  .strictObject({
    title: text,
    summary: text.min(50).max(120),
    featured: zod.boolean().optional(),
    startedOn: calendarDate,
    finishedOn: calendarDate.optional(),
    tags: zod.array(kebabId).min(1),
    contributors: zod.array(zod.strictObject({ name: text, url: httpsUrl.optional() })).min(1),
    links: zod.strictObject({ live: httpsUrl.optional(), repo: httpsUrl.optional() }),
    cover: contentImageSchema,
    gallery: zod.array(contentImageSchema).max(4),
  })
  .superRefine((value, context) => {
    if (
      value.finishedOn !== undefined &&
      isCalendarDate(value.startedOn) &&
      isCalendarDate(value.finishedOn) &&
      value.finishedOn < value.startedOn
    ) {
      context.addIssue({
        code: "custom",
        path: ["finishedOn"],
        message: "must not be before startedOn",
      });
    }
  });

export type ContentImage = zod.output<typeof contentImageSchema>;
export type Profile = zod.output<typeof profileSchema>;
export type SkillCategory = zod.output<typeof skillCategorySchema>;
export type Skill = zod.output<typeof skillSchema>;
export type Experience = zod.output<typeof experienceSchema>;
export type Education = zod.output<typeof educationSchema>;
export type ProjectFrontmatter = zod.output<typeof projectFrontmatterSchema>;
export type Project = ProjectFrontmatter & { slug: string };

export type ProfileInput = zod.input<typeof profileSchema>;
export type SkillCategoryInput = zod.input<typeof skillCategorySchema>;
export type SkillInput = zod.input<typeof skillSchema>;
export type ExperienceInput = zod.input<typeof experienceSchema>;
export type EducationInput = zod.input<typeof educationSchema>;
export type ProjectFrontmatterInput = zod.input<typeof projectFrontmatterSchema>;

export type ContentGraph = {
  profile: Profile;
  skillCategories: SkillCategory[];
  skills: Skill[];
  experience: Experience[];
  education: Education[];
  projects: Project[];
};
