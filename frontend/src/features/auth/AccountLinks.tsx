import { hasSession } from "@/lib/session";
import GuestLinks from "./GuestLinks";
import LazyHeaderAccount from "./LazyHeaderAccount";

/** The end of the header on the public pages. */
const AccountLinks = async () =>
  (await hasSession()) ? <LazyHeaderAccount /> : <GuestLinks />;

export default AccountLinks;
