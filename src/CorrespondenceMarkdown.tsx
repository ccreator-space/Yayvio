import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** Render notes without loading remote images or accepting embedded HTML. */
export function CorrespondenceMarkdown({ children }: { children: string }) {
  return <div className="mail-markdown"><Markdown
    remarkPlugins={[remarkGfm]}
    skipHtml
    components={{
      h1: ({ children }) => <h3 className="mail-md-h1">{children}</h3>,
      h2: ({ children }) => <h4 className="mail-md-h2">{children}</h4>,
      h3: ({ children }) => <h5 className="mail-md-h3">{children}</h5>,
      h4: ({ children }) => <h6>{children}</h6>,
      h5: ({ children }) => <h6>{children}</h6>,
      h6: ({ children }) => <h6>{children}</h6>,
      a: ({ href, children }) => href
        ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
        : <span>{children}</span>,
      img: ({ alt }) => <span className="mail-md-image">{alt ? `[Görsel: ${alt}]` : '[Görsel]'}</span>,
      table: ({ children }) => <div className="mail-md-table" tabIndex={0} role="region" aria-label="Not tablosu"><table>{children}</table></div>,
    }}
  >{children}</Markdown></div>;
}
