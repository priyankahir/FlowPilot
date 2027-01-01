import {
  CreditCard,
  LogOut,
  ShieldCheck,
  ShieldX,
  UserCheck,
  UserX,
  type LucideIcon,
} from "lucide-react";
import type { AccessChange, AdminUser } from "./admin.service";

/** What the actions need to know about a user. */
export type Target = Pick<
  AdminUser,
  "id" | "name" | "role" | "isActive" | "planId"
>;

/** Asked before something happens. */
type Question = {
  title: string;
  explanation: string;
  isHarmless?: boolean;
  /** Shown afterwards. */
  done: string;
};

export type UserAction = {
  id: "plan" | "role" | "sign-out" | "status";
  label: string;
  /** Where the text next to it says what it is about. */
  shortLabel: string;
  icon: LucideIcon;
  isDanger?: boolean;
  /** Missing for the plan, which has a form of its own. */
  question?: Question;
  /** Missing where nothing of the account itself changes. */
  change?: AccessChange;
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
          explanation: "They lose access to the admin area at once.",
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
            "They can see all users with their websites and payments, and change the plan and the access of everybody else.",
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

/** Admins can only change the plan of their own account, so nobody locks themselves out. */
export const getUserActions = (user: Target, isSelf: boolean): UserAction[] =>
  isSelf
    ? [PLAN]
    : [
        PLAN,
        getRoleAction(user),
        getSignOutAction(user),
        getStatusAction(user),
      ];
