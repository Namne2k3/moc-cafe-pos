import { post } from './http';

export type Mutation<Input, Result> = Readonly<{
  path: string;
  send: (input: Input, key: string) => Promise<Result>;
}>;

export function mutation<Input, Result = unknown>(path: string): Mutation<Input, Result> {
  return { path, send: (input, key) => post<Result>(path, input, key) };
}
