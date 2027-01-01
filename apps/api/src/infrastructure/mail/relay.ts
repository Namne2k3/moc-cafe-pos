import { request } from 'node:http';

export function relay(socketPath: string, email: string, code: string, purpose: string) {
  return new Promise<void>((resolve, reject) => {
    const body = JSON.stringify({ email, code, purpose });
    const req = request(
      {
        socketPath,
        path: '/otp',
        method: 'POST',
        agent: false,
        signal: AbortSignal.timeout(18_000),
        headers: { 'content-length': Buffer.byteLength(body), 'content-type': 'application/json' },
      },
      (res) => {
        res.resume();
        if (res.statusCode === 204) resolve();
        else reject(Error('OTP unavailable'));
      },
    );
    req.on('error', reject);
    req.end(body);
  });
}
