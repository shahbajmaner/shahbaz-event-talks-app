# BigQuery Release Pulse 📡

BigQuery Release Pulse is a modern web application that monitors and filters the official Google Cloud BigQuery release notes and provides an interactive X/Twitter composer. Users can search and filter releases by type (Features, Issues, Changes, Deprecations) and format custom updates directly for sharing on social media.

---

## 🚀 Key Features

* **Real-Time Feed Aggregation**: Dynamically pulls and parses Google's official BigQuery Atom release feed.
* **Granular Release Splitting**: Deconstructs multi-topic daily release entries into distinct, itemized updates.
* **Optimized In-Memory Cache**: Implements an 1-hour cache layer to speed up loads and protect Google's servers, with force-refresh and fallback recovery.
* **Instant Client Filtering & Search**: Filter releases on-the-fly by categories or search keywords locally in the browser.
* **X/Twitter Composer Integration**: Automatically drafts formatted update tweets from selected release cards. Includes utility options to:
  * Automatically shorten descriptions to fit limits.
  * Append customized hashtags (`#BigQuery #GoogleCloud`).
  * Toggle links to official release documentation.
* **Live Twitter Card Preview**: Provides a real-time visual mockup preview of how tweets will look on X, complete with interactive character warnings and SVG progress counters.
* **One-Click Clipboard Copy**: Instantly copies a clean, pre-formatted plain-text version of a release item (with date, type, and source link metadata) directly to the clipboard, featuring color-coded feedback.
* **Dynamic CSV Export**: Downloads current active/filtered release notes to a standard CSV file format, preserving search queries and category selections in the output.

---

## 🛠️ Technology Stack

* **Backend**: Python 3, Flask, BeautifulSoup4 (HTML parser), ElementTree (XML parser)
* **Frontend**: HTML5, Vanilla CSS3 (Custom design system), Javascript (ES6 SPA state machine), Lucide Icons

---

## 📂 Project Structure

```
bq-releases-notes/
│
├── app.py                # Python Flask Backend (parsing & routes)
├── basic_info.txt        # Server Operations & CLI instructions
├── README.md             # Project documentation (this file)
│
├── templates/
│   └── index.html        # Main HTML view template
│
├── static/
│   ├── css/
│   │   └── style.css     # Styling, theme, and animations
│   └── js/
│       └── app.js        # Frontend logic, state, and tweet composer
│
└── venv/                 # Local Python virtual environment
```

---

## ⚡ Setup & Installation

### Prerequisites
* Python 3.8 or higher installed on your system.

### Running the Application

1. **Navigate to the Project Directory**:
   ```bash
   cd "/home/shahbaz/Documents/5 days AI Vibe Coding/agy2-projects/bq-releases-notes"
   ```

2. **Start the Flask Server**:
   You can run the script using the local virtual environment Python executable:
   ```bash
   ./venv/bin/python3 app.py
   ```

3. **Access the Application**:
   Open your browser and navigate to:
   ```
   http://127.0.0.1:5000
   ```

---

## 📝 Usage Guide

1. **Browse Feed**: The homepage loads the latest release notes automatically.
2. **Search / Filter**: Use the top filter tags to narrow down items (e.g. view only **Features** or **Issues**), or use the search bar to query specific keywords.
3. **Prepare Tweet**: Click any release card or press the **Prepare Tweet** button. This loads the update details into the right-hand composer.
4. **Tune & Adjust**: Use the helper buttons (**Shorten**, **Tags**, **Remove Link**) to refine the tweet. Check the live mockup to see how it looks.
5. **Publish**: Click **Tweet on X / Twitter** to open Twitter with your prepared status.
6. **Copy Details**: Click the **Copy** button on any card to copy a pre-formatted, detailed layout to your clipboard.
7. **Export Data**: Click the **Export CSV** button in the header at any time to download the current filtered list as a CSV file.
