# Admin User API Response Fields (Based on Documentation)

## GET /api/v1/admin/users (List Endpoint)

**Response:**
```typescript
{
  page: number;
  entries: AdminUserListItem[];
  size: number;
  total: number;
}
```

**AdminUserListItem:**
```typescript
{
  authUserId: string;
  alias: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string;
  phoneNumber: string | null;
  plan: string; // "FREE" or package name
  subscriptionStatus: string | null; // ✅ PRESENT - "ACTIVE", "EXPIRED", null
  packageName: string | null;
  tokenBalance: number;
  joinedAt: string; // ISO timestamp
  role: string; // "PLAYER", "ADMIN"
}
```

---

## GET /api/v1/admin/users/{userId} (Detail Endpoint)

**AdminUserDetail:**
```typescript
{
  authUserId: string;
  alias: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string;
  phoneNumber: string;
  referralCode: string;
  tokenBalance: number;
  subscriptionStatus?: string | null; // ❌ MISSING (backend bug, see BACKEND_TICKETS.md #5)
  joinedAt: string;
  recentSubscriptions: Subscription[];
}
```

**Subscription Object:**
```typescript
{
  id: string;
  packageId: string;
  packageName: string;
  status: string; // "ACTIVE", "EXPIRED", "CANCELLED"
  paymentReference: string;
  startsAt: string; // ISO timestamp
  expiresAt: string; // ISO timestamp
  createdAt: string; // ISO timestamp
  // Token fields: UNKNOWN - assuming NOT present until proven otherwise
}
```

---

## Implementation Notes

1. **List endpoint** (`subscriptionStatus`): ✅ Available, use directly
2. **Detail endpoint** (`subscriptionStatus`): ❌ Missing, derive from:
   - Check `recentSubscriptions` array
   - Find item where `status === "ACTIVE"` AND `expiresAt` > now
   - If found → "Active"
   - If no active → "Expired" or "None"
3. **Subscription tokens**: Assume NOT present (will check console logs after adding logging)
