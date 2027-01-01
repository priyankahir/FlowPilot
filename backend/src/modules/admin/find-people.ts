import type { Types } from "mongoose";
import { UserModel } from "../users/user.model.js";

export type Person = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
};

const UNKNOWN = { name: "Unknown user", email: "", isActive: false };

export async function findPeople(
  ids: Types.ObjectId[],
): Promise<(id: Types.ObjectId) => Person> {
  const users = await UserModel.find({ _id: { $in: ids } }).select(
    "name email isActive",
  );
  const people = new Map(users.map((user) => [user.id, user]));
  return (id) => {
    const { name, email, isActive } = people.get(id.toString()) ?? UNKNOWN;
    return { id: id.toString(), name, email, isActive };
  };
}
