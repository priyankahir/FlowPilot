import PageHeading from "@/components/common/PageHeading";
import AddWebsiteForm from "@/features/websites/AddWebsiteForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Add website" };

const NewWebsitePage = () => (
  <>
    <PageHeading
      title="Add website"
      description="Enter a public website that you want to audit."
    />
    <AddWebsiteForm />
  </>
);

export default NewWebsitePage;
