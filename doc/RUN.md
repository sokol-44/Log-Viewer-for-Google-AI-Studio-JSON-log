# Running Log Viewer Locally & Retrieving Your Data

This guide explains how to download, compile, and run the **Log Viewer for Google AI Studio JSON log** application, build it for static production hosting (without Node/NPM), run the conversion in command line (CLI mode), and extract your raw session logs directly from Google AI Studio.

---

## 📂 Project Sample Logs & Dialogue History

Before running the application locally, you should know that:
* **Built-in Sample Logs (`/public/sample_logs.json`)**: This file serves as the default dashboard dataset. It contains the real, live JSON-RPC session traces captured during the planning, prototyping, and engineering of **this very Log Viewer project** inside Google AI Studio!
* **Dialogue Prompts Export (`/PROMPTS.md`)**: We have pre-compiled a formatted report called **[PROMPTS.md](../PROMPTS.md)** using the tool's built-in CLI. It contains only the conversational **User Prompts** and **Model Answers** (omitting technical tool trace payloads) from this project's own development history.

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
Once started, open your browser and navigate to the local server URL (usually `http://localhost:3000`).

---

## 2. Application Execution Modes & Deployment

### Mode A: Package Code for Static Hosting (Production Build - Without Node/NPM)
If you want to host the Log Viewer online or deploy it to a web hosting service without requiring a running Node.js or NPM server at runtime, you can compile it into purely static HTML, JS, and CSS files.

1. Compile the production-ready code:
   ```bash
   npm run build
   ```
2. This creates a fully self-contained folder `/dist` containing the compiled static assets.
3. You can copy the contents of `/dist` and upload them directly to any static hosting provider (e.g., GitHub Pages, Netlify, Vercel, Firebase Hosting, Cloudflare Pages, Apache, or Nginx) without installing node or npm on the hosting environment!

---

### Mode B: Command-Line Log Conversion CLI (Terminal Mode)
The application includes a powerful CLI utility (`src/cli.ts`) that can convert Google AI Studio JSON log files into clean Markdown documents directly from your terminal. It fully supports input/output pipes and advanced search/role filters.

#### Usage Syntax:
```bash
npx tsx src/cli.ts [options] [source_file] [output_file]
```
*(Or use the package script: `npm run convert -- [options] [source_file] [output_file]`)*

#### Arguments:
* **`source_file`**: Path to the raw input JSON trace file. If omitted, set to `-`, or not provided, the tool reads from standard input (stdin / input pipe).
* **`output_file`**: Path where the converted Markdown report will be saved. If omitted, set to `-`, or not provided, the tool writes to standard output (stdout / output pipe).

#### Optional Parameters:
* **`-s, --search <query>`**: Search prompt (case-insensitive) to filter entries. Matches content inside prompts, responses, reasoning thoughts, api methods, or model names.
* **`-r, --roles <roles>`**: Comma-separated list of roles to include (e.g., `user`, `model`, `tool`).

#### Examples:

**1. Basic Conversion with File Paths:**
```bash
npx tsx src/cli.ts sample_logs.json my_report.md
```

**2. Piping Input (Stdin) and Output (Stdout):**
```bash
cat sample_logs.json | npx tsx src/cli.ts > my_report.md
```

**3. Filtering by Roles ("user" & "model" only) and Search Prompt ("TypeScript"):**
```bash
npx tsx src/cli.ts -s "TypeScript" -r "user,model" sample_logs.json report.md
```

**4. Filtering and Outputting Directly to Terminal Console:**
```bash
cat sample_logs.json | npx tsx src/cli.ts -s "error" -r "tool"
```

---

## 3. Retrieving Your Session Logs From Google AI Studio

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
   - Redirect the command output to a file (e.g., adding `> JSON.log` to the end of the curl command).
   - Once saved, import this file directly into the Log Viewer app!

---

## 4. Important Notes on Request Headers

When executing the copied command, certain fields are crucial and differ from the generic examples:

* **Cookies (`-b` or `-H 'Cookie: ...'`)**: Contains your active Google single-sign-on credentials. These are mandatory to authorize the fetch.
* **Authorization Header (`-H 'authorization: AUTH'`)**: An ephemeral token linking your browser session to the Google Cloud Console authentication proxy.

> [!WARNING]
> **Never share your copied curl/PowerShell commands or output logs containing active headers.** They contain personal session cookies and access credentials. For safety guidelines, please read the [WARNINGS.md](WARNINGS.md) document.

---

## 5. Explaining the POST Raw Data Payload

The request body (`--data-raw` or payload) sent to the Google endpoint has a structured JSON-RPC format similar to this:

`["PROJECT_ID", "how many lines", null, null, "logs to skip", "PROJECT_ID*"]`

Here is what these asterisked parameters represent:

* **`PROJECT_ID`** (e.g., `"ef7204dd-4f4c-4f4d-acc0-50c652e56547*"`): The unique identifier of your active Google Cloud/AI Studio project.
* **`how many lines`** (e.g., `10000` - number): The maximum number of trace log entries to retrieve in this payload chunk.
* **`logs to skip`** (e.g., `"0"` - text): The reference pointer or offset ID indicating the scroll timeline point to query backward/forward from.
* **`PROJECT_ID*`** (e.g., `"ef7204dd-4f4c-4f4d-acc0-50c652e56547*"`): A query filter string reinforcing scope security constraints.

---

## 6. Clean Retrieval Templates

Below are illustrative command templates with authentication-sensitive information (cookies and authorization values) removed for privacy.

### A) Bash / cURL Template (Linux / macOS / Git Bash)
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
  --data-raw '["PROJECT_ID",10000,null,null,"0","PROJECT_ID"]' \
  > JSON.log
```

### B) Windows PowerShell Template
```powershell
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$session.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36"
$session.Cookies.Add((New-Object System.Net.Cookie("COOKIES")))
Invoke-WebRequest -UseBasicParsing -Uri "https://alkalimakersuite-pa.clients6.google.com/`$rpc/google.internal.alkali.applications.makersuite.v1.MakerSuiteService/LoadCodeAssistantInteractionHistory" `
-Method "POST" `
-WebSession $session `
-Headers @{
"authority"="alkalimakersuite-pa.clients6.google.com"
  "method"="POST"
  "path"="/`$rpc/google.internal.alkali.applications.makersuite.v1.MakerSuiteService/LoadCodeAssistantInteractionHistory"
  "scheme"="https"
  "accept"="*/*"
  "accept-encoding"="gzip, deflate, br, zstd"
  "accept-language"="pl,en-US;q=0.9,en;q=0.8,ru;q=0.7,lt;q=0.6,uk;q=0.5"
  "authorization"="AUTH"
  "cache-control"="no-cache"
  "origin"="https://aistudio.google.com"
  "pragma"="no-cache"
  "priority"="u=1, i"
  "referer"="https://aistudio.google.com/"
  "x-user-agent"="grpc-web-javascript/0.1"
} `
-ContentType "application/json+protobuf" `
-Body "[`"PROJECT_ID`",10000,null,null,`"0`",`"PROJECT_ID`"]" `
-OutFile JSON.log
```

---

## 7. Safety and Warnings Reference

Before retrieving or analyzing any Google AI Studio log data, it is imperative to read and understand our safety guidelines regarding credentials and data governance. Please review:
- **[WARNINGS.md](WARNINGS.md)** (Information about privacy, data leaks, and legal responsibility).

---

## 8. Built with Google AI Studio

This application has been proudly generated, developed, and optimized using **Google AI Studio**'s advanced AI coding capabilities, proving to be an exceptionally effective platform for building utility trace tools and dashboards.

---

## 9. Trademark Disclaimer

"Google", "AI Studio", "Google AI Studio", "Google Cloud", and "Gemini" are trademarks or registered trademarks of **Google LLC**. This documentation is part of an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Google LLC.

---

*Copyright (c) 2026 Michał Sokołowski. Licensed under the MIT License.*
