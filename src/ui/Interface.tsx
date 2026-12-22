import { useEffect, useRef, useState } from 'react';
import { DoorOpen, Eye, EyeOff, Layers, Link2, Moon, PaintRoller, RotateCw, Sofa, Sun, Undo2, X, Box, Check, Trash2, LayoutGrid, Rotate3d } from 'lucide-react';
import { FLOORS, ITEMS, PAINTS, ROOMS, RoomId, SOFAS, View, itemById } from '../plan';
import { Tab, empacotar, useApp } from '../store';
import { encaixar, levaJunto, meia } from '../fisica';
import { avisar, tamanhos } from '../scene/Apto';

const SECOS: RoomId[] = ['sala', 'casal', 'filho'];

export function Interface() {
  const s = useApp(); const sala = ROOMS.find((r) => r.id === s.view); const [copiado, setCopiado] = useState(false); const nav = useRef<HTMLElement>(null);
  const entrar = (d: boolean) => { s.set({ pronto: false, sel: null, tab: null, aviso: null }); setTimeout(() => useApp.setState((q) => ({ dentro: d, view: d && q.view === 'tudo' ? 'sala' : q.view, viagem: q.viagem + 1 })), 380); };
  const compartilhar = async () => {
    const url = `${location.origin}${location.pathname}#p=${empacotar(s.l)}`;
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title: 'Nosso apê', url }); return; } await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2200); } catch { /* cancelou */ }
  };
  useEffect(() => { nav.current?.querySelector('[aria-current=true]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, [s.view]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); useApp.getState().desfazer(); } if (e.key === 'Escape') useApp.getState().set({ sel: null, tab: null, aviso: null }); if (e.key.toLowerCase() === 'r') girar(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  const vistas: { id: View; t: string }[] = [...(s.dentro ? [] : [{ id: 'tudo' as View, t: 'Tudo' }]), ...ROOMS.map((r) => ({ id: r.id as View, t: r.curto }))];
  return (
    <>
      <header>
        <div className="marca">Altus 1012</div>
        <nav ref={nav} aria-label="Cômodos">{vistas.map((v) => <button key={v.id} aria-current={s.view === v.id} onClick={() => s.ver(v.id)}>{v.t}{s.view === v.id && v.id !== 'tudo' && <small>{ROOMS.find((r) => r.id === v.id)!.area}</small>}</button>)}</nav>
        <div className="acoes">
          <button aria-label="Desfazer" title="Desfazer" disabled={!s.hist.length} onClick={s.desfazer}><Undo2 /></button>
          {!s.dentro && <button aria-label={s.topo ? 'Ver em 3D' : 'Ver de cima'} title={s.topo ? 'Ver em 3D' : 'Ver de cima'} onClick={() => s.set({ topo: !s.topo })}>{s.topo ? <Rotate3d /> : <LayoutGrid />}</button>}
          <button aria-label={s.noite ? 'Ver de dia' : 'Ver de noite'} title={s.noite ? 'Dia' : 'Noite'} onClick={() => s.set({ noite: !s.noite })}>{s.noite ? <Sun /> : <Moon />}</button>
          <button className="link" aria-label="Compartilhar" onClick={compartilhar}>{copiado ? <Check /> : <Link2 />}<span>{copiado ? 'Link copiado' : 'Compartilhar'}</span></button>
        </div>
      </header>

      {!sala && <div className="titulo"><h1>Nosso apê</h1><p>45 m²</p></div>}

      <footer>
        {s.sel ? <Peca id={s.sel} /> : <>
          {s.tab && <Bandeja tab={s.tab} />}
          <div className="doca">
            {([['pisos', 'Piso', Layers], ['paredes', 'Parede', PaintRoller], ['moveis', 'Móveis', Sofa]] as [Tab, string, typeof Layers][]).map(([id, t, I]) => (
              <button key={id} aria-pressed={s.tab === id} onClick={() => s.set({ tab: s.tab === id ? null : id })}><I /><span>{t}</span></button>))}
            {s.temDentro && <button className="entrar" onClick={() => entrar(!s.dentro)}>{s.dentro ? <Box /> : <DoorOpen />}<span>{s.dentro ? 'Maquete' : 'Entrar'}</span></button>}
          </div>
        </>}
        <Dica />
      </footer>
    </>
  );
}

function girar() {
  const st = useApp.getState(); const id = st.sel; if (!id) return; st.mudar((l) => {
    const a = l.itens[id]; const junto = levaJunto(id, l.itens).map((c) => [c, l.itens[c].x - a.x, l.itens[c].y - a.y] as const); a.r = (a.r + 1) % 4;
    if (!itemById[id].tapete) { const [hx, hy] = meia(...tamanhos[id], a.r); [a.x, a.y] = encaixar(a.x, a.y, hx, hy, a.x, a.y, true); }
    for (const [c, dx, dy] of junto) { const q = l.itens[c]; q.r = (q.r + 1) % 4; const [hx, hy] = meia(...tamanhos[c], q.r); [q.x, q.y] = encaixar(a.x + dy, a.y - dx, hx, hy, a.x, a.y, true); }
  }); avisar(id);
}
function Peca({ id }: { id: string }) {
  const s = useApp(); const [w, d] = tamanhos[id] ?? [0, 0];
  return (
    <div className="peca">
      {s.aviso && <p className="alerta">Aqui atrapalha {s.aviso}</p>}
      <div className="doca">
        <div className="nome"><b>{itemById[id].nome}</b><span>{Math.round(w * 100)} × {Math.round(d * 100)} cm</span></div>
        {id === 'sofa' && <div className="mini">{SOFAS.map((c) => <button key={c} aria-label={`Sofá ${c}`} aria-pressed={s.l.sofa === c} style={{ background: c }} onClick={() => s.mudar((l) => { l.sofa = c; })} />)}</div>}
        <button onClick={girar}><RotateCw /><span>Girar</span></button>
        <button onClick={() => { s.mudar((l) => { l.itens[id].off = true; }); s.set({ sel: null, aviso: null }); }}><Trash2 /><span>Tirar</span></button>
        <button className="entrar" onClick={() => s.set({ sel: null, aviso: null })}><Check /><span>Pronto</span></button>
      </div>
    </div>
  );
}
function Bandeja({ tab }: { tab: Exclude<Tab, null> }) {
  const s = useApp(); const sala = ROOMS.find((r) => r.id === s.view); const onde: RoomId[] = sala ? [sala.id] : SECOS; const titulo = sala ? sala.nome : 'Sala e quartos';
  const fechar = <button className="fechar" aria-label="Fechar" onClick={() => s.set({ tab: null })}><X /></button>;
  if (tab === 'pisos') return (<section className="bandeja"><h2>Piso <em>{titulo}</em></h2>{fechar}<div className="tira">{FLOORS.map((f) => <button key={f.id} className="amostra" aria-pressed={onde.every((r) => s.l.pisos[r] === f.id)} onClick={() => s.mudar((l) => onde.forEach((r) => { l.pisos[r] = f.id; }))}><i style={{ backgroundImage: `url(/tex/mini/${f.id}.webp?v=${__V__})` }} /><span>{f.nome}</span></button>)}</div></section>);
  if (tab === 'paredes') return (<section className="bandeja"><h2>Parede <em>{titulo}</em></h2>{fechar}<div className="tira">{PAINTS.map((c) => <button key={c.hex} className="amostra cor" aria-pressed={onde.every((r) => s.l.paredes[r] === c.hex)} onClick={() => s.mudar((l) => onde.forEach((r) => { l.paredes[r] = c.hex; }))}><i style={{ background: c.hex }} /><span>{c.nome}</span></button>)}</div></section>);
  const lista = ITEMS.filter((i) => !sala || i.room === sala.id); const vazio = lista.length > 0 && lista.every((i) => s.l.itens[i.id].off);
  return (<section className="bandeja"><h2>Móveis <em>{sala ? sala.nome : 'Apê todo'}</em></h2>{fechar}
    <div className="tira fichas">
      {lista.length > 0 && <button className="ficha forte" onClick={() => s.mudar((l) => lista.forEach((i) => { l.itens[i.id].off = !vazio; }))}>{vazio ? 'Mobiliar' : 'Ver vazio'}</button>}
      {lista.map((i) => { const off = !!s.l.itens[i.id].off; return <button key={i.id} className="ficha" aria-pressed={!off} onClick={() => { if (off) s.mudar((l) => { l.itens[i.id].off = false; }); s.set({ sel: i.id, tab: null }); avisar(i.id); }}>{off ? <EyeOff /> : <Eye />}{i.nome}</button>; })}
      {!lista.length && <p>Aqui não tem móvel solto.</p>}
      <button className="ficha" onClick={s.zerar}>Voltar ao original</button>
    </div></section>);
}
function Dica() {
  const { dentro, sel, tab, pronto } = useApp(); const [vista, setVista] = useState<Record<string, boolean>>({}); const k = dentro ? 'd' : sel ? 's' : 'm';
  useEffect(() => { if (!pronto || tab) return; const t = setTimeout(() => setVista((v) => ({ ...v, [k]: true })), 7000); return () => clearTimeout(t); }, [k, pronto, tab]);
  if (tab || vista[k] || !pronto) return null;
  return <p className="dica">{dentro ? 'Arraste para olhar em volta, toque no chão para andar' : sel ? 'Arraste o móvel para mudar de lugar' : 'Toque num móvel para mexer nele'}</p>;
}
