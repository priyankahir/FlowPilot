import { yupResolver } from "@hookform/resolvers/yup";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { expect, it, vi } from "vitest";
import * as yup from "yup";
import { Button } from "./button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./form";
import { Input } from "./input";

const schema = yup.object({
  password: yup.string().required("Password is required"),
});

const TestForm = ({ onSubmit }: { onSubmit: (data: unknown) => void }) => {
  const form = useForm({
    resolver: yupResolver(schema),
    defaultValues: { password: "" },
  });
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((data) => onSubmit(data))}>
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input {...field} type="password" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit">Save</Button>
      </form>
    </Form>
  );
};

it("blocks invalid input and links the message to the field", async () => {
  const onSubmit = vi.fn();
  render(<TestForm onSubmit={onSubmit} />);

  await userEvent.click(screen.getByRole("button", { name: "Save" }));

  const input = screen.getByLabelText("Password");
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription("Password is required");
  expect(onSubmit).not.toHaveBeenCalled();
});

it("submits valid input", async () => {
  const onSubmit = vi.fn();
  render(<TestForm onSubmit={onSubmit} />);

  await userEvent.type(screen.getByLabelText("Password"), "secret");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));

  expect(onSubmit).toHaveBeenCalledWith({ password: "secret" });
});

it("toggles password visibility", async () => {
  render(<TestForm onSubmit={vi.fn()} />);

  await userEvent.click(screen.getByRole("button", { name: "Show password" }));

  expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
});
