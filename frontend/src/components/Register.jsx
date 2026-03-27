import React, {useState} from 'react'
import {useNavigate, Link} from 'react-router-dom'
import {api} from '../api/apiClient';
import './Register.css'

const Register=()=>{
   const [email, setEmail]=useState('');
   const [first_name, setFirst_Name]=useState('');
   const [last_name, setLast_Name]=useState('');
   const [password, setPassword]=useState('');
   const [confirmPassword, setConfirmPassword]=useState('');
   const navigate=useNavigate();
   const [error, setError]=useState('');
   const [loading, setLoading]=useState(false);
   const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post('/auth/register', {
            email,
            password,
            first_name,
            last_name,
            });
            navigate('/login');
        } catch (err) {
            setError(err.response?.data?.message || 'Ошибка регистрации');
        } finally {
            setLoading(false);
        }
    };
    return(
        <div className="container">
            <div className="login-card">
                <div className="login-header">
                    <h2 className="login-title">Регистрация</h2>
                </div>
                {error && <div className="login-error">{error}</div>}
                <form onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label htmlFor="email">Email</label>
                        <input type="email" id="email" value={email} onChange={(e)=>setEmail(e.target.value)}
                        placeholder='Введите email' required />
                    </div>
                    <div className="input-group">
                        <label htmlFor="first_name">Имя</label>
                        <input type="text" id="first_name" value={first_name} onChange={(e)=>setFirst_Name(e.target.value)}
                        placeholder='Введите имя' required />
                    </div>
                    <div className="input-group">
                        <label htmlFor="last_name">Фамилия</label>
                        <input type="text" id="last_name" value={last_name} onChange={(e)=>setLast_Name(e.target.value)}
                        placeholder='Введите фамилию' required />
                    </div>
                    <div className="input-group">
                        <label htmlFor="password">Пароль</label>
                        <input type="password" id="password" value={password} onChange={(e)=>setPassword(e.target.value)}
                        placeholder='Минимум 6 символов' required />
                    </div>
                    <div className="input-group">
                        <label htmlFor="confirmPassword">Подтверждение пароля *</label>
                        <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type="password"
                        value={confirmPassword}
                        onChange={(e)=>setConfirmPassword(e.target.value)}
                        placeholder="Повторите пароль"
                        required
                        />
                    </div>
                    <div className="login-buttons">
                        <button type="submit" className="btn-login" disabled={loading}>Зарегистрироваться</button>
                    </div>
                </form>
                <div className="login-footer">
                    <p>
                        Есть аккаунт? <Link to="/login" className="link-register">Войти</Link>
                    </p>
                </div>
            </div>
        </div>
    );
};
   

export default Register;