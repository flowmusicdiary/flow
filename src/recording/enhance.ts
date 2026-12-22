/**
 * «Audio mejorado»: arregla lo típico del micrófono del móvil, en el propio dispositivo y
 * mientras se graba.
 * 1. Quita los graves sordos (golpes en la mesa, tráfico, aire acondicionado) por debajo de 70 Hz.
 * 2. Baja el ruido de fondo de la sala en las pausas (puerta de ruido suave, máximo −12 dB).
 * 3. Iguala el volumen: sube lo que suena flojo y contiene los fuertes (compresor suave).
 * 4. Limitador final para que nunca sature.
 */
export class Enhancer {
  private rate = 0;
  // Filtro paso alto (biquad).
  private b0 = 1; private b1 = 0; private b2 = 0; private a1 = 0; private a2 = 0;
  private x1 = 0; private x2 = 0; private y1 = 0; private y2 = 0;
  // Envolventes.
  private env = 0;          // nivel rápido (para el compresor)
  private slow = 0;         // nivel lento (para medir el ruido de fondo)
  private floor = 1e-3;     // ruido de fondo estimado
  private gate = 1;         // ganancia de la puerta de ruido
  private comp = 1;         // ganancia del compresor
  private aAtt = 0; private aRel = 0; private aSlow = 0; private aGate = 0;

  private setup(rate: number) {
    this.rate = rate;
    const f = 70, q = Math.SQRT1_2;
    const w = (2 * Math.PI * f) / rate, cos = Math.cos(w), alpha = Math.sin(w) / (2 * q);
    const a0 = 1 + alpha;
    this.b0 = (1 + cos) / 2 / a0; this.b1 = -(1 + cos) / a0; this.b2 = (1 + cos) / 2 / a0;
    this.a1 = (-2 * cos) / a0; this.a2 = (1 - alpha) / a0;
    const k = (ms: number) => Math.exp(-1 / ((ms / 1000) * rate));
    this.aAtt = k(10); this.aRel = k(180); this.aSlow = k(400); this.aGate = k(60);
  }

  /** Procesa el bloque y devuelve uno nuevo (no toca el original, que usa el detector). */
  process(input: Float32Array, rate: number): Float32Array {
    if (rate !== this.rate) this.setup(rate);
    const out = new Float32Array(input.length);
    const threshold = 0.063; // −24 dBFS
    const ratio = 3;
    const makeup = 2.0;      // +6 dB
    for (let i = 0; i < input.length; i++) {
      // 1. Paso alto.
      const x = input[i];
      const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
      this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
      const a = Math.abs(y);
      // 2. Ruido de fondo: sigue al nivel lento, baja rápido y sube muy despacio.
      this.slow = this.aSlow * this.slow + (1 - this.aSlow) * a;
      if (this.slow < this.floor) this.floor = this.slow;
      else this.floor += (this.slow - this.floor) * 0.000002;
      const open = this.slow > this.floor * 2.5 ? 1 : 0.25; // −12 dB en las pausas
      this.gate = this.aGate * this.gate + (1 - this.aGate) * open;
      // 3. Compresor.
      const c = a > this.env ? this.aAtt : this.aRel;
      this.env = c * this.env + (1 - c) * a;
      const target = this.env > threshold ? Math.pow(this.env / threshold, 1 / ratio - 1) : 1;
      this.comp = target;
      let v = y * this.gate * this.comp * makeup;
      // 4. Limitador suave (−1 dBFS).
      const lim = 0.89;
      if (v > lim) v = lim + (1 - lim) * Math.tanh((v - lim) / (1 - lim));
      else if (v < -lim) v = -lim - (1 - lim) * Math.tanh((-v - lim) / (1 - lim));
      out[i] = v;
    }
    return out;
  }
}
