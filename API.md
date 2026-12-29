# Fasco API Reference

This document describes the HTTP endpoints currently exposed by the NestJS controllers in `src/`. It is based on the routes and DTOs in the source code; update it alongside controller changes.

## Base URL and conventions

- Local development: `http://localhost:5000` (the server uses `PORT` when set).
- All routes below are relative to the base URL. No global URL prefix is configured.
- Responses use the common envelope: `{ "status": number, "success": boolean, "message": string, "payload": any, "timestamp": string }`. Some responses may also include `meta` or `error`.
- Protected routes require `Authorization: Bearer <accessToken>`.
- Request DTO validation is enabled globally. Unknown fields are rejected; DTO fields are transformed and validated.
- Unless indicated otherwise, JSON request bodies use `Content-Type: application/json`.

## Endpoint index

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/` | No | Health check |
| POST | `/auth/register` | No | Register an account |
| POST | `/auth/login` | No | Sign in |
| POST | `/auth/logout` | Bearer token | Sign out |
| POST | `/auth/forgot-password` | No | Request a password reset code |
| POST | `/auth/reset-password` | No | Set a password with a reset code |
| GET | `/profile` | Bearer token | Get the current user's profile |
| PATCH | `/profile` | Bearer token | Update the current user's profile |
| PATCH | `/profile/avatar` | Bearer token | Update the current user's avatar |
| DELETE | `/profile` | Bearer token | Delete the current user's profile/account |
| POST | `/media/upload` | Bearer token | Upload a media file |
| GET | `/media/{id}` | Bearer token | Get media metadata by UUID |
| POST | `/admin/tags` | Admin bearer token | Create a product tag |
| GET | `/admin/tags` | Admin bearer token | List active product tags |
| GET | `/admin/tags/{id}` | Admin bearer token | Get a product tag by UUID |
| PATCH | `/admin/tags/{id}` | Admin bearer token | Rename a product tag |
| DELETE | `/admin/tags/{id}` | Admin bearer token | Soft-delete a product tag |

## Endpoints

### Health check

#### `GET /`

No authentication or request body. Returns service health information in `payload` (service name, environment, and uptime).

### Authentication

#### `POST /auth/register`

Creates an account and returns an authenticated session. Success status: `201 Created`.

Request body is the registration DTO. Check `src/auth/dto/register.dto.ts` for the authoritative field names and constraints.

#### `POST /auth/login`

Authenticates a user and returns a session. Success status: `200 OK`.

Request body is the login DTO. Check `src/auth/dto/login.dto.ts` for its fields and constraints.

#### `POST /auth/logout`

Requires a bearer token. Invalidates/logs out the authenticated user session. Success status: `200 OK`; `payload` is `null`.

#### `POST /auth/forgot-password`

Starts password recovery. Success status: `200 OK`.

Request body is the forgot-password DTO (`src/auth/dto/forgot-password.dto.ts`). The declared response payload contains `email`, `resetCode`, and `expiresInMinutes`.

#### `POST /auth/reset-password`

Completes password recovery using the supplied reset details. Success status: `200 OK`; `payload` is `null`.

Request body is the reset-password DTO (`src/auth/dto/reset-password.dto.ts`).

### Profile

Every profile route requires a bearer token and operates on the authenticated user; no user ID is supplied in the URL.

#### `GET /profile`

Returns the current user's profile in `payload`.

#### `PATCH /profile`

Updates profile fields. Request body is `UpdateProfileDto`; see `src/profile/dto/update-profile.dto.ts` for field names and validation.

#### `PATCH /profile/avatar`

Updates the current user's avatar. Request body is `UpdateAvatarDto`; see `src/profile/dto/update-avatar.dto.ts` for the expected field and validation.

#### `DELETE /profile`

Deletes the current user's profile/account. Returns `payload: null` and an explicit `200 OK` on success.

### Media

Every media route requires a bearer token.

#### `POST /media/upload`

Uploads one file using `multipart/form-data` with the field name `file`. Success status: `201 Created`. Returns uploaded media metadata in `payload`.

#### `GET /media/{id}`

Fetches media metadata by ID. `id` must be a UUID; malformed IDs are rejected by the route's UUID parser. Returns media metadata in `payload`.

### Product tags

All tag management routes require an admin bearer token. Tags are created with `{ "tagName": "Linen" }`; names are trimmed and must be unique. `GET /admin/tags` lists active tags. `PATCH /admin/tags/{id}` accepts an optional `tagName`, and `DELETE /admin/tags/{id}` soft-deletes the tag.

Products link tags through the `product_tags` join table. Send tag UUIDs in the product `tagIds` field when creating or updating an admin product; the product response includes its linked `tags`.

### Product and collection images

Upload each image with `POST /media/upload`, then send the returned `payload.id` in image fields:

- Product `coverImage`: one Media UUID or `null`.
- Product `gallery`: an array of Media UUIDs or `null`.
- Collection `coverImage`: one Media UUID or `null`.

Product and collection responses expand these references into Media objects containing `id`, `name`, `mimeType`, `size`, `url`, and `createdAt`. An unresolved legacy reference is returned as `null`; gallery positions are preserved.

To convert existing image URLs that exactly match Media records to Media UUIDs, run `pnpm db:backfill-media-references`. The backfill preserves unmatched URL values and reports them for manual reassignment.

## Error handling

Validation errors are returned by NestJS when a request body has invalid fields or contains fields not declared by its DTO. Guard failures reject requests without valid bearer authentication. Exact error payloads and service-specific failure cases depend on the underlying services and NestJS exception handling.

## Source of truth

Routes are declared in the corresponding controller files, including `src/tags/tags.controller.ts`. DTO files define request fields and validation rules. Response payload details are defined by the corresponding services and `src/types/api-response.type.ts`.
