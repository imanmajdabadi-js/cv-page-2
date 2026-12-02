import type { ContactInput } from '../schema';

/** Hook point for task 20 (WordPress submission log). No-op for now; must never throw into the request. */
export async function logSubmission(input: ContactInput): Promise<void> {
  void input;
  // intentionally empty
}
