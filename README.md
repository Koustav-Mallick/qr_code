# QR Studio — QR Code Generator & Scanner

QR Studio is a responsive, four-page Flask web application for creating QR codes, scanning QR codes from uploaded images or a live camera, and revisiting recent activity.

## Pages

- **Home (`/`)** — introduces QR Studio and links to the main tools.
- **Generate QR (`/generator`)** — creates QR codes from text, messages, and URLs, with a PNG download.
- **Scan QR (`/scanner`)** — scans uploaded images or live camera frames and lets users copy decoded content.
- **QR History (`/history`)** — displays recently generated and scanned content with search, filters, copy, remove, clear, and recreate actions.

The interface keeps the original QR Studio palette and typography: off-white `#F7F9F5`, dark ink `#17211F`, lime `#B9F36B`, DM Sans, and Space Grotesk.

## Features

- Generate QR codes using `qrcode` and Pillow.
- Download generated QR codes as PNG files.
- Scan uploaded images using OpenCV.
- Scan live webcam frames using OpenCV.
- Copy decoded QR content.
- Save generated and scanned activity in browser `localStorage`.
- Search and filter local history, remove individual entries, or clear all history.
- Recreate a QR code from a previous generated-history entry.
- Responsive four-column footer with QR Studio branding, navigation, tool shortcuts, and support information.
- Responsive layout for desktop, tablet, and mobile screens.
- Upload processing stays in memory; uploaded images are not written to disk.

## Requirements

- Python 3.9+
- A webcam for live scanning
- Camera access requires browser permission and a secure context such as `localhost` or HTTPS.

## Setup

### 1. Create and activate a virtual environment

**Windows (PowerShell):**

```powershell
python -m venv venv
venv\Scripts\Activate.ps1
```

**macOS/Linux:**

```bash
python3 -m venv venv
source venv/bin/activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Run the application

```bash
python app.py
```

Open **http://127.0.0.1:8010** in your browser.

## Project structure

```text
qr_code_generator_scanner/
├── app.py
├── requirements.txt
├── README.md
├── run.bat
├── templates/
│   ├── base.html
│   ├── index.html
│   ├── generator.html
│   ├── scanner.html
│   └── history.html
└── static/
    ├── css/
    │   └── style.css
    └── js/
        ├── app.js
        ├── generator.js
        ├── scanner.js
        └── history.js
```

## Notes

- QR history is stored only in the current browser using `localStorage`. It is not synced across browsers or devices and does not require a database.
- The browser history is limited to the latest 100 entries.
- Uploaded image size is limited to 10 MB.
- Generated QR content is limited to 3,000 characters.
- For deployment, disable Flask debug mode and run behind a production WSGI server.
