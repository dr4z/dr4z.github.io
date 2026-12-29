import { entschluesseln } from './krypto.js';

const bereich = document.getElementById('privat');
const feld = document.getElementById('passwort');
const knopf = bereich.querySelector('button');
const meldung = document.getElementById('meldung');

bereich.querySelector('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  meldung.textContent = '';
  knopf.disabled = true;
  try {
    const antwort = await fetch('privat.bin');
    if (!antwort.ok) throw new Error(antwort.status);
    bereich.innerHTML = await entschluesseln(new Uint8Array(await antwort.arrayBuffer()), feld.value);
    // iOS lädt Dokumente aus Blob-Adressen zuverlässiger als aus data:-Adressen.
    for (const a of bereich.querySelectorAll('a[href^="data:"]')) {
      a.href = URL.createObjectURL(await (await fetch(a.href)).blob());
    }
    bereich.querySelector('h1')?.focus();
  } catch (fehler) {
    const falsch = fehler.name === 'OperationError';
    meldung.textContent = falsch
      ? 'Das Passwort stimmt nicht. Bitte noch einmal eingeben.'
      : 'Der Bereich konnte nicht geladen werden. Bitte später erneut versuchen.';
    if (falsch) feld.select();
  } finally {
    knopf.disabled = false;
  }
});
