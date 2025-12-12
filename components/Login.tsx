
import React, { useState } from 'react';
import { User } from '../types';
import Card from './common/Card';
import { db } from '../services/db';
import Spinner from './common/Spinner';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Connect to DB for auth
      const user = await db.authenticate(email, password);
      
      if (user) {
        onLogin(user);
      } else {
        setError('Invalid email or password.');
      }
    } catch (err) {
      setError('Connection to database failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background p-4">
      <div className="text-center mb-10">
        <h1 className="text-5xl font-bold text-primary mb-2">Naukri Guru</h1>
        <p className="text-lg text-slate-600">Welcome back! Please sign in to your account.</p>
      </div>

      <Card className="w-full max-w-md">
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-primary focus:border-primary"
              placeholder="e.g., candidate@naukri.guru"
              required
              disabled={loading}
            />
          </div>
          <div className="mb-6">
            <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-primary focus:border-primary"
              placeholder="••••••••"
              required
              disabled={loading}
            />
          </div>

          {error && (
            <div className="mb-4 text-center text-sm text-red-600 bg-red-100 p-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-white px-4 py-3 rounded-lg font-bold hover:bg-primary-800 transition-colors flex justify-center items-center"
          >
            {loading ? <Spinner /> : 'Sign In'}
          </button>
        </form>
      </Card>
      
      <Card className="w-full max-w-md mt-6 bg-primary-50/50 border-primary/20">
        <div className="text-sm text-slate-600">
          <h4 className="font-bold text-slate-800 mb-2">Demo Credentials</h4>
          <p><strong className="font-semibold">Password:</strong> `password` (for all roles)</p>
          <ul className="list-disc list-inside mt-1">
            <li><strong>Candidate 1:</strong> `candidate@naukri.guru`</li>
            <li><strong>Recruiter:</strong> `recruiter@naukri.guru`</li>
            <li><strong>Admin:</strong> `admin@naukri.guru`</li>
          </ul>
        </div>
      </Card>

      <footer className="text-center mt-12 text-slate-500 text-sm">
        <p>&copy; {new Date().getFullYear()} Naukri Guru. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Login;
