import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";
import { type ClassScope, SchoolClassScope, WHOLE_SCHOOL } from "@/features/lcms/school-management/components/school-class-scope";
import type { PartnerSchool } from "@/features/lcms/school-management/types/school-management-types";

const classes = (count: number) => Array.from({ length: count }, (_, index) => ({ grade: `Khối ${6 + (index % 2)}`, id: `c${index}`, name: `${6 + (index % 2)}/${index + 1}`, studentCount: 30 }));
const names = () => screen.queryAllByRole("button").map((button) => button.textContent);

function Scope({ classOnly, count }: { classOnly?: boolean; count: number }) {
  const [value, setValue] = useState<ClassScope>(WHOLE_SCHOOL);
  return <><SchoolClassScope classOnly={classOnly} onChange={setValue} school={{ classes: classes(count), grades: ["Khối 6", "Khối 7"] } as unknown as PartnerSchool} value={value} /><output>{JSON.stringify(value)}</output></>;
}

it("narrows from the school to a grade to a class, and the grade again clears the class", () => {
  render(<Scope count={4} />);
  expect(names()).toEqual([]);
  fireEvent.click(screen.getByRole("tab", { name: /Khối 7/ }));
  fireEvent.click(screen.getByRole("button", { name: /^7\/2/ }));
  expect(screen.getByRole("button", { name: /^7\/2/ })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("tab", { name: /Khối 7/ }));
  expect(screen.getByRole("button", { name: /^7\/2/ })).toHaveAttribute("aria-pressed", "false");
});

it("lists a small school's classes at once on the score board, and by grade in a large one", () => {
  const { unmount } = render(<Scope classOnly count={4} />);
  expect(names()).toHaveLength(4);
  expect(screen.queryByRole("tab")).toBeNull();
  unmount();
  render(<Scope classOnly count={20} />);
  expect(screen.getAllByRole("tab")).toHaveLength(2);
  expect(screen.queryByRole("tab", { name: "Toàn trường" })).toBeNull();
});
