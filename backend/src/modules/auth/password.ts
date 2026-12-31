import bcrypt from "bcrypt";

const COST = 12;

export const hashPassword = (password: string): Promise<string> =>
  bcrypt.hash(password, COST);

const unusedHash = hashPassword("compared against when the account is unknown");

/**
 * Takes the same time whether or not the account exists, so response times do
 * not reveal which email addresses are registered.
 */
export async function verifyPassword(
  password: string,
  passwordHash: string | undefined,
): Promise<boolean> {
  const matches = await bcrypt.compare(
    password,
    passwordHash ?? (await unusedHash),
  );
  return matches && passwordHash !== undefined;
}
