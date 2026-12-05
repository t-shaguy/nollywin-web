import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { downloadReport } from '../download-report';

// Mock getSharedClientToken
vi.mock('../shared-client-token', () => ({
  getSharedClientToken: vi.fn(() => Promise.resolve('mock-client-token')),
}));

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock document and URL for browser environment
const mockCreateElement = vi.fn((tag: string) => ({
  tagName: tag,
  click: vi.fn(),
  remove: vi.fn(),
  style: {},
  href: '',
  download: '',
}));

const mockCreateObjectURL = vi.fn(() => 'blob:mock-url');
const mockRevokeObjectURL = vi.fn();

beforeEach(() => {
  // Setup global mocks
  global.document = {
    createElement: mockCreateElement,
    body: {
      appendChild: vi.fn(),
      removeChild: vi.fn(),
    },
  } as any;
  
  global.URL = {
    createObjectURL: mockCreateObjectURL,
    revokeObjectURL: mockRevokeObjectURL,
  } as any;
});

describe('downloadReport', () => {
  beforeEach(() => {
    mockFetch.mockClear();
    mockCreateElement.mockClear();
    mockCreateObjectURL.mockClear();
    mockRevokeObjectURL.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('URL construction', () => {
    it('should build correct URL with /api/v1 prefix for path without it', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Disposition': 'attachment; filename="report.xlsx"',
        }),
        blob: vi.fn(() => Promise.resolve(new Blob([]))),
      });

      await downloadReport({
        path: '/admin/rewards/winners',
        params: { status: 'SUCCESS' },
        format: 'xlsx',
      });

      const callUrl = mockFetch.mock.calls[0][0] as string;
      // URL should contain /api/v1 prefix
      expect(callUrl).toContain('/api/v1/admin/rewards/winners');
      expect(callUrl).toContain('format=xlsx');
      expect(callUrl).toContain('status=SUCCESS');
      expect(callUrl).not.toContain('page=');
      expect(callUrl).not.toContain('size=');
    });

    it('should not double /api/v1 prefix if path already has it', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Disposition': 'attachment; filename="report.csv"',
        }),
        blob: vi.fn(() => Promise.resolve(new Blob([]))),
      });

      await downloadReport({
        path: '/api/v1/admin/users',
        params: {},
        format: 'csv',
      });

      const callUrl = mockFetch.mock.calls[0][0] as string;
      // In browser environment, URL should be /core-api/api/v1/...
      expect(callUrl).toContain('/api/v1/admin/users');
      expect(callUrl).toContain('format=csv');
      expect(callUrl).not.toContain('/api/v1/api/v1');
    });

    it('should omit empty filters from URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Disposition': 'attachment; filename="report.pdf"',
        }),
        blob: vi.fn(() => Promise.resolve(new Blob([]))),
      });

      await downloadReport({
        path: '/admin/reports/income',
        params: {
          from: '2024-01-01',
          to: '2024-01-31',
          status: '', // empty - should be omitted
          search: undefined, // undefined - should be omitted
        },
        format: 'pdf',
      });

      const callUrl = mockFetch.mock.calls[0][0] as string;
      expect(callUrl).toContain('from=2024-01-01');
      expect(callUrl).toContain('to=2024-01-31');
      expect(callUrl).not.toContain('status=');
      expect(callUrl).not.toContain('search=');
    });
  });

  describe('blob handling', () => {
    it('should create blob from response and trigger download', async () => {
      const mockBlob = new Blob(['test data'], { type: 'text/csv' });
      
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Disposition': 'attachment; filename="report.csv"',
          'Content-Type': 'text/csv',
        }),
        blob: vi.fn(() => Promise.resolve(mockBlob)),
      });

      const result = await downloadReport({
        path: '/admin/users',
        params: {},
        format: 'csv',
      });

      expect(result.fileName).toBe('report.csv');
      expect(global.URL.createObjectURL).toHaveBeenCalledWith(mockBlob);
      expect(global.URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });
  });

  describe('file name extraction', () => {
    it('should extract filename from Content-Disposition header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Disposition': 'attachment; filename="users-20240101.xlsx"',
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
        blob: vi.fn(() => Promise.resolve(new Blob([]))),
      });

      const result = await downloadReport({
        path: '/admin/users',
        params: {},
        format: 'xlsx',
      });

      expect(result.fileName).toBe('users-20240101.xlsx');
    });

    it('should handle filename* (RFC 5987 encoding) in Content-Disposition', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Disposition': "attachment; filename*=UTF-8''subscriptions-report.csv",
          'Content-Type': 'text/csv',
        }),
        blob: vi.fn(() => Promise.resolve(new Blob([]))),
      });

      const result = await downloadReport({
        path: '/admin/reports/subscriptions',
        params: {},
        format: 'csv',
      });

      expect(result.fileName).toBe('subscriptions-report.csv');
    });
  });

  describe('fallback filename', () => {
    it('should generate fallback filename when Content-Disposition is missing', async () => {
      const now = new Date('2024-03-15T10:30:00Z');
      vi.setSystemTime(now);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Type': 'text/csv',
        }),
        blob: vi.fn(() => Promise.resolve(new Blob([]))),
      });

      const result = await downloadReport({
        path: '/admin/users',
        params: {},
        format: 'csv',
      });

      expect(result.fileName).toMatch(/^nollywin-users-\d{8}-\d{4}\.csv$/);
    });

    it('should use correct extension for each format', async () => {
      const formats = ['csv', 'xlsx', 'pdf'] as const;
      
      for (const format of formats) {
        mockFetch.mockResolvedValueOnce({
          ok: true,
          status: 200,
          headers: new Headers({}),
          blob: vi.fn(() => Promise.resolve(new Blob([]))),
        });

        const result = await downloadReport({
          path: '/admin/users',
          params: {},
          format,
        });

        expect(result.fileName).toMatch(new RegExp(`\\.${format}$`));
      }
    });
  });

  describe('error handling', () => {
    it('should throw error on 400 Bad Request', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        text: vi.fn(() => Promise.resolve('Invalid date range')),
      });

      await expect(
        downloadReport({
          path: '/admin/reports/income',
          params: { from: 'invalid' },
          format: 'csv',
        })
      ).rejects.toThrow('Invalid date range');
    });

    it('should throw error on 429 Too Many Requests', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        text: vi.fn(() => Promise.resolve('Rate limit exceeded')),
      });

      await expect(
        downloadReport({
          path: '/admin/users',
          params: {},
          format: 'xlsx',
        })
      ).rejects.toThrow('Too many downloads');
    });

    it('should include status code in error message', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        statusText: 'Forbidden',
        text: vi.fn(() => Promise.resolve('Access denied')),
      });

      await expect(
        downloadReport({
          path: '/admin/reports/income',
          params: {},
          format: 'pdf',
        })
      ).rejects.toThrow('You can view this but not change it');
    });
  });

  describe('page and size params', () => {
    it('should never send page parameter', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Disposition': 'attachment; filename="report.csv"',
        }),
        blob: vi.fn(() => Promise.resolve(new Blob([]))),
      });

      await downloadReport({
        path: '/admin/users',
        params: { page: 5, name: 'test' },
        format: 'csv',
      });

      const callUrl = mockFetch.mock.calls[0][0] as string;
      expect(callUrl).not.toContain('page=');
      expect(callUrl).toContain('name=test');
    });

    it('should never send size parameter', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Disposition': 'attachment; filename="report.csv"',
        }),
        blob: vi.fn(() => Promise.resolve(new Blob([]))),
      });

      await downloadReport({
        path: '/admin/users',
        params: { size: 50, status: 'ACTIVE' },
        format: 'xlsx',
      });

      const callUrl = mockFetch.mock.calls[0][0] as string;
      expect(callUrl).not.toContain('size=');
      expect(callUrl).toContain('status=ACTIVE');
    });

    it('should always send format parameter', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Disposition': 'attachment; filename="report.pdf"',
        }),
        blob: vi.fn(() => Promise.resolve(new Blob([]))),
      });

      await downloadReport({
        path: '/admin/reports/income',
        params: { from: '2024-01-01', to: '2024-01-31' },
        format: 'pdf',
      });

      const callUrl = mockFetch.mock.calls[0][0] as string;
      expect(callUrl).toContain('format=pdf');
    });
  });

  describe('response metadata', () => {
    it('should extract X-Export-Rows header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Disposition': 'attachment; filename="report.csv"',
          'X-Export-Rows': '1234',
        }),
        blob: vi.fn(() => Promise.resolve(new Blob([]))),
      });

      const result = await downloadReport({
        path: '/admin/users',
        params: {},
        format: 'csv',
      });

      expect(result.rows).toBe(1234);
    });

    it('should extract X-Export-Truncated header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Disposition': 'attachment; filename="report.csv"',
          'X-Export-Rows': '50000',
          'X-Export-Truncated': 'true',
        }),
        blob: vi.fn(() => Promise.resolve(new Blob([]))),
      });

      const result = await downloadReport({
        path: '/admin/users',
        params: {},
        format: 'csv',
      });

      expect(result.truncated).toBe(true);
      expect(result.rows).toBe(50000);
    });

    it('should default truncated to false when header is missing', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Disposition': 'attachment; filename="report.csv"',
        }),
        blob: vi.fn(() => Promise.resolve(new Blob([]))),
      });

      const result = await downloadReport({
        path: '/admin/users',
        params: {},
        format: 'csv',
      });

      expect(result.truncated).toBe(false);
    });
  });
});

