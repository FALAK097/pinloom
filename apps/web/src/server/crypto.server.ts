const encoder = new TextEncoder()

// Cloudflare Workers caps Web Crypto PBKDF2 at 100,000 iterations.
const PBKDF2_ITERATIONS = 100_000
const PBKDF2_HASH_BYTES = 32
const PBKDF2_SALT_BYTES = 16
const PBKDF2_PREFIX = 'pbkdf2$sha256'

function webCrypto(): Crypto {
  return globalThis.crypto
}

export function randomUUID(): string {
  return webCrypto().randomUUID()
}

export function randomId(prefix: string): string {
  return `${prefix}_${randomUUID()}`
}

export function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(length))
  webCrypto().getRandomValues(bytes)
  return bytes
}

export function bytesToHex(bytes: Uint8Array): string {
  let out = ''
  for (const byte of bytes) out += byte.toString(16).padStart(2, '0')
  return out
}

export function randomHex(byteLength: number): string {
  return bytesToHex(randomBytes(byteLength))
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

export function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(new ArrayBuffer(binary.length))
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

export function randomToken(byteLength = 32): string {
  return bytesToBase64Url(randomBytes(byteLength))
}

export function randomPublicKey(): string {
  return `pk_live_${randomHex(12)}`
}

export async function sha256Hex(input: string | Uint8Array<ArrayBuffer>): Promise<string> {
  const data: Uint8Array<ArrayBuffer> = typeof input === 'string' ? encoder.encode(input) : input
  const digest = await webCrypto().subtle.digest('SHA-256', data)
  return bytesToHex(new Uint8Array(digest))
}

export async function sha256Base64Url(input: string | Uint8Array<ArrayBuffer>): Promise<string> {
  const data: Uint8Array<ArrayBuffer> = typeof input === 'string' ? encoder.encode(input) : input
  const digest = await webCrypto().subtle.digest('SHA-256', data)
  return bytesToBase64Url(new Uint8Array(digest))
}

export async function hmacSha256Base64Url(secret: string, input: string): Promise<string> {
  const key = await webCrypto().subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await webCrypto().subtle.sign('HMAC', key, encoder.encode(input))
  return bytesToBase64Url(new Uint8Array(signature))
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  return timingSafeEqualBytes(encoder.encode(a), encoder.encode(b))
}

export function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i]
  return diff === 0
}

async function derivePassword(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array<ArrayBuffer>> {
  const key = await webCrypto().subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await webCrypto().subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    key,
    PBKDF2_HASH_BYTES * 8,
  )
  return new Uint8Array(bits)
}

// Stored format: pbkdf2$sha256$<iterations>$<saltB64>$<hashB64>
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(PBKDF2_SALT_BYTES)
  const hash = await derivePassword(password, salt, PBKDF2_ITERATIONS)
  return `${PBKDF2_PREFIX}$${PBKDF2_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(hash)}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 5) return false
  if (parts[0] !== 'pbkdf2' || parts[1] !== 'sha256') return false
  const iterations = Number(parts[2])
  if (!Number.isInteger(iterations) || iterations < 1_000 || iterations > 2_000_000) return false
  let salt: Uint8Array<ArrayBuffer>
  let expected: Uint8Array<ArrayBuffer>
  try {
    salt = base64ToBytes(parts[3])
    expected = base64ToBytes(parts[4])
  } catch {
    return false
  }
  if (salt.length === 0 || expected.length === 0) return false
  try {
    const actual = await derivePassword(password, salt, iterations)
    return timingSafeEqualBytes(actual, expected)
  } catch {
    return false
  }
}

// Valid-format hash used to keep login timing similar when the account does not exist.
export const DUMMY_PASSWORD_HASH =
  'pbkdf2$sha256$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='
