import type { ReactNode } from 'react';
import { httpsLink } from '../../lib/life-code/content';
import styles from './life.module.css';

function inline(source: string): ReactNode[] {
  return source.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\(https:\/\/[^\s)]+\))/g).map((part, index) => {
    if (/^`.+`$/.test(part)) return <code key={index}>{part.slice(1, -1)}</code>;
    if (/^\*\*.+\*\*$/.test(part)) return <strong key={index}>{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    const url = link && httpsLink(link[2]);
    return link && url ? <a key={index} href={url} rel="noreferrer">{link[1]}</a> : part;
  });
}

function Code({ content, language }: { content: string; language: string }) {
  const tokens = content.split(/(\/\/[^\n]*|#[^\n]*|--[^\n]*|'[^'\n]*'|"[^"\n]*"|\b(?:const|let|return|import|from|async|await|function|export|type|interface|class|if|else|null|true|false|def|lambda|for|in|SELECT|WHERE|FROM|INSERT|VALUES|CREATE|TABLE)\b|\b\d+(?:\.\d+)?\b)/g);
  return <div className={styles.code}>
    {language && <p>{language}</p>}
    <pre tabIndex={0}><code>{tokens.map((token, index) => index % 2 ? (
      <span className={/^(\/\/|#|--)/.test(token) ? styles.codeComment : /^['"]/.test(token) ? styles.codeString : styles.codeToken} key={index}>{token}</span>
    ) : token)}</code></pre>
  </div>;
}

export function RichText({ source }: { source: string }) {
  const blocks: ReactNode[] = [];
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length;) {
    const line = lines[i++];
    if (!line.trim()) continue;
    const fence = /^```([a-z0-9+#.-]{0,22})\s*$/i.exec(line);
    if (fence) {
      const code: string[] = [];
      while (i < lines.length && !/^```\s*$/.test(lines[i])) code.push(lines[i++]);
      if (i < lines.length) i++;
      blocks.push(<Code key={i} content={code.join('\n')} language={fence[1]} />);
    } else if (/^#{1,3} /.test(line)) {
      blocks.push(<h2 key={i}>{inline(line.replace(/^#{1,3} /, ''))}</h2>);
    } else if (line.startsWith('- ')) {
      const items = [line.slice(2)];
      while (i < lines.length && lines[i].startsWith('- ')) items.push(lines[i++].slice(2));
      blocks.push(<ul key={i}>{items.map((item, index) => <li key={index}>{inline(item)}</li>)}</ul>);
    } else if (line.startsWith('> ')) {
      blocks.push(<blockquote key={i}>{inline(line.slice(2))}</blockquote>);
    } else {
      const paragraph = [line];
      while (i < lines.length && lines[i].trim() && !/^(?:#{1,3} |- |> |```)/.test(lines[i])) paragraph.push(lines[i++]);
      blocks.push(<p key={i}>{inline(paragraph.join(' '))}</p>);
    }
  }
  return <div className={styles.rich}>{blocks}</div>;
}
