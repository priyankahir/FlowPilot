import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it } from "vitest";
import ConfirmDialog from "./ConfirmDialog";

const Example = () => {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Delete
      </button>
      <ConfirmDialog
        isOpen={isOpen}
        onClose={close}
        onConfirm={close}
        isBusy={false}
        title="Delete Blog?"
        confirmLabel="Delete website"
      >
        This cannot be undone.
      </ConfirmDialog>
    </>
  );
};

it("starts on the safe choice and gives the focus back when it closes", async () => {
  render(<Example />);
  const opener = screen.getByRole("button", { name: "Delete" });
  await userEvent.click(opener);
  expect(screen.getByRole("alertdialog")).toHaveAccessibleName("Delete Blog?");
  expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();

  await userEvent.keyboard("{Escape}");

  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  await waitFor(() => expect(opener).toHaveFocus());
});
