import Notice from '../../components/Notice';
import { useConfirm } from '../../components/useConfirm';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Pencil, Target } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiState, ChartCard, FocusTimer, FriendPersonCard, MetricCard, MobileNav, PageHeader, ProfileBookPicker, ProfileCustomizationDialog, ProfileImageCropper, PublicBookCard, PublicNavbarView, ReadingBookCover, SidebarView } from '../../App';
import AcademyModule, { AcademyRestTimer, ExerciseChart, SessionExercise, StatCard, VolumeChart, WorkoutSessionCard } from '../AcademyPage';
import { HabitCard } from '../habits/HabitComponents';
import HabitFormModal from '../habits/HabitFormModal';
import ProfilePage from '../ProfilePage';
import GoalsPage from '../GoalsPage';
import { makeScenarios } from './galleryScenarios';
import FocusHistory from '../analytics/FocusHistory';
import AnalysisInsights from '../analytics/AnalysisInsights';
import AppearanceSettings from '../settings/AppearanceSettings';
import InlineFeedback from '../../components/InlineFeedback';
import HabitList from '../habits/HabitList';
import { ConfettiBurst } from '../habits/ConfettiBurst';
import HabitHistoryDrawer from '../habits/HabitHistoryDrawer';
import ReadingFinishDialog from '../reading/ReadingFinishDialog';
import ReadingPageView, { CoverOption, ReadingFeedCover, ReadingSoundPicker } from '../reading/ReadingPageView';
import '../reading/ReadingPilot.css';
import CategoryDrawer from '../habits/CategoryDrawer';
import { APP_ACCENT_PRESETS, getAccentContrast, getAppAccentColor } from '../settings/appThemeSettings';
import { activateModalFocus } from '../../utils/modalFocus';
import { Button, Field, IconButton } from '../../components/UiPrimitives';
import NumberInput from '../../components/NumberInput';
import image from '../../assets/logo.png';
import '../../UiPrimitives.css';

import './UiGallery.css';

const widths = [360, 390, 768, 1024, 1280, 1440];
const title = 'Um livro sobre memoria, rotina, aprendizado e escolhas para dias mais produtivos em casa'.slice(0, 80);
const person = { name: 'Mariana Albuquerque de Vasconcelos Monteiro', username: 'mariana_albuquerque_monteiro' };
const habit = { id: 'h1', name: 'Leitura e revisão de anotações', category: 'Pessoal', frequency: 'DAILY', type: 'BOOLEAN', timeOfDay: 'ANYTIME', color: '#ffffff', icon: 'book', targetValue: 1 };
const exercise = { id: 'e1', name: 'Agachamento com barra', order: 0, plannedSets: 12, repTarget: 12, restSeconds: 90, sets: Array.from({ length: 12 }, (_, i) => ({ id: 'set' + i, setNumber: i + 1, weight: 25 + i, reps: 12, completed: i < 6 })) };
const series = Array.from({ length: 31 }, (_, i) => ({ date: '2026-10-' + String(i + 1).padStart(2, '0'), completed: i % 5 + 1, scheduled: 5 }));
const sections = [
  ['tokens', 'Tokens'], ['botoes', 'Botões'], ['campos', 'Campos'], ['abas', 'Abas e filtros'],
  ['cards', 'Cards'], ['listas', 'Listas'], ['dados', 'Dados'], ['dialogos', 'Diálogos'],
  ['navegacao', 'Navegação'], ['estados', 'Estados'], ['notificacoes', 'Notificações'], ['imagens', 'Imagens'],
];
const notices = [
  ['Autenticação', 'Enviamos um código para seu e-mail. O código expira em 10 minutos.', 'status'],
  ['Sessão', 'Não foi possível confirmar a sessão.', 'alert', 'error-text'],
  ['Perfil, conta e aparência', 'Preferência salva.', 'status', 'success-text'],
  ['Perfil, conta e aparência', 'Não foi possível salvar as alterações.', 'alert', 'error-text'],
  ['Perfil público', 'Não foi possível atualizar o status em tempo real.', 'status', 'public-profile-refresh-error'],
  ['Amigos e paginação', 'Não foi possível carregar seus amigos.', 'alert', 'error-text'],
  ['Validação de formulário', 'Revise os campos antes de continuar.', 'alert', 'error-text'],
  ['Hábitos e metas', 'Não foi possível salvar o registro.', 'alert', 'error-text'],
  ['Limite ou cota', 'Limite atingido. Revise os itens existentes.', 'alert', 'error-text'],
  ['Busca de capas', 'Google Books está indisponível no momento; exibindo resultados do Open Library.', 'status', 'muted-state'],
  ['Análises e histórico', 'Preparando sua análise…', 'status', 'ui-loading'],
  ['Sessão de foco', 'Sessão concluída · 25 min registrados.', 'status', 'success-text'],
  ['Sessão de foco', 'Sessão cancelada.', 'status', 'success-text'],
  ['Leitura', 'Seu tempo acabou. Informe as páginas para finalizar.', 'status', 'focus-time-finished'],
  ['Leitura', 'Não foi possível abrir a tela cheia neste navegador.', 'status', 'session-notice'],
  ['Academia', 'Treino em andamento retomado.', 'status', 'academy-feedback is-success'],
  ['Academia', 'Treino concluído.', 'status', 'academy-feedback is-success'],
  ['Academia', 'Não foi possível salvar a série.', 'alert', 'academy-feedback is-error'],
  ['Descanso', 'Descanso finalizado', 'status', 'academy-timer-face'],
  ['Login', 'E-mail verificado. Entre novamente para receber seu código de acesso.', 'status'],
  ['Login e cadastro', 'Se a conta precisar de verificação, um novo código foi enviado.', 'status'],
  ['Conta', 'Fuso horário atualizado.', 'status', 'success-text'],
  ['Conta', 'Enviamos um código para o e-mail da sua conta.', 'status', 'success-text'],
  ['Conta', 'Senha alterada. As outras sessões foram encerradas.', 'status', 'success-text'],
  ['Personalização', 'Perfil atualizado.', 'status', 'success-text'],
  ['Imagem do perfil', 'Escolha uma imagem JPG, PNG ou WebP.', 'alert', 'error-text'],
  ['Imagem do perfil', 'A imagem deve ter no máximo 5 MB.', 'alert', 'error-text'],
  ['Imagem do perfil', 'Foto de perfil atualizada.', 'status', 'success-text'],
  ['Imagem do perfil', 'Banner atualizado.', 'status', 'success-text'],
  ['Capas', 'Não encontrei capas disponíveis para esse livro.', 'alert', 'error-text pilot-field-error'],
  ['Leitura', 'Seu navegador não oferece suporte ao áudio ambiente.', 'status', 'session-notice'],
  ['Leitura', 'Não foi possível iniciar o áudio. Verifique as permissões de som do navegador.', 'status', 'session-notice'],
  ['Leitura', 'Não foi possível fechar a tela cheia automaticamente.', 'status', 'session-notice'],
  ['Leitura', 'O navegador não conseguiu manter a tela ligada. Ajuste o bloqueio automático do aparelho durante a leitura.', 'status', 'session-notice'],
  ['Leitura', 'Não foi possível carregar mais livros: falha de conexão.', 'alert', 'error-text pilot-field-error'],
  ['Leitura', 'Não foi possível atualizar o status de foco: falha de conexão.', 'status', 'session-notice'],
  ['Treino', 'Treino iniciado.', 'status', 'academy-feedback is-success'],
  ['Treino', 'Ficha atualizada.', 'status', 'academy-feedback is-success'],
  ['Treino', 'Ficha criada.', 'status', 'academy-feedback is-success'],
  ['Treino', 'Ficha excluída. Os treinos realizados foram preservados.', 'status', 'academy-feedback is-success'],
  ['Treino', 'Exercício adicionado ao treino.', 'status', 'academy-feedback is-success'],
  ['Treino', 'Série adicionada.', 'status', 'academy-feedback is-success'],
  ['Treino', 'Série registrada.', 'status', 'academy-feedback is-success'],
  ['Treino', 'Treino concluído e salvo no histórico.', 'status', 'academy-feedback is-success'],
  ['Treino', 'Treino abandonado. Ele não contará como concluído.', 'status', 'academy-feedback is-success'],
  ['Treino', 'Exercício removido da sessão.', 'status', 'academy-feedback is-success'],
  ['Treino', 'Informe uma carga válida e uma quantidade de repetições maior que zero.', 'alert', 'academy-feedback is-error'],
  ['Calendário', 'Carregando treinos…', 'status', 'muted-state'],
  ['Calendário', 'Não foi possível carregar os treinos deste dia.', 'alert', 'error-text pilot-field-error'],
  ['Metas', 'A meta mudou enquanto o progresso era atualizado. A lista foi recarregada; confira o progresso atual.', 'alert', 'error-text'],
];
const noop = () => {};
const focusSession = { id: 'focus', title: 'Leitura', elapsedSeconds: 1500, plannedMinutes: 30, createdAt: '2026-10-31T12:00:00Z' };
const focusSource = {
  goals: { list: async () => ({ items: [] }) },
  focusSessions: {
    active: async () => ({ session: null }),
    create: async options => ({ session: { ...focusSession, ...options, elapsedSeconds: 0, status: 'RUNNING' } }),
    pause: async () => ({ session: { ...focusSession, status: 'PAUSED' } }),
    resume: async () => ({ session: { ...focusSession, status: 'RUNNING' } }),
    complete: async () => ({ session: focusSession }),
    cancel: async () => ({ session: focusSession }),
  },
};
const focusFailureSource = {
  ...focusSource,
  focusSessions: {
    ...focusSource.focusSessions,
    create: async () => { throw new Error('Não foi possível iniciar a sessão.'); },
  },
};
const loadSessions = async ({ status }) => ({
  items: !status || status === 'COMPLETED' ? [{ ...focusSession, status: 'COMPLETED' }] : [],
  pagination: { totalPages: 1 },
});
const scenarioDelay = () => new Promise(resolve => setTimeout(resolve, 400));

function LiveNotices() {
  const [timer, setTimer] = useState(null);
  const [failure, setFailure] = useState(false);
  const [visible, setVisible] = useState(false);
  const [version, setVersion] = useState(0);
  const start = (seconds = 15) => setTimer({ remaining: seconds, duration: seconds, endsAt: Date.now() + seconds * 1000 });
  const remaining = timer?.remaining ?? 0;
  useEffect(() => {
    if (!timer?.endsAt) return undefined;
    const interval = setInterval(() => {
      const next = Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000));
      setTimer(current => ({ ...current, remaining: next, endsAt: next ? current.endsAt : null }));
    }, 250);
    return () => clearInterval(interval);
  }, [timer?.endsAt]);
  return <>
    <div className="gallery-actions">
      <Button onClick={() => setVisible(!visible)}>{visible ? 'Ocultar componentes com dados locais' : 'Abrir componentes com dados locais'}</Button>
      <label><input type="checkbox" checked={failure} onChange={event => { setFailure(event.target.checked); setVersion(version + 1); }} /> Simular falha nas operações</label>
    </div>
    {visible && <div key={version} className="gallery-live-notices">
      <FocusTimer focusSource={failure ? focusFailureSource : focusSource} />
      <AnalysisInsights period="month" loadAnalysis={async () => {
        await scenarioDelay();
        if (failure) throw Object.assign(new Error('Análise indisponível'), { code: 'AI_NOT_CONFIGURED' });
        return { summary: 'A leitura foi o hábito mais consistente.', insights: ['12 dias com check-in.'], recommendations: ['Mantenha o registro diário.'], period: { from: '2026-10-01', to: '2026-10-31' } };
      }} />
      <AppearanceSettings user={person} onUserUpdated={noop} appearanceSource={{ updateProfile: async changes => {
        await scenarioDelay();
        if (failure) throw new Error('Não foi possível salvar a cor.');
        return { user: { ...person, ...changes } };
      } }} />
    </div>}
    <div className="gallery-actions"><Button onClick={() => start(5)}>Disparar descanso</Button><Button onClick={() => setTimer(null)}>Limpar descanso</Button></div>
    <AcademyRestTimer timer={timer} timerRemaining={remaining} adjustRest={delta => setTimer(current => {
      const seconds = Math.max(0, current.remaining + delta);
      return { ...current, remaining: seconds, endsAt: current.endsAt && seconds ? Date.now() + seconds * 1000 : null };
    })} pauseRest={() => setTimer(current => ({ ...current, endsAt: null }))}
      resumeRest={() => setTimer(current => ({ ...current, endsAt: Date.now() + current.remaining * 1000 }))}
      startRest={start} skipRest={() => setTimer(current => ({ ...current, remaining: 0, endsAt: null }))} />
  </>;
}
const profileSource = {
  reading: { listBooks: async () => ({ items: [{ id: 'book', title, currentPage: 81, totalPages: 320, isActive: true }], pagination: { page: 1, totalPages: 1 } }) },
  updateProfile: async changes => ({ user: { ...person, id: 'gallery-profile', accentColor: '#ffffff', ...changes } }),
};
const historySource = {
  history: async () => ({ series }),
  progress: async () => ({ completed: 4, scheduled: 7, completionRate: 4 / 7 }),
  checkIns: async () => ({ items: [{ id: 'sample', dateKey: '2026-10-31', occurrence: 1 }], pagination: { totalPages: 1 } }),
  deleteCheckIn: async () => {},
};
const focusSamples = ['Normal', 'Passe o ponteiro', 'Use Tab para focar', 'Mantenha pressionado', 'Desabilitado', 'Carregando', 'Selecionado'];

function Specimen({ label, children }) {
  return <div className="gallery-specimen"><span>{label}</span>{children}</div>;
}

function NoticeSamples() {
  const [visible, setVisible] = useState(true);
  const [actionDone, setActionDone] = useState(false);
  return <div className="gallery-grid" id="notice-pilots">
    <Notice variant="success" title="Série registrada">A série foi salva.</Notice>
    <Notice variant="warning">Seu tempo acabou. Informe as páginas para finalizar.</Notice>
    <Notice variant="error" title="O feed não carregou" action={<Button onClick={() => setActionDone(true)}>Tentar novamente</Button>}>
      {actionDone ? 'A prévia foi recarregada.' : 'Não foi possível carregar as leituras recentes.'}
    </Notice>
    {visible
      ? <Notice onDismiss={() => setVisible(false)} action={<Button onClick={() => setActionDone(true)}>Ver detalhes</Button>}>{'A'.repeat(200)}</Notice>
      : <Button onClick={() => setVisible(true)}>Reabrir aviso</Button>}
  </div>;
}
function Notices() {
  const [active, setActive] = useState({});
  return <>
    <p>As mensagens inline abaixo usam os papéis e classes do site. Elas permanecem até que o cenário seja dispensado.</p>
    <div className="gallery-grid">{notices.map(([area, text, role, className], index) => (
      <div className="gallery-specimen" key={index} data-gallery-notice={index}>
        <strong>{area}</strong>
        <Button onClick={() => setActive(previous => ({ ...previous, [index]: !previous[index] }))}>{active[index] ? 'Dispensar' : 'Disparar'}</Button>
        {active[index] && (className?.startsWith('academy-feedback') || ['session-notice', 'focus-time-finished', 'academy-timer-face'].includes(className)
          ? <Notice variant={role === 'alert' ? 'error' : className.includes('success') ? 'success' : className === 'academy-timer-face' ? 'info' : 'warning'}>{text}</Notice>
          : <InlineFeedback role={role} className={className}>{text}</InlineFeedback>)}
      </div>
    ))}</div>
    <div className="gallery-grid">
      <Specimen label="Toast · ausente"><p>O feedback de sucesso fica junto à ação que o gerou.</p></Specimen>
      <Specimen label="Snackbar · ausente"><p>Confirmação e descarte usam o próprio formulário ou a caixa nativa do navegador.</p></Specimen>
      <Specimen label="Banner de conexão · ausente"><p>Falhas aparecem no estado de erro da tela ou junto ao controle de tentar novamente.</p></Specimen>
      <Specimen label="Banner de permissão · ausente"><p>A sessão restringe o acesso. Falhas de tela cheia e áudio aparecem na sessão de leitura.</p></Specimen>
      <Specimen label="Componente de cota · ausente"><p>Os limites desabilitam a ação ou retornam uma mensagem no formulário.</p></Specimen>
    </div>
  </>;
}

function FlowScenarios() {
  const [current, setCurrent] = useState('');
  const [source] = useState(() => makeScenarios({ book: { id: 'book', title, totalPages: 320, currentPage: 81, isActive: true }, person, exercise }));
  const [failure, setFailure] = useState(false);
  const [storage] = useState(() => {
    const data = new Map();
    return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
  });
  return <>
    <div className="gallery-actions">
      {['Academia', 'Leituras', 'Metas'].map(name => <Button key={name} selected={current === name}
        onClick={() => setCurrent(current === name ? '' : name)}>{current === name ? 'Fechar ' : 'Abrir fluxo de '}{name}</Button>)}
    </div>
    <label><input type="checkbox" checked={failure} onChange={event => { setFailure(event.target.checked); source.setFailure(event.target.checked); }} /> Simular falha ao gravar nos fluxos</label>
    {current === 'Academia' && <AcademyModule focuserApi={source} timerStorage={storage} PageHeader={PageHeader} />}
    {current === 'Leituras' && <ReadingPageView focuserApi={source} user={person}
      PageHeader={PageHeader} ApiState={ApiState} MetricCard={MetricCard} AppLayout={GalleryLayout}
      NumberInput={NumberInput} ReadingBookCover={ReadingBookCover} READING_BOOK_PAGE_SIZE={12}
      formatReadingDuration={minutes => minutes + ' min'} createFocusStatusSessionId={() => 'gallery-reading'} />}
    {current === 'Metas' && <GoalsPage focuserApi={source} AppLayout={GalleryLayout} PageHeader={PageHeader} ApiState={ApiState} />}
  </>;
}

function GalleryLayout({ children }) {
  return <div data-confirm-section>{children}</div>;
}

function DialogSamples({ accent }) {
  const confirm = useConfirm();
  const [open, setOpen] = useState('');
  const [selected, setSelected] = useState(null);
  const [pages, setPages] = useState('12');
  const [profile, setProfile] = useState({ ...person, id: 'gallery-profile', accentColor: accent });
  const dialog = useRef(null);
  const name = useRef(null);
  const categories = useRef(null);
  const option = useRef(null);
  const close = useCallback(() => setOpen(''), []);
  useEffect(() => {
    if (!['habit', 'reading', 'profile'].includes(open)) return undefined;
    return activateModalFocus(dialog.current, { initialFocus: open === 'profile' ? dialog.current.querySelector('[aria-label="Fechar personalização"]') : name.current, onEscape: close });
  }, [open, close]);
  return <>
    <div className="gallery-actions">
      <Button onClick={() => setOpen('habit')}>Formulário de hábito</Button>
      <Button ref={categories} onClick={() => setOpen('categories')}>Categorias</Button>
      <Button onClick={() => setOpen('crop')}>Recorte de imagem</Button>
      <Button onClick={() => setOpen('history')}>Histórico de hábito</Button>
      <Button onClick={() => setOpen('reading')}>Finalização de leitura</Button>
      <Button onClick={() => setOpen('profile')}>Personalização do perfil</Button>
      <Button onClick={() => confirm({ title: 'Continuar com a revisão?', message: 'A prévia será atualizada.' })}>Confirmação normal</Button>
      <Button onClick={() => confirm({ title: 'Excluir a meta “Leitura”?', tone: 'danger' })}>Confirmação destrutiva</Button>
      <Button onClick={() => confirm({ title, message: 'Esta mensagem ajuda a conferir o comportamento com conteúdo extenso em telas estreitas. '.repeat(4), tone: 'danger' })}>Confirmação com texto longo</Button>
      <Button onClick={() => confirm({ title: 'Salvar alterações?', message: 'Confirme para verificar o estado de carregamento.' }, () => new Promise(resolve => setTimeout(resolve, 2000)))}>Confirmação com carregamento</Button>
    </div>
    {open === 'profile' && <ProfileCustomizationDialog dialogRef={dialog} onClose={close}>
      <ProfilePage embedded user={profile} setUser={setProfile} onClose={close}
        profileSource={profileSource}
        uploadFixture={async (_, field) => ({ ...profile, [field]: image })}
        updateAccentColor={async color => setProfile(current => ({ ...current, accentColor: color }))}
        ProfileImageCropper={ProfileImageCropper} ProfileBookPicker={ProfileBookPicker} />
    </ProfileCustomizationDialog>}
    {open === 'habit' && <HabitFormModal dialogRef={dialog} habitNameInputRef={name} accentColor={accent} savedColorPresets={[]} onClose={close} onSubmit={event => { event.preventDefault(); close(); }} onSaveColorPreset={noop} onDeleteColorPreset={noop} />}
    <CategoryDrawer isOpen={open === 'categories'} onClose={close} categories={['Pessoal', 'Estudo']} selectedCategories={selected} selectedCount={selected?.size ?? 2} habits={[habit]} triggerRef={categories} firstOptionRef={option} onChangeSelection={setSelected} footer={<Button onClick={() => confirm({ title: 'Limpar categorias?', message: 'A gaveta continua aberta.' }, () => setSelected(new Set()))}>Confirmar sobre a gaveta</Button>} />
    {open === 'history' && <HabitHistoryDrawer habit={{ ...habit, weeklyProgress: [{ isToday: true, date: '2026-10-31' }] }} onClose={close} historySource={historySource} />}
    {open === 'reading' && <ReadingFinishDialog dialogRef={dialog} inputRef={name} NumberInput={NumberInput} duration="25:00" book={{ title, currentPage: 81, totalPages: 320 }} pages={pages} onChange={setPages} onBack={close} onSubmit={event => { event.preventDefault(); close(); }} />}
    {open === 'crop' && <ProfileImageCropper source={image} type="avatar" onCancel={close} onApply={close} />}
  </>;
}

function TokenSamples({ accent }) {
  const root = getComputedStyle(document.documentElement);
  const roles = ['canvas', 'surface', 'surface-raised', 'border', 'border-control', 'text', 'text-muted', 'accent', 'on-accent', 'focus-ring', 'success', 'warning', 'danger'];
  function contrast(a, b) {
    const luminance = hex => {
      const code = hex.replace('#', '');
      const normalized = code.length === 3 ? [...code].map(char => char + char).join('') : code;
      return [0, 2, 4].reduce((sum, index, offset) => {
        const channel = Number.parseInt(normalized.slice(index, index + 2), 16) / 255;
        return sum + [0.2126, 0.7152, 0.0722][offset] * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
      }, 0);
    };
    const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return ((values[0] + 0.05) / (values[1] + 0.05)).toFixed(2);
  }
  const palette = role => ({
    accent, 'on-accent': getAccentContrast(accent), 'focus-ring': root.getPropertyValue('--text').trim(),
  })[role] ?? root.getPropertyValue('--ui02-' + role).trim();
  return <>
    <div className="gallery-grid">{roles.map(role => <Specimen key={role} label={role}><span className="gallery-swatch" style={{ background: palette(role) }} /><code>{palette(role)}</code>
      {['border', 'border-control'].includes(role) && <small>{contrast(palette(role), palette('surface'))}:1 sobre superfície</small>}</Specimen>)}</div>
    <dl className="gallery-token-list">
      <dt>Tipografia</dt><dd>Inter · títulos, corpo e metadados</dd>
      <dt>Espaçamento</dt><dd>{[4, 8, 12, 16, 20, 24, 32].join(' / ')} px</dd>
      <dt>Raios</dt><dd>8 / 12 / 16 / 20 / 999 px</dd>
      <dt>Sombra</dt><dd><code>{root.getPropertyValue('--shadow')}</code></dd>
      <dt>Empilhamento</dt><dd>0 / 10 / 20 / 30 / 40 / 50 / 60</dd>
    </dl>
  </>;
}

function Samples({ accent, reduced, highlight }) {
  const root = useRef(null);
  const [count, setCount] = useState(0);
  const [number, setNumber] = useState('25');
  const [tab, setTab] = useState('Visão geral');
  const [sound, setSound] = useState('none');
  const [workoutOpen, setWorkoutOpen] = useState(false);
  const [habitsOpen, setHabitsOpen] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [draftSets, setDraftSets] = useState({});
  useEffect(() => {
    if (!highlight) return undefined;
    const container = root.current;
    const marked = new Set();
    let frame;
    function update() {
      marked.forEach(node => node.removeAttribute('data-gallery-small'));
      marked.clear();
      for (const node of container.querySelectorAll('a[href],button,input,select,textarea,[tabindex="0"]')) {
        const { width, height } = node.getBoundingClientRect();
        if (width && height && (width < 44 || height < 44)) {
          marked.add(node);
          node.setAttribute('data-gallery-small', '');
        }
      }
      setCount(marked.size);
    }
    function schedule() { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); }
    const observer = new MutationObserver(schedule);
    observer.observe(container, { childList: true, subtree: true });
    window.addEventListener('resize', schedule);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      marked.forEach(node => node.removeAttribute('data-gallery-small'));
    };
  }, [highlight]);
  return <div className="app-main gallery-samples" ref={root} onClickCapture={event => { const link = event.target.closest('a[href]'); if (link?.getAttribute('href')?.startsWith('/')) event.preventDefault(); }}>
    <div className="pilot-ui" data-gallery-reduced={reduced || undefined}>
      <nav className="gallery-index" aria-label="Seções da galeria">{sections.map(([id, label]) => <a href={'#' + id} key={id}>{label}</a>)}</nav>
      {highlight && <p role="status">{count} alvos menores que 44 × 44 px</p>}
      {sections.map(([id, label]) => <section className="gallery-section" key={id} id={id} aria-labelledby={id + '-title'}>
        <h2 id={id + '-title'}>{label}</h2>
        {id === 'tokens' && <TokenSamples accent={accent} />}
        {id === 'botoes' && <>
          <p>Use ponteiro, Tab e pressionamento para conferir os estados reais.</p>
          <div className="gallery-grid">{['primary', 'secondary', 'ghost', 'danger', 'icon'].flatMap(variant => focusSamples.map((state, index) =>
            <Specimen key={variant + state} label={variant + ' · ' + state}>
              <div className="gallery-actions">
                {variant === 'icon' ? <button type="button" className="text-button" aria-label={'Editar legado, ' + state} disabled={index === 4 || index === 5}><Pencil size={16} /></button>
                  : <button type="button" className={'button button-' + variant} disabled={index === 4 || index === 5} aria-pressed={index === 6 || undefined} aria-busy={index === 5 || undefined}>Legado</button>}
                {variant === 'icon' ? <IconButton label={'Editar piloto, ' + state} disabled={index === 4} loading={index === 5} selected={index === 6}><Pencil size={16} /></IconButton>
                  : <Button variant={variant} disabled={index === 4} loading={index === 5} selected={index === 6}>Piloto</Button>}
              </div>
            </Specimen>))}</div>
        </>}
        {id === 'campos' && <div className="gallery-grid">
          <Field label="Título" help="Use o nome completo do livro.">{props => <input {...props} className="pilot-field" defaultValue={title} />}</Field>
          <Field label="Senha" error="Informe ao menos oito caracteres.">{props => <input {...props} className="pilot-field" type="password" />}</Field>
          <Field label="Carga" help="Em kg">{props => <NumberInput {...props} aria-label="Carga" className="pilot-number" value={number} onValueChange={setNumber} />}</Field>
          <Field label="Período" disabled>{props => <select {...props} className="pilot-field"><option>Esta semana</option></select>}</Field>
          <Field label="Descrição">{props => <textarea {...props} className="pilot-field" rows={3} />}</Field>
          <Field label="Perfil público">{props => <input {...props} type="checkbox" defaultChecked />}</Field>
          <ReadingSoundPicker value={sound} onChange={setSound} />
          <Field label="Preferência principal">{props => <input {...props} type="radio" name="preference" />}</Field>
        </div>}
        {id === 'abas' && <>
          <nav className="academy-tabs" aria-label="Abas de exemplo da Academia">{['Visão geral', 'Fichas', 'Treino ativo', 'Histórico', 'Evolução', 'Calendário'].map(item =>
            <button type="button" key={item} className={'pilot-button academy-tab' + (tab === item ? ' active' : '')} aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}>{item}</button>)}</nav>
          <div className="gallery-actions"><button type="button" className="pilot-button filter-chip active" aria-pressed="true">Lendo</button><button type="button" className="pilot-button filter-chip">Finalizados/arquivados</button><select className="pilot-field" aria-label="Período"><option>Este mês</option><option>Esta semana</option></select></div>
        </>}
        {id === 'cards' && <div className="gallery-grid">
          <article className="card pilot-surface gallery-specimen"><strong>Card base</strong><p>Superfície do Focuser</p></article>
          <MetricCard label="Hábitos ativos" value={4} hint="Na sua rotina" icon={Target} />
          <HabitCard habit={habit} scheduledToday completedToday={false} onClearError={noop} onCheckIn={noop} onHistory={noop} onEdit={noop} onArchive={noop} onDelete={noop} />
          <article className="card goal-card gallery-specimen"><strong>Meta mensal</strong><p>3 de 10 livros</p></article>
          <article className="card pilot-surface gallery-specimen"><ReadingBookCover book={{ title }} /><strong>{title}</strong><span>81 / 320 páginas</span></article>
          <PublicBookCard title="Livro favorito" book={{ title, currentPage: 81, totalPages: 320 }} />
          <article className="card academy-plan-card gallery-specimen"><strong>Treino de referência</strong><span>1 exercício</span></article>
          <FriendPersonCard person={person} subtitle="Amigo" />
        </div>}
        {id === 'listas' && <div className="card today-list">
          <div className="routine-row"><span className="routine-status-icon"><Check size={16} /></span><strong>Leitura e revisão</strong><span className="routine-status">Concluído</span></div>
          <div className="period-habit"><div className="period-habit-heading"><strong>Leitura</strong><span>57%</span></div><meter value={57} max={100} /></div>
          <FocusHistory loadSessions={loadSessions} />
          <FriendPersonCard person={person} subtitle="Amigo" />
        </div>}
        {id === 'listas' && <HabitList groups={[{ value: 'MORNING', label: 'Manhã', habits: [habit] }]}
          openGroups={habitsOpen ? new Set(['MORNING']) : new Set()} onToggleGroup={() => setHabitsOpen(!habitsOpen)}
          renderHabitCard={item => <article key={item.id} className="card gallery-specimen">{item.name}</article>} />}
        {id === 'dados' && <>
          <div className="progress-bar" role="progressbar" aria-label="Leitura do livro" aria-valuenow={25}><span style={{ width: '25%' }} /></div>
          <ChartCard period="month" series={series} />
          <VolumeChart series={[{ period: '1', label: 'Nov', volume: 300 }, { period: '2', label: 'Dez', volume: 420 }]} />
          <ExerciseChart exercise={{ name: exercise.name, bestWeight: 36, history: [{ sessionId: 's1', date: '2026-10-31T12:00:00Z', weight: 36, averageReps: 12 }] }} />
          <WorkoutSessionCard session={{ id: 's1', planName: 'Treino de referência', completedAt: '2026-10-31T12:00:00Z', durationSeconds: 1800, exercises: [exercise], open: workoutOpen }} exerciseImages={{}} onOpen={() => setWorkoutOpen(!workoutOpen)} onRemoveExercise={noop} />
          <StatCard label="Treinos" value={12} hint="Este mês" icon={Target} />
          <div className="academy-calendar-grid" role="group" aria-label="Amostra de calendário">{series.map((day, index) => <span key={day.date} className={'academy-calendar-day level-' + index % 4}>{index + 1}</span>)}</div>
          <SessionExercise exercise={exercise} session={{}} draftSets={draftSets} onDraftChange={(id, change) => setDraftSets(previous => ({ ...previous, [id]: change }))} onAddSet={noop} onCompleteSet={noop} onSaveSet={noop} onRest={noop} />
        </>}
        {id === 'dialogos' && <DialogSamples accent={accent} />}
        {id === 'navegacao' && <>
          <div className="gallery-navigation" onClickCapture={event => { if (event.target.closest('a')) event.preventDefault(); }}>
            <PublicNavbarView hasCheckedSession />
            <PageHeader title="Dashboard" eyebrow="Hoje" subtitle="Amostra do cabeçalho interno." />
            <div className="app-shell gallery-shell"><SidebarView user={person} logout={noop} navigate={noop} /><MobileNav navigate={noop} /></div>
          </div>
        </>}
        {id === 'estados' && <>
          <div className="gallery-grid"><ApiState loading /><ApiState empty="Nenhum livro nesta lista." /><ApiState error="Falha ao carregar os dados." /><ApiState error="Sem conexão." /><ApiState error="Ação sem permissão." /></div>
          <ul className="gallery-long-list">{series.map((day, index) => <li key={day.date}>{index + 1}. {person.name}</li>)}</ul>
        </>}
        {id === 'notificacoes' && <><NoticeSamples /><FlowScenarios /><LiveNotices /><Notices /><div className="gallery-celebration"><Button onClick={() => setCelebrate(!celebrate)}>{celebrate ? 'Dispensar comemoração' : 'Disparar comemoração de hábito'}</Button>{celebrate && <ConfettiBurst className="habit-week-confetti confetti-burst" />}</div></>}
        {id === 'imagens' && <div className="gallery-grid">
          <Specimen label="Com imagem"><ReadingBookCover book={{ title, coverUrl: image }} /><FriendPersonCard person={{ ...person, avatarUrl: image }} /></Specimen>
          <Specimen label="Sem imagem"><ReadingFeedCover book={{ title }} /><ReadingBookCover book={{ title }} /><FriendPersonCard person={person} /></Specimen>
          <Specimen label="Edição selecionada"><CoverOption book={{ title, coverUrl: image, source: 'Fixture' }} selected onSelect={noop} /></Specimen>
          <Specimen label="Falha de imagem"><ReadingBookCover book={{ title, coverUrl: 'data:image/png;base64,AA==' }} /></Specimen>
        </div>}
      </section>)}
    </div>
  </div>;
}

export default function UiGallery() {
  const [params] = useSearchParams();
  const embed = params.get('embed') === '1';
  const [width, setWidth] = useState('');
  const [accent, setAccent] = useState(getAppAccentColor(params.get('accent')));
  const [reduced, setReduced] = useState(params.get('reduce') === '1');
  const [highlight, setHighlight] = useState(params.get('targets') === '1');
  const useFrame = !embed && width !== '';
  useEffect(() => {
    const root = document.documentElement;
    const previous = ['--accent', '--on-accent'].map(key => [key, root.style.getPropertyValue(key)]);
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--on-accent', getAccentContrast(accent));
    root.toggleAttribute('data-gallery-reduce', reduced);
    return () => {
      for (const [key, value] of previous) root.style.setProperty(key, value);
      root.removeAttribute('data-gallery-reduce');
    };
  }, [accent, reduced]);
  const frameParams = new URLSearchParams({ embed: '1', accent, reduce: reduced ? '1' : '0', targets: highlight ? '1' : '0' });
  return <main className="ui-gallery">
    {!embed && <header className="gallery-header">
      <Link to="/app" className="gallery-back">Voltar ao app</Link>
      <h1>Galeria de componentes Focuser</h1>
      <div className="gallery-toolbar" aria-label="Configuração da prévia">
        <label>Tema<select defaultValue="standard"><option value="standard">Padrão escuro</option></select></label>
        <label>Cor de acento<select value={accent} onChange={event => setAccent(event.target.value)}>{APP_ACCENT_PRESETS.map(preset => <option key={preset.value} value={preset.value}>{preset.label}</option>)}</select></label>
        <label>Largura<select value={width} onChange={event => setWidth(event.target.value)}><option value="">Janela atual</option>{widths.map(value => <option key={value} value={value}>{value} px</option>)}</select></label>
        <label className="gallery-check"><input type="checkbox" checked={highlight} onChange={event => setHighlight(event.target.checked)} /> Destacar alvos de toque menores que 44 × 44 px</label>
        <label className="gallery-check"><input type="checkbox" checked={reduced} onChange={event => setReduced(event.target.checked)} /> Movimento reduzido</label>
      </div>
    </header>}
    {useFrame ? <div className="gallery-frame"><iframe title="Prévia de componentes" width={width} src={'/dev/ui?' + frameParams} /></div> : <Samples accent={accent} reduced={reduced} highlight={highlight} />}
  </main>;
}
