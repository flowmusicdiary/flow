import { Mp3Encoder } from '@breezystack/lamejs';
import { Enhancer } from './enhance';

/**
 * Codifica a .mp3 sobre la marcha las muestras del micrófono (mono, 64 kbps ≈ 0,47 MB por minuto; para escuchar
 * la práctica suena igual que a 96 kbps y ocupa un tercio menos).
 * Todo ocurre en el dispositivo: no se guarda audio sin comprimir ni se envía nada.
 */
export class Mp3Recorder {
  private enc: Mp3Encoder | null = null;
  private chunks: Uint8Array[] = [];
  private rate = 0;
  private samples = 0;
  private buf = new Int16Array(1152);
  private fill = 0;

  private enhancer: Enhancer | null = null;

  /** Activa «Audio mejorado» para la próxima toma. */
  setEnhanced(on: boolean) { if (!this.enc) this.enhancer = on ? new Enhancer() : null; }

  get recording() { return !!this.enc; }
  get seconds() { return this.rate ? this.samples / this.rate : 0; }

  /** Añade un bloque de muestras (Float32, −1…1). El primer bloque fija la frecuencia de muestreo. */
  push(data: Float32Array, rate: number) {
    if (!this.enc) {
      this.rate = rate;
      this.enc = new Mp3Encoder(1, rate, 64);
    }
    if (this.enhancer) data = this.enhancer.process(data, rate);
    for (let i = 0; i < data.length; i++) {
      const v = Math.max(-1, Math.min(1, data[i]));
      this.buf[this.fill++] = v < 0 ? v * 0x8000 : v * 0x7fff;
      if (this.fill === this.buf.length) {
        const out = this.enc.encodeBuffer(this.buf);
        if (out.length) this.chunks.push(out.slice());
        this.fill = 0;
      }
    }
    this.samples += data.length;
  }

  /** Termina y devuelve el archivo .mp3 completo, o null si no llegó audio. */
  finish(): { bytes: Uint8Array; seconds: number } | null {
    if (!this.enc) return null;
    if (this.fill) {
      const out = this.enc.encodeBuffer(this.buf.subarray(0, this.fill));
      if (out.length) this.chunks.push(out.slice());
    }
    const end = this.enc.flush();
    if (end.length) this.chunks.push(end.slice());
    const size = this.chunks.reduce((a, c) => a + c.length, 0);
    const bytes = new Uint8Array(size);
    let o = 0;
    for (const c of this.chunks) { bytes.set(c, o); o += c.length; }
    const seconds = this.seconds;
    this.enc = null; this.chunks = []; this.samples = 0; this.fill = 0;
    return { bytes, seconds };
  }
}
