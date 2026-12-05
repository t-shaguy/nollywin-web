/**
 * Tests for Package Form Validation
 * Verifies required fields and field-level errors BEFORE submit
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PackagesPage from '../page';

// Mock the API module
vi.mock('@/lib/api/admin', () => ({
  getPackages: vi.fn().mockResolvedValue([]),
  createPackage: vi.fn().mockResolvedValue({ message: 'Package created' }),
  updatePackage: vi.fn().mockResolvedValue({ message: 'Package updated' }),
}));

// Mock hooks
vi.mock('@/hooks/use-is-checker', () => ({
  useIsChecker: vi.fn().mockReturnValue(false), // User is a maker
}));

// Mock components
vi.mock('@/components/admin/admin-page-header', () => ({
  AdminPageHeader: ({ title, action }: any) => (
    <div>
      <h1>{title}</h1>
      {action}
    </div>
  ),
}));

vi.mock('@/components/admin/admin-action-button', () => ({
  AdminActionButton: ({ children, onClick }: any) => (
    <button onClick={onClick}>{children}</button>
  ),
}));

vi.mock('@/components/admin/download-menu', () => ({
  DownloadMenu: () => <div>Download</div>,
}));

vi.mock('@/components/admin/view-only-chip', () => ({
  ViewOnlyChip: () => <div>View Only</div>,
}));

vi.mock('@/components/admin/admin-modal', () => ({
  AdminModal: ({ open, title, children, footer }: any) =>
    open ? (
      <div role="dialog">
        <h2>{title}</h2>
        {children}
        {footer}
      </div>
    ) : null,
}));

vi.mock('@/components/admin/admin-field', () => ({
  AdminInput: ({ label, error, ...props }: any) => (
    <div>
      <label>{label}</label>
      <input {...props} />
      {error && <span role="alert">{error}</span>}
    </div>
  ),
}));

describe('Package Form Validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Add Package Form', () => {
    it('shows all required field errors when submitting empty form', async () => {
      const user = userEvent.setup();
      render(<PackagesPage />);

      // Wait for page to load
      await waitFor(() => {
        expect(screen.queryByText('Loading packages...')).not.toBeInTheDocument();
      });

      // Open Add modal
      const addButton = screen.getByText('Add Package');
      await user.click(addButton);

      // Wait for modal
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Click submit without filling form
      const submitButton = screen.getByText('Submit for Approval');
      await user.click(submitButton);

      // Should show field-level errors BEFORE submit
      await waitFor(() => {
        expect(screen.getByText('Name is required')).toBeInTheDocument();
        expect(screen.getByText('Duration is required')).toBeInTheDocument();
        expect(screen.getByText('Fee is required')).toBeInTheDocument();
        expect(screen.getByText('Tokens included is required')).toBeInTheDocument();
        expect(screen.getByText('Token period is required')).toBeInTheDocument();
      });
    });

    it('validates attemptsIncluded minimum value of 1', async () => {
      const user = userEvent.setup();
      render(<PackagesPage />);

      await waitFor(() => {
        expect(screen.queryByText('Loading packages...')).not.toBeInTheDocument();
      });

      const addButton = screen.getByText('Add Package');
      await user.click(addButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Fill form with invalid attemptsIncluded (0)
      const tokensInput = screen.getByLabelText('Tokens included');
      await user.clear(tokensInput);
      await user.type(tokensInput, '0');

      // Try to submit
      const submitButton = screen.getByText('Submit for Approval');
      await user.click(submitButton);

      // Should show minimum validation error
      await waitFor(() => {
        expect(screen.getByText('Minimum 1 token')).toBeInTheDocument();
      });
    });

    it('has exactly Day, Week, Month options with no empty option', async () => {
      const user = userEvent.setup();
      render(<PackagesPage />);

      await waitFor(() => {
        expect(screen.queryByText('Loading packages...')).not.toBeInTheDocument();
      });

      const addButton = screen.getByText('Add Package');
      await user.click(addButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Find the period select
      const periodSelect = screen.getByLabelText('Token period');
      const options = Array.from(periodSelect.querySelectorAll('option'));

      // Should have exactly 3 options
      expect(options).toHaveLength(3);
      expect(options[0]).toHaveTextContent('Day');
      expect(options[0]).toHaveValue('DAY');
      expect(options[1]).toHaveTextContent('Week');
      expect(options[1]).toHaveValue('WEEK');
      expect(options[2]).toHaveTextContent('Month');
      expect(options[2]).toHaveValue('MONTH');

      // Should NOT have empty option
      const emptyOption = options.find((opt) => opt.value === '');
      expect(emptyOption).toBeUndefined();

      // Default should be DAY
      expect(periodSelect).toHaveValue('DAY');
    });

    it('sends all 6 fields on successful submit', async () => {
      const user = userEvent.setup();
      const { createPackage } = await import('@/lib/api/admin');
      
      render(<PackagesPage />);

      await waitFor(() => {
        expect(screen.queryByText('Loading packages...')).not.toBeInTheDocument();
      });

      const addButton = screen.getByText('Add Package');
      await user.click(addButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Fill all fields
      await user.type(screen.getByLabelText('Package Name'), 'Test Package');
      await user.type(screen.getByLabelText('Duration (Days)'), '7');
      await user.type(screen.getByLabelText(/Fee.*Naira/), '500');
      await user.type(screen.getByLabelText('Tokens included'), '3');
      
      const periodSelect = screen.getByLabelText('Token period');
      await user.selectOptions(periodSelect, 'WEEK');

      // Active checkbox is checked by default

      // Submit
      const submitButton = screen.getByText('Submit for Approval');
      await user.click(submitButton);

      // Verify createPackage was called with all 6 fields
      await waitFor(() => {
        expect(createPackage).toHaveBeenCalledWith({
          name: 'Test Package',
          durationDays: 7,
          fee: 500,
          active: true,
          attemptsIncluded: 3,
          attemptsPeriod: 'WEEK',
        });
      });
    });
  });

  describe('Edit Package Form', () => {
    it('has exactly Day, Week, Month options with no empty option', async () => {
      const user = userEvent.setup();
      const { getPackages } = await import('@/lib/api/admin');
      
      // Mock existing packages
      (getPackages as any).mockResolvedValue([
        {
          id: 'pkg-123',
          name: 'Weekly Plan',
          durationDays: 7,
          fee: 500,
          active: true,
          attemptsIncluded: 3,
          attemptsPeriod: 'WEEK',
        },
      ]);

      render(<PackagesPage />);

      // Wait for packages to load
      await waitFor(() => {
        expect(screen.getByText('Weekly Plan')).toBeInTheDocument();
      });

      // Click Edit button
      const editButton = screen.getByText('Edit');
      await user.click(editButton);

      await waitFor(() => {
        expect(screen.getByText('Edit Package')).toBeInTheDocument();
      });

      // Find the period select
      const periodSelect = screen.getByLabelText('Token period');
      const options = Array.from(periodSelect.querySelectorAll('option'));

      // Should have exactly 3 options
      expect(options).toHaveLength(3);
      expect(options[0]).toHaveTextContent('Day');
      expect(options[0]).toHaveValue('DAY');
      expect(options[1]).toHaveTextContent('Week');
      expect(options[1]).toHaveValue('WEEK');
      expect(options[2]).toHaveTextContent('Month');
      expect(options[2]).toHaveValue('MONTH');

      // Should NOT have empty option
      const emptyOption = options.find((opt) => opt.value === '');
      expect(emptyOption).toBeUndefined();

      // Should be pre-filled with WEEK
      expect(periodSelect).toHaveValue('WEEK');
    });

    it('validates all required fields on edit', async () => {
      const user = userEvent.setup();
      const { getPackages } = await import('@/lib/api/admin');
      
      (getPackages as any).mockResolvedValue([
        {
          id: 'pkg-123',
          name: 'Weekly Plan',
          durationDays: 7,
          fee: 500,
          active: true,
          attemptsIncluded: 3,
          attemptsPeriod: 'WEEK',
        },
      ]);

      render(<PackagesPage />);

      await waitFor(() => {
        expect(screen.getByText('Weekly Plan')).toBeInTheDocument();
      });

      const editButton = screen.getByText('Edit');
      await user.click(editButton);

      await waitFor(() => {
        expect(screen.getByText('Edit Package')).toBeInTheDocument();
      });

      // Clear required fields
      const nameInput = screen.getByLabelText('Package Name');
      await user.clear(nameInput);

      const tokensInput = screen.getByLabelText('Tokens included');
      await user.clear(tokensInput);

      // Try to submit
      const submitButton = screen.getByText('Submit for Approval');
      await user.click(submitButton);

      // Should show validation errors
      await waitFor(() => {
        expect(screen.getByText('Name is required')).toBeInTheDocument();
        expect(screen.getByText('Tokens included is required')).toBeInTheDocument();
      });
    });

    it('sends all 6 fields on update', async () => {
      const user = userEvent.setup();
      const { getPackages, updatePackage } = await import('@/lib/api/admin');
      
      (getPackages as any).mockResolvedValue([
        {
          id: 'pkg-123',
          name: 'Weekly Plan',
          durationDays: 7,
          fee: 500,
          active: true,
          attemptsIncluded: 3,
          attemptsPeriod: 'WEEK',
        },
      ]);

      render(<PackagesPage />);

      await waitFor(() => {
        expect(screen.getByText('Weekly Plan')).toBeInTheDocument();
      });

      const editButton = screen.getByText('Edit');
      await user.click(editButton);

      await waitFor(() => {
        expect(screen.getByText('Edit Package')).toBeInTheDocument();
      });

      // Change attemptsIncluded
      const tokensInput = screen.getByLabelText('Tokens included');
      await user.clear(tokensInput);
      await user.type(tokensInput, '5');

      // Submit
      const submitButton = screen.getByText('Submit for Approval');
      await user.click(submitButton);

      // Verify updatePackage was called with all 6 fields
      await waitFor(() => {
        expect(updatePackage).toHaveBeenCalledWith('pkg-123', {
          name: 'Weekly Plan',
          durationDays: 7,
          fee: 500,
          active: true,
          attemptsIncluded: 5,
          attemptsPeriod: 'WEEK',
        });
      });
    });
  });
});
