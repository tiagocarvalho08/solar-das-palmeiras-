import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import FlvDashboardPage from './pages/FlvDashboardPage';
import FlvStoreDetailPage from './pages/FlvStoreDetailPage';
import FlvCheckoutPage from './pages/FlvCheckoutPage';
import FlvGestorOrderPage from './pages/FlvGestorOrderPage';
import FlvProductsPage from './pages/FlvProductsPage';
import FlvStoresPage from './pages/FlvStoresPage';
import FlvSuppliersPage from './pages/FlvSuppliersPage';
import FlvCyclesListPage from './pages/FlvCyclesListPage';

// Estilos Standalone
import './styles/flv.css';

export const FlvModule: React.FC = () => {
    return (
        <div className="flv-container">
            <Routes>
                <Route path="/" element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<FlvDashboardPage />} />
                <Route path="loja/:id" element={<FlvStoreDetailPage />} />
                <Route path="checkout" element={<FlvCheckoutPage />} />
                <Route path="gestor" element={<FlvGestorOrderPage />} />
                <Route path="produtos" element={<FlvProductsPage />} />
                <Route path="lojas" element={<FlvStoresPage />} />
                <Route path="fornecedores" element={<FlvSuppliersPage />} />
                <Route path="ciclos" element={<FlvCyclesListPage />} />
                <Route path="*" element={<Navigate to="dashboard" replace />} />
            </Routes>
        </div>
    );
};


export default FlvModule;
