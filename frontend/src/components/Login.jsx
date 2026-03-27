import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiMethods } from '../api/apiClient';  
import './Login.css';

const Login = ({ setToken }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const data = await apiMethods.login(email, password);
      setToken(data.accessToken);
      navigate('/products');
    } catch (err) {
      setError(err.response?.data?.message || 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="login-card">
        <div className="login-header">
          <h2 className="login-title">Авторизация</h2>
        </div>
        {error && <div className="login-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="email">Email</label>
            <input 
              type="email" 
              id="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)}
              placeholder='Введите email' 
              required 
            />
          </div>
          <div className="input-group">
            <label htmlFor="password">Пароль</label>
            <input 
              type="password" 
              id="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)}
              placeholder='Введите пароль' 
              required 
            />
          </div>
          <div className="input-group">
            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? 'Вход...' : 'Войти'}
            </button>
          </div>
        </form>
        <div className="login-footer">
          <p>
            Нет аккаунта? <Link to="/register" className="link-register">Зарегистрироваться</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;