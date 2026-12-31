# Catalogue lead capture setup

The catalogue gate sends leads in one of two ways:

1. **Endpoint transport (recommended):** a `POST` to a Google Apps Script web app, which appends a row to a Google Sheet.
2. **Mailto fallback:** when `VITE_LEADS_ENDPOINT` is not set, the gate opens a pre-filled email to `contact@aadienterprisespune.com`.

Validation, unlock persistence, and the gate dialog itself are independent of this setup.

---

## 1. Create the Google Sheet and Apps Script web app

1. Sign in to the Google account that should own the leads (for example the Aadi Enterprises Google account).
2. Create a new Google Sheet, e.g. **Aadi Catalogue Leads**. You do not need to add headers by hand — the script creates them on the first write.
3. In the sheet, open **Extensions → Apps Script**.
4. Replace the contents of `Code.gs` with the script below.
5. Save the project (e.g. **Aadi Catalogue Leads**). Keep the sheet private; only the deployed web app needs to be publicly callable.

### `Code.gs`

```javascript
const SHEET_NAME = 'Leads';

const HEADERS = [
  'Received at (server)',
  'Name',
  'Property / organisation',
  'Phone',
  'Email',
  'Property type',
  'Interests',
  'Notes',
  'Catalogue slug',
  'Catalogue title',
  'Source',
  'Page URL',
  'UTM source',
  'UTM medium',
  'UTM campaign',
  'User agent',
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    // Serialise concurrent submissions so rows never collide.
    lock.waitLock(30000);

    const raw = (e && e.postData && e.postData.contents) || '{}';
    const payload = JSON.parse(raw);
    const sheet = getOrCreateSheet_();

    const interests = Array.isArray(payload.interests)
      ? payload.interests.join('; ')
      : payload.interests || '';

    sheet.appendRow([
      new Date(),
      payload.name || '',
      payload.property || '',
      payload.phone || '',
      payload.email || '',
      payload.propertyType || '',
      interests,
      payload.notes || '',
      payload.catalogueSlug || '',
      payload.catalogueTitle || '',
      payload.source || '',
      payload.pageUrl || '',
      payload.utm_source || '',
      payload.utm_medium || '',
      payload.utm_campaign || '',
      payload.userAgent || '',
    ]);

    return jsonResponse_({ ok: true });
  } catch (error) {
    return jsonResponse_({ ok: false, error: String(error) });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {
      // Lock was never acquired.
    }
  }
}

function getOrCreateSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }

  // First write: create the header row.
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function jsonResponse_(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
```

Notes:

- The browser sends the payload as a JSON **string** with `Content-Type: text/plain;charset=utf-8`. That avoids the CORS preflight (`OPTIONS`) that `application/json` would trigger; Apps Script does not answer preflights. Inside Apps Script, read the body from `e.postData.contents` (not `e.parameter`).
- The first submission creates the `Leads` tab, writes the header row, and appends the lead on row 2. Later submissions append rows below it.

### Deploy the web app

1. In the Apps Script editor, click **Deploy → New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Set:
   - **Description:** e.g. `Catalogue leads v1`
   - **Execute as:** **Me** (your Google account)
   - **Who has access:** **Anyone**
4. Click **Deploy**, then **Authorize access** and approve the permissions for your Google account.
5. Copy the **Web app URL**. It looks like:

   ```
   https://script.google.com/macros/s/AKfycb.../exec
   ```

   Use the `/exec` URL, **not** the `/dev` URL (the `/dev` URL only works for signed-in editors).

> **Important:** **Who has access** must be **Anyone**, not **Anyone with Google account**.
> With “Anyone with Google account”, requests from the public site are redirected to a Google sign-in page and the lead never reaches the sheet. The browser `fetch` will fail or receive HTML instead of the `{"ok":true}` JSON response.

If you later edit the script, use **Deploy → Manage deployments → edit (pencil) → Version: New version → Deploy** so the existing `/exec` URL keeps working.

---

## 2. Configure `VITE_LEADS_ENDPOINT`

Vite inlines `import.meta.env.VITE_*` at build time. Changing it requires restarting `npm run dev` or rebuilding for production.

### Local development (`.env.local`)

Create or edit `.env.local` in the repository root (it is git-ignored):

```dotenv
VITE_LEADS_ENDPOINT=https://script.google.com/macros/s/AKfycb.../exec
```

- No quotes, no trailing slash.
- Restart the dev server (`npm run dev`) after changing the file.
- Only variables prefixed with `VITE_` are exposed to the browser; this value is a public endpoint URL, not a secret. Never put Google credentials or sheet tokens in `VITE_*` variables.

### Production build environment (GitHub Pages)

Production is built by `.github/workflows/deploy.yml` and deployed to GitHub Pages. GitHub Pages has no server runtime environment, so set the value as a repository variable used during `npm run build`:

1. On GitHub, open the repository → **Settings → Secrets and variables → Actions → Variables**.
2. Click **New repository variable**.
   - **Name:** `VITE_LEADS_ENDPOINT`
   - **Value:** `https://script.google.com/macros/s/AKfycb.../exec`
3. Save. The workflow already passes it into the build step:

   ```yaml
   - run: npm run build
     env:
       VITE_LEADS_ENDPOINT: ${{ vars.VITE_LEADS_ENDPOINT }}
   ```

4. Re-run the **Deploy to GitHub Pages** workflow (or push to `main`). The new build embeds the endpoint URL.

To change the endpoint later, update the repository variable and trigger a fresh deploy.

---

## 3. Test the endpoint with curl

Create a test payload matching the shape the gate sends:

`lead-test.json`:

```json
{
  "name": "Curl Test",
  "property": "Test Hotel",
  "phone": "9876543210",
  "email": "curl-test@example.com",
  "propertyType": "Hotel / Resort",
  "interests": ["Kitchen & Laundry"],
  "notes": "Test submission from curl — safe to delete this row.",
  "catalogueSlug": "company-profile-business-deck",
  "catalogueTitle": "Aadi Enterprises — Company Profile & Business Deck",
  "source": "manual_curl_test",
  "pageUrl": "http://localhost:5173/catalogs",
  "userAgent": "curl-test",
  "submittedAt": "2026-01-01T00:00:00.000Z",
  "utm_source": "test",
  "utm_medium": "curl",
  "utm_campaign": "lead-capture"
}
```

Run from Git Bash, macOS, Linux, or Windows PowerShell (`curl.exe` is built into Windows 10+):

```bash
curl.exe -L -sS \
  -H "Content-Type: text/plain;charset=utf-8" \
  --data-binary "@lead-test.json" \
  "https://script.google.com/macros/s/AKfycb.../exec"
```

What to check:

- A successful call prints `{"ok":true}`.
- A new row appears in the `Leads` tab of the sheet with the submitted values.
- Do **not** add `-X POST` with `-L`: Apps Script redirects to `script.googleusercontent.com`, and letting curl follow the redirect with a GET is the expected flow.
- If you get an HTML Google sign-in page, the deployment access is wrong (see the warning above) — set **Who has access** to **Anyone** and redeploy.
- If you get `{"ok":false,"error":"..."}`, check the Apps Script execution log for the error and confirm the sheet is still accessible to the owning account.

---

## 4. Verify both transports locally

Use a fresh gate state for each run (see **Resetting the gate** below), then open `/catalogs`, click a catalogue card, fill the form, and submit.

### A. Endpoint transport (sheet write)

1. Put `VITE_LEADS_ENDPOINT=.../exec` in `.env.local` and restart `npm run dev`.
2. Reset the gate and reload.
3. Open DevTools → **Network**, submit the form.
4. Expected:
   - Success screen: **“You're in.”**
   - No mail app opens.
   - One `POST` request to `script.google.com/macros/s/.../exec` with `Content-Type: text/plain;charset=utf-8`, followed by the redirect to `script.googleusercontent.com`, returning `{"ok":true}`.
   - No `OPTIONS` preflight request.
   - A new row appears in the Google Sheet.
   - DevTools console has **no** mailto-fallback warning.
5. Failure behaviour check: temporarily set the endpoint to an invalid URL or go offline and submit. After the request fails (or after the 10-second timeout), the gate shows:
   - **“We couldn't submit your details just now. Please try again, or reach us on WhatsApp.”**
   - The catalogue stays locked, so the lead is not silently lost on failure.

### B. Mailto fallback (endpoint unset)

1. Remove or comment out `VITE_LEADS_ENDPOINT` in `.env.local` and restart `npm run dev`.
2. Reset the gate and reload.
3. Open DevTools → **Console**, submit the form.
4. Expected:
   - Console shows **once per page load** (not on every submit):
     `[leads] VITE_LEADS_ENDPOINT is not set — leads are falling back to mailto. Set VITE_LEADS_ENDPOINT in .env.local to POST leads to your Google Sheet.`
   - The default mail client opens a pre-filled draft to `contact@aadienterprisespune.com` containing the entered fields, notes, catalogue, source, page URL, and any captured UTMs.
   - The gate still shows the success screen and stores the 90-day unlock locally.
   - No request is sent to Google and no sheet row is added.
5. Production builds never show this warning (`import.meta.env.DEV` is `false`); verify with `npm run build && npm run preview` if needed.

---

## 5. Resetting the gate

The unlock is stored in `localStorage` under `aadi_catalogue_access_v1` for 90 days.

### Any build (browser console)

```js
localStorage.removeItem('aadi_catalogue_access_v1');
location.reload();
```

### Dev server (`npm run dev` only)

```js
window.__resetCatalogueGate();
```

This clears the unlock immediately (including open pages, no reload required). The helper is only defined when `import.meta.env.DEV` is true, so it is not present in production builds.
