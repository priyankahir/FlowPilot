export class AuditError extends Error {
  constructor(
    message: string,
    readonly isTemporary: boolean,
  ) {
    super(message);
    this.name = "AuditError";
  }
}
