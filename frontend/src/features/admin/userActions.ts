import {
  CreditCard,
  Link,
  LogOut,
  ShieldCheck,
  ShieldX,
  UserCheck,
  UserX,
  type LucideIcon,
} from "lucide-react";
import type { AccessChange, AdminUser } from "./admin.service";

export type Target = Pick<
  AdminUser,
  "id" | "name" | "role" | "isActive" | "isInvited" | "planId"
>;

type Question = {
  title: string;
  explanation: string;
  isHarmless?: boolean;
  done: string;
};

export type UserAction = {
  id: "invite" | "plan" | "role" | "sign-out" | "status";
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  isDanger?: boolean;
  question?: Question;
  change?: AccessChange;
};

const INVITE: UserAction = {
  id: "invite",
  label: "New invitation link",
  shortLabel: "New link",
  icon: Link,
};

const PLAN: UserAction = {
  id: "plan",
  label: "Change plan",
  shortLabel: "Change",
  icon: CreditCard,
};

const getRoleAction = ({ name, role }: Target): UserAction =>
  role === "admin"
    ? {
        id: "role",
        label: "Remove admin role",
        shortLabel: "Remove",
        icon: ShieldX,
        question: {
          title: `Remove the admin role of ${name}?`,
          explanation:
            "They lose access to the admin area at once, and the limits of their own plan apply again.",
          done: "Admin role removed",
        },
        change: { role: "user" },
      }
    : {
        id: "role",
        label: "Make admin",
        shortLabel: "Make admin",
        icon: ShieldCheck,
        question: {
          title: `Make ${name} an admin?`,
          explanation:
            "They see all users with their websites and payments, and change the plan and the access of everybody else. They no longer need a plan themselves.",
          isHarmless: true,
          done: "Admin role given",
        },
        change: { role: "admin" },
      };

const getSignOutAction = ({ name }: Target): UserAction => ({
  id: "sign-out",
  label: "Sign out everywhere",
  shortLabel: "Sign out",
  icon: LogOut,
  question: {
    title: `Sign ${name} out everywhere?`,
    explanation:
      "All of their devices have to sign in again, within 15 minutes at the latest. Use this when a device was lost.",
    done: "Signed out everywhere",
  },
});

const getStatusAction = ({ name, isActive }: Target): UserAction =>
  isActive
    ? {
        id: "status",
        label: "Deactivate account",
        shortLabel: "Deactivate",
        icon: UserX,
        isDanger: true,
        question: {
          title: `Deactivate ${name}?`,
          explanation:
            "They are signed out everywhere and cannot sign in. Their scheduled audits stop. Nothing is deleted, and you can activate the account again.",
          done: "Account deactivated",
        },
        change: { isActive: false },
      }
    : {
        id: "status",
        label: "Activate account",
        shortLabel: "Activate",
        icon: UserCheck,
        question: {
          title: `Activate ${name}?`,
          explanation:
            "They can sign in again, and their scheduled audits continue.",
          isHarmless: true,
          done: "Account activated",
        },
        change: { isActive: true },
      };

export const getUserActions = (user: Target, isSelf: boolean): UserAction[] =>
  isSelf
    ? []
    : [
        ...(user.isInvited ? [INVITE] : []),
        ...(user.role === "admin" ? [] : [PLAN]),
        getRoleAction(user),
        ...(user.isInvited ? [] : [getSignOutAction(user)]),
        getStatusAction(user),
      ];
