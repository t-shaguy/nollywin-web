/**
 * Download Report Helper
 * 
 * Handles file downloads from backend reports/lists with proper headers,
 * error handling, and file name extraction.
 * 
 * Uses the same URL construction pattern as adminApiClient for consistency.
 */

import { getSharedClientToken } from './shared-client-token';

// Use the same API_BASE_URL pattern as admin-client.ts
// Browser: use same-origin proxy (no CORS/preflight)
// Server: use direct URL
const API_BASE_URL = typeof window !== "undefined"
  ? "/core-api"
  : (process.env.NEXT_PUBLIC_API_URL ?? "http://3.211.19.155/nollywin/core");

export type DownloadFormat = 'csv' | 'xlsx' | 'pdf';

export interface DownloadReportOptions {
  path: string; // Path relative to /api/v1, e.g. "/admin/rewards/winners"
  params: Record<string, string | number | boolean | undefined>;
  format: DownloadFormat;
}

export interface DownloadReportResult {
  fileName: string;
  rows: number;
  truncated: boolean;
}

/**
 * Normalize endpoint path to ensure it starts with /api/v1
 * Handles both "/admin/rewards/winners" and "/api/v1/admin/rewards/winners"
 */
function normalizeEndpointPath(path: string): string {
  // If already has /api/v1, use as-is
  if (path.startsWith('/api/v1')) {
    return path;
  }
  // Otherwise, prepend /api/v1
  return `/api/v1${path.startsWith('/') ? '' : '/'}${path}`;
}

/**
 * Download a report file from the backend
 * 
 * @param options - path, params (filters), and format
 * @returns fileName, row count, and truncation flag
 * @throws Error with user-friendly message on failure
 */
export async function downloadReport(
  options: DownloadReportOptions
): Promise<DownloadReportResult> {
  const { path, params, format } = options;
  
  // Normalize path to ensure /api/v1 prefix
  const normalizedPath = normalizeEndpointPath(path);
  
  // Get client token (same as admin API client)
  const clientToken = await getSharedClientToken();
  
  // Get admin token from admin auth store
  let adminToken: string | null = null;
  if (typeof window !== "undefined") {
    try {
      const { useAdminAuthStore } = await import("@/store/admin-auth-store");
      const session = useAdminAuthStore.getState().session;
      adminToken = session?.token ?? null;
    } catch {
      // Store not available, continue without admin token
    }
  }
  
  // Build query params: add format, exclude page/size, filter out undefined/empty
  const queryParams = new URLSearchParams();
  queryParams.set('format', format);
  
  Object.entries(params).forEach(([key, value]) => {
    // Never send page or size - downloads get ALL matching rows
    if (key === 'page' || key === 'size') return;
    
    // Skip undefined, null, empty string
    if (value === undefined || value === null || value === '') return;
    
    queryParams.set(key, String(value));
  });
  
  // Build full URL using same pattern as adminApiClient
  const url = `${API_BASE_URL}${normalizedPath}?${queryParams.toString()}`;
  
  // Build headers (same pattern as adminApiClient)
  const headers: Record<string, string> = {
    'X-Client-Token': clientToken,
  };
  
  if (adminToken) {
    headers['Authorization'] = `Bearer ${adminToken}`;
  }
  
  try {
    // Fetch the report file
    const response = await fetch(url, {
      method: 'GET',
      headers,
    });
    
    // Check for errors (400, 401, 403, 429, 5xx)
    if (!response.ok) {
      // Try to parse error message
      let errorMessage = 'Download failed';
      
      try {
        const text = await response.text();
        // Try parsing as JSON first
        try {
          const json = JSON.parse(text);
          errorMessage = json.message || json.error || errorMessage;
        } catch {
          // Not JSON, use text as-is if it's not empty
          errorMessage = text || response.statusText || errorMessage;
        }
      } catch {
        // Can't read body, use status text
        errorMessage = response.statusText || errorMessage;
      }
      
      // Handle specific status codes
      if (response.status === 401) {
        throw new Error('Unauthorized. Please log in again.');
      }
      
      if (response.status === 403) {
        throw new Error('You can view this but not change it.');
      }
      
      if (response.status === 429) {
        throw new Error('Too many downloads. Try again in a minute.');
      }
      
      throw new Error(errorMessage);
    }
    
    // Get the blob
    const blob = await response.blob();
    
    // Extract file name from Content-Disposition header
    const fileName = getFileNameFromResponse(response, format, path);
    
    // Get metadata headers
    const rows = parseInt(response.headers.get('X-Export-Rows') || '0', 10);
    const truncated = response.headers.get('X-Export-Truncated') === 'true';
    
    // Trigger download using temporary object URL
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.style.display = 'none';
    
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    
    // Clean up object URL
    URL.revokeObjectURL(objectUrl);
    
    return { fileName, rows, truncated };
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Download failed');
  }
}

/**
 * Extract file name from Content-Disposition header or generate fallback
 */
function getFileNameFromResponse(response: Response, format: DownloadFormat, path: string): string {
  const disposition = response.headers.get('Content-Disposition');
  
  if (disposition) {
    // Try filename*= first (RFC 5987 encoding)
    const filenameStarMatch = disposition.match(/filename\*=UTF-8''(.+?)(?:;|$)/);
    if (filenameStarMatch && filenameStarMatch[1]) {
      return decodeURIComponent(filenameStarMatch[1]);
    }
    
    // Try filename= (quoted or unquoted)
    const filenameMatch = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
    if (filenameMatch && filenameMatch[1]) {
      const fileName = filenameMatch[1].replace(/['"]/g, '');
      return fileName;
    }
  }
  
  // Fallback: generate from path and current date/time
  const now = new Date();
  const timestamp = now.toISOString()
    .replace(/[-:]/g, '')
    .replace('T', '-')
    .replace(/\..+/, '') // Remove milliseconds and Z
    .substring(0, 13); // yyyymmdd-hhmm
  
  // Extract screen name from path (e.g., "/admin/rewards/winners" -> "winners")
  const pathParts = path.split('/').filter(Boolean);
  const screenName = pathParts[pathParts.length - 1] || 'report';
  
  const extension = format === 'xlsx' ? 'xlsx' : format === 'csv' ? 'csv' : 'pdf';
  return `nollywin-${screenName}-${timestamp}.${extension}`;
}
