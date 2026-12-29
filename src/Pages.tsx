import { useEffect, useState } from 'react';
import { Project } from './engine';
import { empty, useStore } from './store';
import { listProjects, removeProject, storeProject } from './io';
import { done, quests } from './quests';
import { markSeen, projectSteps, seen, Tour } from './Tour';

const Head = ({ title, close }: { title: string; close: () => void }) => <div className="head"><h2>{title}</h2><button onClick={close}>Tutup</button></div>;
const newId = () => `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

export function Projects({ close }: { close: () => void }) {
  const current = useStore(s => s.project);
  const [list, setList] = useState<Project[]>([]);
  const [ask, setAsk] = useState('');
  const [error, setError] = useState('');
  const [tour, setTour] = useState(() => !seen('ml-project-tour'));
  const run = (job: Promise<unknown>) => job.then(listProjects).then(setList).catch(() => setError('Penyimpanan browser tidak bisa diakses.'));
  useEffect(() => { void run(Promise.resolve()); }, []);
  const open = (p: Project) => { useStore.getState().checkpoint(); useStore.setState({ project: p, sel: null, t: 0, playing: false }); close(); };
  const save = () => { const p = { ...current, id: current.id ?? newId() }; useStore.setState({ project: p }); void run(storeProject(p)); };
  return <div className="page"><Head title="Proyek" close={close} />
    <div className="actions"><button className="primary save-project" onClick={save}>{current.id ? 'Simpan perubahan' : 'Simpan proyek ini'}</button>
      <button className="new-project" onClick={() => open(empty())}>Proyek baru</button><button onClick={() => setTour(true)}>Pandu saya</button></div>
    {tour && <Tour steps={projectSteps} close={() => { setTour(false); markSeen('ml-project-tour'); }} />}
    <p role="status" className="project-list">{error || (list.length ? `${list.length} proyek tersimpan` : 'Belum ada proyek tersimpan.')}</p>
    {list.map(p => <div className="item" key={p.id}><div><b>{p.name}</b><span>{p.objects.length} objek, {p.w}×{p.h}, {p.duration} dtk</span></div>
      <button onClick={() => open(p)}>Buka</button>
      <button onClick={() => void run(storeProject({ ...p, id: newId(), name: `${p.name} salinan` }))}>Salin</button>
      <button onClick={() => { if (ask !== p.id) return setAsk(p.id!); if (current.id === p.id) useStore.setState({ project: { ...current, id: undefined } }); void run(removeProject(p.id!)); }}>{ask === p.id ? 'Yakin?' : 'Hapus'}</button></div>)}
  </div>;
}

export function Quests({ close, work }: { close: () => void; work: (id: string) => void }) {
  const got = done(), n = quests.filter(q => got.includes(q[0])).length;
  const rank = n >= 8 ? 'Master Motion' : n >= 5 ? 'Animator' : n >= 2 ? 'Perakit' : 'Pemula';
  return <div className="page"><Head title="Misi" close={close} />
    <p className="rank">{rank}<span>{n} dari {quests.length} selesai</span></p>
    <progress value={n} max={quests.length} />
    {quests.map(([id, title, how]) => <div className={`item ${got.includes(id) ? 'got' : ''}`} key={id}><div><b>{title}</b><span>{how}</span></div>{got.includes(id) && <em>Selesai</em>}<button className={got.includes(id) ? '' : 'primary'} onClick={() => work(id)}>{got.includes(id) ? 'Ulangi' : 'Kerjakan'}</button></div>)}
  </div>;
}
