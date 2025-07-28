// @ts-nocheck - Chrome extension content script using global objects

interface DeleteMarkingResult {
    processed: number;
    marked: number;
    alreadyDeleted: number;
    skipped: number;
}

interface AutoDeleteResult {
    shouldDelete: boolean;
    reason: 'text_too_short' | 'similar_to_deleted' | 'no_deleted_match';
    matchedFingerprint?: string;
    distance?: number;
}

interface FingerprintStats {
    totalFingerprints: number;
    deletedFingerprints: number;
    hammingThreshold: number;
    shingleSize: number;
    minTextLength: number;
}

class ContentFingerprint {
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
     * @param elements - DOM elements to process
     * @returns Statistics about the operation
     */
    public storeFingerprints(elements: HTMLElement[]): FingerprintResult {
        const results: FingerprintResult = {
            processed: 0,
            stored: 0,
            duplicates: 0,
            skipped: 0
        };

        for (const element of elements) {
            const text: string = this.extractText(element);
            
            // Skip if text is too short
            if (text.length < this.minTextLength) {
                results.skipped++;
                continue;
            }

            const fingerprint: string = this.generateSimhash(text);
            
            // Check if similar fingerprint exists
            const exists: string | null = this.findSimilarFingerprint(fingerprint);
            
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
     * @param element - DOM element to check
     * @returns True if similar content exists
     */
    public checkFingerprintExists(element: HTMLElement): boolean {
        const text: string = this.extractText(element);
        
        // Skip if text is too short
        if (text.length < this.minTextLength) {
            return false;
        }

        const fingerprint: string = this.generateSimhash(text);
        const similarFingerprint: string | null = this.findSimilarFingerprint(fingerprint);
        
        return !!similarFingerprint;
    }

    /**
     * Generate Simhash fingerprint from text
     * @param text - Text to hash
     * @returns 64-bit fingerprint as string
     */
    private generateSimhash(text: string): string {
        const normalizedText: string = this.normalizeText(text);
        const shingles: string[] = this.createShingles(normalizedText, this.shingleSize);
        
        // Initialize bit counters for 64 positions
        const bitCounts: number[] = new Array(64).fill(0);
        
        // Process each shingle
        for (const shingle of shingles) {
            // Get 64-bit hash for this shingle
            const hash: bigint = this.hash64(shingle);
            
            // Vote on each bit position
            for (let i = 0; i < 64; i++) {
                const bit: bigint = (hash >> BigInt(i)) & 1n;
                bitCounts[i] += bit === 1n ? 1 : -1;
            }
        }
        
        // Build final fingerprint based on votes
        let fingerprint: bigint = 0n;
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
     * @param text - Raw text to normalize
     * @returns Normalized text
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
     * @param text - Normalized text
     * @param size - Shingle size (words)
     * @returns Array of shingles
     */
    private createShingles(text: string, size: number): string[] {
        const words: string[] = text.split(' ').filter(word => word.length > 0);
        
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
     * @param fp1 - First fingerprint (hex string)
     * @param fp2 - Second fingerprint (hex string)
     * @returns Number of differing bits
     */
    private hammingDistance(fp1: string, fp2: string): number {
        // Convert hex strings to BigInt
        const n1: bigint = BigInt('0x' + fp1);
        const n2: bigint = BigInt('0x' + fp2);
        
        // XOR to find differing bits
        let xor: bigint = n1 ^ n2;
        
        // Count set bits (Brian Kernighan's algorithm)
        let count: number = 0;
        while (xor !== 0n) {
            xor &= xor - 1n;
            count++;
        }
        
        return count;
    }

    /**
     * Find if a similar fingerprint exists in storage
     * @param fingerprint - Fingerprint to check
     * @returns Similar fingerprint if found, null otherwise
     */
    private findSimilarFingerprint(fingerprint: string): string | null {
        for (const stored of this.fingerprints) {
            const distance: number = this.hammingDistance(fingerprint, stored);
            
            if (distance <= this.hammingThreshold) {
                return stored;
            }
        }
        
        return null;
    }

    /**
     * Generate 64-bit hash from string
     * @param str - String to hash
     * @returns 64-bit hash
     */
    private hash64(str: string): bigint {
        // Use two different 32-bit hashes to create 64-bit hash
        const h1: number = this.hash32(str, 0x9747b28c);
        const h2: number = this.hash32(str, 0x7ed558cc);
        
        // Combine into 64-bit value
        return (BigInt(h1) << 32n) | BigInt(h2);
    }

    /**
     * Simple 32-bit hash function (murmur-inspired)
     * @param str - String to hash
     * @param seed - Hash seed
     * @returns 32-bit hash
     */
    private hash32(str: string, seed: number = 0): number {
        let hash: number = seed;
        
        for (let i = 0; i < str.length; i++) {
            const char: number = str.charCodeAt(i);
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
     * @param element - DOM element
     * @returns Extracted text
     */
    private extractText(element: HTMLElement): string {
        return (element.innerText || element.textContent || '').trim();
    }

    /**
     * Clear all stored fingerprints
     */
    public clear(): void {
        this.fingerprints.clear();
        this.deletedFingerprints.clear();
    }
    
    /**
     * Get statistics about stored fingerprints
     * @returns Statistics
     */
    public getStats(): FingerprintStats {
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
     * @param threshold - New threshold value
     */
    public setHammingThreshold(threshold: number): void {
        this.hammingThreshold = threshold;
    }

    /**
     * Check if content should be automatically deleted based on previous AI decisions
     * @param element - DOM element to check
     * @returns Result object with shouldDelete flag and match info
     */
    public checkForAutoDelete(element: HTMLElement): AutoDeleteResult {
        const text: string = this.extractText(element);
        
        // Skip if text is too short
        if (text.length < this.minTextLength) {
            return { shouldDelete: false, reason: 'text_too_short' };
        }
        
        const fingerprint: string = this.generateSimhash(text);
        
        // Check if similar deleted fingerprint exists
        const deletedMatch: string | null = this.findSimilarDeletedFingerprint(fingerprint);
        
        if (deletedMatch) {
            const distance: number = this.hammingDistance(fingerprint, deletedMatch);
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
     * @param elements - DOM elements that were marked for deletion
     * @returns Statistics about the marking operation
     */
    public markFingerprintsAsDeleted(elements: HTMLElement[]): DeleteMarkingResult {
        const results: DeleteMarkingResult = {
            processed: 0,
            marked: 0,
            alreadyDeleted: 0,
            skipped: 0
        };

        for (const element of elements) {
            const text: string = this.extractText(element);
            
            // Skip if text is too short
            if (text.length < this.minTextLength) {
                results.skipped++;
                continue;
            }

            const fingerprint: string = this.generateSimhash(text);
            
            // Check if already marked as deleted
            const alreadyDeleted: string | null = this.findSimilarDeletedFingerprint(fingerprint);
            
            if (!alreadyDeleted) {
                this.deletedFingerprints.add(fingerprint);
                results.marked++;
            } else {
                results.alreadyDeleted++;
            }
            
            results.processed++;
        }
        
        return results;
    }

    /**
     * Find if a similar deleted fingerprint exists
     * @param fingerprint - Fingerprint to check
     * @returns Similar deleted fingerprint or null
     */ 
    private findSimilarDeletedFingerprint(fingerprint: string): string | null {
        for (const deletedFingerprint of this.deletedFingerprints) {
            const distance: number = this.hammingDistance(fingerprint, deletedFingerprint);
            if (distance <= this.hammingThreshold) {
                return deletedFingerprint;
            }
        }
        return null;
    }
}

// Make ContentFingerprint available globally for content scripts
window.TopazContent = window.TopazContent || {};
window.TopazContent.ContentFingerprint = ContentFingerprint;