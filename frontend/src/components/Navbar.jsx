import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { TreePine, LogOut, Menu, X } from 'lucide-react';

const Navbar = () => {

  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = React.useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (

    <nav className="bg-[#2E7D32] text-white shadow-md sticky top-0 z-50">

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="flex justify-between h-16">

          {/* LOGO */}

          <div className="flex items-center">

            <Link to="/" className="flex items-center gap-2">

              <TreePine size={28} className="text-[#81C784]" />

              <span className="font-bold text-xl tracking-wide">
                TreeOrbit
              </span>

            </Link>

          </div>

          {/* DESKTOP MENU */}

          <div className="hidden md:flex items-center space-x-6">

            <Link to="/" className="hover:text-[#81C784]">
              Home
            </Link>

            <Link to="/map" className="hover:text-[#81C784]">
              Map
            </Link>

            {user ? (

              <>

                {(user.role === 'volunteer' || user.role === 'officer') && (

                  <Link to="/register-tree" className="hover:text-[#81C784]">
                    Register Tree
                  </Link>

                )}

                {user.role === 'volunteer' && (
                  <Link to="/volunteer" className="hover:text-[#81C784]">
                    My Activities
                  </Link>
                )}

                {(user.role === 'volunteer' || user.role === 'officer') && (
                  <Link to="/maintenance" className="hover:text-[#81C784]">
                    Maintenance
                  </Link>
                )}

                {user.role === 'officer' && (

                  <Link to="/dashboard" className="hover:text-[#81C784]">
                    Dashboard
                  </Link>

                )}

                <Link to="/notifications" className="hover:text-[#81C784]">
                  Alerts
                </Link>

                <Link to="/profile" className="hover:text-[#81C784]">
                  Profile
                </Link>

                <div className="flex items-center gap-4 ml-4 pl-4 border-l border-[#81C784]/30">

                  <span className="text-sm border border-[#81C784] bg-[#1B5E20] rounded-full px-3 py-1 capitalize">
                    {user.role}
                  </span>

                  <button
                    onClick={handleLogout}
                    className="hover:text-red-300"
                  >
                    <LogOut size={20} />
                  </button>

                </div>

              </>

            ) : (

              <div className="flex items-center gap-4 ml-4">

                <Link to="/login" className="hover:text-[#81C784]">
                  Login
                </Link>

                <Link
                  to="/register"
                  className="bg-[#81C784] text-[#1B5E20] px-4 py-2 rounded-md font-semibold"
                >
                  Sign Up
                </Link>

              </div>

            )}

          </div>

          {/* MOBILE BUTTON */}

          <div className="md:hidden flex items-center">

            <button onClick={() => setIsOpen(!isOpen)}>

              {isOpen ? <X size={28} /> : <Menu size={28} />}

            </button>

          </div>

        </div>

      </div>

      {/* MOBILE MENU */}

      {isOpen && (

        <div className="md:hidden bg-[#1B5E20] pb-4 px-4">

          <div className="flex flex-col space-y-4 pt-4">

            <Link to="/" onClick={() => setIsOpen(false)}>Home</Link>

            <Link to="/map" onClick={() => setIsOpen(false)}>Map</Link>

            {user ? (

              <>

                {(user.role === 'volunteer' || user.role === 'officer') && (

                  <Link to="/register-tree" onClick={() => setIsOpen(false)}>
                    Register Tree
                  </Link>

                )}

                {user.role === 'volunteer' && (
                  <Link to="/volunteer" onClick={() => setIsOpen(false)}>
                    My Activities
                  </Link>
                )}

                {(user.role === 'volunteer' || user.role === 'officer') && (
                  <Link to="/maintenance" onClick={() => setIsOpen(false)}>
                    Maintenance
                  </Link>
                )}

                {user.role === 'officer' && (

                  <Link to="/dashboard" onClick={() => setIsOpen(false)}>
                    Dashboard
                  </Link>

                )}

                <Link to="/notifications" onClick={() => setIsOpen(false)}>
                  Alerts
                </Link>

                <Link to="/profile" onClick={() => setIsOpen(false)}>
                  Profile
                </Link>

                <button
                  onClick={handleLogout}
                  className="text-left text-red-300"
                >
                  Logout
                </button>

              </>

            ) : (

              <>

                <Link to="/login">Login</Link>

                <Link to="/register">Sign Up</Link>

              </>

            )}

          </div>

        </div>

      )}

    </nav>

  );

};

export default Navbar;
