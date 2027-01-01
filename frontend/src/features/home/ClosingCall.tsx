import { LogoMark } from "@/components/common/Logo";
import SessionActions from "@/features/auth/SessionActions";

/** Ends the page in the colours in which it began. */
const ClosingCall = () => (
  <section
    aria-labelledby="closing-call"
    className="dark hero-panel relative overflow-hidden rounded-2xl border border-(--border-default) px-5 py-14 text-center text-(--text-primary) sm:rounded-3xl sm:py-20"
  >
    <LogoMark className="absolute -right-8 -bottom-12 h-52 opacity-6 sm:h-72" />
    <div className="relative">
      <h2
        id="closing-call"
        className="text-2xl font-semibold sm:text-3xl lg:text-4xl"
      >
        Add your first website today
      </h2>
      <p className="mx-auto mt-3 mb-7 max-w-md text-md text-(--text-secondary)">
        Its address and its schedule will be ready when the audits are.
      </p>
      <SessionActions />
    </div>
  </section>
);

export default ClosingCall;
