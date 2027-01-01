import UserList from "@/features/admin/UserList";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Users" };

/** The filters are in the address, which is not known while the page is built. */
const UsersPage = () => (
  <Suspense>
    <UserList />
  </Suspense>
);

export default UsersPage;
