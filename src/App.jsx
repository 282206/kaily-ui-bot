import {
  BadgePercent,
  CheckCircle2,
  Clock3,
  Info,
  MessageCircle,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import './App.css';
import { KailyChatWidget } from './components/KailyChatWidget.jsx';

const FEATURE_CHIPS = [
  {
    icon: BadgePercent,
    label: 'Cheapest first',
  },
  {
    icon: Clock3,
    label: 'Fast discovery',
  },
  {
    icon: Info,
    label: 'Product details',
  },
  {
    icon: ShoppingCart,
    label: 'Add to cart',
  },
];

const PREVIEW_ITEMS = [
  {
    icon: Search,
    title: 'PLP results',
    copy: 'Kaily can return custom product lists from your workflow.',
  },
  {
    icon: ShoppingBag,
    title: 'PDP details',
    copy: 'Open product detail views from the chat response.',
  },
  {
    icon: CheckCircle2,
    title: 'Action callbacks',
    copy: 'Preserves Kaily instruction callbacks for cart and navigation.',
  },
];

export default function App() {
  return (
    <main className="app-shell">
      <header className="site-header">
        <div className="brand-mark">
          <ShoppingCart size={22} />
        </div>
        <div>
          <p className="eyebrow">JioMart Assistant</p>
          <h1>JioMart Smart Shopping</h1>
        </div>
      </header>

      <section className="hero-layout" aria-label="JioMart Smart Shopping Assistant">
        <div className="hero-card">
          <div className="hero-kicker">
            <Sparkles size={18} />
            Smart product discovery
          </div>
          <h2>JioMart Smart Shopping Assistant</h2>
          <p>
            Search products, compare prices, and add items from chat.
          </p>

          <div className="feature-chip-row" aria-label="Assistant capabilities">
            {FEATURE_CHIPS.map(({ icon: Icon, label }) => (
              <span className="feature-chip" key={label}>
                <Icon size={16} />
                {label}
              </span>
            ))}
          </div>

          <div className="cta-panel">
            <MessageCircle size={19} />
            <span>Open the chat and ask for groceries, essentials, offers, or product details.</span>
          </div>
        </div>

        <aside className="preview-panel" aria-label="Custom component preview">
          <div className="preview-header">
            <span className="preview-dot" />
            <span className="preview-dot preview-dot--pink" />
            <span className="preview-dot preview-dot--green" />
          </div>
          <div className="preview-content">
            <div className="assistant-line">
              <span className="assistant-avatar">
                <ShoppingCart size={16} />
              </span>
              <div>
                <strong>Custom UI from Kaily</strong>
                <p>PLP and PDP HTML renders inside the assistant message.</p>
              </div>
            </div>
            <div className="preview-grid">
              {PREVIEW_ITEMS.map(({ icon: Icon, title, copy }) => (
                <article className="preview-card" key={title}>
                  <span>
                    <Icon size={17} />
                  </span>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </aside>
      </section>

      <KailyChatWidget />
    </main>
  );
}
