/**
 * Tests for ApprovalDetailDrawer component
 * Verifies it opens without crashing and displays file attachments correctly
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ApprovalDetailDrawer } from '../approval-detail-drawer';
import type { ChangeRequest } from '@/lib/api/admin';

// Mock the API module
vi.mock('@/lib/api/admin', () => ({
  getChangeRequestFile: vi.fn(),
}));

// Mock date formatting
vi.mock('@/lib/utils/date-format', () => ({
  formatDateTime: (date: string) => date,
}));

// Mock label utilities
vi.mock('@/lib/utils/label-cleaner', () => ({
  cleanLabel: (text: string) => text,
  getFieldLabel: (field: string) => field,
  getEnumLabel: (value: string) => value,
}));

describe('ApprovalDetailDrawer', () => {
  const mockRequest: ChangeRequest = {
    id: 'test-123',
    resourceType: 'RaffleWinner',
    action: 'REDEEM',
    httpMethod: 'POST',
    resourcePath: '/api/v1/admin/winners/redeem',
    pathParams: null,
    requestBody: JSON.stringify({
      winnerName: 'Tartor Gaadi',
      prizeName: 'iPhone 15 Pro Max',
      accountNumber: '1234567890',
      bankName: 'GTBank',
    }),
    hasFile: true,
    proposedByEmail: 'maker@example.com',
    proposedByRoles: 'MAKER',
    financial: false,
    status: 'PENDING',
    reviewedByEmail: null,
    reviewedAt: null,
    approvalNote: null,
    rejectionReason: null,
    resultSummary: null,
    createdAt: '2024-01-15T10:30:00Z',
  };

  it('renders without crashing when opened with a file attachment', () => {
    render(
      <ApprovalDetailDrawer
        open={true}
        onClose={vi.fn()}
        request={mockRequest}
        canApproveReject={true}
        isOwnRequest={false}
      />
    );

    // Should show the drawer title
    expect(screen.getByText('Request Details')).toBeInTheDocument();
  });

  it('displays file attachment with correct label for cash redeem', () => {
    render(
      <ApprovalDetailDrawer
        open={true}
        onClose={vi.fn()}
        request={mockRequest}
        canApproveReject={true}
        isOwnRequest={false}
      />
    );

    // Should show the file label
    expect(screen.getByText('Account-name enquiry screenshot')).toBeInTheDocument();
  });

  it('displays file attachment with correct label for item redeem', () => {
    const itemRedeemRequest: ChangeRequest = {
      ...mockRequest,
      requestBody: JSON.stringify({
        winnerName: 'John Doe',
        prizeName: 'Smart Watch',
        deliveryAddress: '123 Main St',
      }),
    };

    render(
      <ApprovalDetailDrawer
        open={true}
        onClose={vi.fn()}
        request={itemRedeemRequest}
        canApproveReject={true}
        isOwnRequest={false}
      />
    );

    expect(screen.getByText('Supporting document')).toBeInTheDocument();
  });

  it('displays file attachment with correct label for cash fulfil', () => {
    const fulfilRequest: ChangeRequest = {
      ...mockRequest,
      action: 'FULFIL',
      requestBody: JSON.stringify({
        winnerName: 'Jane Smith',
        prizeName: 'Cash Prize',
        payoutReference: 'TXN123456',
      }),
    };

    render(
      <ApprovalDetailDrawer
        open={true}
        onClose={vi.fn()}
        request={fulfilRequest}
        canApproveReject={true}
        isOwnRequest={false}
      />
    );

    expect(screen.getByText('Transfer receipt')).toBeInTheDocument();
  });

  it('displays file attachment with correct label for item fulfil', () => {
    const itemFulfilRequest: ChangeRequest = {
      ...mockRequest,
      action: 'FULFIL',
      requestBody: JSON.stringify({
        winnerName: 'Bob Wilson',
        prizeName: 'Laptop',
        fulfilledOn: '2024-01-15',
      }),
    };

    render(
      <ApprovalDetailDrawer
        open={true}
        onClose={vi.fn()}
        request={itemFulfilRequest}
        canApproveReject={true}
        isOwnRequest={false}
      />
    );

    expect(screen.getByText('Collection photo')).toBeInTheDocument();
  });

  it('displays BULK_UPLOAD card for trivia questions', () => {
    const bulkUploadRequest: ChangeRequest = {
      ...mockRequest,
      resourceType: 'TriviaQuestion',
      action: 'BULK_UPLOAD',
      requestBody: JSON.stringify({
        fileName: 'nollywin_questions_test10.xlsx',
      }),
    };

    render(
      <ApprovalDetailDrawer
        open={true}
        onClose={vi.fn()}
        request={bulkUploadRequest}
        canApproveReject={true}
        isOwnRequest={false}
      />
    );

    expect(screen.getByText('Question upload')).toBeInTheDocument();
    expect(screen.getByText('nollywin_questions_test10.xlsx')).toBeInTheDocument();
    expect(screen.getByText('View file')).toBeInTheDocument();
  });

  it('does not crash when requestBody is null', () => {
    const noBodyRequest: ChangeRequest = {
      ...mockRequest,
      requestBody: null,
      hasFile: false,
    };

    render(
      <ApprovalDetailDrawer
        open={true}
        onClose={vi.fn()}
        request={noBodyRequest}
        canApproveReject={true}
        isOwnRequest={false}
      />
    );

    expect(screen.getByText('Request Details')).toBeInTheDocument();
  });

  it('does not crash when requestBody is invalid JSON', () => {
    const invalidJsonRequest: ChangeRequest = {
      ...mockRequest,
      requestBody: '{invalid json}',
      hasFile: false,
    };

    render(
      <ApprovalDetailDrawer
        open={true}
        onClose={vi.fn()}
        request={invalidJsonRequest}
        canApproveReject={true}
        isOwnRequest={false}
      />
    );

    expect(screen.getByText('Request Details')).toBeInTheDocument();
  });

  it('shows result summary after approval for BULK_UPLOAD', () => {
    const approvedBulkUpload: ChangeRequest = {
      ...mockRequest,
      resourceType: 'TriviaQuestion',
      action: 'BULK_UPLOAD',
      requestBody: JSON.stringify({
        fileName: 'questions.xlsx',
      }),
      status: 'APPROVED',
      resultSummary: 'Bulk upload: 10 question(s) created from 10 row(s)',
      reviewedByEmail: 'checker@example.com',
      reviewedAt: '2024-01-15T11:00:00Z',
    };

    render(
      <ApprovalDetailDrawer
        open={true}
        onClose={vi.fn()}
        request={approvedBulkUpload}
        canApproveReject={true}
        isOwnRequest={false}
      />
    );

    expect(screen.getByText('Bulk upload: 10 question(s) created from 10 row(s)')).toBeInTheDocument();
  });
});
