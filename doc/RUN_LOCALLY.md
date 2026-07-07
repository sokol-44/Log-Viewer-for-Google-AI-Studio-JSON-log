# Running Log Viewer Locally & Retrieving Your Data

This guide explains how to download, compile, and run the **Log Viewer for Google AI Studio JSON log** application locally on your computer, as well as how to inspect and extract your raw conversation session logs directly from the Google AI Studio client interface.

---

## 1. Quick Local Installation

To run this application locally on your machine, you need [Node.js](https://nodejs.org/) installed.

### Step 1: Clone or Download the Source Code
Clone the repository or extract the ZIP file into a folder:
```bash
git clone https://github.com/sokol-44/Log-Viewer-for-Google-AI-Studio-JSON-log.git
cd Log-Viewer-for-Google-AI-Studio-JSON-log
```

### Step 2: Install Dependencies
Run npm installation to populate local node modules:
```bash
npm install
```

### Step 3: Run the Development Server
Start the development server:
```bash
npm run dev
```
Once started, open your browser and navigate to the local server URL (usually `http://localhost:3000` or `http://localhost:5173`).

---

## 2. Retrieving Your Session Logs From Google AI Studio

To view your real logs in this dashboard, you can extract them from the Google AI Studio browser interface using your browser's Developer Tools.

### Step-by-Step Data Retrieval:

1. **Open Google AI Studio**: Go to [https://aistudio.google.com/](https://aistudio.google.com/) and open any prompt or workspace chat session.
2. **Open Browser Developer Console**: Right-click anywhere on the page and select **Inspect** (or press `F12` / `Ctrl+Shift+I` / `Cmd+Opt+I`), then switch to the **Network** tab.
3. **Filter and Locate the RPC Call**:
   - In the Network filter search box, type `LoadCodeAssistantInteractionHistory` or simply `InteractionHistory`.
   - Perform an action or reload the page to trigger the history fetch.
   - Look for a POST request calling an endpoint URL similar to:
     `https://alkalimakersuite-pa.clients6.google.com/$rpc/google.internal.alkali.applications.makersuite.v1.MakerSuiteService/LoadCodeAssistantInteractionHistory`
     *(Note: The exact subdomain or path can vary depending on your geographic location, browser routing, and active session).*
4. **Copy as cURL or PowerShell**:
   - Right-click on the matching request inside the Network tab.
   - Select **Copy** -> **Copy as cURL** (for Linux/macOS/Git Bash) or **Copy as PowerShell** (for Windows).
5. **Execute and Save**:
   - Paste the command into your local terminal to fetch your logs.
   - Redirect the command output to a file (e.g., adding `> my_studio_logs.json` to the end of the curl command).
   - Once saved, import this `my_studio_logs.json` directly into the Log Viewer app!

---

## 3. Important Notes on Request Headers

When executing the copied command, certain fields are crucial and differ from the generic examples:

* **Cookies (`-b` or `-H 'Cookie: ...'`)**: Contains your active Google single-sign-on credentials. These are mandatory to authorize the fetch.
* **Authorization Header (`-H 'authorization: AUTH'`)**: An ephemeral token linking your browser session to the Google Cloud Console authentication proxy.

> [!WARNING]
> **Never share your copied curl command or output logs containing these active headers.** They contain personal session cookies and access credentials. For safety guidelines, please read the [WARNINGS.md](WARNINGS.md) document.

---

## 4. Explaining the POST Raw Data Payload

The request body (`--data-raw` or payload) sent to the Google endpoint has a structured JSON-RPC format similar to this:

`["PROJECT_ID", "how many lines", null, null, "lastlog", "PROJECT_ID*"]`

Here is what these asterisked parameters represent:

* **`PROJECT_ID`** (e.g., `"ef7204dd-4f4c-4f4d-acc0-50c652e56547*"`): The unique identifier of your active Google Cloud/AI Studio project.
* **`how many lines`** (e.g., `10000` - number): The maximum number of trace log entries to retrieve in this payload chunk.
* **`lastlog`** (e.g., `"5600"` - text): The reference pointer or offset ID indicating the scroll timeline point to query backward/forward from.
* **`PROJECT_ID*`** (e.g., `"ef7204dd-4f4c-4f4d-acc0-50c652e56547*"`): A query filter string reinforcing scope security constraints.

---

## 5. Clean cURL Template Example

Below is an illustrative `curl` call with authentication-sensitive information (cookie and authorization values) removed for privacy:

```bash
curl 'https://alkalimakersuite-pa.clients6.google.com/$rpc/google.internal.alkali.applications.makersuite.v1.MakerSuiteService/LoadCodeAssistantInteractionHistory' \
  -H 'accept: */*' \
  -H 'accept-language: pl,en-US;q=0.9,en;q=0.8,ru;q=0.7,lt;q=0.6,uk;q=0.5' \
  -H 'authorization: AUTH' \
  -H 'cache-control: no-cache' \
  -H 'content-type: application/json+protobuf' \
  -b 'COOKIES' \
  -H 'origin: https://aistudio.google.com' \
  -H 'referer: https://aistudio.google.com/' \
  -H 'user-agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36' \ \
  --data-raw '["PROJECT_ID",10000,null,null,"5600","PROJECT_ID"]'
```

---

## 6. Safety and Warnings Reference

Before retrieving or analyzing any Google AI Studio log data, it is imperative to read and understand our safety guidelines regarding credentials and data governance. Please review:
- **[WARNINGS.md](WARNINGS.md)** (Information about privacy, data leaks, and legal responsibility).

---

## 7. Built with Google AI Studio

This application has been proudly generated, developed, and optimized using **Google AI Studio**'s advanced AI coding capabilities, proving to be an exceptionally effective platform for building utility trace tools and dashboards.

---

## 8. Trademark Disclaimer

"Google", "AI Studio", "Google AI Studio", "Google Cloud", and "Gemini" are trademarks or registered trademarks of **Google LLC**. This documentation is part of an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Google LLC.

---

*Copyright (c) 2026 Michał Sokołowski. Licensed under the MIT License.*
