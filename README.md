# Rapid PDF Reader

<div align="center">
  
  ![Rapid PDF Reader](https://img.shields.io/badge/Speed%20Reading-RSVP-ff6b6b?style=for-the-badge)
  ![Next.js 15](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)
  ![React 19](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react)
  ![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?style=for-the-badge&logo=typescript)
  ![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

  **Read PDFs at lightning speed using RSVP (Rapid Serial Visual Presentation)**

  [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fnveenjain%2Frapid-pdf-reader)

  [Features](#features) • [Getting Started](#getting-started) • [Usage](#usage) • [Keyboard Shortcuts](#keyboard-shortcuts) • [Contributing](#contributing)

</div>

---

## What is RSVP?

RSVP (Rapid Serial Visual Presentation) is a speed reading technique that displays words one at a time in quick succession at a fixed focal point. By eliminating eye movement across the page, readers can dramatically increase their reading speed—often 2-3x faster than traditional reading.

**Rapid PDF Reader** enhances this with **ORP (Optimal Recognition Point)** highlighting, which marks the character in each word where your eye naturally focuses, further accelerating comprehension.

## Features

### 📄 PDF Support
- **Native PDF parsing** with PDF.js
- **OCR support** for scanned documents using Tesseract.js
- **Split-panel view** showing the original PDF alongside the RSVP reader
- **Real-time highlighting** of the current reading position in the PDF

### ⚡ Speed Reading
- **Adjustable WPM** (50-1500 words per minute)
- **ORP highlighting** marks the focal character in each word
- **Smart pausing** at punctuation for natural reading rhythm
- **Warmup mode** that gradually increases speed

### 🎯 Focus Mode
- **Distraction-free reading** with fullscreen support
- **Clean, minimal interface** optimized for concentration
- **One-click toggle** to enter/exit focus mode

### ⌨️ Full Keyboard Control
- Play, pause, and navigate entirely with keyboard
- Customizable shortcuts
- Skip forward/backward by word or sentence

### 📊 Statistics & Progress
- Track reading sessions and WPM history
- Auto-save progress for each document
- Resume reading from where you left off

### 🎨 Customizable Display
- Adjustable font size and colors
- Light and dark theme support
- ORP color customization

## Getting Started

### Prerequisites

- Node.js 18.17 or later
- npm, yarn, or pnpm

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/nveenjain/rapid-pdf-reader.git
   cd rapid-pdf-reader
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

### Build for Production

```bash
npm run build
npm start
```

### Deploy to Vercel

The easiest way to deploy is with [Vercel](https://vercel.com):

1. Click the **Deploy with Vercel** button above, or
2. Connect your GitHub repo at [vercel.com/new](https://vercel.com/new)

Vercel will automatically:
- Build and deploy on every push to `main`
- Provide a production URL (e.g., `rapid-pdf-reader.vercel.app`)
- Handle SSL certificates and CDN

## Usage

1. **Upload a PDF** — Drag and drop or click to select a PDF file
2. **Start reading** — Press `Space` or click Play to begin
3. **Adjust speed** — Use `↑`/`↓` arrows or the slider to change WPM
4. **Navigate** — Use `←`/`→` arrows to move between words
5. **Focus mode** — Press `F11` for distraction-free reading

## Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| Play / Pause | `Space` |
| Stop | `S` |
| Increase speed (+50 WPM) | `↑` |
| Decrease speed (-50 WPM) | `↓` |
| Large speed increase (+100 WPM) | `Shift + ↑` |
| Large speed decrease (-100 WPM) | `Shift + ↓` |
| Previous word | `←` |
| Next word | `→` |
| Previous sentence | `Ctrl + ←` |
| Next sentence | `Ctrl + →` |
| Rewind 10 words | `[` |
| Forward 10 words | `]` |
| Toggle focus mode | `F11` |
| Exit focus mode | `Escape` |
| Open settings | `Ctrl + ,` |

*All shortcuts are customizable in Settings → Shortcuts*

## Project Structure

```
src/
├── app/                    # Next.js app router
├── components/
│   ├── layout/            # Header, SplitPanel, TabBar
│   ├── pdf/               # PDFViewer, PDFUploader, OCRProgress
│   ├── rsvp/              # RSVPDisplay, RSVPWord, FocusMode
│   ├── settings/          # Settings dialog and panels
│   ├── stats/             # Statistics display
│   └── ui/                # Reusable UI components (Radix-based)
├── hooks/                 # Custom React hooks
├── lib/
│   ├── pdf/               # PDF extraction and OCR
│   ├── rsvp/              # RSVP engine, ORP calculation, timing
│   └── utils/             # Utilities
├── persistence/           # Local storage abstraction
├── stores/                # Zustand state management
└── types/                 # TypeScript type definitions
```

## Tech Stack

| Technology | Purpose |
|------------|---------|
| [Next.js 15](https://nextjs.org) | React framework with Turbopack |
| [React 19](https://react.dev) | UI library |
| [TypeScript](https://typescriptlang.org) | Type safety |
| [Tailwind CSS](https://tailwindcss.com) | Styling |
| [Radix UI](https://radix-ui.com) | Accessible UI primitives |
| [Zustand](https://zustand.docs.pmnd.rs) | State management |
| [PDF.js](https://mozilla.github.io/pdf.js/) | PDF parsing |
| [Tesseract.js](https://tesseract.projectnaptha.com) | OCR for scanned PDFs |
| [Vitest](https://vitest.dev) | Testing framework |

## Scripts

```bash
npm run dev          # Start dev server with Turbopack
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run test         # Run tests with Vitest
npm run test:ui      # Run tests with UI
npm run test:coverage # Run tests with coverage
npm run typecheck    # Run TypeScript type checking
```

## Contributing

Contributions are welcome! Please read our [Contributing Guidelines](CONTRIBUTING.md) before submitting a pull request.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

See [CONTRIBUTORS.md](CONTRIBUTORS.md) for a list of people who have contributed to this project.

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  <sub>Built with ❤️ for readers who value their time</sub>
</div>
