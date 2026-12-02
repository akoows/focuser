import Notice from '../../components/Notice';
import { BookOpen } from 'lucide-react';

export default function ReadingFinishDialog({ dialogRef, inputRef, NumberInput, duration, book, pages, onChange, busy, error, onBack, onSubmit }) {
  return (
  <div className="session-finish-backdrop">
    <form ref={dialogRef} className="session-finish-dialog" role="dialog" aria-modal="true" aria-labelledby="session-finish-title" onSubmit={onSubmit}>
      <div className="session-finish-icon"><BookOpen size={22} /></div>
      <p className="eyebrow">SESSÃO CONCLUÍDA · {duration}</p>
      <h2 id="session-finish-title">Quantas páginas você leu?</h2>
      <p className="session-finish-book">{book.title}</p>
      <label className="session-pages pilot-field-group"><span>Páginas lidas</span><NumberInput className="pilot-number" ref={inputRef} aria-label="páginas lidas" required min="1" max={Math.min(10000, book.totalPages - book.currentPage)} step="1" value={pages} onValueChange={onChange} placeholder="Ex.: 12" /></label>
      {error ? <Notice variant="error">{error}</Notice> : null}
      <div className="session-finish-actions">
        <button type="button" className="pilot-button button button-secondary" onClick={onBack}>Voltar à leitura</button>
        <button type="submit" className="pilot-button button button-primary" disabled={busy || !pages}>{busy ? 'Salvando…' : 'Salvar leitura'}</button>
      </div>
    </form>
  </div>
  );
}
