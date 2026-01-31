import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, Navigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import './App.css';

// -------------------- Configuration --------------------
const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';

// -------------------- Simple API helper --------------------
const API = axios.create({ baseURL: API_BASE });
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// -------------------- Navbar --------------------
function Navbar() {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  });

  useEffect(() => {
    const onStorage = () => {
      setUser(() => {
        try { const raw = localStorage.getItem('user'); return raw ? JSON.parse(raw) : null; }
        catch { return null; }
      });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-content">
        <Link to="/" className="navbar-brand">SimpleBlog</Link>
          <div className="navbar-links">
            <Link to="/" className="navbar-link">Home</Link>
            <Link to="/?category=all" className="navbar-link">All</Link>
        {user ? (
          <>
                <span className="navbar-link">Hi, {user.name}</span>
                {user.role === 'admin' && (
                  <Link to="/admin" className="navbar-link">Admin</Link>
                )}
                <button onClick={logout} className="navbar-button">Logout</button>
          </>
        ) : (
          <>
                <Link to="/login" className="navbar-button">Login</Link>
                <Link to="/register" className="navbar-button">Register</Link>
          </>
        )}
          </div>
      </div>
    </nav>
  );
}

// -------------------- PostCard --------------------
function PostCard({ post, onEdit, onDelete }) {
  return (
    <div className="post-card">
      <div className="post-header">
        <div>
          <h3 className="post-title">{post.title}</h3>
          <div className="post-meta">By {post.author?.name || 'Unknown'} • {new Date(post.createdAt).toLocaleString()}</div>
        </div>
        <div className="post-category">{post.category}</div>
      </div>
      <p className="post-content">{post.content}</p>
      <div className="post-actions">
        {onEdit && <button onClick={() => onEdit(post)} className="btn btn-small btn-edit">Edit</button>}
        {onDelete && <button onClick={() => onDelete(post)} className="btn btn-small btn-delete">Delete</button>}
      </div>
    </div>
  );
}

// -------------------- Home Page --------------------
function Home() {
  const [posts, setPosts] = useState([]);
  const [allCategories, setAllCategories] = useState(['Tech', 'Life', 'News', 'Tutorial']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', content: '', category: '' });
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const cat = params.get('category') || 'all';
    setFilterCategory(cat);
  }, [location.search]);

  const fetchPosts = async () => {
    setLoading(true); setError('');
    try {
      const [allRes, filteredRes] = await Promise.all([
        API.get('/posts'),
        filterCategory && filterCategory !== 'all'
          ? API.get(`/posts/${encodeURIComponent(filterCategory)}`)
          : API.get('/posts')
      ]);

      // Build categories list dynamically from all posts
      const cats = Array.from(new Set(allRes.data.map(p => p.category).filter(Boolean)));
      setAllCategories(prev => {
        // keep default seeds + discovered
        const seed = ['Tech', 'Life', 'News', 'Tutorial'];
        return Array.from(new Set(['All', ...seed, ...cats])).filter(c => c.toLowerCase() !== 'all');
      });

      setPosts(filteredRes.data);
    } catch (err) {
      console.error(err);
      setError('Failed to load posts');
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchPosts(); }, [filterCategory]);

  const currentUser = (() => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } })();

  const startCreate = () => { setEditing(null); setForm({ title: '', content: '', category: '' }); };
  const startEdit = (post) => { setEditing(post); setForm({ title: post.title, content: post.content, category: post.category }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const submitForm = async (e) => {
    e.preventDefault();
    try {
      if (!currentUser) return navigate('/login');
      if (editing) {
        await API.put(`/posts/${editing._id}`, form);
      } else {
        await API.post('/posts', form);
      }
      setForm({ title: '', content: '', category: '' });
      setEditing(null);
      fetchPosts();
    } catch (err) { console.error(err); alert('Failed to save post'); }
  };

  const deletePost = async (post) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await API.delete(`/posts/${post._id}`);
      fetchPosts();
    } catch (err) { console.error(err); alert('Delete failed'); }
  };

  return (
    <div className="main-content">
      {/* Category Filters */}
      <div className="filters">
        <button
          className={`filter-pill ${filterCategory === 'all' ? 'active' : ''}`}
          onClick={() => { setFilterCategory('all'); navigate('/?category=all'); }}
        >
          All
        </button>
        {allCategories.map(cat => (
          <button
            key={cat}
            className={`filter-pill ${filterCategory === cat ? 'active' : ''}`}
            onClick={() => { setFilterCategory(cat); navigate(`/?category=${encodeURIComponent(cat)}`); }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Quick access for admins */}
      {currentUser && currentUser.role === 'admin' && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
          <Link to="/admin" className="btn btn-secondary">Go to Admin Panel</Link>
        </div>
      )}
      <div className="post-form">
        <h2>{editing ? 'Edit Post' : 'Create Post'}</h2>
        <form onSubmit={submitForm} className="form-group">
          <input required placeholder="Title" value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="form-input" />
          <input required placeholder="Category (e.g. Tech, Life)" value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="form-input" />
          <textarea required placeholder="Content" value={form.content} onChange={e => setForm({...form, content: e.target.value})} className="form-input form-textarea" />
          <div className="form-buttons">
            <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Publish'}</button>
            <button type="button" onClick={startCreate} className="btn btn-secondary">Clear</button>
          </div>
          {!currentUser && <div className="error">You must be logged in to publish. <Link to="/login" className="auth-link">Login</Link></div>}
        </form>
      </div>

      <div className="posts-header">
        <h2 className="posts-title">Posts {filterCategory && filterCategory !== 'all' ? `- ${filterCategory}` : ''}</h2>
        <div>
          <select value={filterCategory} onChange={e => { setFilterCategory(e.target.value); navigate(`/?category=${encodeURIComponent(e.target.value)}`); }} className="category-select">
            <option value="all">All</option>
            <option value="Tech">Tech</option>
            <option value="Life">Life</option>
            <option value="News">News</option>
            <option value="Tutorial">Tutorial</option>
          </select>
        </div>
      </div>

      {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
        <div>
          {posts.length === 0 && <div className="empty-state">No posts yet.</div>}
          {posts.map(p => (
            <PostCard key={p._id} post={p} onEdit={p.author && currentUser && p.author._id === currentUser.id ? startEdit : null} onDelete={p.author && currentUser && p.author._id === currentUser.id ? deletePost : null} />
          ))}
        </div>
      )}
    </div>
  );
}

// -------------------- Login Page --------------------
function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    // Basic validation
    if (!form.email || !form.password) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }
    
    try {
      const res = await API.post('/auth/login', form);
      if (res.data?.token) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        navigate('/');
      } else {
        setError('Login failed. Please try again.');
      }
    } catch (err) {
      console.error(err);
      const errorMessage = err.response?.data?.message || 'Login error. Please check your credentials.';
      setError(errorMessage);
    } finally { 
      setLoading(false); 
    }
  };

  return (
    <div className="auth-container">
      <h2 className="auth-title">Login</h2>
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit} className="auth-form">
        <input 
          required 
          type="email" 
          placeholder="Email" 
          value={form.email} 
          onChange={e => setForm({...form, email: e.target.value})} 
          className="form-input"
          disabled={loading}
        />
        <input 
          required 
          type="password" 
          placeholder="Password" 
          value={form.password} 
          onChange={e => setForm({...form, password: e.target.value})} 
          className="form-input"
          disabled={loading}
        />
        <button 
          type="submit" 
          disabled={loading} 
          className="btn btn-primary"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
      <div className="auth-text">Don't have an account? <Link to="/register" className="auth-link">Register</Link></div>
    </div>
  );
}

// -------------------- Register Page --------------------
function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    // Basic validation
    if (!form.name || !form.email || !form.password) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }
    
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long');
      setLoading(false);
      return;
    }
    
    try {
      const res = await API.post('/auth/register', form);
      if (res.data?.token) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        navigate('/');
      } else {
        setError('Registration failed. Please try again.');
      }
    } catch (err) {
      console.error(err);
      const errorMessage = err.response?.data?.message || 'Registration error. Please try again.';
      setError(errorMessage);
    } finally { 
      setLoading(false); 
    }
  };

  return (
    <div className="auth-container">
      <h2 className="auth-title">Register</h2>
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit} className="auth-form">
        <input 
          required 
          placeholder="Name" 
          value={form.name} 
          onChange={e => setForm({...form, name: e.target.value})} 
          className="form-input"
          disabled={loading}
        />
        <input 
          required 
          type="email" 
          placeholder="Email" 
          value={form.email} 
          onChange={e => setForm({...form, email: e.target.value})} 
          className="form-input"
          disabled={loading}
        />
        <input 
          required 
          type="password" 
          placeholder="Password (min 6 characters)" 
          value={form.password} 
          onChange={e => setForm({...form, password: e.target.value})} 
          className="form-input"
          disabled={loading}
          minLength="6"
        />
        <button 
          type="submit" 
          disabled={loading} 
          className="btn btn-primary"
        >
          {loading ? 'Creating account...' : 'Register'}
        </button>
      </form>
      <div className="auth-text">Already have an account? <Link to="/login" className="auth-link">Login</Link></div>
    </div>
  );
}

// -------------------- Admin Dashboard --------------------
function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [usersRes, postsRes, statsRes] = await Promise.all([
        API.get('/admin/users'),
        API.get('/admin/posts'),
        API.get('/admin/stats')
      ]);
      setUsers(usersRes.data);
      setPosts(postsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401) setError('Please login to access the admin panel.');
      else if (status === 403) setError('You are not authorized. Admin access required.');
      else setError('Failed to load admin data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const bootstrapAdmin = async () => {
    try {
      const res = await API.post('/admin/bootstrap');
      alert(res.data?.message || 'Admin bootstrap complete');
      // refresh local user cache with role if backend returns it
      if (res.data?.user) {
        const current = JSON.parse(localStorage.getItem('user') || '{}');
        const updated = { ...current, role: res.data.user.role };
        localStorage.setItem('user', JSON.stringify(updated));
      }
      fetchAdminData();
    } catch (e) {
      alert(e?.response?.data?.message || 'Bootstrap failed');
    }
  };

  const updateUserRole = async (userId, newRole) => {
    try {
      await API.put(`/admin/users/${userId}/role`, { role: newRole });
      fetchAdminData();
    } catch (err) {
      alert('Failed to update user role');
    }
  };

  const deleteUser = async (userId) => {
    if (!window.confirm('Delete this user and all their posts?')) return;
    try {
      await API.delete(`/admin/users/${userId}`);
      fetchAdminData();
    } catch (err) {
      alert('Failed to delete user');
    }
  };

  const deletePost = async (postId) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await API.delete(`/admin/posts/${postId}`);
      fetchAdminData();
    } catch (err) {
      alert('Failed to delete post');
    }
  };

  if (loading) return <div className="loading">Loading admin dashboard...</div>;
  if (error) return (
    <div className="error">
      {error}
      {error.includes('not authorized') && (
        <div style={{ marginTop: '0.75rem' }}>
          <button onClick={bootstrapAdmin} className="btn btn-secondary">Make me Admin (first-time setup)</button>
        </div>
      )}
    </div>
  );

  return (
    <div className="main-content">
      <h2>Admin Dashboard</h2>
      
      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Users</h3>
          <p>{stats.totalUsers}</p>
        </div>
        <div className="stat-card">
          <h3>Total Posts</h3>
          <p>{stats.totalPosts}</p>
        </div>
        <div className="stat-card">
          <h3>Admin Users</h3>
          <p>{stats.adminUsers}</p>
        </div>
        <div className="stat-card">
          <h3>Regular Users</h3>
          <p>{stats.regularUsers}</p>
        </div>
      </div>

      {/* Users Management */}
      <div className="admin-section">
        <h3>Users Management</h3>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user._id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>
                    <select 
                      value={user.role} 
                      onChange={(e) => updateUserRole(user._id, e.target.value)}
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    <button 
                      onClick={() => deleteUser(user._id)}
                      className="btn btn-danger btn-small"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Posts Management */}
      <div className="admin-section">
        <h3>Posts Management</h3>
        <div className="posts-list">
          {posts.map(post => (
            <div key={post._id} className="admin-post-card">
              <div className="post-header">
                <h4>{post.title}</h4>
                <span className="post-category">{post.category}</span>
              </div>
              <p className="post-content">{post.content}</p>
              <div className="post-meta">
                <span>By: {post.author?.name || 'Unknown'}</span>
                <span>Date: {new Date(post.createdAt).toLocaleDateString()}</span>
                <button 
                  onClick={() => deletePost(post._id)}
                  className="btn btn-danger btn-small"
                >
                  Delete Post
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
export default function App() {
  return (
    <Router>
      <div className="App">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}
