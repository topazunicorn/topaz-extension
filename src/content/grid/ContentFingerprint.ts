import { FingerprintResult, AutoDeleteResult, FingerprintStats } from '../../shared/types/content';

interface ContentFingerprintOptions {
  hammingThreshold?: number;
  shingleSize?: number;
  minTextLength?: number;
}

export class ContentFingerprint {
  private hammingThreshold: number;
  private shingleSize: number;
  private minTextLength: number;
  private fingerprints: Set<string>;
  private deletedFingerprints: Set<string>;

  constructor(options: ContentFingerprintOptions = {}) {
    // Configuration
    this.hammingThreshold = options.hammingThreshold || 15; // Max bit differences for similarity
    this.shingleSize = options.shingleSize || 2; // Words per shingle
    this.minTextLength = options.minTextLength || 10; // Minimum text length to process
    this.fingerprints = new Set<string>(); // Stores 64-bit fingerprints as string
    this.deletedFingerprints = new Set<string>(); // Stores fingerprints of content marked for deletion
  }

  /**
   * Store fingerprints for multiple elements
   */
  storeFingerprints(elements: HTMLElement[]): FingerprintResult {
    const results: FingerprintResult = {
      processed: 0,
      stored: 0,
      duplicates: 0,
      skipped: 0
    };

    for (const element of elements) {
      const text = this.extractText(element);
      
      // Skip if text is too short
      if (text.length < this.minTextLength) {
        results.skipped++;
        continue;
      }

      const fingerprint = this.generateSimhash(text);
      
      // Check if similar fingerprint exists
      const exists = this.findSimilarFingerprint(fingerprint);
      
      if (!exists) {
        this.fingerprints.add(fingerprint);
        results.stored++;
      } else {
        results.duplicates++;
      }
      
      results.processed++;
    }
    
    return results;
  }

  /**
   * Check if an element's fingerprint (or similar) already exists
   */
  checkFingerprintExists(element: HTMLElement): boolean {
    const text = this.extractText(element);
    
    // Skip if text is too short
    if (text.length < this.minTextLength) {
      return false;
    }

    const fingerprint = this.generateSimhash(text);
    const similarFingerprint = this.findSimilarFingerprint(fingerprint);
    
    return !!similarFingerprint;
  }

  /**
   * Generate Simhash fingerprint from text
   */
  private generateSimhash(text: string): string {
    const normalizedText = this.normalizeText(text);
    const shingles = this.createShingles(normalizedText, this.shingleSize);
    
    // Initialize bit counters for 64 positions
    const bitCounts = new Array(64).fill(0);
    
    // Process each shingle
    for (const shingle of shingles) {
      // Get 64-bit hash for this shingle
      const hash = this.hash64(shingle);
      
      // Vote on each bit position
      for (let i = 0; i < 64; i++) {
        const bit = (hash >> BigInt(i)) & 1n;
        bitCounts[i] += bit === 1n ? 1 : -1;
      }
    }
    
    // Build final fingerprint based on votes
    let fingerprint = 0n;
    for (let i = 0; i < 64; i++) {
      if (bitCounts[i] > 0) {
        fingerprint |= (1n << BigInt(i));
      }
    }
    
    // Return as hex string for storage
    return fingerprint.toString(16).padStart(16, '0');
  }

  /**
   * Normalize text for consistent processing
   */
  private normalizeText(text: string): string {
    return text
      .toLowerCase()                    // Convert to lowercase
      .replace(/\s+/g, ' ')            // Collapse all whitespace to single spaces
      .replace(/[^\w\s]/g, '')         // Remove punctuation, keep alphanumeric + spaces
      .trim()                          // Remove leading/trailing spaces
      .replace(/\d+/g, 'NUM');         // Replace numbers with token
  }

  /**
   * Create shingles (n-grams) from text
   */
  private createShingles(text: string, size: number): string[] {
    const words = text.split(' ').filter(word => word.length > 0);
    
    if (words.length < size) {
      return [text]; // Return whole text if too short
    }
    
    const shingles: string[] = [];
    for (let i = 0; i <= words.length - size; i++) {
      shingles.push(words.slice(i, i + size).join(' '));
    }
    
    return shingles;
  }

  /**
   * Calculate Hamming distance between two fingerprints
   */
  private hammingDistance(fp1: string, fp2: string): number {
    // Convert hex strings to BigInt
    const n1 = BigInt('0x' + fp1);
    const n2 = BigInt('0x' + fp2);
    
    // XOR to find differing bits
    let xor = n1 ^ n2;
    
    // Count set bits (Brian Kernighan's algorithm)
    let count = 0;
    while (xor !== 0n) {
      xor &= xor - 1n;
      count++;
    }
    
    return count;
  }

  /**
   * Find if a similar fingerprint exists in storage
   */
  private findSimilarFingerprint(fingerprint: string): string | null {
    for (const stored of this.fingerprints) {
      const distance = this.hammingDistance(fingerprint, stored);
      
      if (distance <= this.hammingThreshold) {
        return stored;
      }
    }
    
    return null;
  }

  /**
   * Generate 64-bit hash from string
   */
  private hash64(str: string): bigint {
    // Use two different 32-bit hashes to create 64-bit hash
    const h1 = this.hash32(str, 0x9747b28c);
    const h2 = this.hash32(str, 0x7ed558cc);
    
    // Combine into 64-bit value
    return (BigInt(h1) << 32n) | BigInt(h2);
  }

  /**
   * Simple 32-bit hash function (murmur-inspired)
   */
  private hash32(str: string, seed: number = 0): number {
    let hash = seed;
    
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    // Final mixing
    hash ^= hash >>> 16;
    hash = Math.imul(hash, 0x85ebca6b);
    hash ^= hash >>> 13;
    hash = Math.imul(hash, 0xc2b2ae35);
    hash ^= hash >>> 16;
    
    return hash >>> 0; // Ensure unsigned 32-bit
  }

  /**
   * Extract text from element
   */
  private extractText(element: HTMLElement): string {
    return (element.innerText || element.textContent || '').trim();
  }

  /**
   * Clear all stored fingerprints
   */
  clear(): void {
    this.fingerprints.clear();
    this.deletedFingerprints.clear();
  }
  
  /**
   * Get statistics about stored fingerprints
   */
  getStats(): FingerprintStats {
    return {
      totalFingerprints: this.fingerprints.size,
      deletedFingerprints: this.deletedFingerprints.size,
      hammingThreshold: this.hammingThreshold,
      shingleSize: this.shingleSize,
      minTextLength: this.minTextLength
    };
  }
  
  /**
   * Set Hamming distance threshold
   */
  setHammingThreshold(threshold: number): void {
    this.hammingThreshold = threshold;
  }

  /**
   * Check if content should be automatically deleted based on previous AI decisions
   */
  checkForAutoDelete(element: HTMLElement): AutoDeleteResult {
    const text = this.extractText(element);
    
    // Skip if text is too short
    if (text.length < this.minTextLength) {
      return { shouldDelete: false, reason: 'text_too_short' };
    }
    
    const fingerprint = this.generateSimhash(text);
    
    // Check if similar deleted fingerprint exists
    const deletedMatch = this.findSimilarDeletedFingerprint(fingerprint);
    
    if (deletedMatch) {
      const distance = this.hammingDistance(fingerprint, deletedMatch);
      return { 
        shouldDelete: true, 
        reason: 'similar_to_deleted',
        matchedFingerprint: deletedMatch,
        distance: distance
      };
    } else {
      return { shouldDelete: false, reason: 'no_deleted_match' };
    }
  }

  /**
   * Mark fingerprints as deleted based on elements that were hidden by AI
   */
  markFingerprintsAsDeleted(elements: HTMLElement[]): FingerprintResult {
    const results: FingerprintResult = {
      processed: 0,
      stored: 0,
      duplicates: 0,
      skipped: 0
    };

    for (const element of elements) {
      const text = this.extractText(element);
      
      // Skip if text is too short
      if (text.length < this.minTextLength) {
        results.skipped++;
        continue;
      }

      const fingerprint = this.generateSimhash(text);
      
      // Check if already marked as deleted
      const alreadyDeleted = this.findSimilarDeletedFingerprint(fingerprint);
      
      if (!alreadyDeleted) {
        this.deletedFingerprints.add(fingerprint);
        results.stored++;
      } else {
        results.duplicates++;
      }
      
      results.processed++;
    }
    
    return results;
  }

  /**
   * Find if a similar deleted fingerprint exists
   */ 
  private findSimilarDeletedFingerprint(fingerprint: string): string | null {
    for (const deletedFingerprint of this.deletedFingerprints) {
      const distance = this.hammingDistance(fingerprint, deletedFingerprint);
      if (distance <= this.hammingThreshold) {
        return deletedFingerprint;
      }
    }
    return null;
  }
}