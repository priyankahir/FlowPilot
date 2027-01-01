import UserDetails from "@/features/admin/UserDetails";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "User" };

const UserPage = async ({ params }: PageProps<"/admin/users/[userId]">) => (
  <UserDetails userId={(await params).userId} />
);

export default UserPage;
