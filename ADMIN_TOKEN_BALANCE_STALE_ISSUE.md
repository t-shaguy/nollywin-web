# Admin Token Balance - Stale Data Issue

## 🐛 THE PROBLEM

Admin user detail page shows **different token count** than the player's actual token balance.

### Example (from testing):
- **Player Dashboard** (home page): Shows `7 tokens` ✅ CORRECT
- **Admin User Detail**: Shows `9 tokens` ❌ STALE/WRONG

---

## 🔍 ROOT CAUSE

Backend has **two different token fields** from two different endpoints:

### 1. Player Dashboard Endpoint
- **API:** `GET /api/v1/dashboard`
- **Field:** `tokensLeft: number | null`
- **Source:** Real-time subscription data (`attemptsRemaining`)
- **Updates:** After every game, subscription change
- **Status:** ✅ ACCURATE (this is the real current balance)

### 2. Admin User Endpoint
- **API:** `GET /api/v1/admin/users/{userId}`
- **Field:** `tokenBalance: number`
- **Source:** Unknown (possibly cached/denormalized table)
- **Updates:** ???
- **Status:** ❌ STALE (not updating properly)

---

## 💡 WHY THE DISCREPANCY

Possible backend issues:

1. **Stale Cache** - Admin endpoint uses cached data that doesn't refresh after games
2. **Different Tables** - Admin queries a summary table that doesn't sync properly
3. **Denormalized Data** - `tokenBalance` is copied/cached and not updated in real-time
4. **Calculation Difference** - Admin might be showing cumulative or lifetime value

---

## ⚠️ CURRENT FRONTEND FIX

Added warning label to admin user detail page:

```typescript
<p className="text-[11px] text-orange-500 mt-1">⚠️ May be stale - backend issue</p>
```

This warns admins that the number might not be accurate.

---

## ✅ PROPER FIX (Backend Team Needs This)

Backend should fix the admin endpoint to return accurate token data:

### Option 1: Use Same Source as Dashboard
```sql
-- Admin query should use the same table/join as player dashboard
SELECT subscription.attempts_remaining AS tokenBalance
FROM users
JOIN subscriptions ON subscriptions.user_id = users.id
WHERE subscriptions.status = 'ACTIVE'
```

### Option 2: Real-time Calculation
```python
# Don't cache tokenBalance - calculate on demand
def get_user_detail(user_id):
    subscription = get_active_subscription(user_id)
    token_balance = subscription.attempts_remaining if subscription else 0
    return { "tokenBalance": token_balance, ... }
```

### Option 3: Trigger to Keep Synced
```sql
-- After every game attempt, update denormalized field
CREATE TRIGGER update_user_token_balance
AFTER UPDATE ON subscriptions
FOR EACH ROW
BEGIN
  UPDATE users SET token_balance = NEW.attempts_remaining WHERE id = NEW.user_id;
END;
```

---

## 🧪 HOW TO VERIFY THE ISSUE

1. **Player Side:**
   - Login as player
   - Check home page → note `tokensLeft` value
   
2. **Admin Side:**
   - View that same user in admin user detail
   - Check `Token Balance` card
   - Compare values

3. **Play a game:**
   - Player plays 1 game (uses 1 token)
   - Refresh player home → `tokensLeft` decreases by 1 ✅
   - Refresh admin user detail → `tokenBalance` **does NOT decrease** ❌

---

## 📊 WHICH VALUE IS CORRECT?

**Player Dashboard `tokensLeft` is the source of truth.**

This value:
- ✅ Updates immediately after each game
- ✅ Matches what player can actually use
- ✅ Controls whether "Play" button is enabled
- ✅ Used by all game logic

Admin `tokenBalance` is for **viewing only** and should not be trusted for game logic.

---

## 🔧 FILES MODIFIED

- `app/admin/users/[userId]/page.tsx` - Added warning label to Token Balance card

---

**Status:** Frontend shows warning. Backend fix needed for accurate admin reporting.
