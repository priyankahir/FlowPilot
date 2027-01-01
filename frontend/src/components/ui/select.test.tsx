import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { Select } from "./select";

const options = [
  { value: 60, label: "hour" },
  { value: 360, label: "6 hours" },
  { value: 1440, label: "24 hours" },
];

const Example = ({ onChange }: { onChange: (value: number) => void }) => {
  const [value, setValue] = useState(1440);
  return (
    <>
      <label htmlFor="interval">Audit every</label>
      <Select
        id="interval"
        aria-label="Audit every"
        aria-describedby="error"
        aria-invalid
        searchPlaceholder="Search intervals"
        options={options}
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
      />
      <p id="error">Choose an interval</p>
    </>
  );
};

it("belongs to its label and its error message", async () => {
  render(<Example onChange={vi.fn()} />);
  const trigger = screen.getByRole("combobox", { name: "Audit every" });
  expect(trigger).toHaveTextContent("24 hours");
  expect(trigger).toHaveAccessibleDescription("Choose an interval");
  expect(trigger).toBeInvalid();

  await userEvent.click(screen.getByText("Audit every"));
  expect(screen.getAllByRole("option")).toHaveLength(3);
});

it("finds a choice by its text and returns the value behind it", async () => {
  const onChange = vi.fn();
  render(<Example onChange={onChange} />);

  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  await userEvent.keyboard("6 h");
  expect(screen.getAllByRole("option")).toHaveLength(1);
  await userEvent.keyboard("{Enter}");

  expect(onChange).toHaveBeenCalledExactlyOnceWith(360);
  expect(screen.getByRole("combobox")).toHaveTextContent("6 hours");
  expect(screen.queryByRole("option")).not.toBeInTheDocument();
});

it("keeps the current choice when it is chosen again", async () => {
  const onChange = vi.fn();
  render(<Example onChange={onChange} />);

  await userEvent.click(screen.getByRole("combobox"));
  await userEvent.click(screen.getByRole("option", { name: "24 hours" }));

  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByRole("combobox")).toHaveTextContent("24 hours");
});
