/**
 * Action Label Mapper
 * 
 * Maps backend action codes to user-friendly labels.
 * Used for displaying change request actions in the UI.
 */

export const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Create',
  UPDATE: 'Update',
  DISABLE: 'Disable',
  ENABLE: 'Enable',
  CLOSE: 'Close',
  SELECT_WINNERS: 'Select winners',
  REDEEM: 'Redeem',
  FULFIL: 'Fulfil',
  BULK_UPLOAD: 'Bulk upload',
  SEND: 'Send',
  BROADCAST: 'Broadcast',
  REFRESH: 'Refresh',
};

/**
 * Get user-friendly action label
 * Falls back to title-cased version of the action if not found
 */
export function getActionLabel(action: string): string {
  if (!action) return '';
  
  const upperAction = action.toUpperCase();
  if (ACTION_LABELS[upperAction]) {
    return ACTION_LABELS[upperAction];
  }
  
  // Fallback: title case with underscores replaced by spaces
  return action
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
