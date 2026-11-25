import { ImageResponse } from 'next/og';

export const alt = 'Life & Code · Más allá del código · Yerko Barrera Pantoja';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(<div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', width: '100%', height: '100%',
    padding: 96, background: '#122339', color: '#f7f7f2', borderTop: '12px solid #84d4c9' }}>
    <div style={{ display: 'flex', color: '#84d4c9', fontSize: 28, marginBottom: 24 }}>YERKO BARRERA PANTOJA</div>
    <div style={{ display: 'flex', fontSize: 112, fontWeight: 700, lineHeight: 1 }}>Life &amp; Code</div>
    <div style={{ display: 'flex', fontSize: 42, marginTop: 30 }}>Más allá del código</div>
  </div>, size);
}
