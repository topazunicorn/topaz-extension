/* eslint-disable no-console */
/**
 * URL matching and normalization utilities
 * Provides consistent URL handling across the extension
 */

/**
 * Extract hostname from a URL string
 * @param {string} url - URL to extract hostname from
 * @returns {string|null} Hostname or null if invalid URL
 */
export function extractHostname(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname;
  } catch (error) {
    console.warn('Invalid URL provided to extractHostname:', url);
    return null;
  }
}

/**
 * Normalize hostname by removing www. prefix and converting to lowercase
 * @param {string} hostname - Hostname to normalize
 * @returns {string} Normalized hostname
 */
export function normalizeHostname(hostname) {
  if (!hostname) {
    return '';
  }
  return hostname.toLowerCase().replace(/^www\./, '');
}

/**
 * Extract and normalize hostname from URL
 * @param {string} url - URL to process
 * @returns {string|null} Normalized hostname or null if invalid
 */
export function extractNormalizedHostname(url) {
  const hostname = extractHostname(url);
  return hostname ? normalizeHostname(hostname) : null;
}

/**
 * Check if a URL matches a given hostname pattern
 * Supports exact matches and subdomain wildcards
 * @param {string} url - URL to check
 * @param {string} pattern - Hostname pattern (e.g., 'example.com', '*.example.com')
 * @returns {boolean} True if URL matches pattern
 */
export function matchesHostnamePattern(url, pattern) {
  const hostname = extractNormalizedHostname(url);
  if (!hostname || !pattern) {
    return false;
  }

  const normalizedPattern = normalizeHostname(pattern);

  // Exact match
  if (hostname === normalizedPattern) {
    return true;
  }

  // Wildcard subdomain match (*.example.com)
  if (normalizedPattern.startsWith('*.')) {
    const baseDomain = normalizedPattern.substring(2);
    return hostname.endsWith('.' + baseDomain) || hostname === baseDomain;
  }

  // Parent domain match (example.com matches www.example.com and sub.example.com)
  return hostname.endsWith('.' + normalizedPattern);
}

/**
 * Check if a URL matches a regex pattern
 * @param {string} url - URL to check
 * @param {string|RegExp} pattern - Regex pattern (string or RegExp object)
 * @returns {boolean} True if URL matches pattern
 */
export function matchesPattern(url, pattern) {
  if (!url || !pattern) {
    return false;
  }

  try {
    const regex = typeof pattern === 'string' ? new RegExp(pattern) : pattern;
    return regex.test(url);
  } catch (error) {
    console.error('Invalid regex pattern:', pattern, error);
    return false;
  }
}

/**
 * Find the first matching site config for a given URL
 * @param {string} url - URL to match
 * @param {Object} siteConfigs - Object mapping site names to configs
 * @returns {Object|null} Object with siteName and config, or null if no match
 */
export function findMatchingConfig(url, siteConfigs) {
  if (!url || !siteConfigs) {
    return null;
  }

  for (const [siteName, siteConfig] of Object.entries(siteConfigs)) {
    if (siteConfig.urlPattern && matchesPattern(url, siteConfig.urlPattern)) {
      return { siteName, config: siteConfig };
    }
  }

  return null;
}

/**
 * Check if a URL is from an allowed website
 * @param {string} url - URL to check
 * @param {Array<string>} allowedSites - Array of allowed hostnames
 * @returns {boolean} True if URL is from an allowed site
 */
export function isAllowedWebsite(url, allowedSites) {
  if (!url || !allowedSites || !Array.isArray(allowedSites)) {
    return false;
  }

  const hostname = extractNormalizedHostname(url);
  if (!hostname) {
    return false;
  }

  return allowedSites.some((allowedSite) => {
    const normalizedAllowedSite = normalizeHostname(allowedSite);
    return hostname === normalizedAllowedSite || hostname.endsWith('.' + normalizedAllowedSite);
  });
}

/**
 * Get the base domain from a hostname (e.g., 'www.example.com' -> 'example.com')
 * @param {string} hostname - Hostname to process
 * @returns {string} Base domain
 */
export function getBaseDomain(hostname) {
  if (!hostname) {
    return '';
  }

  const normalized = normalizeHostname(hostname);
  const parts = normalized.split('.');

  // Handle special cases (e.g., co.uk, com.au)
  if (parts.length >= 3) {
    const sld = parts[parts.length - 2];

    // Common two-part TLDs
    const twoPartTLDs = ['co', 'com', 'org', 'net', 'gov', 'edu', 'ac'];
    if (twoPartTLDs.includes(sld) && parts.length > 2) {
      return parts.slice(-3).join('.');
    }
  }

  // Default: take last two parts
  if (parts.length >= 2) {
    return parts.slice(-2).join('.');
  }

  return normalized;
}
