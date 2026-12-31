import { Card } from "@/components/ui/card";
import type { ReactNode } from "react";

type AuthCardProps = {
  title: string;
  description: string;
  children?: ReactNode;
  footer: ReactNode;
};

const AuthCard = ({ title, description, children, footer }: AuthCardProps) => (
  <Card className="w-full max-w-md space-y-6 shadow-lg">
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-(--text-secondary)">{description}</p>
    </div>
    {children}
    <p className="text-center text-sm text-(--text-secondary)">{footer}</p>
  </Card>
);

export default AuthCard;
