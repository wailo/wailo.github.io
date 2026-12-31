// Accounts are enabled for local development only; production builds keep the
// login UI closed while the backend is unavailable.
export const ACCOUNTS_ENABLED = import.meta.env.DEV

export const ACCOUNTS_UNAVAILABLE_MESSAGE = 'Sign-in is temporarily unavailable.'
