# Teleprompt Studio

A simple browser-based teleprompter that helps you read scripts naturally while recording videos.

I started building Teleprompt Studio because recording a video while remembering every line can be difficult. Switching between a script and a camera also affects the flow of speaking. The idea behind this project is to bring the camera, script, and recording controls together in one place.

The application is designed to work directly in a web browser, without requiring a separate desktop application or mandatory account.

## Features

- **Script Management:** Create, edit, and organize multiple scripts.
- **Camera Preview:** View your camera while reading your script.
- **Transparent Script Overlay:** Display teleprompter text directly over the camera preview.
- **Scrolling Controls:** Adjust scrolling speed and control playback.
- **Text Customization:** Change font size, opacity, line spacing, width, and position.
- **Mirror Mode:** Flip the text horizontally for use with a teleprompter setup.
- **Multiple Viewing Modes:** Switch between Camera + Script, Teleprompter Only, and Camera Only.
- **Video Recording:** Record using your browser's camera and microphone.
- **Recording Controls:** Use countdown, pause, resume, preview, and download options.
- **Responsive Design:** Use the application on desktop and mobile browsers.
- **Local Storage:** Keep scripts and application data in your browser.

## Tech Stack

| Technology | Purpose |
|---|---|
| React | Building the user interface |
| TypeScript | Type safety and maintainable code |
| Vite | Development server and build tool |
| Tailwind CSS | Styling and responsive layouts |
| Lucide React | Icons |
| MediaDevices API | Camera and microphone access |
| MediaRecorder API | Browser-based video recording |
| IndexedDB | Local storage for scripts and application data |

## Getting Started

Follow these steps to run the project on your local machine.

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git

### Installation

Clone the repository:

```bash
git clone <your-repository-url>
```

Install the dependencies:

```bash
npm install
```

Start the development server as local host:

```bash
npm run dev
```


## How It Works

1. Create a new script or import an existing one.
2. Open the teleprompter studio.
3. Enable your camera if you want to use the camera preview.
4. Position the script near your camera.
5. Adjust the text appearance and scrolling speed.
6. Start reading and recording.
7. Preview and download your recording.

## Browser Permissions

Teleprompt Studio uses browser-provided camera and microphone features. The browser will ask for permission before accessing these devices.

Camera and microphone access generally require HTTPS or localhost.

Recording formats depend on the browser and device. The application should use a recording format supported by the current browser.

**Privacy note:** This is designed as a local-first application. However, browser screen-sharing and screen recording are controlled by the browser and operating system. The application cannot guarantee that its interface will be hidden from a screen capture.

## Future Improvements

Some features I would like to explore as the project develops:

- Voice-controlled scrolling.
- PDF and DOCX script import improvements.
- Better recording management.
- Picture-in-Picture camera support where available.
- AI-based gaze tracking.
- AI eye-contact correction to make recorded videos look more natural.
- Additional customization options.

These are planned improvements and may not all be available in the current version.

## Contributing

Suggestions and improvements are welcome. If you find a bug or have an idea for a new feature, feel free to open an issue or submit a pull request.

## License

A license has not yet been specified for this project.
