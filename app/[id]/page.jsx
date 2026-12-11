
'use client';

import { useEffect, useState } from 'react';

function formatRemaining(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function SharedPastePage({ params }) {
  const [paste, setPaste] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [id, setId] = useState('');
  const [remainingMs, setRemainingMs] = useState(null);

  // Fetch paste from the server.
  useEffect(() => {
    let active = true;

    Promise.resolve(params)
      .then(p => {
        if (!active) return;

        setId(p.id);

        return fetch(`/api/pastes/${encodeURIComponent(p.id)}`, {
          cache: 'no-store',
        });
      })
      .then(async response => {
        if (!response) return;

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'This paste is unavailable.');
        }

        if (active) setPaste(data);
      })
      .catch(err => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, [params]);

  // Live expiration countdown.
  useEffect(() => {
    if (!paste?.expires_at) {
      setRemainingMs(null);
      return undefined;
    }

    const expiryTime = new Date(paste.expires_at).getTime();

    // Invalid timestamps are left to server-side validation.
    if (!Number.isFinite(expiryTime)) {
      return undefined;
    }

    function updateCountdown() {
      const remaining = expiryTime - Date.now();

      if (remaining <= 0) {
        setRemainingMs(0);
        setPaste(null);
        setError('This paste has expired.');
        return false;
      }

      setRemainingMs(remaining);
      return true;
    }

    if (!updateCountdown()) return undefined;

    const interval = setInterval(() => {
      if (!updateCountdown()) {
        clearInterval(interval);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [paste?.expires_at]);

  // Reset copied confirmation.
  useEffect(() => {
    if (!copied) return undefined;

    const timeout = setTimeout(() => setCopied(false), 1600);

    return () => clearTimeout(timeout);
  }, [copied]);

  async function copyContent() {
    if (!paste) return;

    try {
      await navigator.clipboard.writeText(paste.content);
      setCopied(true);
    } catch {
      setError('Clipboard access was blocked by your browser.');
    }
  }

  return (
    <main className="shell shared-shell">
      <nav className="nav">
        <a className="brand" href="/">
          <span className="brand-mark">P</span> pastebin
          <span className="muted">.lite</span>
        </a>

        <a className="back-link" href="/">
          Create a paste <span>↗</span>
        </a>
      </nav>

      <section className="shared-card">
        <div className="shared-head">
          <div>
            <div className="eyebrow">
              <span className="pulse" /> SHARED TEXT
            </div>

            <h1>Your paste</h1>

            <p className="paste-id">
              ID · {id || 'Loading…'}
            </p>
          </div>

          {paste && (
            <button
              className="copy-button"
              onClick={copyContent}
              type="button"
            >
              {copied ? 'Copied ✓' : 'Copy text'}
            </button>
          )}
        </div>

        {paste ? (
          <>
            <pre className="paste-content">{paste.content}</pre>

            <div className="paste-meta">
              <span>
                {paste.remaining_views === null
                  ? 'No view limit'
                  : `${paste.remaining_views} view${paste.remaining_views === 1 ? '' : 's'} remaining`}
              </span>

              {paste.expires_at && (
                <span>
                  {remainingMs !== null
                    ? `Expires in ${formatRemaining(remainingMs)}`
                    : `Expires ${new Date(paste.expires_at).toLocaleString()}`}
                </span>
              )}
            </div>
          </>
        ) : error ? (
          <div className="unavailable">
            <span className="unavailable-icon">⌁</span>
            <h2>Paste unavailable</h2>
            <p>{error}</p>
            <a href="/">
              Create a new paste <span>↗</span>
            </a>
          </div>
        ) : (
          <div className="loading">
            Retrieving your paste…
          </div>
        )}
      </section>

      <footer>
        <span>PASTE. SHARE. DONE.</span>
        <span>Text, right where you need it.</span>
      </footer>
    </main>
  );
}
