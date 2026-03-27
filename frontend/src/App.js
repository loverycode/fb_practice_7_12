import ProductsPage from './pages/ProductsPage/ProductsPage';
import React, {useState} from 'react'
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';

const ProtectedRoute=({children,token})=>{
  if (!token){
    return <Navigate to ="/login" replace/>;
  }
  return children;
};
function App() {
  const [token, setToken]=useState(localStorage.getItem('token'));
  return (
    <BrowserRouter>
      <Routes>
        <Route path='/login' element={<Login setToken={setToken}/>}/>
        <Route path='/register' element={<Register/>}/>
        <Route path='/products' element={<ProtectedRoute token={token}>
          <ProductsPage/>
          </ProtectedRoute>}/>
        <Route path='/' element={<Navigate to ="/products" replace/>}/>
        <Route path='*' element={<Navigate to ="/login" replace/>}/>
      </Routes>
    </BrowserRouter>
  );
}

export default App;