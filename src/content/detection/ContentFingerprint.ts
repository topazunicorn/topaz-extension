// src/content/detection/ContentFingerprint.ts

// A simple result type for fingerprint checks.
export interface FingerprintCheckResult {
  isNew: boolean;
  fingerprint: string;
}

export class ContentFingerprint {
  private seenFingerprints: Set<string>;
  private deletedFingerprints: Set<string>; // For "learning" from AI decisions
  private minTextLength: number;

  constructor(minTextLength: number = 10) {
    this.seenFingerprints = new Set();
    this.deletedFingerprints = new Set();
    this.minTextLength = minTextLength;
  }

  /**
   * Checks if an element's content is new or has been seen before.
   * @param element The element to check.
   * @returns A FingerprintCheckResult.
   */
  public check(element: HTMLElement): FingerprintCheckResult {
    const text = (element.innerText || element.textContent || '').trim();
    if (text.length < this.minTextLength) {
      return { isNew: false, fingerprint: '' }; // Ignore short content
    }

    const fingerprint = this.generateSimhash(text);

    if (this.seenFingerprints.has(fingerprint)) {
      return { isNew: false, fingerprint };
    }

    return { isNew: true, fingerprint };
  }

  /**
   * Adds a fingerprint to the set of seen content.
   * @param fingerprint The fingerprint to add.
   */
  public add(fingerprint: string): void {
    if (fingerprint) {
      this.seenFingerprints.add(fingerprint);
    }
  }

  // --- Hashing and Fingerprinting Logic (simplified for brevity, but functional) ---

  private generateSimhash(text: string): string {
    const normalized = text.toLowerCase().replace(/\s+/g, ' ');
    const shingles = this.createShingles(normalized, 2);
    const bitCounts = new Array(64).fill(0);

    for (const shingle of shingles) {
      const hash = this.hash64(shingle);
      for (let i = 0; i < 64; i++) {
        bitCounts[i] += (hash >> BigInt(i)) & 1n ? 1 : -1;
      }
    }

    let fingerprint = 0n;
    for (let i = 0; i < 64; i++) {
      if (bitCounts[i] > 0) {
        fingerprint |= (1n << BigInt(i));
      }
    }
    return fingerprint.toString(16).padStart(16, '0');
  }

  private createShingles = (text: string, size: number): string[] => {
    const words = text.split(' ');
    if (words.length < size) return [text];
    const shingles: string[] = [];
    for (let i = 0; i <= words.length - size; i++) {
      shingles.push(words.slice(i, i + size).join(' '));
    }
    return shingles;
  };

  private hash64 = (str: string): bigint => {
    const h1 = this.hash32(str, 0x9747b28c);
    const h2 = this.hash32(str, 0x7ed558cc);
    return (BigInt(h1) << 32n) | BigInt(h2);
  };

  private hash32 = (str: string, seed: number = 0): number => {
    let h = seed;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 2654435761);
    }
    return (h ^ h >>> 16) >>> 0;
  };
}