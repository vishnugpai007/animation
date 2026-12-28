const DOWNLOAD_URL = 'https://github.com/vishnugpai007/animation/releases/latest';

const FEATURES = [
  {
    title: 'Transparent Click-Through Overlay',
    description:
      'Stays on top of your apps without stealing focus or blocking clicks, and stays hidden from the taskbar.'
  },
  {
    title: 'Synced Lyrics via LRCLIB',
    description:
      'Shows the previous, current, and next lyric line with smooth highlighting as your song plays.'
  },
  {
    title: 'Three Original Styles',
    description:
      'Choose between Minimal, Pill, or Glow, and customise font size, colour, display, and timing offset.'
  },
  {
    title: 'Local Disk Cache',
    description:
      'Fetched lyrics are cached locally on your PC so songs load instantly the next time you play them.'
  }
];

const FAQS = [
  {
    question: 'Which music players are supported?',
    answer:
      'Any app that reports playback to Windows media controls (Global System Media Transport Controls), including Spotify, browsers, and local media players.'
  },
  {
    question: 'What version of Windows do I need?',
    answer: 'Windows 10 (version 2004 / build 19041) or newer, including Windows 11.'
  },
  {
    question: 'What if a song has no synced lyrics or I am offline?',
    answer:
      'The overlay clearly indicates when a track is instrumental, has unsynced lyrics only, has no lyrics found, or cannot be fetched while offline.'
  },
  {
    question: 'What if the lyrics are slightly early or late?',
    answer:
      'Open Settings from the system tray icon and adjust the timing offset in 0.1-second steps.'
  }
];

export default function HomePage() {
  return (
    <main className="container">
      <header className="hero">
        <h1>Lyrics Overlay</h1>
        <p>
          Synced lyrics for whatever is currently playing, floating quietly in a
          transparent Windows overlay.
        </p>
        <a className="download-btn" href={DOWNLOAD_URL}>
          Download for Windows
        </a>
      </header>

      <div className="demo-placeholder" aria-label="Demo video placeholder">
        <strong>Demo Video Placeholder</strong>
        <span>Drop a short screen recording of the overlay here.</span>
      </div>

      <section>
        <h2>Features</h2>
        <div className="grid">
          {FEATURES.map((feature) => (
            <div className="card" key={feature.title}>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>FAQ</h2>
        {FAQS.map((item) => (
          <div className="faq-item" key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </section>

      <section>
        <h2>Privacy Note</h2>
        <div className="privacy">
          <p>
            Lyrics Overlay has no accounts, no analytics, and no telemetry. When a new
            song plays, only the track title, artist, album, and duration are sent to
            LRCLIB (lrclib.net) to look up lyrics, which are then cached locally on your
            device.
          </p>
        </div>
      </section>
    </main>
  );
}
