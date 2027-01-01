import PublicFrame from "@/components/layout/PublicFrame";
import { parseServerEnv } from "@/config/env";
import AccountLinks from "@/features/auth/AccountLinks";
import { fetchPlans } from "@/features/billing/fetchPlans";
import AiFeatures from "@/features/home/AiFeatures";
import ClosingCall from "@/features/home/ClosingCall";
import Hero from "@/features/home/Hero";
import Highlights from "@/features/home/Highlights";
import HowItWorks from "@/features/home/HowItWorks";
import PlansOverview from "@/features/home/PlansOverview";
import Questions from "@/features/home/Questions";
import StructuredData from "@/features/home/StructuredData";
import { Suspense } from "react";

const HomePage = async () => {
  const catalogue = await fetchPlans().catch(() => null);

  return (
    <PublicFrame hero={<Hero />} accountLinks={<AccountLinks />}>
      <StructuredData siteUrl={parseServerEnv(process.env).SITE_URL} />
      {/* React starts what is in a Suspense in a task of its own, so a phone never waits for the whole page. */}
      <div className="space-y-20 sm:space-y-28">
        <Suspense>
          <HowItWorks />
        </Suspense>
        <Suspense>
          <AiFeatures />
        </Suspense>
        <Suspense>
          <Highlights />
        </Suspense>
        {catalogue && (
          <Suspense>
            <PlansOverview {...catalogue} />
          </Suspense>
        )}
        <Suspense>
          <Questions />
        </Suspense>
        <Suspense>
          <ClosingCall />
        </Suspense>
      </div>
    </PublicFrame>
  );
};

export default HomePage;
