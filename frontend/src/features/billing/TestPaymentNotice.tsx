import CopyButton from "@/components/common/CopyButton";
import { Notice } from "@/components/ui/notice";
import { FlaskConical } from "lucide-react";

/** From the documentation of Razorpay. It works with every test key. */
const TEST_CARD = "4100 2800 0000 1007";

const TestPaymentNotice = ({ isSimulated }: { isSimulated: boolean }) =>
  isSimulated ? (
    <Notice icon={FlaskConical}>
      This is a simulated payment. No money moves, and no card details are
      needed.
    </Notice>
  ) : (
    <div className="space-y-3">
      <Notice icon={FlaskConical}>
        This is a test payment at Razorpay, and no money moves. Pay with the
        test card, never with a real one.
      </Notice>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-(--text-secondary)">
            Test card
          </p>
          <p className="font-mono tabular-nums">{TEST_CARD}</p>
          <p className="text-xs text-(--text-secondary)">
            Any future date and any CVV. Then choose Success on the page of the
            test bank.
          </p>
        </div>
        <CopyButton text={TEST_CARD} label="Copy the number of the test card" />
      </div>
    </div>
  );

export default TestPaymentNotice;
