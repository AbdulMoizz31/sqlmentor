import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Notice, TopNav } from '@/components';
import { AdminNav } from '@/features/admin/AdminNav';
import { EditExercisePage } from '@/features/admin/EditExercisePage';
import { ExercisesPage } from '@/features/admin/ExercisesPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { RedirectIfLoggedIn } from '@/features/auth/RedirectIfLoggedIn';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { RequireRole } from '@/features/auth/RequireRole';
import { DatabasePage } from '@/features/databases/DatabasePage';
import { DatabasesPage } from '@/features/databases/DatabasesPage';
import { HomePage } from '@/features/home/HomePage';
import { PlaygroundPage } from '@/features/playground/PlaygroundPage';
import { ChallengePage } from '@/features/practice/ChallengePage';
import { ChallengesPage } from '@/features/practice/ChallengesPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { ProgressPage } from '@/features/progress/ProgressPage';
import { MyQueriesPage } from '@/features/queries/MyQueriesPage';

function Layout({ nav }: { nav: React.ReactNode }) {
  return (
    <>
      {nav}
      <main className="space-y-6 p-6">
        <Outlet />
      </main>
      <Notice />
    </>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<RedirectIfLoggedIn><LoginPage /></RedirectIfLoggedIn>} />
        <Route path="/register" element={<RedirectIfLoggedIn><RegisterPage /></RedirectIfLoggedIn>} />

        <Route element={<RequireRole role="student"><Layout nav={<TopNav />} /></RequireRole>}>
          <Route path="/" element={<HomePage />} />
          <Route path="/playground" element={<PlaygroundPage />} />
          <Route path="/databases" element={<DatabasesPage />} />
          <Route path="/databases/:id" element={<DatabasePage />} />
          <Route path="/practice" element={<ChallengesPage />} />
          <Route path="/practice/:id" element={<ChallengePage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/queries" element={<MyQueriesPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        <Route path="/admin" element={<RequireRole role="admin"><Layout nav={<AdminNav />} /></RequireRole>}>
          <Route index element={<Navigate to="/admin/exercises" replace />} />
          <Route path="exercises" element={<ExercisesPage />} />
          <Route path="exercises/:id" element={<EditExercisePage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
