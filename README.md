# Log Viewer for Google AI Studio JSON log

An interactive, high-performance web dashboard built in React and Tailwind to parse, inspect, search, and analyze exported conversation history and session trace JSON dumps from Google AI Studio and Gemini APIs.

---

## 🚀 Overview

This application acts as a clean, local-first debugger that takes raw JSON files containing Google AI Studio agent trace histories and maps them into a beautiful, structured timeline with detailed token usage statistics, execution latencies, carbon footprint projections, and fully-featured response previews.

### Key Features
* **Durable JSON Parsing**: Easily upload and parse bulky Google AI Studio session trace files.
* **KPI Dashboard**: View high-level metrics including total turns, user/model message ratios, tool execution rates, and advanced token analytics.
* **Grouped Latency Benchmarks**: High-resolution performance auditing showing min, max, and average execution latencies in a single view.
* **Syntax Highlighting & Markdown Rendering**: Inspect prompt text, tool arguments, and model responses with nested syntax formatting.
* **CO2 Carbon Footprint**: Calculate and track contemporary cloud/GPU carbon emission estimations.
* **Markdown Exporting**: Compile and save your filtered session logs into structured `.md` files in a single click.

---

## 📦 Documentation

We have compiled comprehensive guides and safety warnings regarding local usage and data extraction:

* 📖 **[Local Setup & Data Retrieval Guide](doc/RUN.md)**: Steps to install and run the Log Viewer locally, plus a tutorial on retrieving active session data directly from the Google AI Studio console using cURL.
* 📝 **[Google AI Studio Prompt History](doc/PROMPTS.md)**: A compiled dialogue-only markdown file containing only the conversation roles "user" prompts and "model" answers from the development of this project.
* ⚠️ **[Safety Warnings & Disclosures](doc/WARNINGS.md)**: Important safety information regarding credential leaks, dynamic API changes, and platform legal responsibilities.
* 📂 **[Built-in Development Logs](public/sample_logs.json)**: The default loaded sample trace file, containing real session logs from the engineering and testing of this project itself!
* 📄 **[MIT License](LICENSE)**: Legal permissions and warranties regarding this software.

---

## 🛠️ Local Quick Start

To run the application locally, clone this repository and spin up the developer server:

```bash
git clone https://github.com/sokol-44/Log-Viewer-for-Google-AI-Studio-JSON-log.git
cd Log-Viewer-for-Google-AI-Studio-JSON-log
npm install
npm run dev
```

---

## 🤖 Built with Google AI Studio

This entire application—including its interactive dashboard widgets, token usage calculators, syntax highlight engine, and Markdown export tools—was generated, refined, and engineered using **Google AI Studio** and its powerful natural language coding workspace. 

Using Google AI Studio allowed for rapid prototyping, robust TypeScript structure organization, and polished responsive design iterations with Tailwind CSS, showcasing the power of AI-assisted software craftsmanship.

---

## 👨‍💻 Author & Credits

* **Author**: Michał Sokołowski
* **Portfolio**: [https://msokolow.waw.pl/](https://msokolow.waw.pl/)
* **GitHub Repository**: [https://github.com/sokol-44/Log-Viewer-for-Google-AI-Studio-JSON-log](https://github.com/sokol-44/Log-Viewer-for-Google-AI-Studio-JSON-log)

---

## ⚖️ Trademark Disclaimer

"Google", "AI Studio", "Google AI Studio", "Google Cloud", and "Gemini" are trademarks of **Google LLC**. 

This repository and application are an independent, unofficial open-source project. This project is **not** affiliated with, sponsored by, endorsed by, authorized by, or in any way officially associated with Google LLC or any of its subsidiaries or affiliates. All trademarks are referenced solely under descriptive nominative fair use.

---

*Copyright (c) 2026 Michał Sokołowski. Licensed under the MIT License.*
