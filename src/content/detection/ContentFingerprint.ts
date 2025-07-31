// src/content/detection/ContentFingerprint.ts

interface ContentFingerprintOptions {
  hammingThreshold?: number;
  shingleSize?: number;
  minTextLength?: number;
}

interface AutoDeleteResult {
  shouldDelete: boolean;
  reason: 'text_too_short' | 'similar_to_deleted' | 'no_deleted_match';
}

export class ContentFingerprint {
  private hammingThreshold: number;
  private shingleSize: number;
  private minTextLength: number;
  private fingerprints: Set<string>;
  private deletedFingerprints: Set<string>;

  constructor(options: ContentFingerprintOptions = {}) {
    this.hammingThreshold = options.hammingThreshold || 15;
    this.shingleSize = options.shingleSize || 2;
    this.minTextLength = options.minTextLength || 10;
    this.fingerprints = new Set<string>();
    this.deletedFingerprints = new Set<string>();
  }

  public storeFingerprints(elements: HTMLElement[]): void {
    for (const element of elements) {
      const text = this.extractText(element);
      if (text.length < this.minTextLength) continue;
      const fingerprint = this.generateSimhash(text);
      if (!this.findSimilarFingerprint(fingerprint)) {
        this.fingerprints.add(fingerprint);
      }
    }
  }

  public checkFingerprintExists(element: HTMLElement): boolean {
    const text = this.extractText(element);
    if (text.length < this.minTextLength) return false;
    const fingerprint = this.generateSimhash(text);
    return !!this.findSimilarFingerprint(fingerprint);
  }

  public checkForAutoDelete(element: HTMLElement): AutoDeleteResult {
    const text = this.extractText(element);
    if (text.length < this.minTextLength) {
      return { shouldDelete: false, reason: 'text_too_short' };
    }
    const fingerprint = this.generateSimhash(text);
    const deletedMatch = this.findSimilarDeletedFingerprint(fingerprint);
    if (deletedMatch) {
      return { shouldDelete: true, reason: 'similar_to_deleted' };
    }
    return { shouldDelete: false, reason: 'no_deleted_match' };
  }

  public markFingerprintsAsDeleted(elements: HTMLElement[]): void {
    for (const element of elements) {
      const text = this.extractText(element);
      if (text.length < this.minTextLength) continue;
      const fingerprint = this.generateSimhash(text);
      if (!this.findSimilarDeletedFingerprint(fingerprint)) {
        this.deletedFingerprints.add(fingerprint);
      }
    }
  }
  
  public clear(): void {
    this.fingerprints.clear();
    this.deletedFingerprints.clear();
  }

  private findSimilarFingerprint(fingerprint: string): string | null {
    for (const stored of this.fingerprints) {
      if (this.hammingDistance(fingerprint, stored) <= this.hammingThreshold) {
        return stored;
      }
    }
    return null;
  }

  private findSimilarDeletedFingerprint(fingerprint: string): string | null {
    for (const deleted of this.deletedFingerprints) {
      if (this.hammingDistance(fingerprint, deleted) <= this.hammingThreshold) {
        return deleted;
      }
    }
    return null;
  }

  private hammingDistance(fp1: string, fp2: string): number {
    const n1 = BigInt('0x' + fp1);
    const n2 = BigInt('0x' + fp2);
    let xor = n1 ^ n2;
    let count = 0;
    while (xor > 0n) {
      xor &= (xor - 1n);
      count++;
    }
    return count;
  }

  private generateSimhash(text: string): string {
    const normalizedText = this.normalizeText(text);
    const shingles = this.createShingles(normalizedText, this.shingleSize);
    const bitCounts = new Array(64).fill(0);
    for (const shingle of shingles) {
      const hash = this.hash64(shingle);
      for (let i = 0; i < 64; i++) {
        bitCounts[i] += (hash >> BigInt(i)) & 1n ? 1 : -1;
      }
    }
    let fingerprint = 0n;
    for (let i = 0; i < 64; i++) {
      if (bitCounts[i] > 0) fingerprint |= (1n << BigInt(i));
    }
    return fingerprint.toString(16).padStart(16, '0');
  }

  private hash64(str: string): bigint {
    const h1 = this.hash32(str, 0x9747b28c);
    const h2 = this.hash32(str, 0x7ed558cc);
    return (BigInt(h1) << 32n) | BigInt(h2);
  }

  private hash32(str: string, seed = 0): number {
    let h = seed;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h) + str.charCodeAt(i);
      h |= 0;
    }
    return h;
  }

  private normalizeText(text: string): string {
    return text.toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim();
  }

  private createShingles(text: string, size: number): string[] {
    const words = text.split(' ').filter(Boolean);
    if (words.length < size) return words.length > 0 ? [text] : [];
    const shingles: string[] = [];
    for (let i = 0; i <= words.length - size; i++) {
      shingles.push(words.slice(i, i + size).join(' '));
    }
    return shingles;
  }

  private extractText(element: HTMLElement): string {
    return (element.innerText || element.textContent || '').trim();
  }
}