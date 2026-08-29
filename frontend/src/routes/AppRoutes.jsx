// src/routes/AppRoutes.jsx

import {
  Navigate,
  Route,
  Routes,
  useSearchParams,
} from "react-router-dom";

import Login from "../pages/auth/Login.jsx";
import AuthCallback from "../pages/auth/AuthCallback.jsx";
import RegisterIndustry from "../pages/auth/RegisterIndustry.jsx";
import RegisterRecycler from "../pages/auth/RegisterRecycler.jsx";
import RegisterBuyer from "../pages/auth/RegisterBuyer.jsx";
import RegistrationStatus from "../pages/auth/RegistrationStatus.jsx";

import RegistrationEntry from "../pages/registration/RegistrationEntry.jsx";

import ProtectedRoute from "./ProtectedRoute.jsx";
import AdminRoute from "./AdminRoute.jsx";

import AdminLayout from "../components/admin/AdminLayout.jsx";
import AdminDashboard from "../pages/admin/AdminDashboard.jsx";
import AdminRegistrations from "../pages/admin/AdminRegistrations.jsx";
import AdminRegistrationReview from "../pages/admin/AdminRegistrationReview.jsx";
import AdminAuditLog from "../pages/admin/AdminAuditLog.jsx";

import DashboardRedirect from "../pages/dashboard/DashboardRedirect.jsx";
import IndustryDashboard from "../pages/dashboard/IndustryDashboard.jsx";
import RecyclerDashboard from "../pages/dashboard/RecyclerDashboard.jsx";
import BuyerDashboard from "../pages/dashboard/BuyerDashboard.jsx";

import IndustryIntake from "../pages/intake/IndustryIntake.jsx";
import RecyclerIntake from "../pages/intake/RecyclerIntake.jsx";
import BuyerIntake from "../pages/intake/BuyerIntake.jsx";

import WorkspacePlaceholder from "../pages/workspace/WorkspacePlaceholder.jsx";

function WorkspacePlaceholderRoute({
  role,
  title,
  description,
}) {
  return (
    <WorkspacePlaceholder
      role={role}
      title={title}
      description={description}
    />
  );
}

function RegistrationDetailsRoute() {
  const [searchParams] = useSearchParams();
  const role = searchParams.get("role");

  const registrationPages = {
    industry: RegisterIndustry,
    recycler: RegisterRecycler,
    buyer: RegisterBuyer,
  };

  const RegistrationPage =
    registrationPages[role];

  return RegistrationPage ? (
    <RegistrationPage />
  ) : (
    <Navigate to="/register" replace />
  );
}

function PublicRoutes() {
  return (
    <>
      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/auth/callback"
        element={<AuthCallback />}
      />

      <Route
        path="/register"
        element={<RegistrationEntry />}
      />

      <Route
        path="/register/details"
        element={<RegistrationDetailsRoute />}
      />

      <Route
        path="/registration/status"
        element={<RegistrationStatus />}
      />
    </>
  );
}

function DashboardRoutes() {
  return (
    <Route element={<ProtectedRoute />}>
      <Route
        path="/"
        element={<DashboardRedirect />}
      />

      <Route
        path="/dashboard"
        element={<DashboardRedirect />}
      />
    </Route>
  );
}

function AdminRoutes() {
  return (
    <Route element={<AdminRoute />}>
      <Route
        path="/admin"
        element={<AdminLayout />}
      >
        <Route
          index
          element={
            <Navigate
              to="/admin/dashboard"
              replace
            />
          }
        />

        <Route
          path="dashboard"
          element={<AdminDashboard />}
        />

        <Route
          path="registrations"
          element={<AdminRegistrations />}
        />

        <Route
          path="registrations/:userId"
          element={<AdminRegistrationReview />}
        />

        <Route
          path="users"
          element={
            <WorkspacePlaceholderRoute
              role="admin"
              title="User Directory"
              description="Search and manage registered ReLeaf users."
            />
          }
        />

        <Route
          path="restoration-claims"
          element={
            <WorkspacePlaceholderRoute
              role="admin"
              title="Restoration Claims Review"
              description="Review restoration claims and evidence."
            />
          }
        />

        <Route
          path="subsidy-schemes"
          element={
            <WorkspacePlaceholderRoute
              role="admin"
              title="Subsidy Scheme Registry"
              description="Maintain subsidy schemes available across ReLeaf."
            />
          }
        />

        <Route
          path="audit-log"
          element={<AdminAuditLog />}
        />
      </Route>
    </Route>
  );
}

function IndustryRoutes() {
  return (
    <Route
      element={
        <ProtectedRoute
          allowedRoles={["industry"]}
        />
      }
    >
      <Route
        path="/industry/dashboard"
        element={<IndustryDashboard />}
      />

      <Route
        path="/industry/facility-data"
        element={<IndustryIntake />}
      />

      <Route
        path="/industry/marketplace"
        element={
          <WorkspacePlaceholderRoute
            role="industry"
            title="Marketplace"
            description="Discover buyers, materials and marketplace opportunities."
          />
        }
      />

      <Route
        path="/industry/compliance"
        element={
          <WorkspacePlaceholderRoute
            role="industry"
            title="Compliance Early-Warning"
            description="Monitor compliance signals and items requiring attention."
          />
        }
      />

      <Route
        path="/industry/subsidies"
        element={
          <WorkspacePlaceholderRoute
            role="industry"
            title="Subsidy Discovery"
            description="Discover relevant subsidy opportunities."
          />
        }
      />

      <Route
        path="/industry/nitrogen-credits"
        element={
          <WorkspacePlaceholderRoute
            role="industry"
            title="Nitrogen Credits"
            description="Review nitrogen-credit opportunities and activity."
          />
        }
      />

      <Route
        path="/industry/transactions"
        element={
          <WorkspacePlaceholderRoute
            role="industry"
            title="Transactions / Order History"
            description="Review marketplace transactions and order history."
          />
        }
      />

      <Route
        path="/industry/profile"
        element={
          <WorkspacePlaceholderRoute
            role="industry"
            title="Profile / My Documents"
            description="Manage your organization profile and submitted documents."
          />
        }
      />
    </Route>
  );
}

function RecyclerRoutes() {
  return (
    <Route
      element={
        <ProtectedRoute
          allowedRoles={["recycler"]}
        />
      }
    >
      <Route
        path="/recycler/dashboard"
        element={<RecyclerDashboard />}
      />

      <Route
        path="/recycler/products"
        element={<RecyclerIntake />}
      />

      <Route
        path="/recycler/marketplace"
        element={
          <WorkspacePlaceholderRoute
            role="recycler"
            title="Marketplace"
            description="Source suitable materials and marketplace opportunities."
          />
        }
      />

      <Route
        path="/recycler/subsidies"
        element={
          <WorkspacePlaceholderRoute
            role="recycler"
            title="Subsidy Discovery"
            description="Discover subsidy opportunities relevant to your operation."
          />
        }
      />

      <Route
        path="/recycler/nitrogen-credits"
        element={
          <WorkspacePlaceholderRoute
            role="recycler"
            title="Nitrogen Credits"
            description="Review nitrogen-credit opportunities and activity."
          />
        }
      />

      <Route
        path="/recycler/transactions"
        element={
          <WorkspacePlaceholderRoute
            role="recycler"
            title="Transactions / Order History"
            description="Review marketplace transactions and order history."
          />
        }
      />

      <Route
        path="/recycler/profile"
        element={
          <WorkspacePlaceholderRoute
            role="recycler"
            title="Profile / My Documents"
            description="Manage your facility profile and submitted documents."
          />
        }
      />
    </Route>
  );
}

function BuyerRoutes() {
  return (
    <Route
      element={
        <ProtectedRoute
          allowedRoles={["buyer"]}
        />
      }
    >
      <Route
        path="/buyer/dashboard"
        element={<BuyerDashboard />}
      />

      <Route
        path="/buyer/marketplace"
        element={<BuyerIntake />}
      />

      <Route
        path="/buyer/transactions"
        element={
          <WorkspacePlaceholderRoute
            role="buyer"
            title="Transactions / Order History"
            description="Review purchases, orders and transaction history."
          />
        }
      />

      <Route
        path="/buyer/profile"
        element={
          <WorkspacePlaceholderRoute
            role="buyer"
            title="Profile / My Documents"
            description="Manage your business profile and submitted documents."
          />
        }
      />
    </Route>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      {PublicRoutes()}
      {DashboardRoutes()}
      {AdminRoutes()}
      {IndustryRoutes()}
      {RecyclerRoutes()}
      {BuyerRoutes()}

      <Route
        path="*"
        element={
          <Navigate to="/" replace />
        }
      />
    </Routes>
  );
}