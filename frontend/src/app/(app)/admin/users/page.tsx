import UserList from "@/features/admin/UserList";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Users" };

const UsersPage = () => (
  <Suspense>
    <UserList />
  </Suspense>
);

export default UsersPage;
