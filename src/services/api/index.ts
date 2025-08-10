// Export all API services
export * from './auth';
export * from './cards';
export * from './contacts';

// Re-export service classes for convenience
export { AuthService } from './auth';
export { CardsService } from './cards';
export { ContactsService } from './contacts';

// Base API configuration (for future real API integration)
export const API_CONFIG = {
  BASE_URL: process.env.REACT_APP_API_URL || 'https://api.ecard.app',
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
};

// API Response types
export interface BaseResponse {
  success: boolean;
  message?: string;
  errors?: string[];
}

// HTTP Methods enum
export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  PATCH = 'PATCH',
  DELETE = 'DELETE',
}

// API Error codes
export enum ApiErrorCode {
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  SERVER_ERROR = 'SERVER_ERROR',
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
}

// Mock API class for future implementation
export class ApiClient {
  private baseURL: string;
  private timeout: number;
  
  constructor(baseURL?: string, timeout?: number) {
    this.baseURL = baseURL || API_CONFIG.BASE_URL;
    this.timeout = timeout || API_CONFIG.TIMEOUT;
  }

  // This would be implemented when connecting to real API
  async request<T>(
    endpoint: string,
    method: HttpMethod = HttpMethod.GET,
    data?: any,
    headers?: Record<string, string>
  ): Promise<T> {
    // For now, this is just a placeholder
    // When implementing real API, this would use fetch or axios
    throw new Error('Real API not implemented yet. Using mock services.');
  }

  // Helper methods for common HTTP operations
  async get<T>(endpoint: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, HttpMethod.GET, undefined, headers);
  }

  async post<T>(endpoint: string, data: any, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, HttpMethod.POST, data, headers);
  }

  async put<T>(endpoint: string, data: any, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, HttpMethod.PUT, data, headers);
  }

  async patch<T>(endpoint: string, data: any, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, HttpMethod.PATCH, data, headers);
  }

  async delete<T>(endpoint: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, HttpMethod.DELETE, undefined, headers);
  }
}

// Create default API client instance
export const apiClient = new ApiClient();

// Helper function to handle API errors
export function handleApiError(error: any): string {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  
  if (error?.message) {
    return error.message;
  }
  
  return 'حدث خطأ غير متوقع';
}

// Helper function to check if response is successful
export function isApiSuccess<T>(response: BaseResponse & { data?: T }): response is BaseResponse & { data: T } {
  return response.success && response.data !== undefined;
}

// Utility function to format error messages in Arabic
export function formatErrorMessage(errorCode: ApiErrorCode): string {
  const errorMessages: Record<ApiErrorCode, string> = {
    [ApiErrorCode.UNAUTHORIZED]: 'غير مصرح لك بالوصول',
    [ApiErrorCode.FORBIDDEN]: 'ممنوع الوصول',
    [ApiErrorCode.NOT_FOUND]: 'المورد غير موجود',
    [ApiErrorCode.VALIDATION_ERROR]: 'خطأ في البيانات المدخلة',
    [ApiErrorCode.SERVER_ERROR]: 'خطأ في الخادم',
    [ApiErrorCode.NETWORK_ERROR]: 'خطأ في الاتصال',
    [ApiErrorCode.TIMEOUT_ERROR]: 'انتهت مهلة الاتصال',
  };

  return errorMessages[errorCode] || 'حدث خطأ غير متوقع';
}