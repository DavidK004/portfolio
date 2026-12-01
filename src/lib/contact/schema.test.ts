import { describe, expect, it } from "vitest";
import { validateContact, validateContactField } from "./schema";

const NAME_ERROR = "Please enter your name (2–100 characters).";
const EMAIL_ERROR = "Please enter a valid email address.";
const MESSAGE_ERROR = "Please write a message of 10–2000 characters.";

const valid = { name: "Jane", email: "jane@company.com", message: "a".repeat(10) };

describe("validateContact", () => {
  it("CONTACT-03: boundaries after trim (name)", () => {
    for (const name of ["ab", "a".repeat(100), "  ab  "]) {
      expect(validateContact({ ...valid, name }).success).toBe(true);
    }
    const padded = validateContact({ ...valid, name: "  ab  " });
    expect(padded.success && padded.data.name).toBe("ab");
    for (const name of ["a", "a".repeat(101), "   "]) {
      const result = validateContact({ ...valid, name });
      expect(!result.success && result.fieldErrors.name).toBe(NAME_ERROR);
    }
  });

  it("CONTACT-03: boundaries after trim (message)", () => {
    for (const message of ["a".repeat(10), "a".repeat(2000), ` ${"a".repeat(2000)} `]) {
      expect(validateContact({ ...valid, message }).success).toBe(true);
    }
    for (const message of ["a".repeat(9), "a".repeat(2001)]) {
      const result = validateContact({ ...valid, message });
      expect(!result.success && result.fieldErrors.message).toBe(MESSAGE_ERROR);
    }
  });

  it("CONTACT-03: a line break counts as one character, as the client counter does", () => {
    // Textareas and FormData use "\n", but multipart posts (the action fetch and the no-JS form) deliver "\r\n".
    const paragraphs = (firstLength: number, lineBreak: string) =>
      "a".repeat(firstLength) + `${lineBreak}${"a".repeat(180)}`.repeat(10);
    const atLimit = paragraphs(190, "\r\n");
    expect(atLimit).toHaveLength(2010);
    const result = validateContact({ ...valid, message: atLimit });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.message).toBe(paragraphs(190, "\n"));
      expect(result.data.message).toHaveLength(2000);
    }
    const overLimit = validateContact({ ...valid, message: paragraphs(191, "\r\n") });
    expect(!overLimit.success && overLimit.fieldErrors.message).toBe(MESSAGE_ERROR);
    const lone = validateContact({ ...valid, message: "Hello\rDavid\r\n!" });
    expect(lone.success && lone.data.message).toBe("Hello\nDavid\n!");
  });

  it("CONTACT-03: emails", () => {
    expect(validateContact({ ...valid, email: "jane@company.com" }).success).toBe(true);
    const addressOfLength = (length: number) => {
      const domainLength = length - 65;
      const domain = [63, 63, domainLength - 128].map((size) => "b".repeat(size)).join(".");
      return `${"a".repeat(64)}@${domain}`;
    };
    const maxLength = addressOfLength(254);
    const tooLong = addressOfLength(255);
    expect(maxLength).toHaveLength(254);
    expect(tooLong).toHaveLength(255);
    expect(validateContact({ ...valid, email: maxLength }).success).toBe(true);
    for (const email of ["a@", "a b@c.d", "", tooLong]) {
      const result = validateContact({ ...valid, email });
      expect(!result.success && result.fieldErrors.email).toBe(EMAIL_ERROR);
    }
  });

  it("CONTACT-03: all three errors at once", () => {
    const result = validateContact({ name: "", email: "", message: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(Object.keys(result.fieldErrors).sort()).toEqual(["email", "message", "name"]);
    }
    expect(validateContactField("email", "x")).toBe(EMAIL_ERROR);
    expect(validateContactField("name", "Jo")).toBeUndefined();
  });
});
