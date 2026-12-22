# Klikku API

Endpoint inventory generated from the route registrations in the Go backend
(`meta/scripts/gen_api_md.py`). Request/response schemas are documented per endpoint as they are reviewed;
see the handler named in each row for the authoritative contract.

## Authentication
Authenticated endpoints require `Authorization: Bearer <token>`.

## Endpoints

| Method | Path | Auth | Rate limit | Handler |
|---|---|---|---|---|
| GET | `/api/admin/analytics` | yes | 100/min anon, 1000/min authed | `handlers.AdminGetPlatformAnalytics` |
| GET | `/api/admin/merchants` | yes | 100/min anon, 1000/min authed | `handlers.AdminListMerchants` |
| POST | `/api/admin/merchants` | yes | 100/min anon, 1000/min authed | `handlers.AdminCreateMerchant` |
| PUT | `/api/admin/merchants/:id` | yes | 100/min anon, 1000/min authed | `handlers.AdminUpdateMerchant` |
| DELETE | `/api/admin/merchants/:id` | yes | 100/min anon, 1000/min authed | `handlers.AdminDeleteMerchant` |
| GET | `/api/admin/sessions` | yes | 100/min anon, 1000/min authed | `handlers.AdminListAllSessions` |
| GET | `/api/analytics/overview` | yes | 100/min anon, 1000/min authed | `handlers.GetAnalyticsOverview` |
| POST | `/api/auth/login` | no | 5/min | `handlers.Login` |
| POST | `/api/auth/logout` | no | 100/min anon, 1000/min authed | `handlers.Logout` |
| GET | `/api/auth/me` | yes | 100/min anon, 1000/min authed | `handlers.GetCurrentUser` |
| POST | `/api/auth/refresh` | no | 100/min anon, 1000/min authed | `handlers.RefreshToken` |
| POST | `/api/auth/register` | no | 5/min | `handlers.Register` |
| GET | `/api/branding` | yes | 100/min anon, 1000/min authed | `handlers.GetBranding` |
| PUT | `/api/branding` | yes | 100/min anon, 1000/min authed | `handlers.UpdateBranding` |
| GET | `/api/campaigns` | yes | 100/min anon, 1000/min authed | `handlers.ListCampaigns` |
| POST | `/api/campaigns` | yes | 100/min anon, 1000/min authed | `handlers.CreateCampaign` |
| GET | `/api/campaigns/:id` | yes | 100/min anon, 1000/min authed | `handlers.GetCampaign` |
| PUT | `/api/campaigns/:id` | yes | 100/min anon, 1000/min authed | `handlers.UpdateCampaign` |
| DELETE | `/api/campaigns/:id` | yes | 100/min anon, 1000/min authed | `handlers.DeleteCampaign` |
| GET | `/api/device/:token/attract` | no | 100/min anon, 1000/min authed | `handlers.GetAttractScreen` |
| POST | `/api/device/:token/session` | no | 100/min anon, 1000/min authed | `handlers.CreateSession` |
| GET | `/api/devices` | yes | 100/min anon, 1000/min authed | `handlers.ListDevices` |
| POST | `/api/devices` | yes | 100/min anon, 1000/min authed | `handlers.CreateDevice` |
| GET | `/api/devices/:id` | yes | 100/min anon, 1000/min authed | `handlers.GetDevice` |
| PUT | `/api/devices/:id` | yes | 100/min anon, 1000/min authed | `handlers.UpdateDevice` |
| DELETE | `/api/devices/:id` | yes | 100/min anon, 1000/min authed | `handlers.DeleteDevice` |
| GET | `/api/download/:id` | no | 100/min anon, 1000/min authed | `handlers.DownloadFinal` |
| GET | `/api/download/:id/secure` | no | 100/min anon, 1000/min authed | `handlers.ValidateDownloadToken` |
| GET | `/api/print-jobs` | yes | 100/min anon, 1000/min authed | `handlers.ListPrintJobs` |
| GET | `/api/print-jobs/:id` | yes | 100/min anon, 1000/min authed | `handlers.GetPrintJob` |
| PUT | `/api/print-jobs/:id/status` | yes | 100/min anon, 1000/min authed | `handlers.UpdatePrintJobStatus` |
| GET | `/api/print-jobs/pending` | yes | 100/min anon, 1000/min authed | `handlers.GetPendingPrintJobs` |
| GET | `/api/sessions` | yes | 100/min anon, 1000/min authed | `handlers.ListSessions` |
| GET | `/api/sessions/:id` | no | 100/min anon, 1000/min authed | `handlers.GetSession` |
| DELETE | `/api/sessions/:id` | yes | 100/min anon, 1000/min authed | `handlers.DeleteSession` |
| POST | `/api/sessions/:id/auto-print` | no | 100/min anon, 1000/min authed | `handlers.AutoPrintJob` |
| POST | `/api/sessions/:id/capture` | no | 100/min anon, 1000/min authed | `handlers.CapturePhoto` |
| GET | `/api/sessions/:id/detail` | yes | 100/min anon, 1000/min authed | `handlers.GetSessionDetail` |
| GET | `/api/sessions/:id/download` | no | 100/min anon, 1000/min authed | `handlers.DownloadSession` |
| POST | `/api/sessions/:id/finalize` | no | 100/min anon, 1000/min authed | `handlers.FinalizeSession` |
| POST | `/api/sessions/:id/generate-link` | no | 100/min anon, 1000/min authed | `handlers.GenerateSecureDownloadURL` |
| POST | `/api/sessions/:id/print` | yes | 100/min anon, 1000/min authed | `handlers.CreatePrintJob` |
| POST | `/api/sessions/:id/reprint` | yes | 100/min anon, 1000/min authed | `handlers.Reprint` |
| POST | `/api/sessions/:id/resend-email` | no | 100/min anon, 1000/min authed | `handlers.ResendEmail` |
| POST | `/api/sessions/:id/send-email` | no | 100/min anon, 1000/min authed | `handlers.SendEmailDelivery` |
| GET | `/api/templates` | yes | 100/min anon, 1000/min authed | `handlers.ListTemplates` |
| POST | `/api/templates` | yes | 100/min anon, 1000/min authed | `handlers.CreateTemplate` |
| GET | `/api/templates/:id` | yes | 100/min anon, 1000/min authed | `handlers.GetTemplate` |
| PUT | `/api/templates/:id` | yes | 100/min anon, 1000/min authed | `handlers.UpdateTemplate` |
| DELETE | `/api/templates/:id` | yes | 100/min anon, 1000/min authed | `handlers.DeleteTemplate` |
| POST | `/api/upload` | yes | 100/min anon, 1000/min authed | `handlers.UploadFile` |
| GET | `/health` | no | 100/min anon, 1000/min authed | `func` |

## Errors
Errors are JSON. The target shape (constitution 2.2) is:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "field": "email", "reason": "..." }] } }
```
