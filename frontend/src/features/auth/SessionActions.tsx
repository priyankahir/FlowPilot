import { hasSession } from "@/lib/session";
import LazyAccountActions from "./LazyAccountActions";
import SignUpLinks from "./SignUpLinks";

const SessionActions = async () =>
  (await hasSession()) ? <LazyAccountActions /> : <SignUpLinks />;

export default SessionActions;
