// The one Node function the tests use, so the library's own source is still checked without Node's types.
declare module "node:fs" {
  export function readFileSync(path: URL, encoding: "utf8"): string;
}
