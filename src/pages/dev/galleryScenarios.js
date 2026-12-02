function memoryList(seed, kind) {
  let items = seed;
  return {
    items: () => items,
    create: async values => {
      const item = { id: kind + '-' + crypto.randomUUID(), isActive: true, ...values };
      items = [item, ...items];
      return item;
    },
    update: async (id, values) => {
      items = items.map(item => item.id === id ? { ...item, ...values } : item);
      return items.find(item => item.id === id);
    },
    remove: async id => { items = items.filter(item => item.id !== id); },
    list: async ({ status = 'all', page = 1, limit = 12 } = {}) => {
      const selected = items.filter(item => status === 'all' || item.isActive === (status === 'active'));
      return { items: selected.slice((Number(page) - 1) * Number(limit), Number(page) * Number(limit)), pagination: { page: Number(page), limit: Number(limit), total: selected.length, totalPages: Math.max(1, Math.ceil(selected.length / Number(limit))) } };
    },
  };
}

export function makeScenarios({ book, person, exercise }) {
  const books = memoryList([book], 'book');
  const goals = memoryList([{ id: 'goal', name: 'Meta mensal de leitura', description: 'Ler antes de dormir', unit: 'livros', category: 'Pessoal', period: 'MONTHLY', targetValue: 10, currentValue: 3, isActive: true }], 'goal');
  const plans = memoryList([{ id: 'plan', name: 'Treino de referência', description: 'Treino de força', exercises: [exercise] }], 'plan');
  const history = memoryList([{ id: 'past', planName: 'Treino de referência', completedAt: '2026-10-31T12:00:00Z', durationSeconds: 1800, exercises: [exercise] }], 'session');
  let workout = { id: 'active', planName: 'Treino de referência', startedAt: '2026-11-28T19:00:00Z', exercises: [exercise] };
  let logs = [];
  let failure = false;
  const ensureSave = () => { if (failure) throw new Error('Não foi possível salvar a operação neste cenário.'); };
  function updateExercise(id, change) {
    workout = { ...workout, exercises: workout.exercises.map(item => item.id === id ? change(item) : item) };
    return { session: workout };
  }
  const timestamp = new Date().toISOString();
  const date = timestamp.slice(0, 10);
  return {
    setFailure(next) { failure = next; },
    goals: {
      ...goals,
      create: async data => { ensureSave(); await goals.create({ currentValue: 0, ...data }); },
      update: async (id, data) => { ensureSave(); await goals.update(id, data); },
      addProgress: async (id, amount) => { ensureSave(); await goals.update(id, { currentValue: goals.items().find(item => item.id === id).currentValue + amount }); },
    },
    reading: {
      listBooks: books.list,
      createBook: async data => { ensureSave(); await books.create(data); },
      updateBook: async (id, data) => { ensureSave(); await books.update(id, data); },
      removeBook: books.remove,
      feed: async () => ({ items: logs.map(log => ({ ...log, user: person, loggedAt: timestamp })), pagination: { hasMore: false } }),
      today: async () => ({ date, items: logs, totalPages: logs.reduce((sum, log) => sum + log.pagesRead, 0), totalMinutes: logs.reduce((sum, log) => sum + log.minutesRead, 0) }),
      lookupIsbn: async () => ({ items: [], sources: { googleBooks: false, openLibrary: true } }),
      setFocusStatus: async () => {},
      clearFocusStatus: async () => {},
      logSession: async (id, data) => {
        ensureSave();
        const item = books.items().find(entry => entry.id === id);
        logs = [{ ...data, id: crypto.randomUUID(), book: item }, ...logs];
        await books.update(id, { currentPage: item.currentPage + data.pagesRead });
      },
    },
    gym: {
      plans: async () => ({ items: plans.items() }),
      activeSession: async () => ({ session: workout }),
      sessions: async () => ({ items: history.items(), pagination: { page: 1, totalPages: 1 } }),
      stats: async () => ({ sessionsTotal: history.items().length, weeklyCount: 1, totalVolume: 420, exercises: [], volumeBySession: [{ sessionId: 'past', date, volume: 420 }] }),
      calendar: async () => ({ days: [{ date, count: 1 }] }),
      calendarDay: async () => ({ items: history.items() }),
      exerciseImages: async () => ({ items: [] }),
      createPlan: async values => { ensureSave(); return { plan: await plans.create(values) }; },
      updatePlan: async (id, values) => { ensureSave(); return { plan: await plans.update(id, values) }; },
      removePlan: async id => { ensureSave(); await plans.remove(id); },
      startSession: async () => {
        ensureSave();
        const resumed = Boolean(workout);
        workout ??= { id: 'active', planName: 'Treino de referência', startedAt: timestamp, exercises: [exercise] };
        return { session: workout, resumed };
      },
      addExercise: async (_, data) => {
        ensureSave();
        const newExercise = { ...data, id: crypto.randomUUID(), order: workout.exercises.length, sets: [] };
        workout = { ...workout, exercises: [...workout.exercises, newExercise] };
        return { session: workout };
      },
      addSet: async (_, id) => {
        ensureSave();
        return updateExercise(id, item => ({ ...item, sets: [...item.sets, { id: crypto.randomUUID(), setNumber: item.sets.length + 1, completed: false }] }));
      },
      updateSet: async (_, id, setId, data) => {
        ensureSave();
        return updateExercise(id, item => ({ ...item, sets: item.sets.map(set => set.id === setId ? { ...set, ...data } : set) }));
      },
      completeSession: async () => {
        ensureSave();
        await history.create({ ...workout, id: crypto.randomUUID(), completedAt: timestamp, durationSeconds: 1800 });
        workout = null;
      },
      abandonSession: async () => { ensureSave(); workout = null; },
      session: async id => ({ session: history.items().find(item => item.id === id) }),
      removeHistory: async () => { await Promise.all(history.items().map(item => history.remove(item.id))); },
      removeSessionExercise: async (id, exerciseId) => {
        const session = history.items().find(item => item.id === id);
        return { session: await history.update(id, { exercises: session.exercises.filter(item => item.id !== exerciseId) }) };
      },
    },
  };
}
