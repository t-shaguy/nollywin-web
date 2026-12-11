# Admin User API Response Fields

**Instructions:** Open browser console, navigate to `/admin/users` and then click on a user. Check the console logs and fill in this document with the EXACT field names from the API responses.

## GET /api/v1/admin/users (List Endpoint)

**Response Shape:**
```typescript
{
  page: number;
  entries: AdminUserListItem[];
  size: number;
  total: number;
}
```

**AdminUserListItem Fields (from actual response):**
```typescript
{
  authUserId: string;
  alias: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string;
  phoneNumber: string | null;
  plan: string; // "FREE" or package name
  subscriptionStatus: string | null; // ??? CHECK CONSOLE
  packageName: string | null; // ??? CHECK CONSOLE
  tokenBalance: number;
  joinedAt: string; // ISO timestamp
  role: string; // "PLAYER", "ADMIN"
  // ADD ANY OTHER FIELDS YOU SEE IN CONSOLE
}
```

---

## GET /api/v1/admin/users/{userId} (Detail Endpoint)

**AdminUserDetail Fields (from actual response):**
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
  subscriptionStatus?: string | null; // ??? DOES THIS FIELD EXIST? CHECK CONSOLE
  joinedAt: string;
  recentSubscriptions: Subscription[]; // ??? CHECK CONSOLE FOR ARRAY SHAPE
  // ADD ANY OTHER FIELDS YOU SEE IN CONSOLE
}
```

**Subscription Object Fields (from recentSubscriptions array):**
```typescript
{
  id?: string;
  packageId?: string;
  packageName?: string;
  status?: string; // "ACTIVE", "EXPIRED", etc.
  paymentReference?: string;
  startsAt?: string; // ISO timestamp
  expiresAt?: string; // ISO timestamp
  createdAt?: string; // ISO timestamp
  tokensGranted?: number; // ??? CHECK IF THIS EXISTS
  tokensUsed?: number; // ??? CHECK IF THIS EXISTS
  tokensRemaining?: number; // ??? CHECK IF THIS EXISTS
  attemptsIncluded?: number; // ??? CHECK IF THIS EXISTS
  attemptsUsed?: number; // ??? CHECK IF THIS EXISTS
  attemptsRemaining?: number; // ??? CHECK IF THIS EXISTS
  // ADD ANY OTHER FIELDS YOU SEE IN CONSOLE
}
```

---

## Action Required

1. Run `npm run dev`
2. Navigate to `/admin/users`
3. Open browser console
4. Check the first log block: `GET /api/v1/admin/users RESPONSE`
5. Click on any user
6. Check the second log block: `GET /api/v1/admin/users/{userId} RESPONSE`
7. Update this document with the EXACT field names you see
8. Provide this document to continue implementation
