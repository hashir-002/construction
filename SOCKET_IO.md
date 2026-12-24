# Socket.IO live updates

The API emits `data:changed` after every successful authenticated `POST`, `PUT`,
`PATCH`, or `DELETE` request. It is an invalidation event: when a relevant event
arrives, refetch the affected query/view so the server remains the source of truth.

## Frontend setup

Install the client in the frontend project (not this backend):

```bash
npm install socket.io-client
```

Create one shared socket instance using the same JWT returned by login:

```js
import { io } from 'socket.io-client';

export const socket = io(import.meta.env.VITE_API_URL, {
  auth: { token: localStorage.getItem('token') },
  autoConnect: false,
});
```

Connect after login, listen once near the application root, and disconnect on
logout:

```js
socket.auth = { token };
socket.connect();

socket.on('data:changed', (change) => {
  // Invalidate/refetch the matching React Query, Redux, Zustand, or local state.
  console.log('Server data changed', change);
});

socket.on('connect_error', (error) => {
  console.error('Live connection failed:', error.message);
});

// On logout:
socket.disconnect();
```

Example payload:

```json
{
  "action": "updated",
  "resource": "project",
  "method": "PATCH",
  "changed_at": "2026-12-24T12:00:00.000Z"
}
```

The global event deliberately omits record, user, and company IDs so an account
cannot learn identifiers belonging to another tenant. Use `resource` to decide
which cached API queries to refetch.

Connections must authenticate via `auth.token` (recommended) or an
`Authorization: Bearer <token>` handshake header. The backend validates the JWT
and current user record. It also places connections in server-controlled
`user:<id>`, `company:<id>`, `role:<role>`, and `account:<type>` rooms for future
targeted events.

