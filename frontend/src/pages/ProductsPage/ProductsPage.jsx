import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./ProductsPage.scss";
import ProductsList from "../../components/ProductList";
import ProductModal from "../../components/ProductModal";
import { apiMethods, getAccessToken, clearTokens } from "../../api/apiClient";
import { getUsers, setUserRole } from "../../api/adminApi";

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [editingProduct, setEditingProduct] = useState(null);
  const [user, setUser] = useState(null);
  const [userLoading, setUserLoading] = useState(true);
  const [usersList, setUsersList] = useState([]);
  
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";  

  useEffect(() => {
    const loadUser = async () => {
      const token = getAccessToken();
      if (!token) {
        navigate('/login');
        return;
      }
      
      try {
        const userData = await apiMethods.getMe();
        setUser(userData);
      } catch (err) {
        console.error('Ошибка загрузки пользователя:', err);
        clearTokens();
        navigate('/login');
      } finally {
        setUserLoading(false);
      }
    };
    
    loadUser();
  }, [navigate]);

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (isAdmin) {
      loadUsers();
    }
  }, [isAdmin]);  

  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await apiMethods.getProducts();
      console.log('Получены товары:', data);
      setProducts(data);
    } catch (err) {
      console.error('Ошибка загрузки товаров:', err);
      alert("Ошибка загрузки товаров");
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const list = await getUsers();
      setUsersList(list);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await setUserRole(userId, newRole);
      await loadUsers();
    } catch (err) {
      console.error(err);
      alert("Ошибка смены роли");
    }
  };

  const openCreate = () => {
    setModalMode("create");
    setEditingProduct(null);
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setModalMode("edit");
    setEditingProduct(product);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingProduct(null);
  };

  const handleDelete = async (id) => {
    const ok = window.confirm("Удалить товар?");
    if (!ok) return;

    try {
      await apiMethods.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error(err);
      alert("Ошибка удаления товара");
    }
  };

  const handleSubmitModal = async (productData) => {
    try {
      if (modalMode === "create") {
        const newProduct = await apiMethods.createProduct(productData);
        setProducts((prev) => [...prev, newProduct]);
      } else {
        const updatedProduct = await apiMethods.updateProduct(editingProduct.id, productData);
        setProducts((prev) =>
          prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p))
        );
      }
      closeModal();
    } catch (err) {
      console.error(err);
      alert("Ошибка сохранения товара");
    }
  };
  
  const handleLogout = () => {
    clearTokens();
    setUser(null);
    navigate('/login');
  };

  return (
    <div className="page">
      <header className="header">
        <div className="header__inner">
          <div className="brand">Моя косметичка</div>
          {user && !userLoading && (
            <div className="user-info">
              <span className="user-email">{user.email}</span>
              <span className="user-name">{user.first_name} {user.last_name}</span>
              {isAdmin && <span className="admin-badge">Администратор</span>}
              <button className="btn-logout" onClick={handleLogout}>
                Выйти
              </button>
            </div>
          )}
        </div>
      </header>
      
      <main className="main">
        <div className="container">
          <div className="toolbar">
            <h1 className="title2">Товары</h1>
            {isAdmin && (
              <button className="btn btn--primary" onClick={openCreate}>
                + Добавить товар
              </button>
            )}
          </div>
          
          {loading ? (
            <div className="empty">Загрузка...</div>
          ) : (
            <ProductsList
              products={products}
              onEdit={openEdit}
              onDelete={handleDelete}
              isAdmin={isAdmin}
            />
          )}
        </div>
      </main>

      {isAdmin && usersList.length > 0 && (
        <div className="admin-panel">
          <div className="container">
            <h3>Управление пользователями</h3>
            <div className="users-list">
              {usersList.map((u) => (
                <div key={u.id} className="user-item">
                  <span className="user-info-text">
                    {u.email} ({u.first_name} {u.last_name})
                  </span>
                  <span className="user-role">Роль: {u.role}</span>
                  <div className="user-actions">
                    {u.role !== "admin" && (
                      <button onClick={() => handleRoleChange(u.id, "admin")}>
                        Сделать admin
                      </button>
                    )}
                    {u.role !== "user" && (
                      <button onClick={() => handleRoleChange(u.id, "user")}>
                        Сделать user
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      
      <footer className="footer">
        <div className="footer__inner">
          © {new Date().getFullYear()} Мой Магазин
        </div>
      </footer>
      
      <ProductModal
        open={modalOpen}
        mode={modalMode}
        initialProduct={editingProduct}
        onClose={closeModal}
        onSubmit={handleSubmitModal}
      />
    </div>
  );
}