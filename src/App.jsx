
import { useState, useEffect, useRef } from 'react';
import './App.css';

const LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'ta', name: 'Tamil', flag: '🇮🇳' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸' },
  { code: 'hi', name: 'Hindi', flag: '🇮🇳' }
];

function App() {
  const [text, setText] = useState('');
  const [translated, setTranslated] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('ta');
  const [history, setHistory] = useState([]);
  const recognitionRef = useRef(null) ;

  useEffect(() => {
    const saved = localStorage.getItem('lingua_v3_vault');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  useEffect(() => {
    if (!('webkitSpeechRecognition' in window)) return;
    const rec = new window.webkitSpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    const langMap = { en: 'en-US', ta: 'ta-IN', hi: 'hi-IN', es: 'es-ES' };
    rec.lang = langMap[sourceLang] || 'en-US';

    rec.onresult = (event) => {
      let current = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        current += event.results[i][0].transcript;
      }
      setText(current);
    };
    recognitionRef.current = rec;
  }, [sourceLang]);

  const performTranslation = async (input) => {
    if (!input || input.length < 2) return;
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(input)}&langpair=${sourceLang}|${targetLang}`;
      const res = await fetch(url);
      const data = await res.json();
      setTranslated(data.responseData.translatedText);
    } catch (e) { console.error("API Sync Error"); }
  };

  useEffect(() => {
    const timer = setTimeout(() => { if (text) performTranslation(text); }, 800);
    return () => clearTimeout(timer);
  }, [text, targetLang, sourceLang]);

  const saveToVault = () => {
    if (!text || !translated) return;
    const newEntry = { id: Date.now(), en: text, tr: translated, src: sourceLang, tgt: targetLang };
    const updatedHistory = [newEntry, ...history].slice(0, 15);
    setHistory(updatedHistory);
    localStorage.setItem('lingua_v3_vault', JSON.stringify(updatedHistory));
  };

  const swapLangs = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setText('');
    setTranslated('');
  };

  const toggleMic = () => {
    if (isListening) { recognitionRef.current.stop(); setIsListening(false); }
    else { setText(''); setTranslated(''); recognitionRef.current.start(); setIsListening(true); }
  };

  return (
    <div className="app-shell dark">
      <div className="mesh-bg"></div>

      <div className="centered-content">
        <header className="header">
          <h1 className="stylish-title">LINGUA<span>FLOW</span></h1>
          <p className="subtitle">Real-time Neural Translation</p>
          
          <div className="translator-controls">
            <select className="pill source" value={sourceLang} onChange={(e) => setSourceLang(e.target.value)}>
              {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
            <button className="swap-icon" onClick={swapLangs}>⇄</button>
            <select className="pill target" value={targetLang} onChange={(e) => setTargetLang(e.target.value)}>
              {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </div>
        </header>

        <main className="stage">
          <div className={`glass-card ${isListening ? 'active' : ''}`}>
            <label className="card-label">Voice Feed • {sourceLang.toUpperCase()}</label>
            <div className="text-display">{text || <span className="dim">Tap to begin listening...</span>}</div>
          </div>

          <div className="mic-wrapper">
            <button className={`mic-btn ${isListening ? 'on' : ''}`} onClick={toggleMic}>
              <div className="pulse-ring"></div>
              {isListening ? '⏹' : '🎙️'}
            </button>
          </div>

          <div className="glass-card output-card">
            <label className="card-label">Output • {targetLang.toUpperCase()}</label>
            <div className="text-display trans-color">{translated}</div>
            
            {translated && (
              <button className="save-btn" onClick={saveToVault}>
                <span className="save-icon">＋</span> Save to Vault
              </button>
            )}
          </div>
        </main>

        <section className="vault-section">
          <h2 className="vault-title">Vault Records</h2>
          <div className="vault-list">
            {history.length === 0 && <p className="empty">No conversations saved.</p>}
            {history.map(item => (
              <div key={item.id} className="vault-item">
                <span className="v-langs">{item.src} → {item.tgt}</span>
                <p className="v-orig">{item.en}</p>
                <p className="v-trans">{item.tr}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;