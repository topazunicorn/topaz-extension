/**
 * Type definitions for Topaz Extension
 * These JSDoc typedefs provide type safety without TypeScript compilation
 */

/**
 * @typedef {Object} Grid
 * @property {string} id - Unique grid identifier
 * @property {HTMLElement} element - Grid container element
 * @property {GridChild[]} children - Child elements within the grid
 */

/**
 * @typedef {Object} GridChild
 * @property {string} id - Unique child identifier
 * @property {HTMLElement} element - DOM element
 * @property {string} text - Extracted text content
 * @property {boolean} [isHidden] - Whether the element is hidden
 */

/**
 * @typedef {Object} GridStructure
 * @property {string} timestamp - ISO timestamp
 * @property {number} totalGrids - Total number of grids
 * @property {GridData[]} grids - Array of grid data
 */

/**
 * @typedef {Object} GridData
 * @property {string} id - Grid identifier
 * @property {number} totalChildren - Total children in grid
 * @property {string} gridText - Text content of grid
 * @property {GridChildData[]} children - Child element data
 */

/**
 * @typedef {Object} GridChildData
 * @property {string} id - Child identifier
 * @property {string} text - Text content
 */

/**
 * @typedef {Object} HidingInstruction
 * @property {string} gridId - Grid ID
 * @property {string[]} elementsToHideIds - Element IDs to hide
 */

/**
 * @typedef {Object} ExtensionConfig
 * @property {string[]} tagsToIgnore - Tags to ignore during extraction
 * @property {string[]} [tagsToCollapse] - Tags to auto-collapse
 * @property {string} hidingMethod - Method for hiding elements ('display', 'visibility', 'opacity')
 * @property {boolean} showBlockCounter - Whether to show block counter
 * @property {boolean} [skipExtraction] - Whether to skip extraction
 * @property {string} [urlPattern] - URL pattern for config matching
 */

/**
 * @typedef {Object} SiteConfig
 * @property {string} siteName - Name of the site
 * @property {string} urlPattern - Regex pattern for URL matching
 * @property {ExtensionConfig} config - Site-specific configuration
 */

/**
 * @typedef {Object} AutoDeleteResult
 * @property {boolean} shouldDelete - Whether element should be auto-deleted
 * @property {string} [reason] - Reason for deletion
 * @property {string} [matchedFingerprint] - Matched fingerprint if applicable
 */

/**
 * @typedef {Object} FingerprintCheckResult
 * @property {boolean} shouldProcess - Whether to process this element
 * @property {AutoDeleteResult} autoDeleteResult - Auto-delete check result
 * @property {boolean} hasFingerprint - Whether element has existing fingerprint
 */

/**
 * @typedef {Object} StorageResult
 * @property {number} processed - Number of elements processed
 * @property {number} stored - Number of fingerprints stored
 * @property {number} duplicates - Number of duplicates found
 * @property {number} [skipped] - Number of elements skipped
 */

/**
 * @typedef {Object} MessageResponse
 * @property {boolean} success - Whether operation was successful
 * @property {string} message - Response message
 * @property {*} [data] - Optional response data
 * @property {string} [error] - Error message if failed
 */

/**
 * @typedef {Object} ElementState
 * @property {boolean} hidden - Whether element is hidden
 * @property {string} [originalDisplay] - Original display style
 * @property {string} [originalVisibility] - Original visibility style
 * @property {string} [originalOpacity] - Original opacity style
 */

/**
 * @typedef {Object} AnalysisRequest
 * @property {string} type - Message type
 * @property {GridStructure} gridStructure - Grid structure to analyze
 */

/**
 * @typedef {Object} AnalysisResponse
 * @property {boolean} success - Whether analysis was successful
 * @property {boolean} analysisRequired - Whether analysis is required
 * @property {HidingInstruction[]} [instructions] - Hiding instructions
 * @property {string} [error] - Error message if failed
 */

/**
 * @typedef {Object} UserSettings
 * @property {boolean} extensionEnabled - Whether extension is enabled
 * @property {boolean} showBlockCounter - Whether to show block counter
 * @property {string} defaultHidingMethod - Default hiding method
 */

/**
 * @typedef {Object} BlockStats
 * @property {number} totalBlocked - Total elements blocked
 * @property {number} sessionBlocked - Elements blocked this session
 * @property {Object<string, number>} byDomain - Blocks by domain
 */

/**
 * @typedef {'display' | 'visibility' | 'opacity'} HidingMethod
 */

/**
 * @typedef {'ANALYZE_GRID_STRUCTURE' | 'CHECK_ANALYSIS_REQUIRED' | 'HIDE_GRID_CHILDREN' | 'CONTENT_BLOCKED' | 'EXTENSION_TOGGLED' | 'GET_EXTENSION_STATE' | 'ENABLE' | 'DISABLE' | 'URL_CHANGED' | 'ERROR'} MessageType
 */
