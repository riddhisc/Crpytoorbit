import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { RequireAuth } from "@/lib/session";
import { Boot } from "@/components/shell/Boot";

const DashboardPage = lazy(() => import("@/pages/DashboardPage").then((m) => ({ default: m.DashboardPage })));
const ExceptionsPage = lazy(() => import("@/pages/ExceptionsPage").then((m) => ({ default: m.ExceptionsPage })));
const LedgerPage = lazy(() => import("@/pages/LedgerPage").then((m) => ({ default: m.LedgerPage })));
const TaxPage = lazy(() => import("@/pages/TaxPage").then((m) => ({ default: m.TaxPage })));
const AssetPage = lazy(() => import("@/pages/AssetPage").then((m) => ({ default: m.AssetPage })));
const ConnectionsPage = lazy(() => import("@/pages/ConnectionsPage").then((m) => ({ default: m.ConnectionsPage })));
const AuditPage = lazy(() => import("@/pages/AuditPage").then((m) => ({ default: m.AuditPage })));
const ProfilePage = lazy(() => import("@/pages/ProfilePage").then((m) => ({ default: m.ProfilePage })));
const HelpPage = lazy(() => import("@/pages/HelpPage").then((m) => ({ default: m.HelpPage })));
const TaxGuidePage = lazy(() => import("@/pages/TaxGuidePage").then((m) => ({ default: m.TaxGuidePage })));
const SettingsPage = lazy(() => import("@/pages/SettingsPage").then((m) => ({ default: m.SettingsPage })));
const AuthPage = lazy(() => import("@/pages/AuthPage").then((m) => ({ default: m.AuthPage })));
const ForgotPasswordPage = lazy(() => import("@/pages/PasswordResetPages").then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import("@/pages/PasswordResetPages").then((m) => ({ default: m.ResetPasswordPage })));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })));

export function App() {
  return (
    <Suspense fallback={<Boot message="Loading Orbit Ledger…" />}>
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="register" />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/exceptions" element={<ExceptionsPage />} />
          <Route path="/ledger" element={<LedgerPage />} />
          <Route path="/tax" element={<TaxPage />} />
          <Route path="/assets/:asset" element={<AssetPage />} />
          <Route path="/connections" element={<ConnectionsPage />} />
          <Route path="/import" element={<Navigate to="/connections" replace />} />
          <Route path="/audit" element={<AuditPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/tax-guide" element={<TaxGuidePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/404" element={<NotFoundPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </Suspense>
  );
}
