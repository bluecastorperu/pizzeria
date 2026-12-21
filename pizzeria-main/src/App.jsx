import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import Carrito from './pages/Carrito'
import Registro from './pages/Registro'
import Pizza from './pages/Pizza'
import Login from './pages/Login'
import Profile from './pages/Profile'
import '../node_modules/bootstrap-icons/font/bootstrap-icons.css'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import NotFound from './pages/NotFound'
import { useContext } from 'react'
import UserContext from './context/UserContext'
import Admin from './pages/Admin'
import ModalCarrito from './components/ModalCarrito'


function App() {
  const { token, role } = useContext(UserContext);
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const destino = params.get('desde')==="carrito" ? "/carrito" : "/";

  

  return (
    <>
    <Navbar></Navbar>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/pizza/:id" element={<Pizza />} />

      <Route path="/login" element={token ? <Navigate to={destino} replace /> : <Login />} />
      <Route path="/registro" element={token ? <Navigate to={destino} replace /> : <Registro />} />

      <Route path="/carrito" element={<Carrito />} />
      <Route path="/profile" element={token ? <Profile /> : <Navigate to="/login" />} />
      <Route path="/admin" element={!token ? <Navigate to="/login" replace /> : role === 'admin' ? <Admin /> : <Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    <Footer></Footer>
    <ModalCarrito />
    </>
  )
}

export default App

