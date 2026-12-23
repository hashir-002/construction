# Authentication API

The API uses one JWT Bearer token. Registration and login return the same response shape, and the
client stores that token and sends it with every protected request. There is no refresh token,
cookie session, or token-refresh endpoint.

The token lifetime is 30 days by default and can be changed with `TOKEN_EXPIRES_IN`.

## Register

`POST /api/v1/register`

```json
{
  "full_name": "Example User",
  "email": "user@example.com",
  "phone": "9876543210",
  "password": "secret123",
  "role": "owner",
  "account_type": "company"
}
```

`role` must be `owner`, `site_manager`, `accountant`, `other`, or `admin`. `account_type` is
optional and, when supplied, must be `vendor`, `service`, `transport`, `company`, or `admin`.
`company_id` is also optional and must be a valid MongoDB ObjectId.

The legacy `POST /api/v1/register-admin` path is an alias of this endpoint.

## Login

`POST /api/v1/login`

```json
{
  "mobile_number": "9876543210",
  "password": "secret123"
}
```

`phone` may be used instead of `mobile_number`. The legacy `POST /api/v1/admin-login` path is an
alias of this endpoint.

## Successful authentication response

```json
{
  "token": "eyJ...",
  "token_type": "Bearer",
  "expires_in": 2592000,
  "user": {
    "id": "...",
    "company_id": null,
    "full_name": "Example User",
    "email": "user@example.com",
    "phone": "9876543210",
    "role": "owner",
    "account_type": "company",
    "is_active": true,
    "created_at": "..."
  }
}
```

Store `response.token`. Send it to every protected route:

```js
await fetch(`${API_URL}/api/v1/owner/get-company`, {
  headers: { Authorization: `Bearer ${token}` },
});
```

An invalid, missing, or expired token returns HTTP `401`. The user must log in again after expiry.

## Logout

Delete the saved token on the client. `POST /api/v1/logout` is retained for compatibility, but it
does not revoke a token because the API is stateless. If immediate server-side revocation is needed
later, a token denylist or per-user token version will be required.

## Environment variables

```env
TOKEN_SECRET=one-long-random-secret-at-least-32-characters
TOKEN_EXPIRES_IN=30d
```

`ACCESS_TOKEN_SECRET` and `JWT_SECRET` remain supported as secret fallbacks so existing deployments
can migrate without immediately changing their environment.
