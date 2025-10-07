/**
 * ========================================
 * ERROR SANITIZATION UTILITY
 * ========================================
 * 
 * Utility untuk membersihkan error messages dari informasi sensitif
 * seperti IP address, database details, file paths, dll
 * 
 * Author: BRIN LAPAN
 * Date: October 2025
 */

/* eslint-env node */
/* global process */

/**
 * Daftar pola regex untuk mendeteksi informasi sensitif
 */
const SENSITIVE_PATTERNS = [
  // IP Addresses
  /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
  
  // Localhost variants
  /localhost/gi,
  /127\.0\.0\.1/g,
  
  // Database connection details
  /mysql:\/\/[^@]+@[^/]+\/[^\s]*/gi,
  /port\s*:\s*\d+/gi,
  /host\s*:\s*[^\s,}]+/gi,
  /database\s*:\s*[^\s,}]+/gi,
  /user\s*:\s*[^\s,}]+/gi,
  /password\s*:\s*[^\s,}]+/gi,
  
  // File paths (Windows and Unix)
  /[a-zA-Z]:\\[^\\:*?"<>|]+/g,
  /\/[^\s:*?"<>|]+\/[^\s:*?"<>|]+/g,
  
  // Database error codes and messages
  /ER_[A-Z_]+/g,
  /ECONNREFUSED/g,
  /ETIMEDOUT/g,
  /ENOTFOUND/g,
  /Connection timeout/gi,
  /Access denied for user/gi,
  /Unknown database/gi,
  /Table '[^']+' doesn't exist/gi,
  
  // Stack traces
  /at\s+[^\s]+\s*\([^)]+\)/g,
  /^\s*at\s+.*/gm,
  
  // Hardware fingerprints (partial - keep first 8 chars for debugging)
  /([a-f0-9]{8})[a-f0-9]{56}/g,
  
  // MAC Addresses
  /([0-9a-fA-F]{2}[:-]){5}[0-9a-fA-F]{2}/g,
  
  // System paths and usernames
  /C:\\Users\\[^\\]+/gi,
  /\/home\/[^/]+/gi,
  /\/Users\/[^/]+/gi,
];

/**
 * Mapping dari error teknis ke pesan user-friendly
 */
const ERROR_MESSAGE_MAPPING = {
  // Database connection errors
  'ECONNREFUSED': 'Service temporarily unavailable. Please try again later.',
  'ETIMEDOUT': 'Connection timeout. Please check your internet connection and try again.',
  'ENOTFOUND': 'Service unavailable. Please try again later.',
  'ER_ACCESS_DENIED_ERROR': 'Authentication failed. Please contact support.',
  'ER_BAD_DB_ERROR': 'Database service unavailable. Please try again later.',
  'ER_NO_SUCH_TABLE': 'Service configuration error. Please contact support.',
  'Connection timeout': 'Connection timeout. Please try again later.',
  'Access denied': 'Authentication error. Please contact support.',
  'Unknown database': 'Service configuration error. Please contact support.',
  
  // Network errors
  'Network error': 'Network connection error. Please check your internet connection.',
  'fetch failed': 'Unable to connect to service. Please try again later.',
  'Request timeout': 'Request timeout. Please try again later.',
  
  // File system errors
  'ENOENT': 'Required file not found. Please reinstall the application.',
  'EACCES': 'Permission denied. Please run as administrator or contact support.',
  'EPERM': 'Permission denied. Please contact support.',
  
  // License specific errors
  'Invalid or inactive license key': 'Invalid license key. Please check your license key and try again.',
  'License has expired': 'Your license has expired. Please renew your license.',
  'Maximum activations reached': 'License activation limit reached. Please contact support.',
  'Device already activated': 'This device is already activated.',
  
  // Generic fallbacks
  'Failed to connect': 'Connection failed. Please try again later.',
  'Connection failed': 'Unable to connect to service. Please try again later.',
  'Database error': 'Service temporarily unavailable. Please try again later.',
  'Authentication failed': 'Authentication error. Please check your credentials.',
};

/**
 * User-friendly error categories
 */
const ERROR_CATEGORIES = {
  CONNECTION: {
    title: 'Connection Error',
    message: 'Unable to connect to service. Please check your internet connection and try again.',
    suggestions: [
      'Check your internet connection',
      'Try again in a few minutes',
      'Contact support if the problem persists'
    ]
  },
  AUTHENTICATION: {
    title: 'Authentication Error',
    message: 'Authentication failed. Please check your credentials.',
    suggestions: [
      'Verify your license key is correct',
      'Contact support if you need assistance'
    ]
  },
  LICENSE: {
    title: 'License Error',
    message: 'There was an issue with your license.',
    suggestions: [
      'Check your license key format',
      'Ensure your license is still valid',
      'Contact support for license issues'
    ]
  },
  SYSTEM: {
    title: 'System Error',
    message: 'A system error occurred. Please try again.',
    suggestions: [
      'Restart the application',
      'Check if you have sufficient permissions',
      'Contact support if the error persists'
    ]
  },
  NETWORK: {
    title: 'Network Error',
    message: 'Network connection issue. Please check your connection.',
    suggestions: [
      'Check your internet connection',
      'Verify firewall settings',
      'Try again later'
    ]
  }
};

/**
 * Sanitizes error message untuk user
 * @param {string|Error} error - Error message atau Error object
 * @param {string} context - Context dimana error terjadi (optional)
 * @returns {Object} Sanitized error object dengan user-friendly message
 */
function sanitizeErrorForUser(error, context = '') {
  try {
    let errorMessage = '';
    let originalError = '';
    
    // Extract error message
    if (error instanceof Error) {
      errorMessage = error.message;
      originalError = error.stack || error.message;
    } else if (typeof error === 'string') {
      errorMessage = error;
      originalError = error;
    } else {
      errorMessage = 'An unexpected error occurred';
      originalError = JSON.stringify(error);
    }

    // Log original error untuk debugging (hanya di development)
    if (process.env.NODE_ENV === 'development') {
      console.error(`[DEBUG] Original error in ${context}:`, originalError);
    }

    // Check for specific error patterns dan berikan pesan yang sesuai
    for (const [pattern, friendlyMessage] of Object.entries(ERROR_MESSAGE_MAPPING)) {
      if (errorMessage.toLowerCase().includes(pattern.toLowerCase())) {
        return {
          success: false,
          error: friendlyMessage,
          code: getErrorCode(pattern),
          category: getErrorCategory(pattern),
          context: context || 'general',
          timestamp: new Date().toISOString()
        };
      }
    }

    // Remove sensitive information dari error message
    let sanitizedMessage = errorMessage;
    
    SENSITIVE_PATTERNS.forEach(pattern => {
      sanitizedMessage = sanitizedMessage.replace(pattern, (match) => {
        // Special handling untuk hardware fingerprints - keep first 8 chars
        if (pattern.source.includes('([a-f0-9]{8})')) {
          return match.substring(0, 8) + '...';
        }
        // Replace dengan placeholder
        return '[REDACTED]';
      });
    });

    // Determine error category
    const category = determineErrorCategory(sanitizedMessage);
    
    return {
      success: false,
      error: category.message,
      code: 'GENERAL_ERROR',
      category: category.title,
      suggestions: category.suggestions,
      context: context || 'general',
      timestamp: new Date().toISOString()
    };

  } catch (sanitizeError) {
    // Fallback jika sanitization gagal
    console.error('Error during sanitization:', sanitizeError);
    return {
      success: false,
      error: 'An unexpected error occurred. Please try again or contact support.',
      code: 'SANITIZATION_ERROR',
      category: 'System Error',
      context: context || 'general',
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * Generate error code dari pattern
 */
function getErrorCode(pattern) {
  const codeMap = {
    'ECONNREFUSED': 'CONNECTION_REFUSED',
    'ETIMEDOUT': 'CONNECTION_TIMEOUT',
    'ENOTFOUND': 'SERVICE_NOT_FOUND',
    'ER_ACCESS_DENIED_ERROR': 'ACCESS_DENIED',
    'ER_BAD_DB_ERROR': 'DATABASE_ERROR',
    'Invalid or inactive license key': 'INVALID_LICENSE',
    'License has expired': 'LICENSE_EXPIRED',
    'Maximum activations reached': 'MAX_ACTIVATIONS',
  };
  
  return codeMap[pattern] || 'GENERAL_ERROR';
}

/**
 * Determine error category berdasarkan pesan
 */
function getErrorCategory(pattern) {
  if (pattern.includes('ECONN') || pattern.includes('timeout') || pattern.includes('ENOTFOUND')) {
    return 'CONNECTION';
  }
  if (pattern.includes('access') || pattern.includes('denied') || pattern.includes('auth')) {
    return 'AUTHENTICATION';
  }
  if (pattern.includes('license') || pattern.includes('activation')) {
    return 'LICENSE';
  }
  if (pattern.includes('network') || pattern.includes('fetch')) {
    return 'NETWORK';
  }
  return 'SYSTEM';
}

/**
 * Determine category untuk unknown errors
 */
function determineErrorCategory(message) {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes('connection') || lowerMessage.includes('timeout') || lowerMessage.includes('network')) {
    return ERROR_CATEGORIES.CONNECTION;
  }
  if (lowerMessage.includes('auth') || lowerMessage.includes('denied') || lowerMessage.includes('credential')) {
    return ERROR_CATEGORIES.AUTHENTICATION;
  }
  if (lowerMessage.includes('license') || lowerMessage.includes('activation') || lowerMessage.includes('key')) {
    return ERROR_CATEGORIES.LICENSE;
  }
  if (lowerMessage.includes('network') || lowerMessage.includes('internet')) {
    return ERROR_CATEGORIES.NETWORK;
  }
  
  return ERROR_CATEGORIES.SYSTEM;
}

/**
 * Log error untuk debugging (tanpa informasi sensitif)
 * @param {string|Error} error - Original error
 * @param {string} context - Context dimana error terjadi
 * @param {Object} additionalInfo - Additional info untuk debugging
 */
function logErrorForDebugging(error, context = '', additionalInfo = {}) {
  if (process.env.NODE_ENV === 'development') {
    console.group(`🔍 [DEBUG] Error in ${context}`);
    console.error('Original Error:', error);
    console.log('Additional Info:', additionalInfo);
    console.log('Timestamp:', new Date().toISOString());
    console.groupEnd();
  }
  
  // Log ke file atau external service di production (implementasi sesuai kebutuhan)
  if (process.env.NODE_ENV === 'production') {
    // TODO: Implement production logging
    // logToFile(sanitizeErrorForLogging(error, context, additionalInfo));
  }
}

/**
 * Create sanitized error untuk production logging
 */
function sanitizeErrorForLogging(error, context, additionalInfo) {
  let errorMessage = error instanceof Error ? error.message : String(error);
  
  // Remove hanya informasi yang sangat sensitif untuk logging
  const sensitiveForLogging = [
    /password\s*[:=]\s*[^\s,}]+/gi,
    /token\s*[:=]\s*[^\s,}]+/gi,
    /api_key\s*[:=]\s*[^\s,}]+/gi,
  ];
  
  sensitiveForLogging.forEach(pattern => {
    errorMessage = errorMessage.replace(pattern, '[REDACTED]');
  });
  
  return {
    message: errorMessage,
    context,
    additionalInfo,
    timestamp: new Date().toISOString(),
    level: 'error'
  };
}

/**
 * Validate dan sanitize input data
 */
function sanitizeInputData(data) {
  if (typeof data === 'object' && data !== null) {
    const sanitized = { ...data };
    
    // Remove sensitive fields
    const sensitiveFields = ['password', 'token', 'api_key', 'secret', 'fingerprint'];
    sensitiveFields.forEach(field => {
      if (sanitized[field]) {
        sanitized[field] = '[REDACTED]';
      }
    });
    
    return sanitized;
  }
  
  return data;
}

export {
  sanitizeErrorForUser,
  logErrorForDebugging,
  sanitizeErrorForLogging,
  sanitizeInputData,
  ERROR_CATEGORIES,
  ERROR_MESSAGE_MAPPING
};