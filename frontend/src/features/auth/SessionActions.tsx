import { hasSession } from "@/lib/session";
import LazyAccountActions from "./LazyAccountActions";
import SignUpLinks from "./SignUpLinks";

/** Visitors get their links with the page. Only a session is worth a request to the API. */
const SessionActions = async () =>
  (await hasSession()) ? <LazyAccountActions /> : <SignUpLinks />;

export default SessionActions;
