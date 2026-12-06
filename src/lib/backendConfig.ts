// The public address and public (anon) key of the Sxiri server. Both are safe to ship inside an app: what a visitor
// may do is decided by the row-level-security rules in supabase/schema.sql, not by keeping these secret.
export const DEFAULT_SERVER = { url: '', anonKey: '' };
