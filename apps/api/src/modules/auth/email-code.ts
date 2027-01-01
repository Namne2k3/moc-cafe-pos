import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export type CodeState = {
  id: string;
  verifier?: string;
  sent: number;
  expires: number;
  attempts: number;
  email: string;
  purpose: 'activate' | 'bind' | 'reset';
  invite?: string;
  username?: string;
  name?: string;
};
export const opaque = () => randomBytes(32).toString('base64url');
export const identify = (value: string) => createHash('sha256').update(value).digest('hex');
// The random 256-bit challenge stays in the browser. A database dump alone cannot verify guesses.
const proof = (challenge: string, code: string) =>
  createHmac('sha256', challenge)
    .update('moc-otp-v1:' + code)
    .digest();
export const recentlySent = (s?: CodeState | null) => !!s && Date.now() - s.sent < 60_000;
export function issue(
  challenge: string,
  code: string,
  email: string,
  purpose: CodeState['purpose'],
): CodeState {
  const sent = Date.now();
  return {
    id: identify(challenge),
    verifier: proof(challenge, code).toString('hex'),
    sent,
    expires: sent + 600_000,
    attempts: 5,
    email,
    purpose,
  };
}
export function active(s: CodeState) {
  return s.expires > Date.now() && s.attempts > 0;
}
export function matches(s: CodeState, challenge: string, code: string) {
  return (
    !!s.verifier &&
    active(s) &&
    s.id === identify(challenge) &&
    timingSafeEqual(Buffer.from(s.verifier, 'hex'), proof(challenge, code))
  );
}
