import { describe, expect, it } from "vitest";
import { activeHref, navFor } from "./nav";
import en from "@/i18n/dictionaries/en.json";
import type { Dictionary } from "@/i18n/get-dictionary";

const dict = en as unknown as Dictionary;

describe("header menu", () => {
  const student = navFor("student", "uz", dict);
  it("highlights the section the student is in", () => {
    expect(activeHref(student, "/uz/student")).toBe("/uz/student");
    expect(activeHref(student, "/uz/practice/reading")).toBe("/uz/practice/reading");
    expect(activeHref(student, "/uz/practice/writing/0b0c")).toBe("/uz/practice/writing");
    expect(activeHref(student, "/uz/vocabulary/review")).toBe("/uz/vocabulary");
  });
  it("does not confuse paths that only share letters", () => {
    expect(activeHref([{ href: "/uz/mock", label: "" }], "/uz/mockery")).toBeNull();
  });
  it("prefers the most specific link (admin: Overview vs Users)", () => {
    const admin = navFor("platform_admin", "en", dict);
    expect(activeHref(admin, "/en/admin/users")).toBe("/en/admin/users");
    expect(activeHref(admin, "/en/admin")).toBe("/en/admin");
  });
});
