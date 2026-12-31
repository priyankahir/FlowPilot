export type ApiResponse<T> = {
  success: true;
  message: string;
  data: T;
};

export type ApiErrorResponse = {
  success: false;
  message: string;
  code: string;
  /** Validation failures only: field path to messages. */
  error?: Record<string, string[]>;
};
