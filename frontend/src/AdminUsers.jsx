import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';
import './AdminUsers.css';

// أيقونات SVG
const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"></circle>
    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
  </svg>
);

const FolderIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
  </svg>
);

const TrashIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
  </svg>
);

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching users:', error.message);
      setUsers([]);
    } finally {
      setIsLoading(false);
    }
  };

  // 🚀 التوجيه المباشر لصفحة مطالبات العميل المخصصة عند الضغط
  const handleOpenUserClaims = (user) => {
    if (!user?.id) return;
    navigate(`/admin/users/${user.email}/claims`);
  };

  // 🗑️ دالة حذف المستخدم من قاعدة البيانات
  const handleDeleteUser = async (userId, userName) => {
    if (!userId) return;

    const confirmDelete = window.confirm(
      `Are you sure you want to delete the user "${userName || userId}"? This action cannot be undone.`
    );

    if (!confirmDelete) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (error) throw error;

      // تحديث الجدول فوراً وإزالة المستخدم المحذوف
      setUsers((prevUsers) => prevUsers.filter((u) => u.id !== userId));
    } catch (err) {
      console.error('Error deleting user:', err.message);
      alert('Failed to delete user: ' + err.message);
    }
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    navigate('/signin');
  };

  // فلترة المستخدمين
  const filteredUsers = (users || []).filter((user) => {
    if (!user) return false;
    const fullName = String(user.full_name || user.name || '').toLowerCase();
    const email = String(user.email || '').toLowerCase();
    const term = String(searchTerm || '').toLowerCase();

    return fullName.includes(term) || email.includes(term);
  });

  return (
    <div className="admin-users-page">
      {/* HEADER NAVBAR */}
      <header className="site-header">
        <div className="wrap navrow">
          <Link to="/" className="brand">
            <span className="brand-mark">C</span>
            <div className="brand-text">
              <span className="brand-name">ClaimValidator</span>
              <span className="brand-sub">ADMIN PORTAL</span>
            </div>
          </Link>
          
          <div className="header-links">
            <Link to="/admin/users" className="nav-badge-link">
              ⚡ Consistency Console
            </Link>
            <button onClick={handleSignOut} className="signout-btn">
              Sign Out →
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="admin-users-main">
        <div className="wrap">
          
          <div className="dash-header">
            <div>
              <div className="header-top-bar">
                <span className="header-badge">POLICYHOLDER DIRECTORY</span>
                <span className="status-live">● System Active</span>
              </div>
              <h1>User Management & Claims</h1>
              <p>Explore registered accounts and review cross-modal evidence submitted by each policyholder.</p>
            </div>
          </div>

          {/* STATS OVERVIEW CARDS */}
          <div className="stats-row">
            <div className="stat-card">
              <span className="stat-label">TOTAL REGISTERED USERS</span>
              <span className="stat-value gold-text">{users.length}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">ACTIVE SUBMISSIONS</span>
              <span className="stat-value teal-text">Live Database</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">SYSTEM STATUS</span>
              <span className="stat-value teal-text">Connected</span>
            </div>
          </div>

          {/* SEARCH & CONTROLS */}
          <div className="table-controls-bar">
            <div className="search-input-wrapper">
              <SearchIcon />
              <input 
                type="text" 
                placeholder="Search by policyholder name or email..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <span className="results-count">Showing {filteredUsers.length} user(s)</span>
          </div>

          {/* USERS TABLE */}
          <div className="table-card">
            <table className="users-table">
              <thead>
                <tr>
                  <th>USER ID</th>
                  <th>POLICYHOLDER NAME</th>
                  <th>EMAIL ADDRESS</th>
                  <th>ROLE</th>
                  <th>JOINED DATE</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan="6" className="table-loading">Loading users repository...</td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="table-empty">No users found in database.</td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user?.id || Math.random()}>
                      <td className="user-id-col">
                        {user?.id ? `${String(user.id).slice(0, 8)}...` : 'N/A'}
                      </td>
                      <td className="user-name-col">
                        {user?.full_name || user?.name || 'Policyholder'}
                      </td>
                      <td className="user-email-col">
                        {user?.email || 'N/A'}
                      </td>
                      <td>
                        <span className={`role-pill ${user?.role === 'admin' ? 'admin-role' : 'user-role'}`}>
                          {String(user?.role || 'policyholder').toUpperCase()}
                        </span>
                      </td>
                      <td className="date-col">
                        {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="actions-cell">
                        <button 
                          className="btn-view-claims"
                          onClick={() => handleOpenUserClaims(user)}
                        >
                          <FolderIcon /> View Claims
                        </button>
                        <button 
                          className="btn-delete-user"
                          onClick={() => handleDeleteUser(user?.id, user?.full_name || user?.name || user?.email)}
                          title="Delete User"
                        >
                          <TrashIcon /> Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </div>
      </main>
    </div>
  );
}