# Verda Jobs – API Reference

All endpoints are under **`/api/v1`**, send and return JSON (`Content-Type: application/json`, UTF-8).
The examples below were captured from the running app with the demo data from `seed.sql`.

## Contents

1. [Conventions](#conventions)
2. [Errors](#errors)
3. [Auth](#auth)
4. [Catalog and jobs (public)](#catalog-and-jobs-public)
5. [Candidate](#candidate)
6. [Employer](#employer)
7. [Admin](#admin)
8. [Notifications (any role)](#notifications-any-role)

## Conventions

| Topic | Rule |
|---|---|
| Base URL | `http://localhost:8080/api/v1` (local) |
| Authentication | Session cookie `JSESSIONID`, set by `POST /auth/login` or `/auth/register`. Send it back on every request (browsers do this automatically on the same origin). Sessions expire after 60 minutes idle. |
| Roles | `candidate`, `employer`, `admin`. Each endpoint below lists who may call it. |
| Field names | camelCase in JSON (`fullName`), snake_case in the database (`full_name`). |
| Dates | Date-times are UTC ISO-8601 (`2026-12-12T04:42:59Z`). Plain dates are `YYYY-MM-DD` (job `deadline`). |
| Success status | `200 OK` for every successful call, including creates. |
| Transactions | Each request runs in one database transaction; on any error nothing is saved. |
| Paged lists | Return `{ "items": [...], "total": 156, "page": 1, "size": 8 }`. Query `page` (from 1) and `size` (1–50, default 8). |

## Errors

Every error has the same body:

```json
{ "code": "VALIDATION", "message": "Thư giới thiệu cần từ 20 đến 5.000 ký tự.", "details": { "coverLetter": "Nhập từ 20 đến 5.000 ký tự." } }
```

`message` is a Vietnamese text ready to show to the user. `details` maps a form field to its own
error message (empty `{}` when the error is not about one field).

| HTTP | `code` | When |
|---|---|---|
| 400 | `VALIDATION` | Missing or invalid input, or a business rule refused it (e.g. a status change not allowed) |
| 401 | `UNAUTHENTICATED` | Not logged in |
| 401 | `LOGIN_FAILED` | Wrong email or password |
| 403 | `FORBIDDEN` | Logged in with the wrong role, or the resource belongs to someone else |
| 403 | `LOCKED` | The account is locked by an admin |
| 403 | `AI_CONSENT` | AI suggestions used before turning on AI consent in the profile |
| 404 | `NOT_FOUND` | Unknown id, unpublished job, or unknown route |
| 409 | `DUPLICATE` | Email already registered, or already applied to this job |
| 409 | `CONFLICT` | Item is no longer in a state that allows the action (e.g. already reviewed) |
| 409 | `CV_IN_USE` | Deleting a CV that was used in an application |
| 409 | `CLOSED` | Applying to a job past its deadline |
| 429 | `THROTTLED` | 5 failed logins for one email in 10 minutes |
| 429 | `AI_LIMIT` | More than 10 AI suggestions in 10 minutes |
| 500 | `SERVER_ERROR` | Unexpected server error (details are only in the server log) |
| 503 | `SERVER_ERROR` | The database cannot be reached |

## Auth

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/auth/session` | Anyone | Current user, or `null` when not logged in |
| POST | `/auth/login` | Anyone | Log in |
| POST | `/auth/logout` | Anyone | Log out; returns `{"ok": true}` |
| POST | `/auth/register` | Anyone | Create a candidate or employer account and log in |
| GET | `/users/email-availability?email=` | Anyone | `{"available": true}` if the email is valid and unused |

### POST /auth/login

```json
{ "email": "candidate@verda.test", "password": "Verda123" }
```

`200 OK` — the user (employers also get `companyId`, `companyName`, `companyStatus`):

```json
{"id":2,"fullName":"Nguyễn Minh Anh","email":"candidate@verda.test","role":"candidate","status":"active","createdAt":"2026-10-28T04:42:29Z"}
```

Wrong password → `401`:

```json
{"code":"LOGIN_FAILED","message":"Email hoặc mật khẩu không đúng.","details":{}}
```

### POST /auth/register

| Field | Rule |
|---|---|
| `email` | Valid email, ≤ 255 chars, not already used |
| `password` | ≥ 8 chars, at least one letter and one digit |
| `confirmPassword` | Same as `password` |
| `fullName` | 1–150 chars |
| `phone` | Optional, digits with optional leading `+`, ≤ 20 chars |
| `role` | `candidate` or `employer` |
| `companyName` | Required for `employer`, ≤ 200 chars. The company starts as `pending` until an admin verifies it. |

Invalid email → `400`:

```json
{"code":"VALIDATION","message":"Email không hợp lệ.","details":{"email":"Email không hợp lệ."}}
```

## Catalog and jobs (public)

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/categories?type=industry\|location` | Anyone | Industries and locations (`type` optional) |
| GET | `/skills` | Anyone | All skills |
| GET | `/jobs` | Anyone | Search open jobs (paged) |
| GET | `/jobs/{id}` | Anyone | Job detail; also adds 1 to its view count |
| GET | `/jobs/{id}/similar` | Anyone | Up to 3 other open jobs, same industry first |

### GET /jobs

Only `published` jobs whose deadline is today or later are returned.

| Query | Meaning |
|---|---|
| `keyword` | Matches job title, company name or skill name |
| `industryId`, `locationId` | Category ids from `/categories` |
| `jobType` | Comma list of `full_time, part_time, remote, freelance, internship` |
| `jobLevel` | Comma list of `intern, fresher, junior, middle, senior, manager` |
| `salaryMin` | Jobs whose `salaryMax` is at least this (VND); excludes negotiable jobs |
| `sort` | `newest` (default), `salary`, `views` |
| `page`, `size` | Paging (`size` 1–50, default 8) |

`GET /jobs?keyword=designer&jobType=full_time&size=1` → `200 OK` (shortened):

```json
{
  "items": [{
    "id": 1, "title": "Senior Product Designer", "companyName": "Lotus Digital", "companyVerified": true,
    "industryName": "Thiết kế", "locationName": "Hồ Chí Minh",
    "jobType": "full_time", "jobLevel": "senior", "headcount": 1,
    "salaryMin": 25000000, "salaryMax": 40000000, "isNegotiable": false,
    "deadline": "2026-12-30", "status": "published", "viewCount": 128,
    "isSaved": false, "hasApplied": false,
    "skills": ["Figma", "UI/UX", "Design System"]
  }],
  "total": 1, "page": 1, "size": 1
}
```

`isSaved` and `hasApplied` are `true` only for the logged-in candidate. Unknown job → `404`
`{"code":"NOT_FOUND","message":"Tin tuyển dụng không tồn tại.","details":{}}`.

## Candidate

All endpoints in this section need a `candidate` session.

| Method | Path | Purpose |
|---|---|---|
| GET | `/me` | Profile: `fullName, email, phone, locationId, isSearchable, aiConsent` |
| PATCH | `/me` | Update `fullName` (1–150), `phone`, `locationId`, `isSearchable` |
| PUT | `/me/ai-consent` | `{"enabled": true}` turns on AI suggestions |
| GET | `/cvs` | My CVs, each with `skillIds` |
| GET | `/cvs/{id}` | One of my CVs |
| POST | `/cvs` | Create a CV |
| PUT | `/cvs/{id}` | Replace a CV |
| POST | `/cvs/{id}/default` | Make this CV the default |
| DELETE | `/cvs/{id}` | Delete a CV (`409 CV_IN_USE` if it was used to apply) |
| POST | `/ai/suggest-summary` | 3 suggested CV summaries |
| GET | `/saved-jobs` | My saved jobs |
| POST | `/saved-jobs/{jobId}` | Save a job → `{"isSaved": true}` |
| DELETE | `/saved-jobs/{jobId}` | Unsave → `{"isSaved": false}` |
| GET | `/applications/mine` | My applications, with interviews |
| POST | `/applications` | Apply to a job |
| POST | `/applications/{id}/withdraw` | Withdraw; cancels its upcoming interviews |

`PATCH /me` writes every field: a field left out is cleared (`isSearchable` becomes `false`,
`locationId` becomes `null`). Send the whole profile.

### POST /cvs and PUT /cvs/{id}

```json
{ "title": "Product Designer CV", "templateCode": "elegant", "summary": "Product Designer với kinh nghiệm Figma...", "skillIds": [1, 2, 3], "isDefault": true }
```

| Field | Rule |
|---|---|
| `title` | 1–150 chars |
| `templateCode` | `elegant`, `two_column`, `minimal` or `classic` |
| `summary` | ≤ 3000 chars |
| `skillIds` | Existing skill ids |
| `isDefault` | Optional. The first CV always becomes the default. |

### POST /ai/suggest-summary

```json
{ "title": "Product Designer", "skillIds": [1, 2], "lang": "en" }
```

```json
{"suggestions":["Product Designer with a focus on Figma, UI/UX. I value measurable results and clear communication.","I bring practical experience in Figma, UI/UX and enjoy improving processes with my team.","As a Product Designer, I use Figma, UI/UX to contribute to customer-focused solutions."],"limit":10,"used":1}
```

The suggestions come from templates on the server, not from an AI model.

### POST /applications

```json
{ "jobId": 25, "cvId": 1, "coverLetter": "Tôi rất quan tâm tới vị trí này và muốn ứng tuyển." }
```

Rules: the job is published and not past its deadline (`409 CLOSED`), the CV is mine, the cover
letter is 20–5000 chars, and I have not applied to this job before (`409 DUPLICATE`, also enforced
when the same request is sent several times at once). The server saves a snapshot of the CV and a
`matchScore` (% of the job's skills found in the CV).

`200 OK` (shortened):

```json
{"id":26,"jobId":25,"cvId":1,"status":"submitted","matchScore":0.0,"hrRating":null,
 "cvSnapshot":{"fullName":"Nguyễn Minh Anh","email":"candidate@verda.test","title":"Product Designer CV","skills":["Figma","UI/UX","Design System"],"templateCode":"elegant"},
 "jobTitle":"Full Stack Developer","companyName":"Lotus Digital","appliedAt":"2026-12-12T04:42:59Z","interviews":[]}
```

Cover letter too short → `400`:

```json
{"code":"VALIDATION","message":"Thư giới thiệu cần từ 20 đến 5.000 ký tự.","details":{"coverLetter":"Nhập từ 20 đến 5.000 ký tự."}}
```

### Application status flow

```
submitted → screening → interview → offer → hired
     └──────────┴───────────┴─────────┴──→ rejected   (employer, from any open stage)
     └──────────┴───────────┴─────────┴──→ withdrawn  (candidate, from any open stage)
```

An employer may move an application to any **later** stage or to `rejected`. `hired`, `rejected`
and `withdrawn` are final. Each change notifies the candidate.

## Employer

All endpoints in this section need an `employer` session. They only see their own company's data.

| Method | Path | Purpose |
|---|---|---|
| GET | `/employer/stats` | Dashboard numbers |
| GET | `/employer/jobs` | My company's jobs (all statuses), with `applicationCount` |
| POST | `/employer/jobs` | Post a job (company must be `verified`) |
| GET | `/employer/applications` | Applications to my jobs. Query: `jobId`, `status`, `minScore`, `q` (candidate name) |
| PATCH | `/applications/{id}` | Change `status` and/or `hrRating` (1–5) |
| POST | `/applications/{id}/interviews` | Schedule an interview |

### GET /employer/stats

```json
{"companyStatus":"verified","openJobs":13,"pendingJobs":2,"newApplications7d":6,"totalApplications":14,
 "pipeline":{"submitted":2,"screening":2,"interview":3,"offer":2,"hired":2,"rejected":2,"withdrawn":1},
 "upcomingInterviews":[ /* applications with a future, non-cancelled interview */ ]}
```

### POST /employer/jobs

```json
{
  "title": "Java Backend Developer", "description": "Build REST APIs", "requirements": "Java 17, SQL", "benefits": "Hybrid",
  "industryId": 2, "locationId": 101, "jobType": "full_time", "jobLevel": "junior", "headcount": 2,
  "salaryMin": 15000000, "salaryMax": 25000000, "isNegotiable": false,
  "deadline": "2027-01-01", "skillIds": [4, 5]
}
```

| Field | Rule |
|---|---|
| `title` | 1–200 chars |
| `description`, `requirements`, `benefits` | Required, ≤ 6000 chars each |
| `industryId`, `locationId` | Existing industry / location category |
| `jobType`, `jobLevel` | Values listed under `GET /jobs` |
| `headcount` | 1–10000 |
| `salaryMin`, `salaryMax` | VND, both required unless `isNegotiable` is `true`; `salaryMax ≥ salaryMin` |
| `deadline` | `YYYY-MM-DD`, today or later |

The job is created as `pending` and appears publicly only after an admin approves it.
Salary max below min → `400`:

```json
{"code":"VALIDATION","message":"Lương tối đa không được nhỏ hơn lương tối thiểu.","details":{"salaryMax":"Kiểm tra mức lương tối đa."}}
```

### PATCH /applications/{id}

```json
{ "status": "screening" }
```

or `{ "hrRating": 4 }`. Returns the updated application. A move that the status flow does not allow → `400`
`{"code":"VALIDATION","message":"Không thể chuyển sang trạng thái này.","details":{}}`. Rejecting cancels
the application's upcoming interviews.

### POST /applications/{id}/interviews

```json
{ "scheduledAt": "2026-12-15T10:00:00Z", "mode": "online", "locationOrLink": "https://meet.example.com/abc", "note": "30 phút" }
```

| Field | Rule |
|---|---|
| `scheduledAt` | ISO date-time in the future (no offset = UTC) |
| `mode` | `online` (then `locationOrLink` must be an `http(s)://` link) or `onsite` (an address) |
| `locationOrLink` | 1–500 chars |
| `note` | Optional, ≤ 500 chars |

`200 OK`:

```json
{"id":9,"applicationId":5,"scheduledAt":"2026-12-15T10:00:00Z","status":"scheduled","mode":"online","locationOrLink":"https://meet.example.com/abc","note":"30 phút","createdAt":"2026-12-12T04:42:59Z","updatedAt":"2026-12-12T04:42:59Z","createdBy":3,"updatedBy":3}
```

If the application was `submitted` or `screening`, it moves to `interview`. The candidate is notified.

## Admin

All endpoints in this section need an `admin` session.

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/stats` | `pendingJobs, pendingCompanies, users, openJobs, lockedUsers`, latest 5 pending of each |
| GET | `/admin/jobs` | Jobs waiting for review |
| GET | `/admin/companies` | Companies waiting for verification |
| GET | `/admin/users` | Users (paged). Query: `q` (name or email), `role`, `status`, `page`, `size` |
| POST | `/admin/jobs/{id}/approve` | Publish a pending job |
| POST | `/admin/jobs/{id}/reject` | Reject with `{"reason": "..."}` (1–500 chars) |
| POST | `/admin/companies/{id}/verify` | Verify a pending company |
| POST | `/admin/companies/{id}/reject` | Reject with `{"reason": "..."}` (1–500 chars) |
| POST | `/admin/users/{id}/lock` | Lock an account (not your own); it is logged out on its next request |
| POST | `/admin/users/{id}/unlock` | Unlock an account |

Reviews only work on items still `pending` (`409 CONFLICT` otherwise), notify the employer and are
written to `audit_logs`. Reject without a reason → `400`:

```json
{"code":"VALIDATION","message":"Nhập lý do tối đa 500 ký tự.","details":{"reason":"Nhập lý do dài từ 1 đến 500 ký tự."}}
```

`GET /admin/users?role=employer&size=2` items contain
`id, fullName, email, role, status, createdAt, companyId, companyName, companyStatus`.

## Notifications (any role)

| Method | Path | Purpose |
|---|---|---|
| GET | `/notifications` | My notifications, newest first: `id, title, message, linkUrl, isRead, createdAt` |
| GET | `/notifications/unread-count` | `{"count": 4}` |
| PATCH | `/notifications/{id}` | Mark one as read → `{"ok": true}` |
| POST | `/notifications/read-all` | Mark all as read → `{"ok": true}` |
