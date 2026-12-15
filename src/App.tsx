import { Header } from './components/Header/Header';
import { PersistenceNotice } from './components/PersistenceNotice/PersistenceNotice';
import { WeekView } from './components/WeekView/WeekView';
import { countWeekProgress } from './state/selectors';
import { TaskProvider, useTaskContext } from './state/TaskContext';
import { useCalendarWeek } from './state/useCalendarWeek';
import { ThemeProvider } from './state/ThemeContext';

// `TaskProvider` precisa envolver qualquer árvore que leia `useTaskContext` —
// `AppShell` existe só para poder chamar o hook dentro do Provider.
function AppShell() {
  const { state } = useTaskContext();
  const calendar = useCalendarWeek();
  const counter = countWeekProgress(state.tasks, calendar.days);

  return (
    <>
      <Header
        navigation={{
          label: calendar.label,
          isCurrent: calendar.isCurrent,
          onPrev: calendar.goPrev,
          onNext: calendar.goNext,
          onToday: calendar.goToday,
          announcement: calendar.navigationAnnouncement,
        }}
        counter={counter}
      />
      <PersistenceNotice loadError={state.loadError} />
      <WeekView days={calendar.days} today={calendar.today} />
    </>
  );
}

// `ThemeProvider` fica fora de `TaskProvider` — tema e tarefas são domínios
// de persistência/estado independentes (AD-2, AD-5), nenhum dos dois precisa
// do outro para inicializar.
function App() {
  return (
    <ThemeProvider>
      <TaskProvider>
        <AppShell />
      </TaskProvider>
    </ThemeProvider>
  );
}

export default App;
