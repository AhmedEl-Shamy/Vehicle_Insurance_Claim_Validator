import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import Home from './Home';
import SignIn from './SignIn';
import SubmitClaim from './SubmitClaim';
import AdminDashboard from './AdminDashboard';
import UserDashboard from './UserDashboard';
import AdminUsers from './AdminUsers';
import AdminUserClaims from './AdminUserClaims';
import ClaimDetails from './ClaimDetails';

// 1. مكون حماية المستخدم العادي (يتطلب تسجيل دخول فقط)
function ProtectedRoute({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div style={{ color: '#E9EDF4', padding: '40px', textAlign: 'center', backgroundColor: '#0B0F16', minHeight: '100vh' }}>
        Loading...
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/signin" replace />;
  }

  return children;
}

// 2. مكون حماية الأدمن فقط (Role-Based Authorization)
function AdminRoute({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const verifyAdmin = async (currentSession) => {
      setSession(currentSession);
      
      if (currentSession?.user) {
        const adminEmails = ['nataliemonged20@gmail.com']; 
        const userRole = currentSession.user.user_metadata?.role;

        if (adminEmails.includes(currentSession.user.email) || userRole === 'admin') {
          setIsAdmin(true);
        } else {
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      verifyAdmin(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      verifyAdmin(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div style={{ color: '#E9EDF4', padding: '40px', textAlign: 'center', backgroundColor: '#0B0F16', minHeight: '100vh' }}>
        Verifying Admin Access...
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/signin" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/submit-claim" replace />;
  }

  return children;
}

// 3. مكون حظر صفحة تسجيل الدخول للمسجلين
function PublicOnlyRoute({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return null;

  if (session) {
    return <Navigate to="/submit-claim" replace />;
  }

  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route
          path="/signin"
          element={
            <PublicOnlyRoute>
              <SignIn />
            </PublicOnlyRoute>
          }
        />
        <Route path="/login" element={<Navigate to="/signin" replace />} />

        {/* صفحة تقديم مطالبة جديدة */}
        <Route
          path="/submit-claim"
          element={
            <ProtectedRoute>
              <SubmitClaim />
            </ProtectedRoute>
          }
        />
        <Route path="/submit" element={<Navigate to="/submit-claim" replace />} />

        {/* لوحة تحكم الأدمن الرئيسي */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />

        {/* 👈 المسار المضاف لعرض تفاصيل المطالبة واتخاذ القرار للأدمن */}
        <Route
          path="/admin/claim/:claimId"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />

        {/* صفحة إدارة المستخدمين للأدمن */}
        <Route
          path="/admin/users"
          element={
            <AdminRoute>
              <AdminUsers />
            </AdminRoute>
          }
        />

        {/* Route for viewing claims by user email */}
        <Route
          path="/admin/users/:userEmail/claims"
          element={
            <AdminRoute>
              <AdminUserClaims />
            </AdminRoute>
          }
        />

        {/* لوحة تحكم المستخدم (تستعرض جميع المطالبات) */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <UserDashboard />
            </ProtectedRoute>
          }
        />

        {/* مسار عرض المطالبة فقط (View Mode - Read Only) */}
        <Route
          path="/view-claim/:id"
          element={
            <ProtectedRoute>
              <ClaimDetails mode="view" />
            </ProtectedRoute>
          }
        />
        

        {/* مسار تعديل المطالبة (Edit Mode - Modifiable) */}
        <Route
          path="/edit-claim/:id"
          element={
            <ProtectedRoute>
              <ClaimDetails mode="edit" />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}