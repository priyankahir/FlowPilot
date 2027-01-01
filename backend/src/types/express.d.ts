import type { AuthContext } from "../modules/auth/access-token.js";

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}
