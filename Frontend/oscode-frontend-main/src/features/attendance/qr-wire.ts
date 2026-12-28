// Lossless transport only. The API still validates the original signed JWT.
const encode = (s: string) => btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const decode = (s: string) => atob(s.replaceAll("-", "+").replaceAll("_", "/"));
const header = encode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
const prefix = "OC1:";

export function expandQr(value: string): string {
  if (!value.startsWith(prefix) || value.length !== 106) return value;
  try {
    const raw = decode(value.slice(prefix.length));
    const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    const uuid = (offset: number) => Array.from(bytes.slice(offset, offset + 16),
      (b, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + b.toString(16).padStart(2, "0")).join("");
    const payload = encode(JSON.stringify({
      iss: "oscode-attendance", event_id: view.getUint32(0),
      session_id: uuid(4), jti: uuid(20),
      iat: view.getUint32(36), exp: view.getUint32(40),
    }));
    return [header, payload, encode(raw.slice(44))].join(".");
  } catch { return value; }
}

export function compactQr(token: string): string {
  try {
    const [, body, signature] = token.split(".");
    const p = JSON.parse(decode(body));
    const bytes = new Uint8Array(76);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, p.event_id);
    const ids = (p.session_id + p.jti).replaceAll("-", "");
    for (let i = 0; i < 32; i++) bytes[4+i] = parseInt(ids.slice(i*2, i*2+2), 16);
    view.setUint32(36, p.iat);
    view.setUint32(40, p.exp);
    bytes.set(Uint8Array.from(decode(signature), c => c.charCodeAt(0)), 44);
    const wire = prefix + encode(String.fromCharCode(...bytes));
    return expandQr(wire) === token ? wire : token;
  } catch { return token; }
}
