// Dateiformat: 16 Byte Salt, 12 Byte IV, AES-256-GCM-Daten.
async function schluessel(passwort, salt, zweck) {
  const roh = await crypto.subtle.importKey('raw', new TextEncoder().encode(passwort), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    roh, { name: 'AES-GCM', length: 256 }, false, [zweck]);
}

export async function verschluesseln(text, passwort) {
  const kopf = crypto.getRandomValues(new Uint8Array(28));
  const salt = kopf.slice(0, 16), iv = kopf.slice(16);
  const daten = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await schluessel(passwort, salt, 'encrypt'), new TextEncoder().encode(text));
  return new Uint8Array(await new Blob([kopf, daten]).arrayBuffer());
}

export async function entschluesseln(bytes, passwort) {
  const salt = bytes.slice(0, 16), iv = bytes.slice(16, 28);
  const daten = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await schluessel(passwort, salt, 'decrypt'), bytes.slice(28));
  return new TextDecoder().decode(daten);
}
