export const MIN_PASSWORD = 8;

export function emailError(email: string): string | undefined {
  if (!email.trim()) return 'Enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a full email address, such as name@university.edu.';
}

/** Turns a Supabase error code into words a student can act on. */
export function authMessage(error: { code?: string; status?: number }): string {
  switch (error.code) {
    case 'invalid_credentials':
      return 'The email or password is wrong.';
    case 'user_already_exists':
    case 'email_exists':
      return 'This email already has an account. Log in instead.';
    case 'weak_password':
      return 'Choose a stronger password.';
    case 'email_address_invalid':
      return 'This email address cannot be used. Try another one.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Too many tries. Wait a minute and try again.';
    default:
      return error.status ? 'Something went wrong. Try again.' : 'Could not reach the login service. Check your connection.';
  }
}
