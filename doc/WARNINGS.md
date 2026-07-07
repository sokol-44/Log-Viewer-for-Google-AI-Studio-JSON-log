# Important Warnings & Safety Disclosures

Please read the following information carefully before using the Log Viewer or retrieving session data from Google AI Studio.

---

## 1. Possibility of Private Data Leaks
Your Google AI Studio JSON logs contain raw session dumps, prompts, and response payloads. If you use or upload these files to any hosted version of this application on a third-party server, **your private inputs, proprietary system instructions, API keys, or personal developer queries could be leaked or intercepted**.
- **Mitigation**: We strongly advise running this application **locally on your own machine** (see [RUN.md](RUN.md)) when parsing or reviewing sensitive or confidential session logs.

---

## 2. Dynamic JSON Format Response Changes
The structure of session traces and Google AI Studio's internal RPC/JSON response endpoints is proprietary to Google and subject to changes without prior notice.
- **Risk**: Any update to the Google AI Studio client architecture, payload formatting, or parameter nesting can cause the Log Viewer parser to break or fail to load logs correctly.
- **Support**: While this application is updated to align with contemporary formats, it does not guarantee permanent compatibility with Google's internal APIs.

---

## 3. Potential Legal Issues & Google's Terms of Service
Retrieving or scraping data from Google platforms using custom automation scripts (e.g., executing manually captured `curl` or `PowerShell` commands outside the official cloud SDKs) may violate Google's Terms of Service, security boundaries, or account policies.
- **Notice**: Users are advised to review the official terms of Google Cloud Platform and Google AI Studio regarding automated interaction, request tracing, and credential sharing.

---

## 4. User Responsibility & Indemnification
The person who executes the data extraction scripts and runs this Log Viewer tool is **solely responsible** for any and all legal and technical ramifications.
- **Disclaimer**: The author of this tool, Michał Sokołowski, and any project contributors provide this utility "as is" under the MIT License and accept **zero liability** for any credential exposure, API blocks, account suspension, or legal actions resulting from the use of this software.

---

## 5. Required Technical Literacy
This application is designed for software developers, AI researchers, and technical professionals. To successfully use this tool and capture Google AI Studio log outputs, you need a basic understanding of:
- **Web Browsers**: How to inspect network requests using Chrome/Firefox Developer Tools.
- **Command Line**: How to execute terminal commands (cURL, PowerShell) and save output files.
- **JSON Structure**: The concept of parsing structured JavaScript object hierarchies.

---

## 6. Ethical Aspects of AI and LLM Usage
Using artificial intelligence and large language models (LLMs) involves several significant ethical considerations:
- **Carbon Footprint & Energy Consumption**: Training and running inference on large neural networks requires massive computational resources, leading to significant electrical consumption and greenhouse gas emissions. This application integrates energy consumption and carbon footprint estimates to raise awareness regarding the environmental cost of our digital workflows.
- **Copyright & Training Material Licensing**: Modern LLMs are trained on vast datasets consisting of open-source software, books, articles, and websites. There are unresolved legal and ethical questions regarding whether training models on copyrighted content without explicit consent, fair compensation, or license attribution constitutes fair use.
- **Source Code Attribution of Authorship**: AI systems often generate code patterns that resemble training examples, occasionally omitting original authorship attributions or violating the terms of copyleft licenses. Developers must maintain ethical coding standards by respecting copyrights, applying correct software licensing, and properly attributing human and AI contributions.

---

## 7. Google Trademarks & Unofficial Disclaimer
"Google", "AI Studio", "Google AI Studio", "Google Cloud", "Google Cloud Platform", "Chrome", and "Gemini" are trademarks or registered trademarks of **Google LLC**. 

This application, **Log Viewer for Google AI Studio JSON log**, is an independent open-source developer tool. It is **not** affiliated with, sponsored by, authorized by, endorsed by, or in any way officially connected with Google LLC or any of its affiliates. All trademark references are used here solely for referential purposes under fair use guidelines to describe the compatibility and purpose of the log parser.

---

*Copyright (c) 2026 Michał Sokołowski. Licensed under the MIT License.*
