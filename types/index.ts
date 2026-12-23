/**
 * Standard API response envelope used by Route Handlers and Server Actions.
 * Discriminate on `success` to narrow to the data or error branch.
 * @example
 * const result: ApiResponse<User> = { success: true, data: user };
 * if (result.success) console.log(result.data.name);
 */
export type ApiResponse<data> =
  | {
      code?: string;
      error: string;
      /** Messages per input name, for forms. */
      fieldErrors?: Partial<Record<string, string[]>>;
      success: false;
    }
  | { data: data; success: true };

/** Color scheme preference. Used by the theme store and CSS variables. */
export type Theme = "dark" | "light" | "system";
