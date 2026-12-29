# Release metadata service

This service stores public release metadata for the application's update-notification feature. It does not host installer binaries and does not download or install application updates.

## Public endpoints

- `GET /api/v1/health`
- `GET /api/v1/latest?channel=stable`
- `GET /api/v1/releases?channel=stable&limit=100`

Publishing metadata requires a server-side bearer token. Never expose the token in frontend code, desktop binaries, repository content or logs.

## Tests

Run the worker tests from the repository root with:

```powershell
npm test
```
