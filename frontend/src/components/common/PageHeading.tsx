type PageHeadingProps = { title: string; description: string };

const PageHeading = ({ title, description }: PageHeadingProps) => (
  <div className="mb-6 space-y-1">
    <h1 className="text-2xl font-semibold tracking-tight wrap-break-word">
      {title}
    </h1>
    <p className="text-sm text-(--text-secondary) sm:text-base">
      {description}
    </p>
  </div>
);

export default PageHeading;
