import React from 'react';
import ProductItem from './ProductItem';
import ProductList from './ProductList.css'

const ProductsList = ({ products, onEdit, onDelete, isAdmin}) => {
  if (products.length === 0) {
    return <p className="empty">Товары отсутствуют</p>;
  }


  return (
    <div className="products-grid">
      {products.map((product) => (
        <ProductItem
          key={product.id}
          product={product}
          onEdit={onEdit}
          onDelete={onDelete}
          isAdmin={isAdmin}
        />
      ))}
    </div>
  );
};

export default ProductsList;