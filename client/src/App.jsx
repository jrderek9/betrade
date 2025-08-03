import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { ThemeProvider } from './contexts/ThemeContext';
import PrivateRoute from './components/PrivateRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Markets from './pages/Markets';
import MarketDetail from './pages/MarketDetail';
import MyBets from './pages/MyBets';
import Wallet from './pages/Wallet';
import LiveBetting from './pages/LiveBetting';
import Tipsters from './pages/Tipsters';
import ResponsibleGambling from './pages/ResponsibleGambling';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <Toaster position="top-right" />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Layout />
              </PrivateRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="markets" element={<Markets />} />
            <Route path="markets/:id" element={<MarketDetail />} />
            <Route path="my-bets" element={<MyBets />} />
            <Route path="wallet" element={<Wallet />} />
            <Route path="live" element={<LiveBetting />} />
            <Route path="tipsters" element={<Tipsters />} />
            <Route path="responsible-gambling" element={<ResponsibleGambling />} />
          </Route>
        </Routes>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;