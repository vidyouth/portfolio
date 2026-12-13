export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  SITE_URL: string;
  SITE_OWNER: string;
  CONTACT_TO: string;
  MAIL_FROM: string;
  RESEND_API_KEY: string;
  TURNSTILE_SECRET_KEY: string;
  IP_HASH_SALT: string;
}
