import type { ReactNode } from "react";

type AuthSectionProps = {
  title: string;
  description: string;
  children?: ReactNode;
  footer: ReactNode;
};

/**
 * Title, form and closing line of every page around signing in. It has no card, and on
 * the page background all secondary text, also inside the form, needs the darker shade.
 */
const AuthSection = ({
  title,
  description,
  children,
  footer,
}: AuthSectionProps) => (
  <section className="w-full space-y-6 [--text-secondary:var(--text-secondary-strong)] sm:max-w-sm">
    <div className="space-y-1.5">
      <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
      <p className="text-(--text-secondary)">{description}</p>
    </div>
    {children}
    <p className="text-(--text-secondary)">{footer}</p>
  </section>
);

export default AuthSection;
