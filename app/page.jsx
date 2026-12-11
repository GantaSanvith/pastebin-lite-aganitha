'use client';

import { useEffect, useState } from 'react';

export default function HomePage() {
  const [content, setContent] = useState('');
  const [ttl, setTtl] = useState('');
  const [maxViews, setMaxViews] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timeout = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  async function createPaste(event) {
    event.preventDefault();
    setError('');
    setResult('');
    setCopied(false);
    setLoading(true);
    try {
      const payload = { content };
      if (ttl) payload.ttl_seconds = Number(ttl);
      if (maxViews) payload.max_views = Number(maxViews);
      const response = await fetch('/api/pastes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not create your paste.');
      setResult(data.url);
      setContent('');
      setTtl('');
      setMaxViews('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function copyLink() {
    if (!result) return;
    setError('');
    try {
      if (navigator.clipboard?.writeText && window.isSecureContext) {
        await navigator.clipboard.writeText(result);
      } else {
        const temporaryInput = document.createElement('textarea');
        temporaryInput.value = result;
        temporaryInput.setAttribute('readonly', '');
        temporaryInput.style.position = 'fixed';
        temporaryInput.style.opacity = '0';
        document.body.appendChild(temporaryInput);
        temporaryInput.select();
        const successful = document.execCommand('copy');
        document.body.removeChild(temporaryInput);
        if (!successful) throw new Error('Clipboard copy was blocked. Please copy the link manually.');
      }
      setCopied(true);
    } catch {
      setError('Could not copy automatically. Select the link and copy it manually.');
    }
  }

  return <main className="shell">
    <nav className="nav"><a className="brand" href="/"> <span className="brand-mark">P</span> pastebin<span className="muted">.lite</span></a><span className="nav-note">Simple text sharing</span></nav>
    <section className="hero">
      <div className="eyebrow"><span className="pulse"/> PRIVATE BY DEFAULT</div>
      <h1>Share text.<br/><span>Not screenshots.</span></h1>
      <p className="subhead">A quiet place for your snippets, notes, and code. Paste it once, share it anywhere.</p>
    </section>
    <section className="editor-card">
      <form onSubmit={createPaste}>
        <div className="card-top"><div><span className="step">01</span><span className="section-label">YOUR CONTENT</span></div><span className="format-label">PLAIN TEXT</span></div>
        <textarea aria-label="Paste content" value={content} onChange={e => setContent(e.target.value)} placeholder="Drop your text here..." required maxLength={1000000}/>
        <div className="editor-footer"><span>{content.length.toLocaleString()} / 1,000,000 characters</span><span>UTF-8</span></div>
        <div className="options-heading"><span className="step">02</span><span className="section-label">OPTIONAL EXPIRATION</span><span className="optional">Leave blank for no limit</span></div>
        <div className="options-grid">
          <label className="field"><span>Expire after (seconds)</span><div className="input-wrap"><input aria-label="Expire after seconds" type="number" min="1" step="1" placeholder="e.g. 3600" value={ttl} onChange={e => setTtl(e.target.value)}/><span>seconds</span></div><small>Countdown starts immediately after creation. Example: 10 = 10 seconds.</small></label>
          <label className="field"><span>Expire after views</span><div className="input-wrap"><input type="number" min="1" step="1" placeholder="e.g. 10" value={maxViews} onChange={e => setMaxViews(e.target.value)}/><span>views</span></div><small>Paste becomes unavailable after this many opens</small></label>
        </div>
        <button className="submit" type="submit" disabled={loading || !content.trim()}>{loading ? 'Creating paste…' : 'Create shareable link'} <span>↗</span></button>
        {error && <p className="error" role="alert">{error}</p>}
        {result && <div className="success" role="status"><div><strong>Your paste is ready</strong><a href={result}>{result}</a></div><button type="button" onClick={copyLink}>{copied ? 'Copied!' : 'Copy link'}</button></div>}
      </form>
    </section>
    <footer><span>PASTE. SHARE. DONE.</span><span>Built for the moments when text needs a link.</span></footer>
  </main>;
}
