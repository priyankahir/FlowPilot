import { hasSession } from "@/lib/session";
import GuestLinks from "./GuestLinks";
import LazyHeaderAccount from "./LazyHeaderAccount";

const AccountLinks = async () =>
  (await hasSession()) ? <LazyHeaderAccount /> : <GuestLinks />;

export default AccountLinks;
