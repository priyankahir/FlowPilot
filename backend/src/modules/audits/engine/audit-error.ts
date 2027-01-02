export class AuditError extends Error {
  constructor(
    message: string,
    readonly isTemporary: boolean,
  ) {
    super(message);
    this.name = "AuditError";
  }
}

export const tooComplex = (address: string): AuditError =>
  new AuditError(
    `The pages of ${new URL(address).hostname} are too complex to be read.`,
    false,
  );
