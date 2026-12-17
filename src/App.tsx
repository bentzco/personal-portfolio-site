import { HashRouter, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { SceneProvider } from './hooks/scene';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProjectPage } from './pages/ProjectPage';
import { ResumePage } from './pages/ResumePage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route element={<HomePage />}>
          <Route index />
          <Route path="about" />
          <Route path="experience" />
          <Route path="projects" />
        </Route>
        <Route path="projects/:slug" element={<ProjectPage />} />
        <Route path="resume" element={<ResumePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <HashRouter>
      <SceneProvider>
        <AppRoutes />
      </SceneProvider>
    </HashRouter>
  );
}
