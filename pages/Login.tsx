import React, { useState } from 'react';
import { User } from '../types';
import { MOCK_USERS } from '../data';
import { Card, Button, Input } from '../components/UI';
import Logo from '../components/Logo';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = MOCK_USERS.find(
      (u) => u.email === email && u.password === password
    );
    if (user) {
      onLogin(user);
    } else {
      setError('Invalid email or password. Please try again.');
    }
  };
  
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
            <Logo />
            <h1 className="text-4xl font-bold text-indigo-600">APPS Education</h1>
            <p className="text-slate-600 mt-2">Institute Management Portal</p>
        </div>
        <Card>
          <form onSubmit={handleLogin} className="space-y-6">
            <h2 className="text-2xl font-semibold text-center text-slate-800">Welcome Back!</h2>
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            
            <Input 
                id="email"
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
            />
            
            <Input 
                id="password"
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
            />
            
            <Button type="submit" className="w-full">
              Login
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default Login;