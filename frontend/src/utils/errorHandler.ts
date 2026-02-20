/**
 * Error handling utilities for consistent error message extraction
 */

/**
 * Extracts a user-friendly error message from various error formats
 * @param error - The error object from a catch block
 * @param fallbackMessage - Default message if no error message can be extracted
 * @returns A string error message safe for display
 */
export const getErrorMessage = (error: any, fallbackMessage: string = 'An error occurred'): string => {
  // If error is already a string, return it
  if (typeof error === 'string') {
    return error;
  }

  // Try common error message locations in axios errors
  if (error?.response?.data) {
    const data = error.response.data;
    
    // Check for common error message fields
    if (typeof data.message === 'string') return data.message;
    if (typeof data.error === 'string') return data.error;
    if (typeof data.detail === 'string') return data.detail;
    
    // If data itself is a string
    if (typeof data === 'string') return data;
    
    // If data is an object with multiple fields, try to stringify it nicely
    if (typeof data === 'object') {
      // Check for validation errors
      if (data.errors && typeof data.errors === 'object') {
        const firstError = Object.values(data.errors)[0];
        if (Array.isArray(firstError) && firstError.length > 0) {
          return String(firstError[0]);
        }
      }
      
      // Last resort: stringify the data object
      try {
        return JSON.stringify(data);
      } catch {
        // Ignore stringify errors
      }
    }
  }

  // Check for error.message (standard Error object)
  if (error?.message && typeof error.message === 'string') {
    return error.message;
  }

  // Fallback to default message
  return fallbackMessage;
};

/**
 * Formats an error for logging (includes more details)
 */
export const formatErrorForLogging = (error: any): string => {
  try {
    return JSON.stringify({
      message: getErrorMessage(error),
      status: error?.response?.status,
      statusText: error?.response?.statusText,
      data: error?.response?.data,
    }, null, 2);
  } catch {
    return String(error);
  }
};
