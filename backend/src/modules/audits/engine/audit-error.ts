/**
 * Why a website could not be audited. Temporary reasons are worth another try.
 * The message is shown to the owner of the website.
 */
export class AuditError extends Error {
  constructor(
    message: string,
    readonly isTemporary: boolean,
  ) {
    super(message);
    this.name = "AuditError";
  }
}
